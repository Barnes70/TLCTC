---
type: "term"
title: "Social Engineering (#9)"
description: "A threat cluster where an attacker psychologically manipulates individuals into performing actions counter to their or their organization's best interests, such as divulging confidential information, granting access, executing code, or bypassing security procedures."
resource: "tlctc:term:social-engineering-9"
tags:
  - "glossary"
---
# Social Engineering (#9)

A threat cluster where an attacker psychologically manipulates individuals into performing actions counter to their or their organization's best interests, such as divulging confidential information, granting access, executing code, or bypassing security procedures. The generic vulnerability is human psychological factors: gullibility, trust, ignorance, fear, urgency, authority bias, curiosity, or general compromisability. Often serves as the initial vector enabling other threat clusters (e.g., #9→#4 for credential harvesting, #9→#7 for malware installation, #9→#1 for feature misconfiguration).

As a bridge cluster, #9 can lead to two places. Its two sub-clusters *(v2.9)* are told apart by what the deceived or coerced person's own action opens to the attacker:

- **Bridge into cyber (#9.1):** the person opens a system or data (access, a secret, code execution, a changed record, disclosed protected data). A further cluster step or a Data Risk Event usually follows.
- **Bridge into fraud or extortion (#9.2):** the person hands over money, goods or a service. The order or consent carries `[DRE: If]`, and a Business Risk Event follows; it is counted as fraud or extortion, not as a cyber threat.

Where the evidence does not show the bridge, or the action opened neither, the step is plain `#9` and counted separately; if it enables a step of another cluster, it counts as `#9.1`. The step is complete when the person acts, and it records a Human System Compromise.

**Related reading:** [CVE-2026-21510: Windows Shell SmartScreen bypass](https://www.tlctc.net/cve-2026-21510.html), [Topology of cyber attacks — Bridge vs Internal](https://www.tlctc.net/tlctc-topology-of-cyber-attacks.html), [TLCTC+ for NCSCs & CERTs — national reporting and the two bridges of #9](https://www.tlctc.net/tlctc-plus-ncsc-proposal.html)
