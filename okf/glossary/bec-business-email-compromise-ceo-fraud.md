---
type: "term"
title: "BEC (Business Email Compromise) / CEO Fraud"
description: "A social engineering attack where an adversary impersonates a senior executive or trusted business partner (often via compromised or spoofed email) to trick employees into transferring funds, revealing sensitive information, or taking other harmful actions."
resource: "tlctc:term:bec-business-email-compromise-ceo-fraud"
tags:
  - "glossary"
---
# BEC (Business Email Compromise) / CEO Fraud

A social engineering attack where an adversary impersonates a senior executive or trusted business partner (often via compromised or spoofed email) to trick employees into transferring funds, revealing sensitive information, or taking other harmful actions. In TLCTC: the manipulation of the human target maps to `#9 Social Engineering`. If the attacker uses compromised email credentials, the email access maps to `#4 Identity Theft`. Where a deceived employee orders the payment, the step is `#9.2 + [DRE: If]` *(v2.9)*: the employee is allowed to pay, so the payment is no `#1` step; the order obtained by deception is the Data Risk Event, and the payment is the Business Risk Event. Typical sequences: `#9.2 + [DRE: If]` alone, or `#4 → #1 → #9.2 + [DRE: If]` (stolen credentials open a mailbox, its send function delivers the false invoice, a person pays).

**Reference:** V1.9.1 Buzz-Word Refinement (#9 — "CEO Fraud", "Invoice Manipulation Fraud (BEC Fraud)")




**Related reading:** [20 annotated attack paths (Ransomware, BEC, OT, ...)](https://www.tlctc.net/tlctc-attack-path-examples.html)

See also: Social Engineering (#9), Whaling, Phishing
