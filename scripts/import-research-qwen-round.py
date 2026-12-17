"""Import the approved Qwen snapshot and prepare private lyrics for both stores."""

import argparse
from collections import Counter
import csv
from contextlib import ExitStack
import hashlib
from io import StringIO
import json
import os
from pathlib import Path
import sys

SITE = Path(__file__).resolve().parents[1]
COUNT = 14573
CSV_SHA256 = "19662d98c54d854df4784431cea444648fe89feb98aa5aca051cfaed1f693584"
ROUND = "research-qwen-v2"
PER_BAND = 5
FIRST_CAMPAIGN = "d3592a7215ef72f5412e3df7a6216c0d3137f11efe04397509e94dc264f49b3e"
FIRST_ASSIGNMENT = "b311e9c00e5157c2362ea271e0bbd4e448b30483e15f7811253f69247ca29f33"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, value):
    write_text(path, json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def write_text(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_bytes(value.encode("utf-8"))
    os.replace(temporary, path)


def legacy_counts(root, reviewers):
    receipt = json.loads((root / "research/article/human-evaluation-v1/summary.json").read_bytes())
    archive = root / "data/runtime/human-evaluation-v1"
    originals = {}
    for name, digest in receipt["original_sha256"].items():
        data = (archive / name).read_bytes()
        if sha256(data) != digest:
            raise ValueError(f"SHA-256 divergente no arquivo histórico: {name}")
        originals[Path(name).suffix] = data
    counts = Counter(
        reviewer
        for reviewer, _ in {
            (row["review"]["reviewer"], row["recording"]["id"])
            for row in json.loads(originals[".json"])["evaluations"]
            if row["review"]["status"] == "scored"
        }
    )
    return {reviewer: counts[reviewer] for reviewer in reviewers}


def sql_text(value):
    return "'" + value.replace("'", "''") + "'"


def materialize(root, approved_csv, private):
    sys.path.insert(0, str(root / "scripts"))
    from classify_imported_lyrics_local import (
        CATALOG, DEFINITION, OUTPUT, RUBRIC, SYSTEM, TOPICS,
        has_valid_checkpoint, read_only, resolve_text,
    )

    raw_csv = approved_csv.read_bytes()
    if sha256(raw_csv) != CSV_SHA256:
        raise ValueError("O CSV não corresponde ao snapshot aprovado de 14.573 classificações.")
    rows = [row for row in csv.DictReader(StringIO(raw_csv.decode("utf-8-sig"), newline=""))
            if row["outcome"] == "classified"]
    if len(rows) != COUNT or len({row["song_id"] for row in rows}) != COUNT:
        raise ValueError("O snapshot aprovado tem uma contagem ou identidade inesperada.")
    previous_round = json.loads((SITE / "src/data/research-validation-nine.json").read_bytes())
    reviewers = previous_round["reviewers"]
    previous_ids = {row["recordingId"] for row in previous_round["recordings"]}
    bands = {score: [] for score in range(4)}
    with ExitStack() as stack:
        catalog = stack.enter_context(read_only(CATALOG))
        checkpoint = stack.enter_context(read_only(OUTPUT / "assessments.sqlite"))
        profiles = {key: json.loads(value) for key, value in checkpoint.execute("SELECT id,definition FROM profile")}
        staging = {}
        for row in rows:
            song, digest, profile = row["song_id"], row["text_sha256"], row["profile_id"]
            definition = profiles[profile]
            if (not definition["model_id"].startswith("Qwen") or
                    definition["configuration"]["generation"].get("wire_format") != "named-topics-v1"):
                raise ValueError(f"Perfil Qwen incompatível para {song}")
            item = catalog.execute("SELECT payload,result FROM songs WHERE id = ?", (song,)).fetchone()
            assessment = checkpoint.execute(
                "SELECT outcome,attempts,response FROM assessment WHERE song_id = ? AND text_sha256 = ? AND profile_id = ?",
                (song, digest, profile),
            ).fetchone()
            if not item or not has_valid_checkpoint(assessment) or assessment[0] != "classified":
                raise ValueError(f"Classificação indisponível ou inválida para {song}")
            metadata, lyric_source = map(json.loads, item)
            if lyric_source.get("text_sha256") != digest:
                raise ValueError(f"A letra atual diverge do snapshot aprovado para {song}")
            response = json.loads(assessment[2])
            scores = {topic: response["topics"][topic]["score"] for topic in TOPICS}
            if response["request_id"] != row["request_id"] or any(str(scores[t]) != row[t] for t in TOPICS):
                raise ValueError(f"Resposta divergente do snapshot aprovado para {song}")
            peak = max(scores.values())
            bands[peak].append((list(scores.values()).count(peak), sum(scores.values()), song,
                                digest, profile, metadata, lyric_source, response, scores))

        for band in bands.values():
            band.sort(key=lambda entry: (-entry[0], -entry[1], entry[2]))
        batches = []
        seen_hashes = set()
        required = PER_BAND * len(reviewers)
        for _ in range(2):
            chosen = {score: [] for score in bands}
            for score in (0, 1, 2, 3):
                for entry in bands[score]:
                    digest = entry[3]
                    if entry[2].removeprefix("SPOTIFY:") in previous_ids or digest in seen_hashes:
                        continue
                    text = resolve_text(entry[6], staging, stack)
                    if not text or sha256(text.encode("utf-8")) != digest:
                        continue
                    seen_hashes.add(digest)
                    chosen[score].append((*entry, text))
                    if len(chosen[score]) == required:
                        break
                if len(chosen[score]) != required:
                    raise ValueError(f"Faixas insuficientes com letra íntegra na faixa de notas {score}")
            batches.append(chosen)

    recordings, assignments, lyrics = [], [], {}
    batch_size = PER_BAND * 4
    for batch_index, chosen in enumerate(batches):
        for index, reviewer in enumerate(reviewers):
            queue = []
            for offset in range(PER_BAND):
                for score in (3, 0, 2, 1):
                    _, _, song, digest, profile, metadata, _, response, scores, text = chosen[score][index + offset * len(reviewers)]
                    title, artist = metadata.get("title"), metadata.get("artist")
                    if not title or not artist:
                        raise ValueError(f"Metadados ausentes para {song}")
                    charts = metadata.get("chart_bindings") or [metadata]
                    countries = sorted({row["country_code"] for row in charts if row.get("country_code")})
                    years = sorted({row["year"] for row in charts if type(row.get("year")) is int})
                    market = (countries or ["GLOBAL"])[0]
                    document = f"{ROUND}:{song}:{digest}"
                    recording_id = f"{ROUND}:{song}"
                    recordings.append({
                        "id": recording_id, "title": title, "artist": artist, "documentId": document,
                        "lyricsHash": digest, "market": market, "markets": countries or [market],
                        "years": years, "genre": None, "language": None, "lyrics": None, "lyricAvailable": True,
                        "ai": scores,
                        "provenance": {
                            "native_recording_id": song, "model_id": profiles[profile]["model_id"],
                            "profile_id": profile, "request_id": response["request_id"],
                            "prompt_version": DEFINITION["version"], "text_sha256": digest,
                            "edition_match": "pending_reviewer_verification",
                            "justifications": {topic: response["topics"][topic]["justification"] for topic in TOPICS},
                        },
                    })
                    queue.append({"recordingId": recording_id, "reviewer": reviewer, "market": market})
                    lyrics[document] = text
            queue.sort(key=lambda item: sha256(f"{reviewer}:{item['recordingId']}".encode("utf-8")))
            assignments.extend({**item, "rank": rank} for rank, item in enumerate(queue, start=batch_index * batch_size + 1))

    original_count = batch_size * len(reviewers)
    original_ids = [item["id"] for item in recordings[:original_count]]
    previous_manifest = json.loads((SITE / "src/data/research-qwen-round.json").read_bytes())
    if (previous_manifest["dataset"]["recordings"][:original_count] != recordings[:original_count] or
            previous_manifest["selection"]["recordings"][:original_count] != assignments[:original_count]):
        raise ValueError("As gravações ou a ordem inicial da rodada publicada mudaram.")

    bundle = {
        "originalRecordingCount": original_count,
        "selection": {
            "version": ROUND, "ranking": "Estratos da maior nota Qwen (0 a 3)",
            "selection": "Dez faixas por estrato para cada participante", "reviewers": reviewers,
            "initialBatchSize": batch_size,
            "initialAssignedCounts": {str(reviewer): batch_size * 2 for reviewer in reviewers},
            "previousSelectionFingerprints": [FIRST_ASSIGNMENT],
            "preservedReviewerIds": {FIRST_ASSIGNMENT: reviewers}, "namedReviewers": True, "recordings": assignments,
            "validation": {"version": ROUND, "recordingIds": [item["id"] for item in recordings],
                           "blindUntilClosed": True},
        },
        "dataset": {
            "recordings": recordings, "annual": [], "sources": [],
            "historicalCampaigns": [{"fingerprint": FIRST_CAMPAIGN, "recordingIds": original_ids}],
            "dimensions": [{"code": topic, "label": rubric["label"], "definition": rubric["definition"]}
                           for topic, rubric in RUBRIC["topics"].items()],
            "methodology": {"rubricVersion": RUBRIC["version"], "promptVersion": DEFINITION["version"],
                            "promptTemplate": SYSTEM, "approvedSnapshotSha256": CSV_SHA256,
                            "approvedClassifications": COUNT, "editionVerification": "participant_review"},
        },
        "historicalCounts": legacy_counts(root, reviewers),
        "approvedByMaxScore": {score: len(band) for score, band in bands.items()},
    }
    index = StringIO(newline="")
    fields = ("song_id", "text_sha256", "profile_id", "request_id")
    writer = csv.DictWriter(index, fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(rows)
    write_text(private / "approved-classifications.csv", index.getvalue())
    # Only metadata go into the Worker bundle. The SQL and local texts stay private.
    write_json(private / "lyrics.json", lyrics)
    sql = []
    for index, recording in enumerate(recordings):
        table = "research_qwen_lyrics" if index < original_count else "research_qwen_extra_lyrics"
        document, digest = recording["documentId"], recording["lyricsHash"]
        values = ", ".join(map(sql_text, (document, digest, lyrics[document])))
        sql.append(
            f"INSERT INTO {table} (document_id, lyrics_hash, text) "
            f"VALUES ({values}) ON CONFLICT (document_id, lyrics_hash) DO UPDATE SET text=excluded.text;"
        )
    write_text(private / "lyrics.sql", "\n".join(sql) + "\n")
    write_json(SITE / "src/data/research-qwen-round.json", bundle)
    print(json.dumps({"approved": COUNT, "classifiedByMaxScore": bundle["approvedByMaxScore"],
                      "assigned": len(assignments), "historicCounts": bundle["historicalCounts"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("research_root", type=Path)
    parser.add_argument("--approved-csv", type=Path)
    args = parser.parse_args()
    root = args.research_root.resolve()
    materialize(root, args.approved_csv or root / "data/runtime/local-lyric-classification/classificacao-qwen.csv",
                SITE / ".research-portal-local/qwen-v2")
