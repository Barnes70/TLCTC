---
type: "term"
title: "Tie-Breaker Rules"
description: "Precedence rules applied when a step appears to fit multiple clusters."
resource: "tlctc:term:tie-breaker-rules"
tags:
  - "glossary"
---
# Tie-Breaker Rules

Precedence rules applied when a step appears to fit multiple clusters. Since v2.6 the governing precedence is R-SPECIFIC (core §6.1): where one weakness fits both a specific generic vulnerability and a residual one (`#1`, or `#2`/`#3`), the specific wins — capacity → `#6`, channel control → `#5`, physical property → `#8`, and since v2.8 peer authenticity → `#4`. The handbook's older checklist remains as guidance, applied in order: (1) classify by initial generic vulnerability, (2) implementation flaw vs legitimate function misuse, (3) credential use always wins for the use step, (4) MitM starts at controlled position, (5) flooding is about capacity, (6) FEC execution must be explicit, (7) human/physical/third-party are not shortcuts, (8) document non-obvious decisions.

**Reference:** Handbook §4.2.6 (Tie-Breaker / Precedence Rules); Core paper §6
