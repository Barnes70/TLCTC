---
type: "term"
title: "KCI (Key Control Indicator)"
description: "A metric that measures the effectiveness of controls against their control objectives, verifying that intended actions are taken at the appropriate frequency."
resource: "tlctc:term:kci-key-control-indicator"
tags:
  - "glossary"
---
# KCI (Key Control Indicator)

A metric that measures the effectiveness of controls against their control objectives, verifying that intended actions are taken at the appropriate frequency. KCIs provide insights on the ability to apply correct controls correctly, highlighting process weaknesses and tool effectiveness. Example: "Frequency of patch deployments per day" or "Scan verification of implemented patches" for a control requiring critical systems to be patched within 24 hours.

In TLCTC, KCIs sit in the cells of the cluster × function matrix and come in two forms. **Technical KCIs** measure control state and coverage: exposure figures such as unpatched critical vulnerabilities past the patch window, and the attempts the preventive controls blocked — a blocked attempt records no SRE and is control-side evidence, not a risk event (core §3.4). **Procedural KCIs** measure process performance against an SLA, such as mean time to patch (KPI facet).

**Reference:** Application paper §10

See also: KRI (Key Risk Indicator), Near Miss

**Related reading:** [CVE-2020-17103 — patch closed an effect, not a cluster](https://www.tlctc.net/cve-2020-17103.html), [The Commit Is the CVE — silent fixes & the patch-gap collapse](https://www.tlctc.net/silent-fix-window.html)
