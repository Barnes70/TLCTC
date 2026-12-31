---
type: "rule"
title: "R-SCOPE"
description: "Apply this rule first, to each step."
resource: "tlctc:rule:R-SCOPE"
tags:
  - "taxonomy"
  - "rule"
  - "must"
enforcement_level: "must"
machine_enforceable: false
---
# R-SCOPE

Apply this rule first, to each step. A step is classified under a cluster only if it is an attack: an actor intends the outcome, and no entitlement conferred by an accountable grantor covers the action. An entitlement covers objects, actions and limits. It belongs to the person or technical identity it was granted to, not to the token, and a grant obtained by deception or coercion is not an entitlement. Exploiting an implementation flaw is covered only in an authorised security test. For #9, this is asked about the attacker, not about the deceived person.

> v2.5 scope rule (2026-09-05). Makes explicit in the registry the scope boundary the framework has always asserted: cyber risk addresses unauthorized or unknown entities, and an entitled actor inside their grant is neither. It is NOT an actor test (Axiom IV): the question is a relation between the action and the conferred envelope, never who the actor is — an outsider with no grant and an insider acting outside their grant land in the same Attack row and the same cluster. 'Insider threat' is therefore not a TLCTC category; it is a mixture of two rows answering to two control regimes. Abuse of Rights is not an eleventh cluster because it has no generic vulnerability: #1's exposure (the designed scope of functionality) is reducible by design, whereas a granted entitlement can be limited, but not removed — remove it and you have removed the business, not secured the system. Rights are functions (every authorization check is designed functionality), which is why the two abuses look alike; rights are the subset of functions that partitions the invocation of all the others, and the taxonomy turns on which side of that partition the action fell, never on which function was called or who called it. Entitlement is tested after intent and before any cluster test because an entitled actor exploiting a code flaw is an attack, an authorised security test excepted. Companion definitions live in the cause_side_partition section; worked cases (support agent, database administrator, claims handler, self-enrolment, stolen credentials) in the core paper section 9 (section 3.5 until v2.8). Classification-preserving for Attack-row records; records that classified an entitled actor's in-grant action as #1 SHOULD be re-checked.

# Schema

- **Enforcement level:** must
- **Machine enforceable:** false
