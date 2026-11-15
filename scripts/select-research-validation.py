"""Prepare a shared, paired top-10 calibration phase; never mutate stored judgments."""
from __future__ import annotations

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import sqlite3

SITE = Path(__file__).resolve().parents[1]
VERSION = 'research-shared-top10-validation-v1'


def digest_json(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def minimum_assignment(costs):
    """Deterministic minimum-cost matching of n rows to distinct columns (n <= m)."""
    n, m = len(costs), len(costs[0])
    if n > m:
        raise ValueError('Candidatas amenas insuficientes para pareamento independente.')
    u, v, p, way = [0] * (n + 1), [0] * (m + 1), [0] * (m + 1), [0] * (m + 1)
    for i in range(1, n + 1):
        p[0], j0 = i, 0
        minimum, used = [10 ** 30] * (m + 1), [False] * (m + 1)
        while True:
            used[j0], i0 = True, p[j0]
            delta, j1 = 10 ** 30, 0
            for j in range(1, m + 1):
                if not used[j]:
                    current = costs[i0 - 1][j - 1] - u[i0] - v[j]
                    if current < minimum[j]:
                        minimum[j], way[j] = current, j0
                    if minimum[j] < delta:
                        delta, j1 = minimum[j], j
            for j in range(m + 1):
                if used[j]:
                    u[p[j]], v[j] = u[p[j]] + delta, v[j] - delta
                else:
                    minimum[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while True:
            j1 = way[j0]
            p[j0], j0 = p[j1], j1
            if j0 == 0:
                break
    result = [None] * n
    for j in range(1, m + 1):
        if p[j]:
            result[p[j] - 1] = j - 1
    return result


def best_pair(maximum, mild):
    choices = []
    for high in maximum['top10Evidence']:
        for low in mild['top10Evidence']:
            same_country = high['country_code'] == low['country_code']
            same_year = high['year'] == low['year']
            year_distance = abs(high['year'] - low['year'])
            rank_distance = abs(high['annualChartRank'] - low['annualChartRank'])
            cost = (not same_country) * 10 ** 12 + (not same_year) * 10 ** 9 + year_distance * 10 ** 6 + rank_distance * 1000
            choices.append((cost, high['country_code'], low['country_code'], high['year'], low['year'], high['annualChartRank'], low['annualChartRank'], high, low))
    return min(choices, key=lambda row: row[:7])


def select_common(candidates, events):
    protected = {event['recordingId'] for event in events if event['action'] == 'save'}
    exposure = {event.get('recordingId') for event in events if event['action'] in ['preview', 'reveal']}
    available = [row for row in candidates if row['recordingId'] not in protected]
    maximum = sorted([row for row in available if row['explicitness'] == 3], key=lambda row: row['recordingId'])
    mild = sorted([row for row in available if row['explicitness'] in [0, 1]], key=lambda row: row['recordingId'])
    if len(maximum) != 10 or len(mild) < 10:
        raise ValueError('O conjunto verificado precisa conter dez máximas e pelo menos dez amenas não avaliadas.')
    edges = [[best_pair(high, low) for low in mild] for high in maximum]
    # Prefer genuinely unexposed mild controls before matching country/year/rank.
    costs = [[edge[0] + (low['recordingId'] in exposure) * 10 ** 15 for edge, low in zip(row, mild)] for row in edges]
    matching = minimum_assignment(costs)
    common, pairs = [], []
    for i, j in enumerate(matching):
        high, low = maximum[i], mild[j]
        edge = edges[i][j]
        high_evidence, low_evidence = edge[-2:]
        for candidate, evidence in [(high, high_evidence), (low, low_evidence)]:
            common.append({**candidate, 'market': evidence['country_code'], 'year': evidence['year'], 'annualChartRank': evidence['annualChartRank'], 'streams': evidence['streams'], 'chartDays': evidence['chartDays'], 'peakRank': evidence['peakRank']})
        pairs.append({'maximumRecordingId': high['recordingId'], 'mildRecordingId': low['recordingId'], 'maximumMarket': high_evidence['country_code'], 'mildMarket': low_evidence['country_code'], 'maximumYear': high_evidence['year'], 'mildYear': low_evidence['year'], 'sameCountry': high_evidence['country_code'] == low_evidence['country_code'], 'sameYear': high_evidence['year'] == low_evidence['year'], 'yearDistance': abs(high_evidence['year'] - low_evidence['year']), 'rankDistance': abs(high_evidence['annualChartRank'] - low_evidence['annualChartRank'])})
    return common, pairs


def build_manifest(old, candidates, events, backup_hash):
    common, pairs = select_common(candidates, events)
    protected = {event['recordingId'] for event in events if event['action'] == 'save'}
    old_hash = digest_json(old)
    ranks = {row['market']: row['rank'] for row in old['recordings']}
    queues, counts, protected_counts = {}, {}, {}
    for reviewer in old['reviewers']:
        preserved = [dict(row) for row in old['recordings'] if row['reviewer'] == reviewer and row['recordingId'] in protected]
        protected_counts[str(reviewer)] = len(preserved)
        rows = sorted(common, key=lambda row: hashlib.sha256(f"{VERSION}:{reviewer}:{row['recordingId']}".encode()).hexdigest())
        fresh = [{**row, 'rank': ranks[row['market']], 'reviewer': reviewer, 'batch': 1, 'validationPhase': VERSION} for row in rows]
        queues[reviewer] = preserved + fresh
        counts[str(reviewer)] = len(queues[reviewer])
    common_ids = [row['recordingId'] for row in common]
    historical_exposure = [{'eventId': event['id'], 'reviewer': event['reviewer'], 'recordingId': event['recordingId'], 'action': event['action'], 'at': event['at']} for event in events if event['action'] in ['preview', 'reveal'] and event.get('recordingId') in common_ids]
    validation = {'version': 'shared-top10-extremes-v1', 'recordingIds': common_ids, 'blindUntilClosed': True,
                  'pairs': pairs, 'historicalExposure': historical_exposure,
                  'design': 'Amostra intencional compartilhada para calibração, com pareamento por país/ano e proximidade de ranking. Não estima acurácia ou prevalência populacional.',
                  'independenceRule': 'Uma exposição histórica à IA ou a parecer humano impede tratar a avaliação posterior como cega independente. A exposição é preservada para exclusão da análise principal.',
                  'orderRule': 'Ordem determinística diferente por participante, baseada em SHA-256 de versão/avaliador/ID; não ordenada por intensidade.',
                  'protectedOriginalCounts': protected_counts,
                  'eventsBackupSha256': backup_hash}
    return {**old, 'version': VERSION, 'selection': 'Fase comum de calibração: vinte músicas top 10 anuais, com controles pareados por país/ano e ranking. Pareceres e atribuições já avaliadas permanecem preservados. Amostra intencional; não representa desempenho populacional.', 'initialAssignedCounts': counts,
            'previousSelectionFingerprints': list(dict.fromkeys([*old.get('previousSelectionFingerprints', []), old_hash])),
            'preservedSelectionFingerprints': list(dict.fromkeys([*old.get('preservedSelectionFingerprints', []), old_hash])),
            'preservedReviewerIds': {**old.get('preservedReviewerIds', {}), old_hash: old['reviewers']},
            'validation': validation, 'recordings': [row for queue in queues.values() for row in queue]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--events-backup', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=SITE / 'src/data/research-validation-selection.json')
    args = parser.parse_args()
    old_path = SITE / 'src/data/research-selection.json'
    old_bytes = old_path.read_bytes()
    old = json.loads(old_bytes)
    additions = json.loads((SITE / 'src/data/research-additions.json').read_text(encoding='utf8'))
    db = sqlite3.connect(':memory:')
    try:
        db.executescript(args.events_backup.read_text(encoding='utf8'))
        events = [json.loads(row[0]) for row in db.execute('SELECT payload FROM research_portal_events ORDER BY sequence')]
    finally:
        db.close()
    manifest = build_manifest(old, additions['candidates'], events, hashlib.sha256(args.events_backup.read_bytes()).hexdigest())
    frozen = SITE / 'src/data/research-selection-eight.json'
    if frozen.exists() and frozen.read_bytes() != old_bytes:
        raise ValueError('Snapshot anterior divergente; nenhuma seleção deve ser substituída.')
    output = json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'
    if args.output.exists() and args.output.read_text(encoding='utf8') != output:
        raise FileExistsError('Saída existente divergente: preserve a versão anterior antes de gerar outra fase.')
    if not frozen.exists():
        frozen.write_bytes(old_bytes)
    args.output.write_text(output, encoding='utf8')
    pairs = manifest['validation']['pairs']
    print(json.dumps({'version': VERSION, 'commonRecordings': 20, 'sameCountryPairs': sum(row['sameCountry'] for row in pairs), 'sameYearPairs': sum(row['sameYear'] for row in pairs), 'priorExposureEvents': len(manifest['validation']['historicalExposure']), 'preservedOriginalAssignments': sum(manifest['validation']['protectedOriginalCounts'].values()), 'assignedByReviewer': manifest['initialAssignedCounts'], 'activeManifestUnchanged': old_path.read_bytes() == old_bytes}))


if __name__ == '__main__':
    main()
