# Changes to Core v2.8 for the Next Version (v2.9)

**Status:** done. Working list of 30 December 2026, released with v2.9 on 31 December 2026 and kept as a record. The valid list of changes is Appendix A of the v2.9 core paper.
**Result:** `tlctc-v2.9-core.md` with dictionary and grammar. Where the result differs from this list, Part F says why.
**Applies to:** `tlctc-v2.8-core.md` and what follows from it (dictionary, grammar, handbook).
**Reason:** `#9` Social Engineering gets two bridges, `#9.1` into cyber and `#9.2` into fraud or extortion. TLCTC+ v0.11 already works this way (`tlctc-plus-specification.md` §4.5). The core does not yet, and in several places it says the opposite. With the bridges, the System Compromise gets two types: IT System Compromise and Human System Compromise.

How to read it: the model and the decisions in Part C are made. The new sentences are proposals and can be changed. The list includes the points from two reviews (Gemini 4 Neon and GPT 6.3 Astra, 30 December 2026) that I checked against the texts and accepted.

## The guiding rule: the core stays small

`#9.2` is a compromise. National CERTs and NCSCs register fraud reports next to cyber incidents and need one place for them. TLCTC gives them that place. It does not become a taxonomy of fraud.

| Belongs in | What |
|---|---|
| Core | Only what keeps the core free of contradictions: the two bridges, the two types of compromise, one test. The way SRE → DRE → BRE also explains fraud. One sentence says why `#9.2` exists. |
| TLCTC+ | Everything a CERT or NCSC needs to work with `#9.2`: special cases, records, codes, counting, and the simplification that a `#9.2` step carries no data event |
| Application paper | Controls, indicators, legal duties, AI agents |
| Glossary | Terms and industry names |

Two checks for every new sentence: does the core contradict itself without it? If not, it goes elsewhere. Can it replace a sentence instead of being added? Then it replaces.

## The model in short

| | `#9.1` Bridge into cyber | `#9.2` Bridge into fraud or extortion |
|---|---|---|
| Operational ID | `TLCTC-09.10` | `TLCTC-09.20` |
| System Risk Event of the step | Human System Compromise | Human System Compromise |
| The deceived person's own action opens | a system or data | money, goods or a service |
| What can follow | a further cluster step or a DRE | a BRE |
| Data event on the step | yes, if data was disclosed or changed | `If`: the order or consent claims a free decision that was not there |
| Counted as | cyber | fraud or extortion |

**Test:** *what does the deceived person's own action open to the attacker?* Deceived includes coerced.

**When the step is complete:** when the person acts, for example approves the payment. What a later control still stops does not undo it.

**The type of compromise follows from the cluster:** `#9` records a Human System Compromise, the other nine clusters record an IT System Compromise. Nobody chooses it separately. Whether a step counts as cyber is decided by the bridge, not by the type of compromise.

**What stays the same:** the ten clusters, the generic vulnerability and the definition of `#9`, and the number and names of the 25 rules. A step that was `#9` stays `#9`. The wording changes in Axiom X (B2) and in the rules R-SCOPE (A6, A7, B6, B9), R-TRANSIT-3 (B8) and R-UNRES-5 (A10).

**What changes in numbers:**

- A `#9.2` step no longer counts as a cyber threat.
- A deceived or coerced person's payment has the data event `If` (a claimed authority that is not there), not `Ii`. Amount and recipient are correctly recorded.
- An OAuth consent given to an attacker's app is `#9.1 → #1`, no longer `#9 → #4 → #1` (B5).

## Part A. Changes from the two bridges

### Overview

| No. | Where in the core paper | What changes |
|---|---|---|
| A1 | §3.3 Threat topology | A bridge can also lead into fraud; why `#9.2` exists |
| A2 | §3.4 System Risk Event | System Compromise has two types |
| A3 | §3.4 "converge on Compromise" | No change |
| A4 | §3.4 "Every cluster step records an SRE" | With #9 the loss of control lands on the person's decision. Nothing else changes. |
| A5 | §3.4 Business Risk Event | No change to the definition. Two sentences say that fraud follows the same line, with `If`. |
| A6 | §3.5 Cause-side partition | The Attack row is cyber, except for `#9.2` |
| A7 | §6.1 R-SCOPE | Whose entitlement is asked for |
| A8 | §4 card of `#9` | Topology, description and three boundary tests |
| A9 | §4 Two-layer model, §8 | Five clusters with sub-clusters instead of four |
| A10 | §6.2, §7 Notation and grammar | Short forms `#X.Y`, two examples, the BRE tag |
| A11 | §9 Glossary | Five entries change, one is new |
| A12 | Appendix A, dictionary | Change table and machine-readable file |

### A1. Threat topology (§3.3)

**Now:**

> Clusters #8, #9, and #10 are bridge clusters: Physical Attack originates in the physical security domain, Social Engineering in the human decision domain, and Supply Chain Attack in the third-party governance domain.

**Add after it:**

> A #9 step can also lead into fraud or extortion (`#9.2`), where a person reached through an electronic channel, the telephone included, hands over money, goods or a service. TLCTC records it because national CERTs and NCSCs register such cases next to cyber incidents. It is not counted as a cyber threat, and TLCTC does not classify fraud in general.

**Why:** the section describes a bridge only as a way into the software domain. This is the one place in the core that explains `#9.2`.

### A2. Two types of System Compromise (§3.4)

**Now**, in the definition of System Risk Event:

> the point at which a system's behavior, privileges, data, or trust relationships depart from what its owner controls.

**New:**

> the point at which a system's behavior, privileges, data, or trust relationships depart from what its owner controls, or a person's decision passes under an attacker's control.

**Now**, in the definition of System Compromise:

> the behavior, privileges, data, or trust relationships of a system — or of a communication relationship it takes part in — are brought outside what their owner controls, in service of an attacker's objective.

**Add after it:**

> It has two types. **IT System Compromise** is this event at an IT or OT system or communication relationship; clusters #1 to #8 and #10 record it. **Human System Compromise** is the corresponding event at a person: their decision is brought under the attacker's control by deception or coercion; #9 records it at the moment the person acts.

**Why:** the definition speaks of a system and an owner. Nobody owns a person. In a romance scam the payment system works as designed; what the attacker controls is the person's decision. "At the moment the person acts" answers when a `#9` step is complete (C6).

**What follows for `#9.1`:** the step records only the human side. If a person gives away a password, their decision is compromised and the password is disclosed: `#9.1 + [DRE: C]`. The IT System Compromise comes with the next step, for example `#4` when the password is used.

### A3. "Converge on Compromise" (§3.4)

> The ten clusters converge on Compromise and on nothing else.

The sentence stays. The extra sentence planned before is dropped, because A2 already says it.

### A4. "Every cluster step records an SRE" (§3.4)

**Now:**

> #9 acts on a person, and the loss of control lands on the system that person operates.

**New:**

> #9 acts on a person, and the loss of control lands on that person's decision.

The sentence later in the paragraph that every step "admits a Data Risk Event, a further cluster step … or both" stays. It also holds for `#9.2` (A5).

### A5. Fraud follows the normal way (§3.4)

The definition of the Business Risk Event stays word for word: it is reached from a Data Risk Event or a preceding Business Risk Event. An earlier version of this list opened a direct way from the System Compromise. It is not needed (C15).

**Add** below the line `SRE → DRE → BRE*`:

> Fraud and extortion follow the same line. An order or consent obtained by deception or coercion claims an authority that is not behind it, the free decision of the person who gives it; that is a Data Risk Event (`If`), and the payment is the Business Risk Event. `If` describes the state of the order, not how it came about.

**Why:** the record to look at is the order, not the lure or the threat. A real threat claims nothing false. The order given because of it does.

| Case | Data event |
|---|---|
| Fake shop, false invoice, CEO fraud, romance scam | `If`: the order claims a free decision; it was obtained by deception |
| Paying in advance after a mere threat, for example to flood a service | `If`: the order claims a free decision; it was coerced |
| Cash or jewellery handed to a false police officer | `If`: there is no written order, but the consent claims a free decision |
| A manipulated AI agent orders a payment | `If`: the order claims an authority its owner never gave |
| A clerk is deceived into changing a supplier's bank details | `Ii`: the stored record is wrong (`#9.1`) |
| Paying to stop a flooding attack that is already running, or to get encrypted data back | no new step; the payment follows from the lost access (`#6 + [DRE: Av]`, or `[DRE: Ac]`) |

**An objection, and the answer.** Somebody may say: the person did sign, so the origin is right, and coercion is only the story behind it. The stopping rule of §7.6 excludes stories. The answer: `If` covers authority as well as origin, and missing authority is a state that can be checked today. This happens in practice. When the case becomes known, police and banks mark the payment as fraudulent or as extorted, and the target account is flagged for suspected money laundering. The marking does not create the state, it confirms it. An unreported case has the same `If`. That payment law may still call the payment "authorised" is a question of liability: it asks who entered the order, not whether the decision was free.

**Limit:** `If` is recorded on an order or consent, also where no payment follows (F11). A deceptive message alone gets no `If`. Otherwise every `#9` step would have one, and a password phishing case would be counted as an integrity event.

TLCTC+ leaves the `If` out for `#9.2`. Nothing is lost: every `#9.2` step has it, so it follows from the bridge (`tlctc-plus-specification.md` §4.6).

The Cyber Bow-Tie (Figure 2) already draws this path as "Online Fraud/Scam" to "Money Out". The figure needs no new arrow, but new labels: `#9.2` Bridge into fraud or extortion on this path, `#9.1` Bridge into cyber on the path to the system (owner, 31 December 2026: the graphics have to show the new main labels). This applies to `images/tlctc-cyber-bow-tie.svg`, the version on the landing page and every copy in the papers and on the site.

### A6. Cause-side partition (§3.5)

**Now**, the Attack row of the table:

> | Yes | Yes | No | Attack | Cyber | the ten TLCTC clusters; SRE recorded |

**New:**

> | Yes | Yes | No | Attack | Cyber; `#9.2`: fraud or extortion | the ten TLCTC clusters; SRE recorded |

**Now**, step 4 of the decision procedure:

> 4. Otherwise → classify under the cluster rules (Sections 4 and 6). Cyber; SRE recorded.

**New:**

> 4. Otherwise → classify under the cluster rules (Sections 4 and 6). Cyber, except `#9.2` (fraud or extortion); SRE recorded.

The same words "cyber, SRE recorded" stand in the text of R-SCOPE (§6.1) and change in the same way.

### A7. Whose entitlement is asked for (§6.1 R-SCOPE)

**Add** after the text of R-SCOPE:

> For #9 the questions are asked about the attacker, not about the deceived person, whose own entitlement to pay makes the case neither Abuse of Rights nor Error in Use.

**Why:** the deceived person is entitled to pay. A reader who asks the third question about that person gets "Abuse of Rights", which is wrong.

### A8. The card of #9 (§4)

| Field | Now | New |
|---|---|---|
| Topology | Bridge (Human → Cyber). | Bridge (Human → Cyber, or Human → Fraud / Extortion). |
| Description | …that causes a human to disclose information, grant access, execute content, modify configuration, or bypass procedures. | …that causes a human to disclose information, grant access, execute content, modify configuration, bypass procedures, or hand over money, goods or a service. |
| Typical sequences | `#9 → #4`, `#9 → #7`, `#9 → #1`. | `#9.1 → #4`, `#9.1 → #7`, `#9.1 → #1`; `#9.2 + [DRE: If]`, then a BRE. |

**Add three boundary tests:**

> - If the action of the deceived or coerced person opens a system or data, or changes existing data → `#9.1`. If the person, reached through an electronic channel (§3.3), orders or hands over money, goods or a service → `#9.2`.
> - If the attacker enters the payment order and the person only reads out a code or confirms a prompt → `#9.1` for the person's step. The attacker's own steps are classified separately (#4, #1); the payment is the BRE.
> - If the evidence does not show which bridge was crossed, or the action opened neither → `#9`, counted separately, neither as cyber nor as fraud or extortion. Where a plain `#9` enables a step of another cluster, the bridge is shown and it counts as `#9.1`.

The definition, the attacker's view, the developer's view and the generic vulnerability stay word for word.

### A9. Sub-clusters (§4 Two-layer model, §8)

**New row** in the table of sub-cluster vectors:

> | **#9 Social Engineering** | `#9.1` bridge into cyber · `#9.2` bridge into fraud or extortion |

**Now:**

> Every sub-cluster must answer: *through which vector does the attacker reach the same generic vulnerability?*

**Add after it:**

> For #9 the question is asked on the far side of the bridge: *what does the deceived person's own action open to the attacker?*

**Numbers to correct:**

- §4: "Four clusters have reference sub-cluster decompositions; the remaining six are left open" becomes "Five … the remaining five …".
- §4: "The four decompositions above" becomes "The five …", and "proposals for the remaining six clusters" becomes "… remaining five …".
- §8: "for four clusters (#2, #3, #8, #10); the remaining six" becomes "for five clusters (#2, #3, #8, #9, #10); the remaining five".

### A10. Notation and grammar (§6.2, §7)

The grammar accepts `TLCTC-09.10` and `TLCTC-09.20` today, but not `#9.1` and `#9.2`. The next version allows the short form `#X.Y` for all sub-clusters (C3).

**New example** for §7.9, CEO fraud with one payment:

```
#9.2 ||[email][@External→@Org]|| + [DRE: If] + [BRE: Payment to the attacker]
```

**New example** for §7.9, changed bank details:

```
#9.1 ||[email][@External→@Org]|| + [DRE: Ii] + [BRE: Payments to the wrong account]
```

**Add one sentence** to §7.6, which describes only the DRE tag today:

> A business event is tagged the same way, `+ [BRE: …]`; the tag says that the event occurred, not which event caused it.

**R-UNRES-5** (§6.2) forbids DRE tags on `?` and `…`. It has to name BRE tags as well.

The grammar file still calls the BRE tag a TLCTC+ extension; with these examples it becomes part of the core.

### A11. Glossary (§9)

| Entry | Change |
|---|---|
| SRE | Add the two types (A2). They need no entries of their own in the core. |
| Cause-side partition | Attack row: the exception for `#9.2` (A6) |
| Sub-cluster / operational sub-threat | Add the two bridges of `#9` and the test (A9) |
| Threat topology | "crossing into the software domain" gains "or, for `#9.2`, into fraud or extortion" |
| Entitlement | As in B6 |
| New entry: Replication group | Missing since v2.8 although §6.3 and §7.8 use it. One sentence with a reference to §7.8. |

### A12. Appendix A and the dictionary

- **Appendix A:** a new table "Changes from v2.8". It names the changed wording of Axiom X and of the rules.
- **Dictionary:** a new file for the new version. The v2.8 file stays as it is. Fields that change:
  - the entry for `#9`: the two bridges with ID, test, and register (cyber, or fraud or extortion). Without this, no program can count correctly. An earlier version of this list said "no change" here. That was wrong.
  - how a plain `#9` is counted: separately, in neither register
  - `cause_side_partition`: Attack row (`register`) and step 4 of `decision_procedure`
  - `system_risk_event`: `definition`, and the type `compromise` with its two types `it_system_compromise` and `human_system_compromise`, each with the clusters that record it
  - the texts of R-SCOPE, R-TRANSIT-3 and R-UNRES-5 (the statement of Axiom X stays; the sentence of B2 is prose in the paper only)
  - a new block for the changes from v2.8

## Part B. Corrections that do not come from the bridges

Each of them replaces wording or adds a few words. Most of them remove a contradiction inside v2.8.

### B1. The two vectors of #8 (§4, table of sub-cluster vectors)

**Now:**

> `#8.1` mechanical (contact) · `#8.2` signal (no contact)

**New:**

> `#8.1` mechanical · `#8.2` signal

**Why:** both have a form of contact. Mechanical means force on the hardware, signal means energy through the medium. This was decided on 28 October 2026. The glossary (entries #8, RFID Skimming, TEMPEST, Van Eck Phreaking) and the operational enumeration still have the old wording and change too. If a case fits neither clearly, `#8` is enough.

### B2. Axiom X contradicts R-CRED (§5)

**Now:**

> while application (presenting the credential to authenticate) always maps to #4 Identity Theft.

**New:**

> while application (presenting the credential to authenticate as an identity other than the presenter's own) always maps to #4 Identity Theft.

**Why:** R-CRED has this condition, the axiom does not. Read literally, the axiom makes every normal login an identity theft.

### B3. Race conditions in a client (§4, boundary test of #2)

**Now:**

> TOCTOU / race conditions are implementation flaws → #2 (and `→ #7` only if FEC executes).

**New:**

> TOCTOU / race conditions are implementation flaws → #2, or #3 in a client role (and `→ #7` only if FEC executes).

### B4. When one action is two steps (§3.2)

**Now:**

> A step that appears to belong to two clusters is, under this principle, two steps and must be split, each anchored in the single generic vulnerability it targets.

**New:**

> Where two clusters remain after the precedence rules, there are two steps, each with its own loss of control, and they must be split, each anchored in the single generic vulnerability it targets.

**Why:** two sentences earlier the paper decides such an overlap by precedence, which gives one step. The old sentence says that it is always two.

### B5. The OAuth example (§7.9)

**Now:**

> OAuth phishing — email and identity providers are topological intermediaries; the use of coerced authorization is #4, and subsequent abuse of legitimate cloud functions is #1:

**New:**

> OAuth consent phishing — email and identity providers are topological intermediaries; the person grants the attacker's app access, and the app then uses the cloud functions under its own identity. Nobody is impersonated, so there is no #4. The consent was obtained by deception, so it is no entitlement and carries `If`:

```
#9.1 ||[email][@Attacker⇒@Microsoft(M365)→@Target]|| + [DRE: If] →[Δt=hours]
#1 ||[auth][@Attacker⇒@AzureAD(OAuth)→@Target(CloudResources)]|| + [DRE: C]
```

**Why:** R-CRED asks whether the system is deceived about who is authenticating. Here it is not. The rule stays, only the example was wrong. Where the attacker obtains the person's own token and presents it, for example in device code phishing, `#4` stays.

### B6. Entitlements of technical identities (§3.5, §6.1 R-SCOPE)

**Now**, in R-SCOPE:

> it attaches to the person, not the token

**New:**

> it attaches to the person or technical identity it was granted to, not the token

The same sentence in §3.5 (*the entitlement attaches to the person, not to the token*) changes in the same way. It covers AI agents and cloud services. If they are misused through their own access, that is `#1`; `#4` needs somebody who pretends to be another identity.

### B7. What a Detection Coverage Score above 1.0 says (§7.2)

**Now:**

> above 1.0, the step typically completes first.

**New:**

> above 1.0, the timing target is missed.

**Why:** the score compares a slow defender with a fast attacker. It does not say who usually wins. If containment takes 1 minute in 89 of 100 cases and 15 minutes in the others, the score against a 10-minute step is 1.5, and the defender is still first in 89 cases.

### B8. Vendor code on the target device (§6.2 R-TRANSIT-3)

**Now:**

> is the attack surface, classified by R-ROLE (typically #3), not a transit (relay/carrier) party.

**New:**

> is the attack surface, classified under the cluster rules (an implementation flaw typically as #3), not a transit (relay/carrier) party.

**Why:** R-ROLE only decides about code flaws. Vendor software can also be misused as designed (`#1`).

### B9. Legitimate use and authorised security tests (§3.5, §6.1 R-SCOPE)

**Now**, step 3 of the decision procedure:

> Yes → Abuse of Rights. OpRisk. No SRE; chain starts at the DRE.

**New:**

> Yes → used against its purpose: Abuse of Rights. OpRisk. No SRE; chain starts at the DRE. Used for its purpose, an authorised security test included: legitimate use, no risk event.

**Why:** read literally, step 3 makes every normal working day an Abuse of Rights. The text above it already has the difference. The sentences that exploiting a flaw is never inside a grant gain "except in an authorised security test".

## Part C. Decisions

All decided on 30 December 2026. "Claude" means: Claude's recommendation, accepted by the owner.

| No. | Question | Decision | Decided by |
|---|---|---|---|
| C1 | What is the compromise of a `#9` step called? | System Compromise has two types, IT System Compromise and Human System Compromise (A2). | Owner |
| C2 | Does `#9.2` stay in the Attack row as an exception, or does it get a row of its own? | Keep it in the Attack row. A fifth row would suggest a different cause. | Claude |
| C3 | Does the grammar allow short forms for `#9` only, or `#X.Y` for all sub-clusters? | For all. The core already uses `#2.1` and `#8.1` in its tables. | Claude |
| C4 | How much detail goes into the core? | The test, the three boundary tests and two examples. The rarer cases stay in TLCTC+ §4.5. | Claude |
| C5 | Which version number? | v2.9. The counts change, so it is more than a correction of v2.8. | Claude |
| C6 | When is a `#9` step complete? | When the person acts, for example approves. If the bank then stops the payment, it is a near miss. | Claude |
| C7 | Can a business event follow without a data event? | No longer needed. Replaced by C15 on the same day. | Owner |
| C8 | Is violence `#9`? | A threat or force that makes a person decide is `#9`. Pressing a person's finger onto a sensor is not, because the person decides nothing. | Claude |
| C9 | Is fraud without any IT in scope? | No. `#9.2` needs an electronic channel, the telephone included. | Claude |
| C10 | A deceived manager endorses, then the clerk pays? | Two steps: the manager plain `#9`, the clerk `#9.2`. | Claude |
| C11 | A false invoice from a supplier's hacked mailbox? | `#9.2`, not `#10`. The clerk is deceived; no subverted artifact is accepted into the organisation's own systems. | Claude |
| C12 | An AI agent or cloud service misused with its own access? | `#1`. `#4` only if someone pretends to be another identity. | Claude |
| C13 | A person is tricked into granting an app access (OAuth)? | `#9.1 → #1`, if the app acts under its own name (B5). | Claude |
| C14 | How far does the core go with `#9.2`? | As little as possible. It is a compromise for NCSCs and CERTs; the details belong in TLCTC+. | Owner |
| C15 | Does fraud or extortion have a data event? | Yes, always `If`: the order or consent claims a free decision that was not there. This also holds for paying in advance after a mere threat. The core gets no direct way from a compromise to a business event. TLCTC+ leaves the `If` out as a simplification. | Owner |

## Part D. Other files that follow

These are not the core paper, but they have to change in the same release.

### TLCTC+ specification and proposal

**Done in the v2.9 draft on 31 December 2026:** TLCTC+ v0.12 (specification, proposal, grammar, record schema, validator, tests). It also contains C11 to C13, F1 and F11. Open for the release: the DOI of core v2.9, the page on tlctc.net with a new date, and the files that still name TLCTC+ v0.11 (glossary, operational enumeration, Ubiquiti record).

| Place | Change |
|---|---|
| §4.3, §4.4 | A `#9.2` step is complete when the person approves or orders the payment, no longer when the money has left (C6). A payment stopped by the bank is a near miss, not an attempt. Affects `attempt_record`, `averted_next` and the validator. |
| §4.5, point 1, gift cards, advance fee | The same: "once it has been executed" and similar words |
| §4.5, "Deceived includes threatened" | Add force that makes a person decide, and the finger on the sensor as the counterexample (C8) |
| §4.5, new cases | Electronic channel (C9), manager and clerk (C10), supplier's hacked mailbox (C11) |
| §4.5, point 6 | Plain `#9` also means: the action opened neither bridge |
| `R-BRE-EDGE` | Already explained as a simplification of TLCTC+ (§4.6, local since 30 December 2026). The rule stays and applies to `#9.2` only. |
| §4.5, last part | Remove the four points "beyond core v2.8" that the core has adopted |
| Everywhere | "Induced SRE" becomes "Human System Compromise", "direct SRE" becomes "IT System Compromise" |

### Application paper

| Place | Change |
|---|---|
| §4, §13 | They say that BRE tags are not part of the core. With A10 they are. |
| §5.1 | The SolarWinds path does not match the corrected record any more |
| §5.2 | The text says that credentials were harvested, but the `#9` step has no `[DRE: C]`. Check against the source. |
| §7 | Preventive functions: GOVERN also counts, indirectly, like IDENTIFY |
| §8 | GOVERN anchor of `#8`: remove "facilities governance". For `#9` the anchor needs the approval of payments as well, not only awareness. |
| §10, near miss | "no business impact" becomes "no BRE other than a reporting duty". The near miss is the event that happened, not the prevented next step. |
| §10, KRI | `#9.2` and plain `#9` get their own figures and do not count towards the cyber KRI |
| §10.2 | "the attacker wins the transition; the control is ineffective" is too strong (B7) |
| §10.3 | The row for VC-4 says "Prevention only". The core allows automatic isolation there. |
| §13 | A legal duty depends on the conditions of the law, not on one event alone |
| §13, example "one path, two regulators" | It starts the NIS2 duty at the `#9` step. NIS2 is about network and information systems, so it starts at the first IT System Compromise at the earliest, here `#4`. |
| §15 | Phishing-resistant MFA is shown against `#9`. It stops the `#4` that follows. |
| §16 | Agent that pays: `#1 + [DRE: If]`, then the BRE (C12, C15) |
| new: MISP | Add how TLCTC is used in MISP (owner, 31 December 2026): the official galaxy with the ten clusters, how `#9.1` and `#9.2` are recorded there, and that `#9.2` is not counted as cyber. Check at the same time whether the taxonomy file, the galaxy and the other integrations (STIX, Attack Flow, VERIS, SARIF, Sigma, skills) need `#9.1` and `#9.2`. The ten definitions do not change, so the published galaxy stays correct. |

**Decided by the owner on 31 December 2026:** the definition of `#1` stays as it is. "Or introducing foreign executable code" was considered and rejected: `#1` is often the step that brings the code in (`#1 → #7`), and R-EXEC and the boundary test already settle its execution. The core explains this in one sentence below the definition.

**Figures of the core, 31 December 2026:** Figures 2, 4, 5 and 6 are redrawn or corrected. In Figure 5 the KRI counts the risk events and the KCI measures the effectiveness of the controls (owner). At the release, replace the copies on the website and check the application paper, the README and the handbook against the new Figure 5.

### Glossary

**Already corrected and published on 30 December 2026**, because these entries contradicted v2.8: code flaws no longer "turn data into code" (Exploiting Server, Exploit Code, Buffer Overflow, Insecure Deserialization, Command Injection, SQL Injection, XXE); `→ #7` added for XSS and Process Injection; the wrong `#10` test in Domain Boundary Operator; R-SUPPLY with the subversion condition; Typosquatting, SBOM and SCA; MFA Fatigue `#1 → #9 → #4`, as in the handbook; Brute-Force and Password Spraying count only the successful login; USB Baiting, Evil Maid, Trojan, Watering Hole; the boundary operator on bridge steps; Eₙ notation; a value entered wrongly is `Ii`, by mistake or on purpose (decided by the owner); five wrong axiom numbers.

**With v2.9:**

| Entry | Change |
|---|---|
| Social Engineering, Business Email Compromise | "proposed" and "in TLCTC+" are out of date once the core has the bridges |
| New: IT System Compromise, Human System Compromise | The definitions from A2 |
| System Risk Event, Cyber Risk, Cyber Incident | As in A2 and A6 |
| Loss of Integrity — Misattributed State | Add the order or consent obtained by deception or coercion as an example (A5) |
| OAuth Attack | Consent phishing `#9.1 → #1` (B5) |
| Identity Theft | "always maps to #4" gets the condition from B2 |
| Detection Coverage Score | As in B7 |
| R-TRANSIT, R-SCOPE, Entitlement | As in B6, B8 and B9 |
| #8, RFID Skimming, TEMPEST, Van Eck Phreaking | As in B1 |
| Legal Risk Event | Add: "Not every Compliance Risk Event leads to one: it requires an external party that enforces, and that party's act is the trigger." |
| Near Miss | As in the application paper §10 |
| The four velocity classes | "Typical threat clusters" suggests that speed belongs to a cluster. It belongs to the transition between two steps. |
| PDF | Has to be rebuilt; it still has the old sentences |

### Everything else

| File | Change |
|---|---|
| Handbook (`tlctc-v2.0-whitepaper.md`) | The card and boundary tests of `#9`, the table of bridge clusters, the copy of the grammar, the sub-cluster table, Axiom X, R-TRANSIT-3 |
| Grammar (`tlctc-attack-path.abnf`) | Short forms (A10); BRE tag no longer an extension |
| Layer 3 schema | Allow the short forms in `cluster`. `TLCTC-09.10` already passes. |
| ATT&CK mapping | T1528: the consent phishing part becomes `#9 → #1`. Check the copies in the tools and in the Mandiant mapping. |
| Attack paths | `agent-btz-usb-2008.json` records `#8` when the USB stick was dropped, not when it was plugged in. Check. |
| Layered Event Modelling v1.0 | Stays as published. It has to be checked whether its use of "system" allows a person. |

## Part E. Not adopted

- A new definition of `#9`. The definition stays; A2 explains the compromise.
- Counting one action that opens both bridges only as `#9.1`. TLCTC+ records both in parallel.
- Payment above a clerk's own limit, or because of a threat to publish, as something other than `#9.2`.
- Kinds of fraud below `#9.2`, new data event codes, a fixed list of business events, a third type of compromise.
- A large notation for event graphs.

**Good, but separate work:** a small set of test cases that independent analysts classify without seeing the answers.

## Part F. What writing the draft showed

Decided while writing the draft of 30 December 2026. The owner confirmed all points on the same day.

| No. | Point | In the draft |
|---|---|---|
| F1 | A plain `#9` counts separately from both bridges. Then every existing record with `#9 → #4` would drop out of the cyber count. | One added sentence: where a plain `#9` enables a step of another cluster, it counts as `#9.1`. Old records and examples stay valid. |
| F2 | The first boundary test said "under the person's own valid authority". C15 says that this authority is missing, and a payment above a clerk's own limit is `#9.2` as well (Part E). | The words are removed. In R-SCOPE, "own authority to pay" becomes "own entitlement to pay". The TLCTC+ specification, the proposal, the glossary and the operational enumeration were corrected on the same day. |
| F3 | The statement of Axiom X in the dictionary is short and has no contradiction. | Only the sentence in the paper changes (B2). |
| F4 | §7.2 also says that `DCS_d < 1` with `DCS_c > 1` means "typically seen but not stopped", the same error as in B7. | "the detection target is met and the containment target is missed" |
| F5 | §7.4 repeats the old wording of R-TRANSIT-3. | Changed as in B8. |
| F6 | A person has no owner, so the definition of System Compromise did not cover the human type. | "the corresponding event at a person" |
| F7 | R-SCOPE had grown to 267 words, and §3.5 said the same thing in a code block. | The rule now has about 165 words, the paragraph after it 39 instead of 110, and the code block is removed. The content of A6, A7, B6 and B9 stays; the wording in the draft is the valid one. Confirmed by the owner. |
| F8 | The first pages have to be about TLCTC, not about its boundary (owner). | §3.5 becomes the new last chapter, Section 9 "The Boundary to Operational Risk", in a shorter form, together with System Failure and the entry points of §3.4. R-SCOPE keeps only the test of what an attack is (78 words). Glossary and references become Sections 10 and 11. Confirmed by the owner. |
| F9 | §3.4 was long and defined the Business Risk Event twice. It also said that the clock of a statutory deadline starts at awareness; under DORA the 4 hours start at classification. | About 935 words instead of 1,475, one definition, and "the law sets when it starts, often at awareness". The dictionary (`consequence_chain.edges`) changes in the same way. The old sentence also stands in the glossary, the application paper and `tlctc-traceability.md`; they change at the release, and the handbook has to be checked. Confirmed by the owner. |
| F10 | A review by GPT 6.3 Astra (30 December 2026) compared the draft with v2.8. The new parts had gaps: R-SCOPE no longer said that it comes first; no rule said why the app in consent phishing has no entitlement; the general definition of System Compromise did not cover a person; the tests of the two bridges left out coercion, changed data and the electronic channel; the glossary counted a plain `#9` as cyber; the payment was called an attack step in §4 and a BRE in §3.4; Appendix A did not name authorised security tests as a change of classification. | All corrected in the paper and the dictionary. The boundary tests of `#1` and `#4` now carry the condition of R-CRED ("to act as another identity"); this gap was already in v2.8. Small corrections in §3.4, Section 9 and the glossary; reference [16] is cited again. Confirmed by the owner. |
| F11 | §3.4 gives `If` to "an order or consent", but consent phishing had none. | Every consent obtained by deception or coercion carries `If`, an approved sign-in prompt included. Confirmed by the owner. TLCTC+ and the records have to follow at the release. |
| F12 | "Intends the outcome" left open what applies when a deliberate attack also has consequences nobody intended. | One sentence in Section 9: an attack stays an attack then. A general definition of "outcome" was dropped, because a planned change that takes a system down would no longer be Error in Use. |

**At the release** the boundary tests of `#1`, `#4` and `#9` are copied into handbook §4.1, where a build check refuses any difference. The references to core §3.5 in the glossary, TLCTC+, the application paper, the handbook and the dictionary-based files change to Section 9, and references to the core's §9 and §10 to §10 and §11.
