import hashlib
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('research_top10', Path(__file__).resolve().parents[1] / 'scripts/prepare-research-top10.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class AdditionsContract(unittest.TestCase):
    def fixture(self):
        text = 'Letra autorizada com acento e\nquebra de linha.'
        digest = hashlib.sha256(text.encode()).hexdigest()
        annotation = {'document_id': 'doc', 'lyrics_hash': digest, 'lyric_track_id': 'source-track', 'snapshot_id': 'snapshot', 'source_row_number': '1', 'explicitness': '3'}
        return dict(corpus={'recordings': [], 'dimensions': [{'code': 'explicitness'}]}, annotations={'native': annotation}, selected={'doc': annotation}, documents={'doc': {'text': text, 'rights_status': 'RESEARCH_AUTHORIZED', 'source': 'GENIUS', 'source_version': 'version', 'content_sha256': digest, 'canonical_track_id': 'source-track', 'retrieved_at': '2026-10-01'}}, tracks={'source-track': {'title': 'Música'}}, master={'native': {'title': 'Música', 'artist_names': 'Artista'}}, ranking=[{'native_id': 'native', 'annualChartRank': 1, 'streams': 100, 'year': 2021, 'country_code': 'BR', 'chartDays': 10, 'peakRank': 1}], protected=set(), quarantine=set(), suspended=set(), lineage={('doc', 'native', digest, 1)}, model={'model': 'historical-model', 'prompt': 'frozen-prompt', 'taxonomy': 'frozen-taxonomy'})

    def test_new_reference_preserves_native_identity_hash_scores_and_never_embeds_lyrics(self):
        fixture = self.fixture()
        additions, candidates, report = module.build_additions(**fixture)
        self.assertEqual(additions[0]['id'], 'native')
        self.assertEqual(additions[0]['title'], 'Música')
        self.assertEqual(additions[0]['lyricsHash'], fixture['annotations']['native']['lyrics_hash'])
        self.assertIsNone(additions[0]['lyrics'])
        self.assertEqual(candidates[0]['explicitness'], 3)
        self.assertEqual(report['exclusions'], {})

    def test_any_existing_assessment_protects_the_recording_globally(self):
        fixture = self.fixture()
        fixture['protected'] = {'native'}
        additions, candidates, report = module.build_additions(**fixture)
        self.assertEqual((additions, candidates), ([], []))
        self.assertEqual(report['exclusions'], {'already-reviewed': 1})

    def test_hash_mismatch_suspended_source_and_wrong_title_are_never_imported(self):
        for defect in ['hash', 'source', 'title']:
            with self.subTest(defect=defect):
                fixture = self.fixture()
                if defect == 'hash':
                    fixture['documents']['doc']['text'] = 'Outra letra'
                if defect == 'source':
                    fixture['suspended'] = {'GENIUS'}
                if defect == 'title':
                    fixture['tracks']['source-track']['title'] = 'Outra música'
                additions, candidates, report = module.build_additions(**fixture)
                self.assertEqual((additions, candidates), ([], []))
                self.assertEqual(sum(report['exclusions'].values()), 1)

    def test_ranking_outside_top_ten_is_rejected(self):
        fixture = self.fixture()
        fixture['ranking'][0]['annualChartRank'] = 11
        with self.assertRaisesRegex(ValueError, 'top 10'):
            module.build_additions(**fixture)

    def test_copy_decoding_preserves_utf8_and_literal_backslashes(self):
        self.assertEqual(module.unescape_copy(r'ação\nlinha\tcoluna\\fim'), 'ação\nlinha\tcoluna\\fim')
        self.assertIsNone(module.unescape_copy(r'\N'))


if __name__ == '__main__':
    unittest.main()
