"""Object templates, the tlctc galaxy and the tlctc taxonomy, read at runtime — nothing hardcoded."""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path

PKG_DIR = Path(__file__).resolve().parent.parent          # integrations/misp
OBJECTS_DIR = PKG_DIR / "objects"
TAXONOMY_PATH = PKG_DIR / "taxonomies" / "tlctc" / "machinetag.json"
GALAXY_PATH = PKG_DIR / "galaxy" / "clusters" / "tlctc.json"


@dataclass(frozen=True)
class Template:
    name: str
    uuid: str
    version: int
    meta_category: str
    description: str
    attributes: dict
    required: list
    required_one_of: list


def load_template(name: str, base: Path | None = None) -> Template:
    p = (base or OBJECTS_DIR) / name / "definition.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    return Template(name=d["name"], uuid=d["uuid"], version=int(d["version"]), meta_category=d["meta-category"],
                    description=d["description"], attributes=d["attributes"], required=list(d.get("required", [])),
                    required_one_of=list(d.get("requiredOneOf", [])))


def load_taxonomy(path: Path | None = None) -> dict:
    return json.loads((path or TAXONOMY_PATH).read_text(encoding="utf-8"))


class Galaxy:
    """Lookup over the merged misp-galaxy cluster file, keyed by strategic cluster id."""

    COLOUR = "#0088cc"   # MISP's own colour for galaxy tags

    def __init__(self, data: dict):
        self.type = data["type"]
        self._values = {v["meta"]["external_id"]: v["value"] for v in data["values"]}

    def tag(self, strategic: str) -> dict:
        return {"name": f'misp-galaxy:{self.type}="{self._values[strategic]}"', "colour": self.COLOUR}


class Taxonomy:
    """Lookup over machinetag.json keyed by strategic cluster id ('#1'..'#10')."""

    def __init__(self, data: dict):
        self.namespace = data["namespace"]
        self._entries = {}   # predicate -> {strategic: entry}
        for block in data["values"]:
            self._entries[block["predicate"]] = {f"#{e['numerical_value']}": e for e in block["entry"]}

    def _entry(self, predicate: str, strategic: str) -> dict:
        return self._entries[predicate][strategic]   # KeyError on unknown predicate/cluster

    def value(self, strategic: str) -> str:
        return self._entry("cluster", strategic)["value"]

    def colour(self, strategic: str) -> str:
        return self._entry("cluster", strategic)["colour"]

    def tag(self, predicate: str, strategic: str) -> dict:
        e = self._entry(predicate, strategic)
        return {"name": f'{self.namespace}:{predicate}="{e["value"]}"', "colour": e["colour"]}

    def bridge_tag(self, cluster: str):
        """Tag for a bridge of #9 ('TLCTC-09.10' → 9.1-cyber), None for every other cluster id."""
        m = re.match(r"^TLCTC-09\.([12])\d$", cluster)
        return self.tag("bridge", f"#{m.group(1)}") if m else None


@dataclass(frozen=True)
class Resources:
    path_template: Template
    step_template: Template
    taxonomy: Taxonomy
    galaxy: Galaxy

    @classmethod
    def load(cls, base: Path | None = None) -> "Resources":
        base = base or PKG_DIR
        return cls(path_template=load_template("tlctc-attack-path", base / "objects"),
                   step_template=load_template("tlctc-attack-step", base / "objects"),
                   taxonomy=Taxonomy(load_taxonomy(base / "taxonomies" / "tlctc" / "machinetag.json")),
                   galaxy=Galaxy(json.loads((base / "galaxy" / "clusters" / "tlctc.json").read_text(encoding="utf-8"))))
