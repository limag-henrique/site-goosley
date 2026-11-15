"""Prepare additive, authorized top-10 references without changing the active campaign.

Reads frozen local research exports and a private pg_dump. No network, provider call,
database write, corpus rewrite, or selection rewrite is performed.
"""
from __future__ import annotations

import argparse
import csv
from collections import Counter
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import unicodedata

MARKETS = ['BR', 'DO', 'PA', 'CL', 'ID', 'JP', 'TW']
SITE = Path(__file__).resolve().parents[1]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def unescape_copy(value: str) -> str | None:
    if value == r'\N':
        return None
    escapes = {'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f', 'v': '\v', '\\': '\\'}
    return re.sub(r'\\([0-7]{1,3}|.)', lambda match: chr(int(match[1], 8))
                  if match[1][0] in '01234567' else escapes.get(match[1], match[1]), value)


def read_dump_rows(dump: Path, table: str, ids: set[str], executable: str) -> dict:
    """Stream only explicitly requested rows; never expose COPY text in tool output."""
    process = subprocess.Popen([executable, '--data-only', '--table=' + table, '--file=-', str(dump)],
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf8')
    columns = None
    found = {}
    assert process.stdout is not None
    for line in process.stdout:
        if line.startswith('COPY '):
            columns = line.split('(', 1)[1].split(')', 1)[0].split(', ')
            continue
        if line.startswith('\\.') or not columns:
            columns = None
            continue
        values = line.rstrip('\n').split('\t')
        if len(values) != len(columns):
            raise ValueError('Linha COPY inválida; exportação interrompida.')
        row_id = values[columns.index('id')]
        if row_id in ids:
            found[row_id] = {key: unescape_copy(value) for key, value in zip(columns, values)}
    process.communicate()
    if process.returncode:
        raise RuntimeError('pg_restore não concluiu a leitura do backup privado.')
    return found


def normalize(value: str) -> str:
    return ' '.join(unicodedata.normalize('NFKC', value).casefold().split())


def build_additions(corpus: dict, annotations: dict, selected: dict, documents: dict,
                    tracks: dict, master: dict, ranking: list[dict], protected: set[str],
                    quarantine: set[str], suspended: set[str], lineage: set[tuple], model: dict):
    """Return append-only references plus candidates, excluding reviewed or invalid IDs."""
    existing = {row['id']: row for row in corpus['recordings']}
    dimensions = [row['code'] for row in corpus['dimensions']]
    evidence = {}
    for row in ranking:
        if not 1 <= row['annualChartRank'] <= 10:
            raise ValueError('Ranking deve ser top 10 antes da interseção com o corpus.')
        evidence.setdefault(row['native_id'], []).append(row)
    additions, candidates, links = [], [], []
    exclusions = Counter()
    for recording_id in sorted(evidence):
        if recording_id in protected:
            exclusions['already-reviewed'] += 1
            continue
        annotation = annotations.get(recording_id)
        if not annotation:
            exclusions['no-historical-classification'] += 1
            continue
        document = documents.get(annotation['document_id'])
        if not document:
            exclusions['missing-document'] += 1
            continue
        if annotation['document_id'] in quarantine or document['source'] in suspended:
            exclusions['identity-quarantine-or-source-suspension'] += 1
            continue
        text = document.get('text')
        if document['rights_status'] != 'RESEARCH_AUTHORIZED' or not text:
            exclusions['unauthorized-or-empty-text'] += 1
            continue
        digest = hashlib.sha256(text.encode('utf8')).hexdigest()
        if digest != annotation['lyrics_hash'] or document['content_sha256'] != digest:
            exclusions['lyrics-hash-mismatch'] += 1
            continue
        if document['canonical_track_id'] != annotation['lyric_track_id']:
            exclusions['document-track-mismatch'] += 1
            continue
        native = master.get(recording_id)
        source_track = tracks.get(annotation['lyric_track_id'])
        if not native or not source_track or normalize(native['title']) != normalize(source_track['title']):
            exclusions['native-title-mismatch'] += 1
            continue
        link = (annotation['document_id'], recording_id, annotation['lyrics_hash'], int(annotation['source_row_number']))
        if link not in lineage:
            exclusions['native-document-lineage-mismatch'] += 1
            continue
        frozen = selected.get(annotation['document_id'])
        if not frozen or any(str(frozen[key]) != str(annotation[key])
                             for key in ['snapshot_id', 'lyrics_hash', 'lyric_track_id', *dimensions]):
            exclusions['historical-snapshot-mismatch'] += 1
            continue
        try:
            scores = {code: int(annotation[code]) for code in dimensions}
        except (KeyError, TypeError, ValueError):
            exclusions['incomplete-scores'] += 1
            continue
        if any(value not in [0, 1, 2, 3] for value in scores.values()):
            exclusions['invalid-score'] += 1
            continue
        if scores['explicitness'] not in [0, 1, 3]:
            exclusions['not-maximum-or-mild'] += 1
            continue
        observations = sorted(evidence[recording_id], key=lambda row: (row['annualChartRank'], -row['streams'], row['year'], row['country_code']))
        best = observations[0]
        markets = sorted({row['country_code'] for row in observations})
        years = sorted({row['year'] for row in observations})
        recording = {
            'id': recording_id, 'title': native['title'], 'artist': native['artist_names'],
            'documentId': annotation['document_id'], 'lyricsHash': digest,
            'market': best['country_code'], 'markets': markets, 'years': years,
            'genre': None, 'language': document.get('language_code'), 'lyrics': None,
            'ai': scores, 'provenance': {
                'source': document['source'], 'source_version': document['source_version'],
                'rights_status': document['rights_status'], 'retrieved_at': document['retrieved_at'],
                'snapshot_id': annotation['snapshot_id'], 'model_id': model['model'],
                'prompt_version': model['prompt'], 'taxonomy_version': model['taxonomy'],
                'provider_model_version': None, 'classified_at': None, 'execution_mode': None,
                'thinking_level': None, 'source_sha256': None,
                'reference_export': 'research/article/analysis-final/native-id-annotations.csv',
                'reference_manifest': 'research/article/analysis-final/manifest.json',
            }, 'lyricAvailable': True,
        }
        if recording_id in existing:
            old = existing[recording_id]
            if any(old[key] != recording[key] for key in ['documentId', 'lyricsHash', 'title', 'ai']) or normalize(old['artist']) != normalize(recording['artist']):
                raise ValueError('Referência existente diverge; nenhum dado deve ser substituído: ' + recording_id)
        else:
            additions.append(recording)
        candidate = {
            'recordingId': recording_id, 'title': native['title'], 'artist': native['artist_names'],
            'market': best['country_code'], 'year': best['year'],
            'annualChartRank': best['annualChartRank'], 'streams': best['streams'],
            'chartDays': best['chartDays'], 'peakRank': best['peakRank'],
            'explicitness': scores['explicitness'],
            'requestedProfile': 'maximum-explicitness' if scores['explicitness'] == 3 else 'mild-explicitness',
            'allZero': all(value == 0 for value in scores.values()),
            'centralDimensions': sum(value == 3 for value in scores.values()),
            'maxIntensity': max(scores.values()), 'supplement': False,
            'top10Evidence': [{key: row[key] for key in ['country_code', 'year', 'annualChartRank', 'streams', 'chartDays', 'peakRank']} for row in observations],
        }
        candidates.append(candidate)
        links.append({'recordingId': recording_id, 'title': native['title'], 'artist': native['artist_names'],
                      'documentId': annotation['document_id'], 'lyricsHash': digest, 'snapshotId': annotation['snapshot_id'],
                      'source': document['source'], 'explicitness': scores['explicitness'],
                      'nativeTitleMatchesDocumentTrack': True, 'nativeDocumentLineageMatches': True,
                      'allHistoricalScoresMatch': True, 'authorizedTextHashMatches': True})
    candidates.sort(key=lambda row: (row['annualChartRank'], -row['streams'], row['year'], row['recordingId']))
    return additions, candidates, {'exclusions': dict(exclusions), 'links': links}


def protected_ids(backup: Path) -> set[str]:
    # Restore only to an ephemeral in-memory SQLite database, never to the source.
    connection = sqlite3.connect(':memory:')
    try:
        connection.executescript(backup.read_text(encoding='utf8'))
        return {json.loads(row[0])['recordingId'] for row in connection.execute(
            "SELECT payload FROM research_portal_events WHERE json_extract(payload,'$.action')='save'")}
    finally:
        connection.close()


def main():
    import polars as pl

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--research-root', type=Path, required=True)
    parser.add_argument('--dump', type=Path, required=True)
    parser.add_argument('--events-backup', type=Path, required=True)
    parser.add_argument('--pg-restore', default='pg_restore')
    parser.add_argument('--output', type=Path, default=SITE / 'src/data/research-additions.json')
    parser.add_argument('--lyrics-sql', type=Path, default=SITE / '.wrangler/research-top10-additions.sql')
    parser.add_argument('--report', type=Path, default=SITE / 'docs/research-top10-links.json')
    args = parser.parse_args()
    for destination in [args.output, args.lyrics_sql, args.report]:
        if destination.exists():
            raise FileExistsError('Saída existente deve ser preservada: ' + str(destination))
    root = args.research_root
    article = root / 'research/article/analysis-final'
    corpus_path = SITE / 'src/data/research-portal.json'
    corpus = json.loads(corpus_path.read_text(encoding='utf8'))
    protected = protected_ids(args.events_backup)
    source = root / 'data/normalized/mgd_observations.parquet'
    raw = pl.scan_parquet(source).filter(pl.col('country_code').is_in(MARKETS) & (pl.col('chart_name') == 'Top 200') & pl.col('period_start').is_between(date(2017, 1, 1), date(2022, 3, 13))).select('country_code', 'period_start', 'native_id', 'rank', 'metric_value', 'metric_type').collect()
    if raw.filter((pl.col('metric_type') != 'STREAMS') | pl.col('metric_value').is_null() | (pl.col('metric_value') < 0)).height:
        raise ValueError('Observações de streams inválidas.')
    daily = raw.unique()
    if daily.group_by('country_code', 'period_start', 'native_id').len().filter(pl.col('len') > 1).height:
        raise ValueError('Observações conflitantes por música/dia.')
    daily = daily.with_columns(pl.col('period_start').dt.year().alias('year'))
    annual = daily.group_by('country_code', 'year', 'native_id').agg(pl.col('metric_value').sum().alias('streams'), pl.col('period_start').n_unique().alias('chartDays'), pl.col('rank').min().alias('peakRank'))
    annual = annual.sort(['country_code', 'year', 'streams', 'native_id'], descending=[False, False, True, False]).with_columns(pl.col('streams').rank('ordinal', descending=True).over('country_code', 'year').alias('annualChartRank'))
    ranking = annual.filter(pl.col('annualChartRank') <= 10).to_dicts()
    ids = {row['native_id'] for row in ranking}
    annotations = {row['chart_track_id']: row for row in csv.DictReader((article / 'native-id-annotations.csv').open(encoding='utf8')) if row['chart_track_id'] in ids}
    document_ids = {row['document_id'] for row in annotations.values()}
    documents = read_dump_rows(args.dump, 'lyric_documents', document_ids, args.pg_restore)
    tracks = read_dump_rows(args.dump, 'canonical_tracks', {row['lyric_track_id'] for row in annotations.values()}, args.pg_restore)
    master_path = root / 'data/derived/track_master.parquet'
    master = {row['canonical_track_id']: row for row in pl.scan_parquet(master_path).filter(pl.col('canonical_track_id').is_in(ids)).collect().to_dicts()}
    selected_path = article / 'selected-classifications.parquet'
    selected = {row['document_id']: row for row in pl.scan_parquet(selected_path).filter(pl.col('document_id').is_in(document_ids)).collect().to_dicts()}
    lineage_path = root / 'data/derived/research_quality/country-all-history-20261011-022524/recovered-original-id-lineage.parquet'
    lineage = {(row['document_id'], row['chart_track_id'], row['lyrics_hash'], row['source_row_number']) for row in pl.scan_parquet(lineage_path).filter(pl.col('chart_track_id').is_in(ids)).collect().to_dicts()}
    quarantine_path = root / 'config/lyrics_identity_quarantine.json'
    quarantine = json.loads(quarantine_path.read_text(encoding='utf8'))
    excluded = {row['lyric_document_id'] for row in quarantine['entries']}
    suspended = {row['source'] for row in quarantine['suspended_sources'] if row['status'].startswith('suspended')}
    manifest = json.loads((article / 'manifest.json').read_text(encoding='utf8'))
    additions, candidates, checks = build_additions(corpus, annotations, selected, documents, tracks, master, ranking, protected, excluded, suspended, lineage, manifest['model'])
    counts = Counter(row['explicitness'] for row in candidates)
    if counts[3] < 10 or counts[0] + counts[1] < 10:
        raise ValueError('Fontes verificadas insuficientes para dez máximas e dez amenas; nenhuma seleção foi alterada.')
    base_snapshot = json.loads((SITE / 'src/data/research-snapshot.json').read_text(encoding='utf8'))
    sources = [{'path': str(path.relative_to(root)).replace('\\', '/'), 'sha256': sha256(path)} for path in [source, article / 'native-id-annotations.csv', selected_path, article / 'manifest.json', master_path, lineage_path, quarantine_path, args.dump]]
    payload = {
        'version': 'research-top10-additions-v1',
        'baseCorpusSha256': sha256(corpus_path),
        'historicalCampaignFingerprint': base_snapshot['campaignFingerprint'],
        'selectionRule': {'period': {'from': '2017-01-01', 'through': '2022-03-13', 'partialYear': 2022}, 'ranking': 'annualChartRank <= 10, streams observados por país/ano antes da interseção', 'dimension': 'explicitness', 'maximum': 3, 'mild': [0, 1], 'maximumPerReviewer': 10, 'mildPerReviewer': 10, 'requiresSharedMaximumRecordings': True},
        'protectedRecordingIds': sorted(protected),
        'eventsBackupSha256': sha256(args.events_backup),
        'sources': sources, 'recordings': additions, 'candidates': candidates,
    }
    report = {'version': payload['version'], 'newRecordings': len(additions), 'candidates': len(candidates), 'maximum': counts[3], 'mild': counts[0] + counts[1], 'top10Positions': len(ranking), 'top10UniqueRecordings': len(ids), 'protectedRecordingIds': sorted(protected), 'sources': sources, **checks, 'limits': ['Verificação automatizada da cadeia ID nativo → documento → snapshot e hash UTF-8; não substitui adjudicação semântica humana da transcrição.', 'Ano 2022 parcial até 13/03; streams observados no Top 200 regional, não consumo total de todas as plataformas.', 'Fontes suspensas e documentos em quarentena excluídos das adições; corpus histórico não alterado.', 'Não houve chamadas de IA, escrita em banco, troca de seleção ativa ou atualização de dados existentes.']}
    sql = ['-- Adições autorizadas verificadas; somente INSERT idempotente, sem UPDATE/DELETE.']
    emitted = set()
    for recording in additions:
        pair = (recording['documentId'], recording['lyricsHash'])
        if pair in emitted:
            continue
        emitted.add(pair)
        text_hex = documents[recording['documentId']]['text'].encode('utf8').hex()
        document_id, digest = pair
        sql.append(f"INSERT INTO research_portal_lyrics (document_id, lyrics_hash, text, rights_status) VALUES ('{document_id}', '{digest}', CAST(X'{text_hex}' AS TEXT), 'RESEARCH_AUTHORIZED') ON CONFLICT(document_id, lyrics_hash) DO NOTHING;")
    for path in [args.output, args.lyrics_sql, args.report]:
        path.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    args.lyrics_sql.write_text('\n'.join(sql) + '\n', encoding='utf8')
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps({'newRecordings': len(additions), 'verifiedCandidates': len(candidates), 'maximum': counts[3], 'mild': counts[0] + counts[1], 'privateLyricsStatements': len(emitted), 'protectedRecordings': len(protected), 'exclusions': checks['exclusions']}))


if __name__ == '__main__':
    main()
