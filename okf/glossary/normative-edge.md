---
type: "term"
title: "Normative Edge"
description: "An edge on the consequence chain along which an occurrent meets the condition of a norm — a statute, regulation, contract or policy — so that a duty arises, or stands as its violation, and so becomes a Business Risk Event: a notification duty arising, a reporting deadline missed."
resource: "tlctc:term:normative-edge"
tags:
  - "glossary"
---
# Normative Edge

An edge on the consequence chain along which an occurrent meets the condition of a norm — a statute, regulation, contract or policy — so that a duty arises, or stands as its violation, and so becomes a Business Risk Event: a notification duty arising, a reporting deadline missed. Nothing propagates along it and no Δt is defined: a statutory deadline (e.g. 72 hours from awareness under GDPR Art. 33) bounds a separate causal response process, not the edge. Distinguished from a causal edge, which carries a Δt and can be interrupted. Since v2.8 (change C2) a normative edge may start at any event that meets the norm's condition — a System Risk Event, a Data Risk Event or a preceding Business Risk Event: a NIS2 reporting duty arises at the System Risk Event once the incident is significant, whether or not data moved, and a GDPR notification duty at the Data Risk Event. The duties branch off the chain; the spine runs SRE → DRE → BRE.

**Reference:** Core paper §3.4, Appendix A (C2); dictionary `consequence_chain`

See also: Business Risk Event (BRE), Event Chain, Attack Velocity (Δt)
