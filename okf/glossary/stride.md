---
type: "term"
title: "STRIDE"
description: "A threat modeling method from Microsoft (Kohnfelder and Garg, 1999) that sorts threats into six types: Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege."
resource: "tlctc:term:stride"
tags:
  - "glossary"
---
# STRIDE

A threat modeling method from Microsoft (Kohnfelder and Garg, 1999) that sorts threats into six types: Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege. It is well suited to finding out early in a design what could go wrong. In TLCTC: most of the letters name what breaks, not what made it possible. Tampering, Information Disclosure and Denial of Service are Data Risk Events (`[DRE: I]`, `[DRE: C]`, `[DRE: A]`), Repudiation points to a missing control, and Elevation of Privilege describes what the attacker can do afterwards. Spoofing comes closest to a cause: using someone else's identity is #4 Identity Theft. One letter can therefore have several causes, each with its own fix. TLCTC does not replace STRIDE; it adds the cause, one cluster for every attack step.

**Reference:** V1.9.1 §Standardizing Strategic Cybersecurity, §Operational Layer




**Related reading:** [STRIDE names what breaks, it leaves the cause blank](https://www.tlctc.net/tlctc-stride.html), [Add the cause to Microsoft’s threat modeling tools](https://www.tlctc.net/tlctc-microsoft-threat-modeling-stride.html), [DREAD, STRIDE and TLCTC: three questions about one bug](https://www.tlctc.net/tlctc-semantic-diffusion-dread-stride.html)

See also: OWASP, TLCTC
