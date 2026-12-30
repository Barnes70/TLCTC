---
type: "term"
title: "Password Spraying"
description: "An attack that tries a small number of commonly used passwords against many accounts simultaneously, avoiding account lockout thresholds."
resource: "tlctc:term:password-spraying"
tags:
  - "glossary"
---
# Password Spraying

An attack that tries a small number of commonly used passwords against many accounts simultaneously, avoiding account lockout thresholds. In TLCTC: the successful login with a guessed password maps to `#4 Identity Theft` — the attacker impersonates a legitimate identity. Failed attempts record no System Risk Event, are not path steps, and are KCI evidence (core §3.4). The generic vulnerability is the insufficient binding, at the point of authentication, between a presented credential and the authentic holder: a guessed valid password is accepted as if from the legitimate holder when controls such as MFA or lockout are absent (predictable passwords make a hit more likely).

**Reference:** V1.9.1 Buzz-Word Refinement (#4)

See also: Identity Theft (#4), Brute-Force Attack
