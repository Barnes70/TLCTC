"""Render the TLCTC attack path notation from a Layer 3 path_sequence.

Grammar used (CLAUDE.md / core paper §11):
  step      := label [boundary] {intra} [dre]
  label     := cluster id as written, sub-clusters in short form (#9.1) | '?' (unresolved single) | '…' (unresolved gap)
  boundary  := '||[' context '][' source {'⇒' transit} '→' target ']||'
  intra     := '|[' type '][' from '→' to ']|'
  dre       := '+ [DRE: ' code {', ' code} ']'
  item      := step | parallel | '(' subpath ')' mult | parallel mult
  parallel  := '(' step ' + ' step {' + ' step} ')'
  subpath   := (step | parallel) {connector (step | parallel)}
  mult      := '×' N | '×~' N | '×?' | '×*' ['[Δt=' delta ']'] ['[gen=' generations ']']
  path      := item {connector item}
  connector := ' →[Δt=' delta '] ' | ' → '
The rendering is faithful to the JSON: every step with `outcomes` carries its own DRE tag.
"""
from __future__ import annotations

import re

from cli.layer3 import item_kind

_DRE_RE = re.compile(r"\s*\+\s*\[DRE:[^\]]*\]")


def render_boundary(b: dict) -> str:
    chain = "⇒".join([b["source_sphere"], *b.get("transit_spheres", [])])
    return f"||[{b['context']}][{chain}→{b['target_sphere']}]||"


def render_intra(b: dict) -> str:
    return f"|[{b['type']}][{b['from']}→{b['to']}]|"


def render_step(step: dict) -> str:
    kind = item_kind(step)
    if kind == "unresolved":
        label = "…" if step.get("unresolved_type") == "gap" else "?"
    else:
        # a sub-cluster is shown in its short form: TLCTC-09.10 → #9.1
        label = re.sub(r"^TLCTC-(\d\d)\.([1-9])0$", lambda m: f"#{int(m[1])}.{m[2]}", step["cluster"])
    parts = [label]
    if step.get("topology_boundary"):
        parts.append(render_boundary(step["topology_boundary"]))
    for b in step.get("intra_system_boundaries") or []:
        parts.append(render_intra(b))
    if kind == "step" and step.get("outcomes"):
        parts.append(f"+ [DRE: {', '.join(step['outcomes'])}]")
    return " ".join(parts)


def render_multiplier(m: dict) -> str:
    out = {"exact": f"×{m.get('count')}", "approximate": f"×~{m.get('count')}", "unknown": "×?", "recursive": "×*"}[m["kind"]]
    if m.get("generation_delta_t"):
        out += f"[Δt={m['generation_delta_t']}]"
    if m.get("generations"):
        out += f"[gen={m['generations']}]"
    return out


def leaving_delta(item: dict):
    """Δt from an item to the next; a replication group may carry it on its last step."""
    if item_kind(item) == "replicated" and not item.get("delta_t_to_next"):
        return item["steps"][-1].get("delta_t_to_next")
    return item.get("delta_t_to_next")


def render_item(item: dict) -> str:
    if item_kind(item) == "replicated":
        only_parallel = len(item["steps"]) == 1 and item_kind(item["steps"][0]) == "group"
        body = render_path(item["steps"])
        return (body if only_parallel else f"({body})") + render_multiplier(item["multiplier"])
    if item_kind(item) == "group":
        return "(" + " + ".join(render_step(s) for s in item["steps"]) + ")"
    return render_step(item)


def render_path(sequence: list) -> str:
    out = []
    for i, item in enumerate(sequence):
        out.append(render_item(item))
        if i < len(sequence) - 1:
            dt = leaving_delta(item)
            out.append(f"→[Δt={dt}]" if dt else "→")
    return " ".join(out)


def strip_dre(notation: str) -> str:
    return _DRE_RE.sub("", notation)
