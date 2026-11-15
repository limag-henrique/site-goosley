import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('research_validation', Path(__file__).resolve().parents[1] / 'scripts/select-research-validation.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class MatchingContract(unittest.TestCase):
    def test_global_pairing_avoids_the_greedy_assignment_failure(self):
        self.assertEqual(module.minimum_assignment([[1, 2, 10], [1, 100, 100]]), [1, 0])

    def test_country_and_year_match_precedes_small_ranking_distance(self):
        maximum = {'top10Evidence': [{'country_code': 'CL', 'year': 2021, 'annualChartRank': 1}]}
        wrong_country = {'top10Evidence': [{'country_code': 'DO', 'year': 2021, 'annualChartRank': 1}]}
        right_country = {'top10Evidence': [{'country_code': 'CL', 'year': 2021, 'annualChartRank': 10}]}
        self.assertLess(module.best_pair(maximum, right_country)[0], module.best_pair(maximum, wrong_country)[0])


if __name__ == '__main__':
    unittest.main()
