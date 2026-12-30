import json
import unittest
from pathlib import Path

from cli.export import export_layer3, strategic, sub_cluster
from cli.stixflow import read_stix
from cli.stixutil import AF_EXT_ID, TLCTC_EXT_ID, TLCTC_IDENTITY_ID

ROOT = Path(__file__).resolve().parents[3]
SOLARWINDS = ROOT / "json-schemas/layer-3/examples/solarwinds-2020.json"
AGENT_BTZ = ROOT / "attack-paths/agent-btz-usb-2008.json"
AD_CASCADE = ROOT / "attack-paths/ad-domain-admin-cascade-2025.json"
WANNACRY = ROOT / "json-schemas/layer-3/examples/wannacry-2017.json"
SHAI_HULUD = ROOT / "attack-paths/shai-hulud-worm-2025.json"
EXAMPLES = Path(__file__).resolve().parents[1] / "stix/examples"


class HelperTests(unittest.TestCase):
    def test_strategic_and_sub(self):
        self.assertEqual(strategic("#7"), "#7")
        self.assertEqual(strategic("#10"), "#10")
        self.assertEqual(strategic("TLCTC-07.30"), "#7")
        self.assertEqual(strategic("#8.2"), "#8")
        self.assertEqual(sub_cluster("TLCTC-08.20"), "TLCTC-08.20")
        self.assertEqual(sub_cluster("#8.2"), "TLCTC-08.20")
        self.assertIsNone(sub_cluster("#8"))
        with self.assertRaises(ValueError):
            strategic("#11")


class ExportTests(unittest.TestCase):
    def test_solarwinds_round_trip(self):
        b = export_layer3(SOLARWINDS)
        types = [o["type"] for o in b["objects"]]
        self.assertEqual(types.count("attack-flow"), 1)
        self.assertEqual(types.count("attack-action"), 7)
        self.assertEqual(types.count("extension-definition"), 2)
        ids = {o["id"] for o in b["objects"]}
        self.assertIn(TLCTC_EXT_ID, ids)
        self.assertIn(AF_EXT_ID, ids)
        self.assertIn(TLCTC_IDENTITY_ID, ids)
        actions = [o for o in b["objects"] if o["type"] == "attack-action"]
        clusters = [o["extensions"][TLCTC_EXT_ID].get("tlctc_cluster") for o in actions]
        self.assertEqual(clusters, ["#10", "#7", "#7", None, "#1", "#4", "#1"])
        first = actions[0]["extensions"][TLCTC_EXT_ID]
        self.assertEqual(first["tlctc_boundary"]["context"], "update")
        self.assertEqual(first["tlctc_delta_t_to_next"], "instant")
        self.assertTrue(actions[1]["extensions"][TLCTC_EXT_ID]["tlctc_fec_executed"])
        for a in actions:
            self.assertEqual(a["extensions"][AF_EXT_ID]["extension_type"], "new-sdo")
        # chain: each action except the last has exactly one effect_ref pointing at the next
        for a, nxt in zip(actions, actions[1:]):
            self.assertEqual(a["effect_refs"], [nxt["id"]])
        self.assertNotIn("effect_refs", actions[-1])
        flow = next(o for o in b["objects"] if o["type"] == "attack-flow")
        self.assertEqual(flow["start_refs"], [actions[0]["id"]])
        self.assertTrue(flow["extensions"][TLCTC_EXT_ID]["tlctc_notation"].startswith("#10"))
        # deterministic
        self.assertEqual(export_layer3(SOLARWINDS), b)
        # readable by our own STIX reader
        import tempfile
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "x.json"
            p.write_text(json.dumps(b), encoding="utf-8")
            f = read_stix(p)
            self.assertEqual(len(f.actions), 7)
            self.assertEqual(len(f.edges), 6)

    def test_parallel_group_becomes_operator(self):
        b = export_layer3(AGENT_BTZ)
        ops = [o for o in b["objects"] if o["type"] == "attack-operator"]
        self.assertEqual(len(ops), 1)
        self.assertEqual(ops[0]["operator"], "AND")
        members = [o for o in b["objects"] if o["type"] == "attack-action" and o.get("effect_refs") == [ops[0]["id"]]]
        self.assertGreaterEqual(len(members), 2, "every member of the group leads into the AND operator")
        self.assertEqual(len(ops[0]["effect_refs"]), 1, "the operator leads on to exactly the next step")
        flow = next(o for o in b["objects"] if o["type"] == "attack-flow")
        self.assertEqual(set(flow["start_refs"]), {m["id"] for m in members}, "a leading parallel group starts the flow at its members")
        self.assertEqual(ops[0]["extensions"][TLCTC_EXT_ID]["tlctc_group_id"], "g1-usb-plant")

    def test_replication_group_keeps_order_and_multiplier(self):
        # v2.8 (R-REPL-1..8): the subpath is written once, in order, its members chained by
        # effect_refs and tagged with the group; the multiplier sits on the flow. No AND operator.
        b = export_layer3(WANNACRY)
        self.assertEqual([o for o in b["objects"] if o["type"] == "attack-operator"], [])
        actions = [o for o in b["objects"] if o["type"] == "attack-action"]
        ext = [a["extensions"][TLCTC_EXT_ID] for a in actions]
        self.assertEqual([e["tlctc_cluster"] for e in ext], ["#2", "#7", "#2", "#7"])
        for a, nxt in zip(actions, actions[1:]):
            self.assertEqual(a["effect_refs"], [nxt["id"]], "one chain: lead-in → group members in order")
        self.assertNotIn("effect_refs", actions[-1])
        self.assertNotIn("tlctc_replication_group_id", ext[0])
        self.assertEqual([(e["tlctc_replication_group_id"], e["tlctc_replication_position"]) for e in ext[2:]],
                         [("g1-worm-propagation", 1), ("g1-worm-propagation", 2)])
        flow = next(o for o in b["objects"] if o["type"] == "attack-flow")
        groups = flow["extensions"][TLCTC_EXT_ID]["tlctc_replication_groups"]
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["group_id"], "g1-worm-propagation")
        self.assertEqual(groups[0]["multiplier"], {"kind": "recursive", "generation_delta_t": "~minutes"})
        self.assertEqual(groups[0]["step_ids"], ["g1-s1-eternalblue-smb", "g1-s2-payload-execution"])
        self.assertTrue(groups[0]["notes"])
        self.assertEqual(export_layer3(WANNACRY), b, "deterministic")

    def test_recursive_group_in_a_repo_record(self):
        b = export_layer3(SHAI_HULUD)
        actions = [o for o in b["objects"] if o["type"] == "attack-action"]
        members = [a for a in actions if "tlctc_replication_group_id" in a["extensions"][TLCTC_EXT_ID]]
        self.assertEqual([a["extensions"][TLCTC_EXT_ID]["tlctc_replication_position"] for a in members], list(range(1, len(members) + 1)))
        self.assertEqual(members[0]["extensions"][TLCTC_EXT_ID]["tlctc_cluster"], "#10", "the generation starts at the Trust Acceptance Event")
        flow = next(o for o in b["objects"] if o["type"] == "attack-flow")
        g = flow["extensions"][TLCTC_EXT_ID]["tlctc_replication_groups"][0]
        self.assertEqual(g["multiplier"]["kind"], "recursive")
        self.assertEqual(len(g["step_ids"]), len(members))

    def test_replication_group_rules_are_enforced(self):
        from cli.export import Exporter
        doc = json.loads(WANNACRY.read_text(encoding="utf-8"))
        group = doc["path_sequence"][-1]
        nested = json.loads(json.dumps(doc))
        nested["path_sequence"][-1]["steps"].append(json.loads(json.dumps(group)))
        with self.assertRaises(ValueError) as cm:
            Exporter(nested).export()
        self.assertIn("do not nest", str(cm.exception))
        unresolved = json.loads(json.dumps(doc))
        unresolved["path_sequence"][-1]["steps"].append({"step_id": "u1", "status": "unresolved", "unresolved_type": "single", "notes": "x"})
        with self.assertRaises(ValueError) as cm:
            Exporter(unresolved).export()
        self.assertIn("no unresolved step", str(cm.exception))

    def test_unresolved_step(self):
        b = export_layer3(AD_CASCADE)
        unresolved = [o for o in b["objects"] if o["type"] == "attack-action" and o["extensions"][TLCTC_EXT_ID]["tlctc_status"] == "unresolved"]
        self.assertGreaterEqual(len(unresolved), 1)
        ext = unresolved[0]["extensions"][TLCTC_EXT_ID]
        self.assertNotIn("tlctc_cluster", ext)
        self.assertNotIn("tlctc_dre", ext)
        self.assertIn("tlctc_unresolved_type", ext)
        self.assertIn("tlctc_notes", ext)

    def test_examples_on_disk_are_current(self):
        for src, name in ((SOLARWINDS, "solarwinds-2020"), (AGENT_BTZ, "agent-btz-usb-2008"), (AD_CASCADE, "ad-domain-admin-cascade-2025"), (WANNACRY, "wannacry-2017")):
            with open(EXAMPLES / f"{name}.attack-flow.json", encoding="utf-8") as fh:
                self.assertEqual(json.load(fh), export_layer3(src), name)


if __name__ == "__main__":
    unittest.main()
