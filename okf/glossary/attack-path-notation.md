---
type: "term"
title: "Attack Path Notation"
description: "The standardized format for describing cyber attack sequences using TLCTC clusters."
resource: "tlctc:term:attack-path-notation"
tags:
  - "glossary"
---
# Attack Path Notation

The standardized format for describing cyber attack sequences using TLCTC clusters. Format uses: `→` for sequential steps, `(#X + #Y)` for parallel execution, `→[Δt=value]` for the interval between steps (modifiers inside the value: `Δt=~5m`, `Δt=<10m`), `||[context][@Source→@Target]||` for domain boundaries, `+ [DRE: …]` for Data Risk Events, and *(v2.8)* `(…)×N` for replication groups. Example: `#10 ||[dev][@Vendor→@Org]|| →[Δt=0s] #7 →[Δt=12m] #4 →[Δt=1h] #1`. The formal grammar is `grammar/tlctc-attack-path.abnf` (RFC 5234), mirrored in handbook §11.7.

**Related reading:** [CVE-2020-17103 — patch closed an effect, not a cluster](https://www.tlctc.net/cve-2020-17103.html), [20 annotated attack paths (Ransomware, BEC, OT, ...)](https://www.tlctc.net/tlctc-attack-path-examples.html), [Dual-layer notation — TLCTC-XX.YY enumeration](https://www.tlctc.net/tlctc-enumeration.html), [TLCTC v2.5 monster prompt — CTI & Forensic](https://www.tlctc.net/tlctc-prompt-cti.html)
