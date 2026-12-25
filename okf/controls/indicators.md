---
type: "indicator-framework"
title: "Indicators: KRI, KCI, KPI, DCS"
description: "Strategic indicator hierarchy (KRI / KCI / KPI / DCS) for measuring the TLCTC × CSF control matrix."
resource: "tlctc:controls:indicators"
tags:
  - "controls"
  - "indicators"
  - "kri"
  - "kci"
  - "kpi"
  - "dcs"
---
# Indicators: KRI, KCI, KPI, DCS

The cluster × function matrix becomes measurable through a small hierarchy of strategic
indicators, each anchored to the organization's risk appetite. Source: application paper §10.

## KRI — Key Risk Indicators
Sit at the risk-event layer; count realised *events and incidents* per cluster, with and without
real impact. Bounded directly by risk appetite. They include [near misses](/glossary/near-miss.md):
incidents without real impact, where the risk event occurred (in most cases with a triggered DRE)
but no business impact followed. Example: accounts taken over by credential use (#4), malware
executions (#7), each split into near misses and incidents with impact. An attempt that a control
stopped records no SRE and is no event: it is KCI evidence, never a near miss.

## KCI — Key Control Indicators
Sit at the control-objectives layer; measure whether each matrix objective is achieved against
a risk-appetite-derived target.
- **Technical KCI** — state/coverage ("what *is* the posture?"): % privileged accounts with
  hardware MFA (#4), % endpoints with application allowlisting (#7), and what the preventive
  controls stopped: blocked credential-stuffing volume (#4), blocked executions (#7).
- **Procedural KCI** — process performance ("how fast/well?"): mean time to patch critical CVEs
  (#1/#2), mean time to revoke compromised tokens (#4).

## KPI — Key Performance Indicators
The procedural KCIs viewed as process-performance measures; KPI is the performance facet of KCI,
not a separate fourth type. The strategic three-way split is: risk exposure (KRI), control state
(technical KCI), control performance (procedural KCI/KPI).

## DCS — Detection Coverage Score
`DCS_d = TTD_P90 / Δt` (detection) and `DCS_c = TTC_P90 / Δt` (containment), where Δt is the
attacker's transition time at the edge being defended. A control's performance is only sufficient
*relative to attacker speed*: below 1.0 the defender completes first, above 1.0 the attacker wins
the transition. Risk appetite sets a DCS target per velocity class (application paper §10.3);
below roughly one minute of Δt (VC-4) the rational target is prevention, not faster detection. See
[/controls/effectiveness-model.md](/controls/effectiveness-model.md).
