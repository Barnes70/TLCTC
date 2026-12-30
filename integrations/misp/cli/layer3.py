"""Load and inspect TLCTC Layer 3 attack path documents.

Checks the structure and the rules an exported step depends on; full JSON Schema
validation is done by the repo's ajv-based `npm run validate-attack-paths`. Every error names the file and the
offending item so a batch run can report precisely.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

STRATEGIC_RE = re.compile(r"^#([1-9]|10)$")
OPERATIONAL_RE = re.compile(r"^TLCTC-(0[1-9]|10)\.[0-9]{2}$")


DRE_CODES = ("C", "I", "Ii", "If", "A", "Av", "Ac")
INTRA_TYPES = ("sandbox", "privilege", "process", "hypervisor")   # memory is deferred (R-INTRA-9)


class Layer3Error(Exception):
    """A Layer 3 document is structurally unusable (exit code 2 in the CLI)."""


def to_strategic(cluster) -> str:
    """'#7' → '#7'; operational 'TLCTC-07.02' → '#7'. Anything else is an error."""
    if isinstance(cluster, str):
        if STRATEGIC_RE.match(cluster):
            return cluster
        m = OPERATIONAL_RE.match(cluster)
        if m:
            return f"#{int(m.group(1))}"
    raise Layer3Error(f"not a TLCTC cluster id: {cluster!r}")


def item_kind(item) -> str:
    """'step' | 'group' (parallel) | 'replicated' | 'unresolved' for a path_sequence item or group member."""
    if not isinstance(item, dict):
        raise Layer3Error(f"sequence item is not an object: {item!r}")
    if item.get("mode") == "parallel" and "steps" in item:
        return "group"
    if item.get("mode") == "replicated" and "steps" in item:
        return "replicated"
    if item.get("status") == "unresolved":
        if "step_id" not in item:
            raise Layer3Error("unresolved step without step_id")
        for c in item.get("candidates") or []:
            to_strategic(c)
        return "unresolved"
    if "step_id" in item and "cluster" in item:
        to_strategic(item["cluster"])
        return "step"
    raise Layer3Error(f"unknown sequence item shape (keys: {sorted(item.keys())})")


def _colon(e) -> str:
    """Join a nested position (".steps[1]: …") directly, any other message with a colon."""
    return str(e) if str(e).startswith(".steps[") else f": {e}"


def _check_parallel(item) -> None:
    if not isinstance(item["steps"], list) or len(item["steps"]) < 2:
        raise Layer3Error("parallel group needs at least 2 steps")
    for j, member in enumerate(item["steps"]):
        try:
            if item_kind(member) in ("group", "replicated"):
                raise Layer3Error("nested group")
        except Layer3Error as e:
            raise Layer3Error(f".steps[{j}]{_colon(e)}") from None


def _check_replicated(item) -> None:
    """Replication group (v2.8): multiplier as in the Layer 3 schema, R-REPL-2 and R-REPL-8."""
    m = item.get("multiplier")
    kind = m.get("kind") if isinstance(m, dict) else None
    if kind not in ("exact", "approximate", "unknown", "recursive"):
        raise Layer3Error("replication group without a valid multiplier")
    count = m.get("count")
    if kind in ("exact", "approximate"):
        if not isinstance(count, int) or isinstance(count, bool) or count < 2:
            raise Layer3Error(f"{kind} multiplier needs a count of 2 or more")
    elif count is not None:
        raise Layer3Error(f"{kind} multiplier must not carry a count")
    if kind != "recursive" and ("generation_delta_t" in m or "generations" in m):
        raise Layer3Error("only a recursive multiplier has generations")
    if not str(item.get("notes") or "").strip():
        raise Layer3Error("replication group without notes (R-REPL-8)")
    if not isinstance(item["steps"], list) or not item["steps"]:
        raise Layer3Error("replication group needs at least 1 step")
    for j, member in enumerate(item["steps"]):
        try:
            member_kind = item_kind(member)
            if member_kind == "replicated":
                raise Layer3Error("nested replication group (R-REPL-2)")
            if member_kind == "group":
                _check_parallel(member)
            if any(item_kind(s) == "unresolved" for s in flat_steps([member])):
                raise Layer3Error("unresolved step in a replication group (R-REPL-2)")
        except Layer3Error as e:
            raise Layer3Error(f".steps[{j}]{_colon(e)}") from None


def _check_step(step, clusters: dict) -> None:
    """Rules whose violation would export a wrong or contradictory step. `clusters`: step_id → cluster or None."""
    if item_kind(step) == "unresolved":
        if step.get("unresolved_type") not in ("single", "gap"):
            raise Layer3Error("unresolved_type must be single or gap")
        if not str(step.get("notes") or "").strip():
            raise Layer3Error("unresolved step without notes (R-UNRES-8)")
        if "cluster" in step or "outcomes" in step:
            raise Layer3Error("unresolved step carries a cluster or outcomes (R-UNRES-2/5)")
    for code in step.get("outcomes") or []:
        if code not in DRE_CODES:
            raise Layer3Error(f"unknown Data Risk Event {code!r}")
    for b in step.get("intra_system_boundaries") or []:
        if b.get("type") not in INTRA_TYPES:
            raise Layer3Error(f"intra-system boundary type {b.get('type')!r} is not allowed")
    target = step.get("fec_recorded_in_step_id")
    if target and clusters.get(target) != "#7":
        raise Layer3Error(f"fec_recorded_in_step_id {target!r} is not a #7 step of this path (R-EXEC)")
    if step.get("fec_executed") and (clusters[step["step_id"]] == "#7") == bool(target):
        raise Layer3Error("fec_executed needs either a #7 step or fec_recorded_in_step_id (R-EXEC)")


def check_document(doc, name: str) -> None:
    """Raise Layer3Error naming `name` and the offending item if `doc` is unusable."""
    if not isinstance(doc, dict):
        raise Layer3Error(f"{name}: top level is not an object")
    meta = doc.get("metadata")
    if not isinstance(meta, dict) or not isinstance(meta.get("incident_id"), str) or not meta["incident_id"]:
        raise Layer3Error(f"{name}: metadata.incident_id is missing")
    seq = doc.get("path_sequence")
    if not isinstance(seq, list) or not seq:
        raise Layer3Error(f"{name}: path_sequence is missing or empty")
    group_ids = set()
    for i, item in enumerate(seq):
        try:
            kind = item_kind(item)
            if kind == "group":
                _check_parallel(item)
            elif kind == "replicated":
                _check_replicated(item)
                if item.get("group_id") in group_ids:
                    raise Layer3Error(f"duplicate replication group_id {item['group_id']!r}")
                if item.get("group_id"):
                    group_ids.add(item["group_id"])
        except Layer3Error as e:
            raise Layer3Error(f"{name}: path_sequence[{i}]{_colon(e)}") from None
    seen = set()
    for step in flat_steps(seq):
        if step["step_id"] in seen:
            raise Layer3Error(f"{name}: duplicate step_id {step['step_id']!r}")
        seen.add(step["step_id"])
    clusters = {s["step_id"]: to_strategic(s["cluster"]) if item_kind(s) == "step" else None for s in flat_steps(seq)}
    for step in flat_steps(seq):
        try:
            _check_step(step, clusters)
        except Layer3Error as e:
            raise Layer3Error(f"{name}: step {step['step_id']!r}: {e}") from None


def load_layer3(path: Path) -> dict:
    path = Path(path)
    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise Layer3Error(f"{path}: cannot read JSON — {e}") from None
    check_document(doc, str(path))
    return doc


def flat_steps(sequence) -> list:
    """Every step / unresolved step in order; members of both group kinds expanded in place, once (R-REPL-3)."""
    out = []
    for item in sequence:
        if item_kind(item) in ("group", "replicated"):
            out.extend(flat_steps(item["steps"]))
        else:
            out.append(item)
    return out


def classified_clusters(sequence) -> list:
    """Distinct strategic clusters of classified steps, first-seen order."""
    seen = []
    for step in flat_steps(sequence):
        if item_kind(step) == "step":
            c = to_strategic(step["cluster"])
            if c not in seen:
                seen.append(c)
    return seen


def entry_cluster(sequence):
    """Strategic cluster of the first item, or None when it cannot be stated."""
    first = sequence[0]
    kind = item_kind(first)
    if kind == "step":
        return to_strategic(first["cluster"])
    if kind == "unresolved":
        return None
    if kind == "replicated":
        return entry_cluster(first["steps"])
    clusters = set()
    for member in first["steps"]:
        if item_kind(member) != "step":
            return None
        clusters.add(to_strategic(member["cluster"]))
    return clusters.pop() if len(clusters) == 1 else None
