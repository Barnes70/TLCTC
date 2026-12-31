import json
import unittest
import uuid
from pathlib import Path

from cli.convert import CONVERTER_NS, Options, build_info, convert, dumps, extract_urls
from cli.layer3 import Layer3Error, classified_clusters, entry_cluster, flat_steps, load_layer3
from cli.resources import Resources
from cli.validate import validate_event

ROOT = Path(__file__).resolve().parents[3]
EXAMPLES = ROOT / "json-schemas" / "layer-3" / "examples"
ATTACK_PATHS = ROOT / "attack-paths"
EVERY_FILE = sorted(ATTACK_PATHS.glob("*.json")) + sorted(EXAMPLES.glob("*.json"))
REPLICATED = [p for p in EVERY_FILE if '"mode": "replicated"' in p.read_text(encoding="utf-8")]
ALL_FILES = EVERY_FILE
RES = Resources.load()


FIXED = 1798588800   # 2026-12-30T00:00:00Z, also the timestamp of the checked-in example


def conv(path, **kw):
    kw.setdefault("timestamp", FIXED)
    return convert(load_layer3(path), Options(**kw), RES, source_bytes=path.read_bytes())


def objects_by_step(event):
    out = {}
    for o in event["Event"]["Object"]:
        if o["name"] == "tlctc-attack-step":
            out[attr(o, "step-id")] = o
    return out


def attr(obj, relation):
    vals = [a["value"] for a in obj["Attribute"] if a["object_relation"] == relation]
    return vals[0] if len(vals) == 1 else (vals or None)


def attrs(obj, relation):
    return [a for a in obj["Attribute"] if a["object_relation"] == relation]


def repl(steps, multiplier, **kw):
    return {"mode": "replicated", "multiplier": multiplier, "steps": steps, "notes": "basis https://example.org/spread", **kw}


def path_of(*seq):
    return {"metadata": {"incident_id": "REPL-1"}, "path_sequence": list(seq)}


class TestReplication(unittest.TestCase):
    A = {"step_id": "a", "cluster": "#1", "delta_t_to_next": "~1m"}
    B = {"step_id": "b", "cluster": "#7", "fec_executed": True, "outcomes": ["Ac"]}
    Z = {"step_id": "z", "cluster": "#4"}

    def edges(self, ev):
        ids = {o["uuid"]: attr(o, "step-id") for o in ev["Event"]["Object"]}
        return [(attr(o, "step-id"), ids[r["referenced_uuid"]], r["comment"]) for o in ev["Event"]["Object"]
                for r in o["ObjectReference"] if r["relationship_type"] == "followed-by"]

    def test_corpus_records_carry_the_group(self):
        self.assertGreaterEqual(len(REPLICATED), 3)
        for p in REPLICATED:
            with self.subTest(file=p.name):
                doc, ev = load_layer3(p), conv(p)
                self.assertEqual(validate_event(ev, RES), [])
                steps = objects_by_step(ev)
                for item in doc["path_sequence"]:
                    if item.get("mode") != "replicated":
                        continue
                    objs = [steps[s["step_id"]] for s in item["steps"]]
                    self.assertEqual({attr(o, "replication-group") for o in objs}, {item["group_id"]})
                    self.assertEqual(attr(objs[0], "replication-notes"), item["notes"])
                    self.assertTrue(all(attr(o, "replication-notes") is None for o in objs[1:]))

    def test_worm(self):
        ev = conv(EXAMPLES / "wannacry-2017.json")
        steps = objects_by_step(ev)
        self.assertEqual(len(steps), 4)
        self.assertEqual(attr(steps["g1-s1-eternalblue-smb"], "replication-multiplier"), "×*[Δt=~minutes]")
        self.assertIsNone(attr(steps["s1-eternalblue-smb"], "replication-group"))
        self.assertIn(")×*[Δt=~minutes]", attr(ev["Event"]["Object"][0], "notation"))
        self.assertEqual(len(self.edges(ev)), 3)      # no edge back to the start: the multiplier says it

    def test_multipliers_and_order(self):
        cases = {"×12": {"kind": "exact", "count": 12}, "×~500": {"kind": "approximate", "count": 500}, "×?": {"kind": "unknown"},
                 "×*[Δt=~12h][gen=~5]": {"kind": "recursive", "generation_delta_t": "~12h", "generations": "~5"}}
        for text, m in cases.items():
            with self.subTest(text=text):
                ev = convert(path_of(repl([self.A, self.B], m, delta_t_to_next="~1d"), self.Z), Options(timestamp=FIXED), RES)
                self.assertEqual(validate_event(ev, RES), [])
                self.assertEqual(attr(ev["Event"]["Object"][0], "notation"),
                                 f"(#1 →[Δt=~1m] #7 + [DRE: Ac]){text} →[Δt=~1d] #4")
                self.assertEqual(self.edges(ev), [("a", "b", "Δt=~1m"), ("b", "z", "Δt=~1d")])
                self.assertEqual(attr(objects_by_step(ev)["a"], "replication-group"), "replication-1")
                self.assertEqual(attr(ev["Event"]["Object"][0], "entry-cluster"), "#1")
                self.assertEqual(attr(ev["Event"]["Object"][0], "reference"), "https://example.org/spread")

    def test_parallel_steps_inside(self):
        par = {"mode": "parallel", "steps": [{"step_id": "a", "cluster": "#1"}, {"step_id": "b", "cluster": "#7", "fec_executed": True}]}
        ev = convert(path_of(repl([par], {"kind": "unknown"}), self.Z), Options(timestamp=FIXED), RES)
        self.assertEqual(attr(ev["Event"]["Object"][0], "notation"), "(#1 + #7)×? → #4")
        self.assertEqual(self.edges(ev), [("a", "z", ""), ("b", "z", "")])
        self.assertEqual([bool(attr(o, "replication-notes")) for o in objects_by_step(ev).values()], [True, False, False])

    def test_invalid_groups_are_rejected(self):
        unknown = {"kind": "unknown"}
        gap = {"step_id": "g", "status": "unresolved", "unresolved_type": "gap", "notes": "n"}
        bad = {
            "valid multiplier": [repl([self.A], {"kind": "many"})],
            "count of 2": [repl([self.A], {"kind": "exact", "count": 1})],
            "must not carry a count": [repl([self.A], {"kind": "unknown", "count": 3})],
            "only a recursive": [repl([self.A], {"kind": "unknown", "generations": "~5"})],
            "without notes": [repl([self.A], unknown, notes=" ")],
            "at least 1 step": [repl([], unknown)],
            "nested replication": [repl([repl([self.A], unknown)], unknown)],
            "unresolved step in": [repl([gap], unknown)],
            "duplicate replication": [repl([self.A], unknown, group_id="g1"), repl([self.B], unknown, group_id="g1")],
            "duplicate step_id": [repl([self.A], unknown), self.A],
        }
        for message, seq in bad.items():
            with self.subTest(message=message):
                with self.assertRaisesRegex(Layer3Error, message):
                    convert(path_of(*seq), Options(timestamp=FIXED), RES)


class TestCorpus(unittest.TestCase):
    def test_corpus_present(self):
        self.assertGreaterEqual(len(ALL_FILES), 60)

    def test_every_file_converts_and_validates(self):
        for p in ALL_FILES:
            with self.subTest(file=p.name):
                ev = conv(p)
                self.assertEqual(validate_event(ev, RES), [])

    def test_bridge_of_9_is_a_private_tag_only(self):
        for name, tag, label in (("ubiquiti-bec-2015.json", "9.2-fraud-extortion", "#9.2 "), ("chaos-muddywater-falseflag-2026.json", "9.1-cyber", "#9.1 ")):
            p = ATTACK_PATHS / name
            plain, private = conv(p)["Event"], conv(p, taxonomy_tags=True)["Event"]
            self.assertNotIn("bridge", str(plain["Tag"]))
            self.assertIn(f'tlctc:bridge="{tag}"', [t["name"] for t in private["Tag"]])
            notation = next(a["value"] for a in plain["Object"][0]["Attribute"] if a["object_relation"] == "notation")
            self.assertTrue(notation.startswith(label), notation)

    def test_tags_match_sequence(self):
        for p in ALL_FILES:
            with self.subTest(file=p.name):
                doc = load_layer3(p)
                ev = conv(p)
                names = {t["name"] for t in ev["Event"]["Tag"]}
                clusters = classified_clusters(doc["path_sequence"])
                galaxy = {RES.galaxy.tag(c)["name"] for c in clusters}
                self.assertEqual(names, galaxy)
                expected = galaxy | {RES.taxonomy.tag("cluster", c)["name"] for c in clusters}
                ec = entry_cluster(doc["path_sequence"])
                if ec:
                    expected.add(RES.taxonomy.tag("entry-cluster", ec)["name"])
                expected |= {t["name"] for s in flat_steps(doc["path_sequence"]) if "cluster" in s
                             for t in [RES.taxonomy.bridge_tag(s["cluster"])] if t}
                both = conv(p, taxonomy_tags=True)
                self.assertEqual({t["name"] for t in both["Event"]["Tag"]}, expected)
                self.assertEqual(validate_event(both, RES), [])

    def test_info_length_and_determinism(self):
        for p in ALL_FILES:
            with self.subTest(file=p.name):
                a, b = conv(p), conv(p)
                self.assertLessEqual(len(a["Event"]["info"]), 256)
                self.assertEqual(dumps(a), dumps(b))


class TestSolarWinds(unittest.TestCase):
    def setUp(self):
        self.path = EXAMPLES / "solarwinds-2020.json"
        self.ev = conv(self.path)["Event"]
        self.pobj = [o for o in self.ev["Object"] if o["name"] == "tlctc-attack-path"][0]

    def test_event_header(self):
        self.assertEqual(self.ev["uuid"], str(uuid.uuid5(CONVERTER_NS, "SOLARWINDS-SUNBURST-2020")))
        self.assertEqual(self.ev["date"], "2026-02-23")
        self.assertEqual(self.ev["timestamp"], str(FIXED))
        self.assertFalse(self.ev["published"])
        self.assertEqual((self.ev["analysis"], self.ev["threat_level_id"], self.ev["distribution"]), ("2", "4", "0"))
        self.assertNotIn("Orgc", self.ev)
        self.assertTrue(self.ev["info"].startswith("TLCTC SOLARWINDS-SUNBURST-2020: #10 ||[update][@Vendor→@Org]|| →[Δt=instant] #7"))

    def test_path_object(self):
        self.assertEqual(self.pobj["template_uuid"], RES.path_template.uuid)
        self.assertEqual(self.pobj["template_version"], "1")
        self.assertEqual(attr(self.pobj, "incident-id"), "SOLARWINDS-SUNBURST-2020")
        self.assertEqual(attr(self.pobj, "entry-cluster"), "#10")
        self.assertEqual(attr(self.pobj, "analyst-confidence"), "high")
        self.assertEqual(attr(self.pobj, "tlctc-version"), "2.9")
        self.assertEqual([a["value"] for a in attrs(self.pobj, "data-risk-event")], ["C"])
        att = attrs(self.pobj, "layer3-json")[0]
        self.assertEqual(att["type"], "attachment")
        self.assertEqual(att["value"], "SOLARWINDS-SUNBURST-2020.json")
        self.assertEqual(att["category"], "External analysis")
        self.assertTrue(att["data"])
        self.assertFalse(attrs(self.pobj, "incident-id")[0]["disable_correlation"])
        self.assertTrue(attrs(self.pobj, "notation")[0]["disable_correlation"])

    def test_includes_and_followed_by(self):
        steps = objects_by_step({"Event": self.ev})
        self.assertEqual(len(steps), 7)
        inc = [r for r in self.pobj["ObjectReference"] if r["relationship_type"] == "includes"]
        self.assertEqual({r["referenced_uuid"] for r in inc}, {o["uuid"] for o in steps.values()})
        s1 = steps["s1-supply-chain"]
        self.assertEqual(len(s1["ObjectReference"]), 1)
        ref = s1["ObjectReference"][0]
        self.assertEqual(ref["relationship_type"], "followed-by")
        self.assertEqual(ref["referenced_uuid"], steps["s2-sunburst-execution"]["uuid"])
        self.assertEqual(ref["object_uuid"], s1["uuid"])
        self.assertEqual(ref["comment"], "Δt=instant")
        self.assertEqual(steps["s2-sunburst-execution"]["ObjectReference"][0]["comment"], "Δt=~weeks")
        self.assertEqual(steps["s7-cloud-abuse"]["ObjectReference"], [])

    def test_step_attributes_and_tag(self):
        steps = objects_by_step({"Event": self.ev})
        s1 = steps["s1-supply-chain"]
        self.assertEqual(attr(s1, "status"), "classified")
        self.assertEqual(attr(s1, "cluster"), "#10")
        self.assertEqual(attrs(s1, "cluster")[0]["Tag"], [RES.galaxy.tag("#10")])
        self.assertEqual(RES.galaxy.tag("#10")["name"], 'misp-galaxy:tlctc="Supply Chain Attack - #10"')
        self.assertEqual((attr(s1, "boundary-context"), attr(s1, "boundary-source"), attr(s1, "boundary-target")), ("update", "@Vendor", "@Org"))
        self.assertEqual(attr(steps["s2-sunburst-execution"], "fec-executed"), "1")
        self.assertIsNone(attr(s1, "fec-executed"))
        self.assertEqual([a["value"] for a in attrs(steps["s2-sunburst-execution"], "data-risk-event")], ["C"])
        self.assertEqual(attrs(steps["s6-credential-forgery"], "data-risk-event"), [])
        self.assertEqual(attr(steps["s4-privilege-gap"], "status"), "unresolved")

    def test_orgc_and_no_attachment(self):
        ev = conv(self.path, orgc="TLCTC Project", attachment=False, distribution=3)["Event"]
        self.assertEqual(ev["Orgc"], {"name": "TLCTC Project"})
        self.assertEqual(ev["distribution"], "3")
        pobj = [o for o in ev["Object"] if o["name"] == "tlctc-attack-path"][0]
        self.assertEqual(attrs(pobj, "layer3-json"), [])
        self.assertEqual(validate_event({"Event": ev}, RES), [])


class TestStructures(unittest.TestCase):
    def test_parallel_group(self):
        ev = conv(ATTACK_PATHS / "agent-btz-usb-2008.json")
        steps = objects_by_step(ev)
        s2 = steps["s2-agent-btz-execution"]["uuid"]
        for member in ("s1a-usb-drop", "s1b-social-lure"):
            refs = steps[member]["ObjectReference"]
            self.assertEqual([(r["referenced_uuid"], r["comment"]) for r in refs], [(s2, "Δt=~10s")])
            self.assertIsNone(attr(steps[member], "delta-t-to-next"))   # the group's Δt, not the member's
        tagged = conv(ATTACK_PATHS / "agent-btz-usb-2008.json", taxonomy_tags=True)
        self.assertNotIn("tlctc:entry-cluster", " ".join(t["name"] for t in tagged["Event"]["Tag"]))
        pobj = [o for o in ev["Event"]["Object"] if o["name"] == "tlctc-attack-path"][0]
        self.assertIsNone(attr(pobj, "entry-cluster"))
        self.assertTrue(attr(pobj, "notation").startswith("(#8 ||[physical]"))

    def test_predecessor_fans_out_into_group(self):
        seq = [{"step_id": "a", "cluster": "#9", "delta_t_to_next": "~1h"},
               {"mode": "parallel", "steps": [{"step_id": "b", "cluster": "#7"}, {"step_id": "c", "cluster": "#1"}], "delta_t_to_next": "~5m"},
               {"step_id": "d", "cluster": "#4"}]
        doc = {"metadata": {"incident_id": "FAN-1", "analyst_confidence": "low", "tlctc_version": "2.5", "created_at": "2026-01-01T00:00:00Z"}, "path_sequence": seq}
        ev = convert(doc, Options(), RES)
        steps = objects_by_step(ev)
        self.assertEqual({r["referenced_uuid"] for r in steps["a"]["ObjectReference"]}, {steps["b"]["uuid"], steps["c"]["uuid"]})
        self.assertEqual([r["comment"] for r in steps["a"]["ObjectReference"]], ["Δt=~1h", "Δt=~1h"])
        for m in ("b", "c"):
            self.assertEqual([(r["referenced_uuid"], r["comment"]) for r in steps[m]["ObjectReference"]], [(steps["d"]["uuid"], "Δt=~5m")])
        self.assertEqual(validate_event(ev, RES), [])

    def test_unresolved_steps(self):
        ev = conv(EXAMPLES / "unresolved-step-example-2026.json")
        steps = objects_by_step(ev)
        u = steps["s3-unknown-activity"]
        self.assertEqual(attr(u, "status"), "unresolved")
        self.assertIsNone(attr(u, "cluster"))
        self.assertEqual(attr(u, "unresolved-type"), "single")
        self.assertEqual([a["value"] for a in attrs(u, "candidates")], ["#2", "#7"])
        self.assertEqual(attrs(u, "data-risk-event"), [])
        self.assertTrue(all("Tag" not in a for a in u["Attribute"]))
        self.assertEqual(attr(steps["s5-lateral-gap"], "unresolved-type"), "gap")
        self.assertEqual(attr(u, "evidence"), "EDR-2026-0410-881")

    def test_unresolved_first_item_has_no_entry_tag(self):
        doc = json.loads((ATTACK_PATHS / "ad-domain-admin-cascade-2025.json").read_text(encoding="utf-8"))
        self.assertEqual(doc["path_sequence"][0]["status"], "unresolved")
        ev = convert(doc, Options(taxonomy_tags=True), RES, source_bytes=b"{}")
        self.assertFalse(any(t["name"].startswith("tlctc:entry-cluster=") for t in ev["Event"]["Tag"]))

    def test_execution_link_survives(self):
        # R-EXEC: code executed at a non-#7 step names the #7 step that records it.
        steps = objects_by_step(conv(ATTACK_PATHS / "openai-hf-huggingface-2026.json"))
        linked = [o for o in steps.values() if attr(o, "fec-recorded-in-step")]
        self.assertTrue(linked)
        for o in linked:
            self.assertEqual(attr(o, "fec-executed"), "1")
            self.assertNotEqual(attr(o, "cluster"), "#7")
            self.assertEqual(attr(steps[attr(o, "fec-recorded-in-step")], "cluster"), "#7")

    def test_gap_count_and_candidates(self):
        seq = [{"step_id": "a", "cluster": "#9"},
               {"step_id": "g", "status": "unresolved", "unresolved_type": "gap", "estimated_count": "2-4",
                "candidates": ["TLCTC-07.02", "#7", "#2"], "notes": "n"}]
        doc = {"metadata": {"incident_id": "GAP-1"}, "path_sequence": seq}
        ev = convert(doc, Options(timestamp=FIXED), RES)
        g = objects_by_step(ev)["g"]
        self.assertEqual(attr(g, "estimated-count"), "2-4")
        self.assertEqual([a["value"] for a in attrs(g, "candidates")], ["#7", "#2"])
        self.assertEqual(validate_event(ev, RES), [])

    def test_contradictory_steps_are_rejected(self):
        bad = {
            "unresolved_type": {"step_id": "a", "status": "unresolved", "notes": "n"},
            "without notes": {"step_id": "a", "status": "unresolved", "unresolved_type": "gap", "notes": " "},
            "cluster or outcomes": {"step_id": "a", "status": "unresolved", "unresolved_type": "single", "notes": "n", "cluster": "#7"},
            "Data Risk Event": {"step_id": "a", "cluster": "#2", "outcomes": ["Im"]},
            "'memory'": {"step_id": "a", "cluster": "#3", "intra_system_boundaries": [{"type": "memory", "from": "x", "to": "y"}]},
            "needs either": {"step_id": "a", "cluster": "#2", "fec_executed": True},
            "not a #7 step": {"step_id": "a", "cluster": "#2", "fec_executed": True, "fec_recorded_in_step_id": "zz"},
        }
        for message, step in bad.items():
            with self.subTest(message), self.assertRaisesRegex(Layer3Error, message):
                convert({"metadata": {"incident_id": "BAD-1"}, "path_sequence": [step]}, Options(), RES)

    def test_no_created_at_uses_the_conversion_date(self):
        doc = {"metadata": {"incident_id": "NODATE-1"}, "path_sequence": [{"step_id": "a", "cluster": "#9"}]}
        ev = convert(doc, Options(timestamp=FIXED), RES)["Event"]
        self.assertEqual((ev["date"], ev["timestamp"]), ("2026-12-30", str(FIXED)))
        self.assertGreater(int(convert(doc, Options(), RES)["Event"]["timestamp"]), 1700000000)

    def test_transit_boundary(self):
        steps = objects_by_step(conv(ATTACK_PATHS / "chalk-debug-phishing-2025.json"))
        s4 = steps["s4-trust-acceptance"]
        self.assertEqual(attr(s4, "boundary-source"), "@Maintainer(Qix)")
        self.assertEqual([a["value"] for a in attrs(s4, "boundary-transit")], ["@npm"])

    def test_intra_system_boundary(self):
        steps = objects_by_step(conv(ATTACK_PATHS / "openai-hf-cloud-escalation-2026.json"))
        self.assertEqual([a["value"] for a in attrs(steps["s6-2-kernel-privilege-escalation"], "intra-system-boundary")],
                         ["privilege:@Container→@Kernel"])


class TestHelpers(unittest.TestCase):
    def test_info_truncation(self):
        long = " → ".join(["#1"] * 200)
        info = build_info("X", long)
        self.assertEqual(len(info), 256)
        self.assertTrue(info.endswith("…"))
        self.assertEqual(build_info("X", "#9 → #7\n+ [DRE: C]"), "TLCTC X: #9 → #7 + [DRE: C]")

    def test_extract_urls(self):
        doc = {"metadata": {"incident_id": "U", "notes": "See https://example.org/report. Also (https://a.b/c)."},
               "path_sequence": [{"step_id": "s", "cluster": "#7", "evidence_refs": ["https://example.org/report", "ticket-1"]}]}
        self.assertEqual(extract_urls(doc), ["https://example.org/report", "https://a.b/c"])

    def test_validator_catches_bad_relation_and_dangling_reference(self):
        ev = conv(EXAMPLES / "solarwinds-2020.json")
        ev["Event"]["Object"][1]["Attribute"][0]["object_relation"] = "bogus"
        ev["Event"]["Object"][1]["ObjectReference"][0]["referenced_uuid"] = "00000000-0000-0000-0000-000000000000"
        errs = validate_event(ev, RES)
        self.assertTrue(any("bogus" in e for e in errs))
        self.assertTrue(any("00000000-0000-0000-0000-000000000000" in e for e in errs))
        self.assertTrue(any("step-id" in e and "required" in e for e in errs))


class TestCheckedInExample(unittest.TestCase):
    EXAMPLE = ROOT / "integrations" / "misp" / "examples" / "solarwinds-2020.misp.json"

    def test_example_matches_fresh_conversion(self):
        fresh = dumps(conv(EXAMPLES / "solarwinds-2020.json"))
        self.assertEqual(self.EXAMPLE.read_text(encoding="utf-8"), fresh,
                         "examples/solarwinds-2020.misp.json is stale — regenerate with: python -m cli convert ../../json-schemas/layer-3/examples/solarwinds-2020.json --timestamp 2026-12-30 -o examples/solarwinds-2020.misp.json")


if __name__ == "__main__":
    unittest.main()
