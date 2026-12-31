---
type: "sre"
title: "System Risk Event (System Compromise, the cyber pivot)"
description: "Any risk event at the system altitude: the point at which a system's behaviour, privileges, data, or trust relationships depart from what its owner controls, or a person's decision passes under an attacker's control."
resource: "tlctc:framework:system-risk-event"
tags:
  - "taxonomy"
  - "sre"
  - "bow-tie"
  - "central-event"
---
# System Risk Event (SRE)

Any risk event at the system altitude: the point at which a system's behaviour, privileges, data, or trust relationships depart from what its owner controls, or a person's decision passes under an attacker's control. The SRE is the central event of the Cyber Bow-Tie and the first node of the consequence chain SRE -> DRE -> BRE*. The SRE the framework defines is System Compromise, reached only through cluster steps; every cluster step records one, so a path of n cluster steps records n SREs, each admitting a Data Risk Event, a further cluster step (a chained SRE, against the same system or another), or both. Other events occur at the same altitude that serve no attacker's objective - System Failure is the standing example - and are operational risk with no cluster; the framework names them to place the boundary, not to classify them. Classification applies to steps that succeeded: a cluster assignment asserts the step's SRE, and an attempted or blocked step records no SRE and is not a step of an attack path.

## Types

| Type | Name | Clusters reach it | Definition |
|---|---|---|---|
| `compromise` | System Compromise — Loss of Control | yes | The behaviour, privileges, data, or trust relationships of a system — or of a communication relationship it takes part in — are brought outside what their owner controls, or a person's decision passes under an attacker's control, in service of the attacker's objective. Reached only through cluster steps (the Attack row). This is the pivot of the Cyber Bow-Tie: everything the ten clusters classify converges on it, and the interval in which compromise detection can act before any Data Risk Event, bounded by the causal Δt of that transition, exists only for this type. |

## Other system-altitude events (outside the clusters)

Events at the same altitude as System Compromise that serve no attacker's objective. Operational risk; no cluster; same conditional gate ("only if data is affected") into the data layer, so they share the consequence chain while having no cause-side classification. Named to place the boundary of the ten clusters, not to classify what lies outside it.

| Example | Name | Clusters reach it | Definition |
|---|---|---|---|
| `failure` | System Failure — Loss of Function | no | The system ceases to perform its function and no attacker's objective is served: software or hardware failure, misconfiguration, capacity exhaustion without an attacker, an external event, or an unintended act (Error in Use) that breaks the system. Operational risk; no cluster. It sits at the same altitude as Compromise and passes through the same conditional gate ('only if data is affected') into the data layer, so it shares the consequence chain while having no cause-side classification. |

> v2.5 widening (2026-09-05): earlier v2.5 text defined the SRE as the attacker's loss-of-control event only; System Failure, drawn at the same altitude in the framework's figures without being defined, was named as a second type. v2.5 re-centering (2026-09-10): that gave Failure a co-equal standing the figures never showed and the clusters never reach. The SRE the framework defines is System Compromise alone; System Failure is retained verbatim as the standing example of other system-altitude events, moved from `types` to `other_system_altitude_events`. The definition now also states the per-step rule the prose had already adopted: every cluster step records an SRE. Abuse of Rights produces no SRE at all: the system was obeyed, not compromised, and did not fail; its chain begins at the DRE (R-SCOPE). v2.6 (C12, C13): the Compromise definition is restated around behaviour leaving owner control rather than an actor holding capability, so that a flood (a service's capacity taken out of its owner's control) and passive interception (a communication relationship taken out of it) meet the definition without special pleading; and the success-only scope is stated: an attempted or blocked step records no SRE and is not classified as a path step.

# Schema

- **Consequence chain:** SRE → DRE → BRE* (see [DRE codes](/framework/data-risk-events.md))
- **Cause side:** see [cause-side partition](/framework/cause-side-partition.md)
