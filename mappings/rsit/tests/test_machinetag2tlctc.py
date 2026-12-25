"""Tests for mappings/rsit/upstream/machinetag2tlctc.py. Run from mappings/rsit: python -m unittest discover tests"""
import importlib.util
import json
import pathlib
import unittest

HERE = pathlib.Path(__file__).resolve().parent
UPSTREAM = HERE.parent / "upstream"
spec = importlib.util.spec_from_file_location("machinetag2tlctc", UPSTREAM / "machinetag2tlctc.py")
m2t = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m2t)


def generated():
    return json.loads((UPSTREAM / "machinetag.json").read_text(encoding="utf-8"))


def rows(md):
    return [line for line in md.splitlines() if line.startswith("| ") and not line.startswith("| Classification")]


class RenderTests(unittest.TestCase):
    def test_row_count(self):
        self.assertEqual(len(rows(m2t.render(generated()))), 39)

    def test_tagged_cell(self):
        row = next(r for r in rows(m2t.render(generated())) if "| Infected System |" in r)
        self.assertIn('misp-galaxy:tlctc="Malware - #7"', row)

    def test_angle_brackets_escaped(self):
        row = next(r for r in rows(m2t.render(generated())) if "| Infected System |" in r)
        self.assertIn("&lt;enabler&gt; → #7", row)
        self.assertNotIn("<enabler>", row)
        self.assertIn("<br><br>", m2t.tlctc_cell([{"candidates": ["#1"], "mapping_type": "x", "note": "a"},
                                                    {"candidates": ["#2"], "mapping_type": "x", "note": "b"}]))

    def test_unresolved_head_is_question_mark(self):
        row = next(r for r in rows(m2t.render(generated())) if "| Uncategorised |" in r)
        self.assertIn("| ? (unresolved):", row)

    def test_pipe_escaped(self):
        data = {
            "predicates": [{"value": "p", "expanded": "P"}],
            "values": [{"predicate": "p", "entry": [{"value": "v", "expanded": "V", "description": "d",
                        "tlctc": [{"candidates": ["#2", "#3"], "mapping_type": "conditional",
                                   "note": "server | client", "timestamp": 20261103}]}]}],
        }
        row = rows(m2t.render(data))[0]
        self.assertIn("#2 \\| #3", row)
        self.assertIn("server \\| client", row)
        self.assertEqual(row.count(" | "), 3)  # three unescaped inner separators = four cells


if __name__ == "__main__":
    unittest.main()
