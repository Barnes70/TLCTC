---
type: "term"
title: "Man in the Middle (#5)"
description: "A threat cluster where an attacker intercepts, eavesdrops on, modifies, or relays communication between two parties without their knowledge or consent, by exploiting a privileged position on the communication path."
resource: "tlctc:term:man-in-the-middle-5"
tags:
  - "glossary"
---
# Man in the Middle (#5)

A threat cluster where an attacker intercepts, eavesdrops on, modifies, or relays communication between two parties without their knowledge or consent, by exploiting a privileged position on the communication path. The generic vulnerability is the lack of sufficient control over the communication path, including the implicit trust placed in local networks and intermediate network infrastructure in standard IP networking. Position might be gained locally (shared Wi-Fi) or by leveraging control over existing network intermediaries. Since v2.8 peer authenticity (certificate validation, hostname matching, revocation checking) is identity binding under `#4`; in `#5` it acts only as the compensating control for a path that cannot be controlled (core Appendix A, C1; R-SPECIFIC, channel clause).

**Related reading:** [Beyond encryption — communication path threats](https://www.tlctc.net/tlctc-mitm-encryption-scion.html)
