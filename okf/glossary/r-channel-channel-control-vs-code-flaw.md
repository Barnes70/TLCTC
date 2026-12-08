---
type: "term"
title: "R-CHANNEL (Channel Control vs Code Flaw) **"
description: "Retired v2.5 rule ID; since v2.6 the channel clause of R SPECIFIC, with its proposition unchanged until v2.8, which moved peer authenticity to 4 (see R SPECIFIC)."
resource: "tlctc:term:r-channel-channel-control-vs-code-flaw"
tags:
  - "glossary"
---
# R-CHANNEL (Channel Control vs Code Flaw) **

*Retired v2.5 rule ID; since v2.6 the **channel** clause of R-SPECIFIC, with its proposition unchanged until v2.8, which moved peer authenticity to `#4` (see R-SPECIFIC). Not part of the v2.8 normative registry; the ID keeps its v2.5 meaning and is never reused.*

Original statement (v2.5): If the defective logic is itself a communication-path control — peer authenticity (certificate validation, chain of trust, hostname matching, expiry or revocation checking), channel encryption, or algorithm negotiation — the generic vulnerability is the lack of sufficient control over the communication path and the weakness classifies as `#5 Man in the Middle`, not as `#2` or `#3` under R-ROLE. R-ROLE governs only where the defect is incidental to the control rather than constitutive of it (for example, memory corruption in a TLS parser).

R-CHANNEL classifies the *weakness*; R-MITM sequences the *attack path* (position acquisition versus action). The two do not conflict.

**Reference:** Handbook §6.1 (R-CHANNEL); Core paper §6.1 (R-SPECIFIC)
