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
#4 →[Δt=instant] #1 + [DRE: I] →[Δt=~12h] (#10 ||[update][@Maintainer⇒@npm→@Consumer]|| →[Δt=instant] #1 →[Δt=instant] #7 (FEC) →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #7 (FEC) →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: C, I] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: I])×*[Δt=~12h]
```

# Schema

| Step | Cluster | Boundary | Δt→next | DRE |
|---|---|---|---|---|
| s1-initial-compromise | [#4](/clusters/cluster-4.md) |  | instant |  |
| s2-initial-publish | [#1](/clusters/cluster-1.md) |  | ~12h | I |
| g1-worm-generation | replication group ×*[Δt=~12h] | |  | |
| ↳ s3-trust-acceptance | [#10](/clusters/cluster-10.md) | \|\|[update][@Maintainer⇒@npm→@Consumer]\|\| | instant |  |
| ↳ s4-install-processing | [#1](/clusters/cluster-1.md) |  | instant |  |
| ↳ s5-postinstall-execution | [#7](/clusters/cluster-7.md) (FEC) |  | instant |  |
| ↳ s6-credential-sweep | [#1](/clusters/cluster-1.md) |  | instant | C |
| ↳ s7-trufflehog-execution | [#7](/clusters/cluster-7.md) (FEC) |  | instant |  |
| ↳ s8-trufflehog-scan | [#1](/clusters/cluster-1.md) |  | instant | C |
| ↳ s9-github-token-use | [#4](/clusters/cluster-4.md) |  | instant |  |
| ↳ s10-github-abuse | [#1](/clusters/cluster-1.md) |  | instant | C, I |
| ↳ s11-npm-token-use | [#4](/clusters/cluster-4.md) |  | instant |  |
| ↳ s12-worm-publish | [#1](/clusters/cluster-1.md) |  |  | I |

## Step notes

- **s1-initial-compromise:** Initial compromise of Patient Zero (rxnt-authentication maintainer). Assessed with moderate confidence as reuse of credentials leaked during the S1ngularity campaign — making this a #4 (credential use). Alternative hypothesis: phishing (#9). The causal ambiguity is itself instructive: it shows how credential exposure (DRE: C) from one campaign becomes the entry vector for the next. R-CRED: regardless of acquisition method, credential use is always #4.
- **s2-initial-publish:** Attacker publishes trojanized rxnt-authentication v0.0.3 via the legitimate npm publish API. DRE: I — package integrity compromised.
- **g1-worm-generation:** Self-propagation (R-REPL-7): every developer whose npm token the worm finds becomes a new origin that publishes poisoned versions of their own packages, and every consumer that installs one repeats the whole subpath. Homogeneous per instance (R-REPL-2); boundary and DRE annotations apply per instance (R-REPL-6). Spread: 500+ versions across 796 packages within days; that count is scale on the consequence side, not part of the multiplier (R-REPL-1), and the group counts once in cluster statistics (R-REPL-3). The Shai-Hulud 2.0 destructive fallback is a different branch and is not in this group (see metadata.notes).
- **s3-trust-acceptance:** Trust Acceptance Event (Update Vector, #10.1 = TLCTC-10.10). A consumer installs the poisoned version through normal dependency resolution. npm serves as transit infrastructure. In the first generation the publisher is Patient Zero; in every later one it is a maintainer the worm compromised in the generation before (R-REPL-6: the boundary re-applies per instance).
- **s4-install-processing:** The package manager resolves, downloads, unpacks, and processes the package — preparing the lifecycle hook environment.
- **s5-postinstall-execution:** The postinstall hook triggers bundle.js (3MB+). R-EXEC: first FEC execution on the consumer's machine. Shai-Hulud 2.0 escalated to preinstall execution for earlier interception.
- **s6-credential-sweep:** Filesystem credential sweep: .npmrc (npm tokens), .gitconfig (GitHub PATs), AWS credential files (~/.aws/credentials), GCP JSON service account keys. Data stays data — standard filesystem read operations. DRE: C.
- **s7-trufflehog-execution:** TruffleHog downloaded and executed for deeper secret scanning. R-EXEC: separate #7 step. That TruffleHog is itself a legitimate security tool is irrelevant — the malware's act of downloading and running it is the foreign-code event.
- **s8-trufflehog-scan:** TruffleHog scans the filesystem for secrets using its designed pattern-matching capabilities. Legitimate tool, legitimate function, abused scope. DRE: C.
- **s9-github-token-use:** Stolen GitHub tokens used to authenticate as the compromised developer. R-CRED: credential use is always #4.
- **s10-github-abuse:** Legitimate GitHub APIs abused to: create a public repository named 'Shai-Hulud' containing exfiltrated secrets, inject malicious GitHub Actions workflows into every accessible repository, create pull requests, and convert private repositories to public. DRE: C (secret exposure) and I (workflow injection, visibility changes).
- **s11-npm-token-use:** Stolen npm tokens used to authenticate as the compromised developer on the npm registry. R-CRED: credential use is always #4. This step initiates the worm's propagation phase.
- **s12-worm-publish:** For each package the compromised developer maintains, the worm: retrieves the package list, sorts by download count (maximizing blast radius), injects bundle.js into the postinstall script, and publishes a new version. Legitimate npm API, abused scope. DRE: I — integrity of all the developer's packages compromised. Each poisoned version is the next generation's Trust Acceptance Event: the developer becomes a new origin (×*).

# Citations

Shai-Hulud recursive npm supply chain worm (September 14 – November 2025). The most structurally complex npm attack to date. Patient Zero: rxnt-authentication v0.0.3 (published September 14 at 17:58 UTC). Initial compromise assessed with moderate confidence as credentials leaked during the S1ngularity campaign (hence medium analyst_confidence), though phishing is not excluded. The payload (bundle.js, 3MB+) executed during postinstall: swept filesystem for npm tokens, GitHub PATs, AWS/GCP credentials; downloaded and executed TruffleHog; used GitHub credentials to create 'Shai-Hulud' repos, inject malicious workflows, and convert private repos to public. Critical novelty: if npm credentials were found, the worm retrieved the victim's package list sorted by download count, injected itself into each, and published new versions — making each poisoned package a new infection vector. Shai-Hulud 2.0 (November 2025) escalated to preinstall execution and added a destructive fallback (home directory wipe). Attack path: #4 →[Δt=instant] #1 + [DRE: I] →[Δt=~12h] (#10 ||[update][@Maintainer⇒@npm→@Consumer]|| →[Δt=instant] #1 →[Δt=instant] #7 →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #7 →[Δt=instant] #1 + [DRE: C] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: C, I] →[Δt=instant] #4 →[Δt=instant] #1 + [DRE: I])×*[Δt=~12h]. 500+ package versions across 796 packages compromised. Sources: Datadog Security Research, ArmorCode, Sonatype, Trend Micro, community disclosures. v2.6 requalification (2026-09-23): checked against the v2.6 changes - #10 subversion test (planting counts as subversion), federation (#4 unless the identity provider was subverted), successes only, the data-vs-code boundary and the R-SPECIFIC consolidation - classification unchanged. v2.8 restructure (2026-12-12): the propagation, previously a linear single depth ending in a "[RECURSIVE]" marker and a second #10 step, is now the replication group (…)×* of core §6.3 (R-REPL-1..8); classifications unchanged. The Shai-Hulud 2.0 destructive fallback, previously the last step, is removed from this path: it fires only on hosts where exfiltration failed, so it cannot follow the successful exfiltration recorded here (successes only; R-REPL-2 heterogeneous branch). On such a host the worm overwrites and deletes the home directory through standard filesystem functions: #1 + [DRE: Av], the data gone, not Ac (present but unusable). It is a separate path, not recorded here.
