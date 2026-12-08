---
type: "term"
title: "Temporal Notation"
description: "The V2.0 extension to standard attack path notation that explicitly annotates time intervals between threat cluster transitions (Δt) using the format →[Δt=value] ; an estimate or bound goes inside the value ( Δt=~5m , Δt=<10m , Δt= 2h )."
resource: "tlctc:term:temporal-notation"
tags:
  - "glossary"
---
# Temporal Notation

The V2.0 extension to standard attack path notation that explicitly annotates time intervals between threat cluster transitions (Δt) using the format `→[Δt=value]`; an estimate or bound goes inside the value (`Δt=~5m`, `Δt=<10m`, `Δt=>2h`). Time units include seconds (s), minutes (m), hours (h), days (d), weeks, months. Examples:

- Basic: `#9 →[Δt=24h] #4 →[Δt=12m] #1`
- With a domain boundary: `#10 ||[dev][@Vendor→@Org]|| →[Δt=0s] #7 →[Δt=2h] #4 →[Δt=15m] #1`
- With parallel execution (genuinely independent steps): `(#6 + #2) →[Δt=5m] #7`
- With a replication group *(v2.8)*: `#2 →[Δt=1m] (#2 → #7)×*[Δt=~12h/gen]`

Enables precise velocity analysis, detection coverage score calculation, and realistic assessment of control effectiveness against time-sensitive attacks.
