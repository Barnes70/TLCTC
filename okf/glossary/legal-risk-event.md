---
type: "term"
title: "Legal Risk Event"
description: "A Business Risk Event that is the causal act of an authority or counterparty after a norm stands violated: proceedings opened, a fine imposed, a settlement or judgment."
resource: "tlctc:term:legal-risk-event"
tags:
  - "glossary"
---
# Legal Risk Event

A Business Risk Event that is the causal act of an authority or counterparty after a norm stands violated: proceedings opened, a fine imposed, a settlement or judgment. It is reached by a **causal** edge and carries a Δt, typically from a Compliance Risk Event: `SRE →[Δt] DRE →[Δt] BRE₁`, with a Compliance Risk Event branching off by a normative edge and leading `→[Δt]` to the Legal Risk Event. Not every Compliance Risk Event leads to one: an external party has to enforce, and its act is the trigger. A glossary term, not a dictionary type.

**Reference:** Core paper §3.4; dictionary `consequence_chain` (v2.8)

See also: Business Risk Event (BRE), Compliance Risk Event, Normative Edge
