"""Audit readiness for the Qwen round without writing to either database."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def legacy_counts(root):
    summary = read_json(root / "research/article/human-evaluation-v1/summary.json")
    archive = root / "data/runtime/human-evaluation-v1"
    for name, expected in summary["original_sha256"].items():
        actual = hashlib.sha256((archive / name).read_bytes()).hexdigest()
        if actual != expected:
            raise ValueError(f"SHA-256 divergente no arquivo histórico: {name}")
    name, = (name for name in summary["original_sha256"] if name.endswith(".json"))
    export = read_json(archive / name)
    completed = {
        (row["review"]["reviewer"], row["recording"]["id"])
        for row in export["evaluations"]
        if row["review"]["status"] == "scored"
    }
    return dict(sorted(Counter(reviewer for reviewer, _ in completed).items()))


def edition_receipts(path):
    with path.open(encoding="utf-8-sig") as stream:
        records = [json.loads(line) for line in stream]
    approved = {
        (row["id"], row["hash"])
        for row in records
        if row["edition"] is True and row["blockers"] == []
    }
    return len(records), approved


def audit(root, edition_file, approval_file):
    sys.path.insert(0, str(root / "scripts"))
    from classify_imported_lyrics_local import CATALOG, OUTPUT, TOPICS, has_valid_checkpoint, read_only

    examined, editions = edition_receipts(edition_file)
    approvals = read_json(approval_file) if approval_file else []
    approved = {
        (row["song_id"], row["text_sha256"], row["profile_id"], row["request_id"])
        for row in approvals
        if row["assessment_approved"] is True and row["research_display_authorized"] is True
    }

    with read_only(CATALOG) as catalog:
        current = dict(catalog.execute(
            "SELECT id, json_extract(result, '$.text_sha256') FROM songs WHERE result IS NOT NULL"
        ))
    with read_only(OUTPUT / "assessments.sqlite") as results:
        candidates = results.execute("""
            SELECT a.song_id, a.text_sha256, a.profile_id, a.outcome, a.attempts, a.response
            FROM assessment AS a JOIN profile AS p ON p.id = a.profile_id
            WHERE json_extract(p.definition, '$.model_id') LIKE 'Qwen%'
              AND json_extract(p.definition, '$.configuration.generation.wire_format') = 'named-topics-v1'
            ORDER BY a.rowid DESC
        """)
        assessed = {}
        for song, digest, profile, status, attempts, raw in candidates:
            if song in assessed or not digest or current.get(song) != digest:
                continue
            if status == "classified" and has_valid_checkpoint((status, attempts, raw)):
                assessed[song] = (digest, profile, json.loads(raw))

    eligible = {score: [] for score in range(4)}
    available = Counter()
    for song, (digest, profile, result) in assessed.items():
        scores = [result["topics"][topic]["score"] for topic in TOPICS]
        peak = max(scores)
        available[peak] += 1
        if (song, digest) in editions and (song, digest, profile, result["request_id"]) in approved:
            eligible[peak].append((scores.count(peak), sum(scores), song, digest, profile, result["request_id"]))

    pilot = read_json(Path(__file__).resolve().parents[1] / "src/data/research-validation-nine.json")
    reviewers = pilot["reviewers"]
    per_band = 5
    required = per_band * len(reviewers)
    ready = all(len(band) >= required for band in eligible.values())
    assignments = {}
    if ready:
        ordered = {
            score: sorted(band, key=lambda item: (-item[0], -item[1], item[2]))
            for score, band in eligible.items()
        }
        for index, reviewer in enumerate(reviewers):
            queue = []
            for offset in range(per_band):
                for score in (3, 0, 2, 1):
                    _, _, song, digest, profile, request = ordered[score][index + offset * len(reviewers)]
                    queue.append({
                        "maxScore": score, "songId": song, "textSha256": digest,
                        "profileId": profile, "requestId": request,
                    })
            assignments[reviewer] = queue
    counts = legacy_counts(root)
    return {
        "ready": ready,
        "legacyScoredCounts": {reviewer: counts.get(reviewer, 0) for reviewer in reviewers},
        "editionAuditRows": examined,
        "editionApprovedPairs": len(editions),
        "classifiedCurrentLyrics": len(assessed),
        "classifiedByMaxScore": dict(sorted(available.items())),
        "eligibleByMaxScore": {score: len(band) for score, band in eligible.items()},
        "requiredPerBand": required,
        "assignments": assignments,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("research_root", type=Path)
    parser.add_argument("--edition-audit", type=Path)
    parser.add_argument("--approvals", type=Path)
    args = parser.parse_args()
    root = args.research_root.resolve()
    editions = args.edition_audit or root / "outputs/qwen-edicao-exata-20261214/verificacao-25197.jsonl"
    report = audit(root, editions, args.approvals)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["ready"] else 2


if __name__ == "__main__":
    sys.exit(main())
