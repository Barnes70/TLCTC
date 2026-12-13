---
type: "attack-path"
title: "SHAI-HULUD-WORM-2025"
description: "Shai-Hulud recursive npm supply chain worm (September 14 – November 2025)."
resource: "tlctc:attack-path:shai-hulud-worm-2025"
tags:
  - "attack-path"
  - "cluster-4"
  - "cluster-1"
  - "cluster-10"
  - "cluster-7"
  - "confidence-medium"
timestamp: "2026-03-19T00:00:00Z"
tlctc_version: "2.8"
---
# SHAI-HULUD-WORM-2025

## Attack path

```
#4 →[Δt=instant] #1 + [DRE: I] →[Δt=~12h]
```

# Schema

| Step | Cluster | Boundary | Δt→next | DRE |
|---|---|---|---|---|
| s1-initial-compromise | [#4](/clusters/cluster-4.md) |  | instant |  |
| s2-initial-publish | [#1](/clusters/cluster-1.md) |  | ~12h | I |
| undefined |  |  |  |  |

## Step notes

- **s1-initial-compromise:** Initial compromise of Patient Zero (rxnt-authentication maintainer). Assessed with moderate confidence as reuse of credentials leaked during the S1ngularity campaign — making this a #4 (credential use). Alternative hypothesis: phishing (#9). The causal ambiguity is itself instructive: it shows how credential exposure (DRE: C) from one campaign becomes the entry vector for the next. R-CRED: regardless of acquisition method, credential use is always #4.
- **s2-initial-publish:** Attacker publishes trojanized rxnt-authentication v0.0.3 via the legitimate npm publish API. DRE: I — package integrity compromised.
- **g1-worm-generation:** Self-propagation (R-REPL-7): every developer whose npm token the worm finds becomes a new origin that publishes poisoned versions of their own packages, and every consumer that installs one repeats the whole subpath. Homogeneous per instance (R-REPL-2); boundary and DRE annotations apply per instance (R-REPL-6). Spread: 500+ versions across 796 packages within days; that count is scale on the consequence side, not part of the multiplier (R-REPL-1), and the group counts once in cluster statistics (R-REPL-3). The Shai-Hulud 2.0 destructive fallback is a different branch and is not in this group (see metadata.notes).

# Citations

Shai-Hulud recursive npm supply chain worm (September 14 – November 2025). The most structurally complex npm attack to date. Patient Zero: rxnt-authentication v0.0.3 (published September 14 at 17:58 UTC). Initial compromise assessed with moderate confidence as credentials leaked during the S1ngularity campaign (hence medium analyst_confidence), though phishing is not excluded. The payload (bundle.js, 3MB+) executed during postinstall: swept filesystem for npm tokens, GitHub PATs, AWS/GCP credentials; downloaded and executed TruffleHog; used GitHub credentials to create 'Shai-Hulud' repos, inject malicious workflows, and convert private repos to public. Critical novelty: if npm credentials were found, the worm retrieved the victim's package list sorted by download count, injected itself into each, and published new versions — making each poisoned package a new infection vector. Shai-Hulud 2.0 (November 2025) escalated to preinstall execution and added a destructive fallback (home directory wipe). Attack path: #4 →[Δt=instant] #1 + [DRE: I] →[Δt=~12h] (#10 ||[update][@Maintainer⇒@npm→@Consumer]|| →[Δt=instant] #1 →[Δt=instant] #7 →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #7 →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: C, I] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: I])×*[Δt=~12h]. 500+ package versions across 796 packages compromised. Sources: Datadog Security Research, ArmorCode, Sonatype, Trend Micro, community disclosures. v2.6 requalification (2026-09-23): checked against the v2.6 changes - #10 subversion test (planting counts as subversion), federation (#4 unless the identity provider was subverted), successes only, the data-vs-code boundary and the R-SPECIFIC consolidation - classification unchanged. v2.8 restructure (2026-12-12): the propagation, previously a linear single depth ending in a "[RECURSIVE]" marker and a second #10 step, is now the replication group (…)×* of core §6.3 (R-REPL-1..8); classifications unchanged. The Shai-Hulud 2.0 destructive fallback, previously the last step, is removed from this path: it fires only on hosts where exfiltration failed, so it cannot follow the successful exfiltration recorded here (successes only; R-REPL-2 heterogeneous branch). On such a host the worm overwrites and deletes the home directory through standard filesystem functions: #1 + [DRE: Av], the data gone, not Ac (present but unusable). It is a separate path, not recorded here.
