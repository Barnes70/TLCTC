---
type: "term"
title: "KRI (Key Risk Indicator)"
description: "A strategy layer indicator that counts realised risk events per cause."
resource: "tlctc:term:kri-key-risk-indicator"
tags:
  - "glossary"
---
# KRI (Key Risk Indicator)

A strategy-layer indicator that counts realised risk events per cause. In TLCTC a cluster's KRI counts its events and incidents: the effective compromises with impact, together with the near misses (incidents without real impact), judged against thresholds derived from risk appetite. `#9.2` and plain `#9` get figures of their own and do not count towards the cyber KRI *(v2.9)*. A KRI counts events; it does not measure exposure or control state. A figure such as "number of unpatched critical vulnerabilities older than 7 days" is often called a KRI in industry, but in TLCTC it is a KCI, because it states how well a control objective is met; attempts that a preventive control stopped are likewise KCI evidence (core §3.4).

**Reference:** Application paper §10, §11

See also: Near Miss, KCI (Key Control Indicator), Risk Appetite
