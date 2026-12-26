"""Synthetic records only. Run python test_review_decisions.py."""
import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path

from review_decisions import EXAMPLE, compare


class DecisionTest(unittest.TestCase):
    def setUp(self):
        self.data = copy.deepcopy(EXAMPLE)
        self.data["source"] = "local"

    def test_example_does_not_claim_savings(self):
        self.assertIsNone(compare(EXAMPLE)["usual_minus_assisted"])

    def test_retry_time_and_cost_included(self):
        report = compare(self.data)
        self.assertEqual(report["usual"]["review_retries"], 1)
        self.assertEqual(report["usual"]["total_ms"], 15000)
        self.assertEqual(report["usual"]["total_micro_usd"], 6)
        self.assertEqual(report["usual_minus_assisted"],
                         {"ms_per_correct": 2500, "micro_usd_per_correct": 0.5})

    def test_losses_preserved(self):
        self.data["clean"]["assisted"]["attempts"] = [[15000, 6]]
        self.assertEqual(compare(self.data)["usual_minus_assisted"],
                         {"ms_per_correct": -2000, "micro_usd_per_correct": -2})

    def test_unknown_is_not_free(self):
        self.data["incident"]["usual"]["attempts"][0][1] = None
        report = compare(self.data)
        self.assertIsNone(report["usual"]["total_micro_usd"])
        self.assertIsNone(report["usual_minus_assisted"]["micro_usd_per_correct"])
        self.assertEqual(report["usual_minus_assisted"]["ms_per_correct"], 2500)

    def test_both_error_directions_and_no_correct_decisions(self):
        self.data["incident"]["assisted"]["decision"] = "accept"
        self.data["clean"]["assisted"]["decision"] = "hold"
        report = compare(self.data)
        self.assertIsNone(report["usual_minus_assisted"])
        self.assertEqual(report["assisted"]["false_accepts"], 1)
        self.assertEqual(report["assisted"]["false_holds"], 1)
        self.assertIsNone(report["assisted"]["ms_per_correct"])
        self.assertIsNone(report["assisted"]["micro_usd_per_correct"])

    def test_unresolved_and_mixed_accuracy(self):
        self.data["incident"]["usual"]["decision"] = "unresolved"
        report = compare(self.data)
        self.assertEqual(report["usual"]["unresolved"], 1)
        self.assertEqual(report["usual"]["false_accepts"], 0)
        self.assertEqual(report["usual"]["ms_per_correct"], 15000)
        self.assertIsNone(report["usual_minus_assisted"])

    def test_reject_incomplete_or_mismatched_inputs(self):
        for key in ("matched", "complete", "baseline_first"):
            with self.assertRaises(ValueError):
                compare(dict(self.data, **{key: False}))
        for attempts in ([], [[10, -1]], [[True, 0]], [[1, False]], [[1.0, 1]], [[0, 0]], [[]]):
            with self.assertRaises(ValueError):
                self.data["clean"]["usual"]["attempts"] = attempts
                compare(self.data)

    def test_bad_input_not_echoed_by_cli(self):
        raw = json.dumps(self.data)
        script = Path(__file__).with_name("review_decisions.py")
        for record in (raw.replace("{", '{"extra": "private",', 1),
                       raw.replace("{", '{"source": "private",', 1), "private", " " * 65537 + raw):
            result = subprocess.run([sys.executable, script], input=record, text=True, capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(result.stdout, "")
            self.assertNotIn("private", result.stderr)


if __name__ == "__main__":
    unittest.main()
