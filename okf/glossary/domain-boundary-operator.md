---
type: "term"
title: "Domain Boundary Operator (||)"
description: "Notation: ||[context][@Source→@Target]|| ."
resource: "tlctc:term:domain-boundary-operator"
tags:
  - "glossary"
---
# Domain Boundary Operator (||)

Notation: `||[context][@Source→@Target]||`. Used to explicitly mark where an attack path crosses responsibility spheres. The operator is required on bridge cluster steps (`#8`, `#9`, `#10`) in the full notation and MAY be used with any step that crosses a domain boundary. The context describes the transition type (e.g., [dev], [idp], [update]) and the arrow shows the direction of trust crossing. Test for `#10`: remove the attacker's subversion of the third party or of the trust artifact, not the third party itself; if the step then fails, it is `#10` (core §4). A provider that only carries the attack is marked as transit. Enables precise mapping of responsibility shifts and supply chain attack analysis.

**Reference:** Handbook §4.2.2 (Global Definitions), §11.3 (Domain Boundary Operator), §5.3; Core paper §10, §7.3

**Related reading:** [STIX 2.1 and Attack Flow with TLCTC — implementation guide](https://www.tlctc.net/stix-tlctc.html), [IEC 62443 × TLCTC — industrial cybersecurity](https://www.tlctc.net/tlctc-iec62443-v2.html), [FAIR × TLCTC — enhanced quantitative risk](https://www.tlctc.net/tlctc-fair.html), [ISO/SAE 21434 × TLCTC — automotive](https://www.tlctc.net/tlctc-blog-IsoSae21434.html), [CVE lists the flaw, CVSS rates it, who names the threat?](https://www.tlctc.net/tlctc-cve-nvd.html), [EU cyber regulation needs a common taxonomy](https://www.tlctc.net/blog-eu-regulation-tlctc-taxonomy.html), [DORA TLPT × TLCTC V2.1 — boundary & velocity](https://www.tlctc.net/tlctc-regulation-dora-tlpt.html), [TLCTC classification decision tree V2.0/V2.1](https://www.tlctc.net/tlctc-decision-tree.html), [Topology of cyber attacks — Bridge vs Internal](https://www.tlctc.net/tlctc-topology-of-cyber-attacks.html), [TLCTC+ for NCSCs & CERTs — national reporting](https://www.tlctc.net/tlctc-plus-ncsc-proposal.html)
