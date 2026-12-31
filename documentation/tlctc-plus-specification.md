# TLCTC+ Specification v0.12

## TLCTC-Anchored Digital-Harm Reporting Extension for NCSCs, CERTs, Regulators, and Financial-Crime Reporting

**Author:** Bernhard Kreinz  
**Base framework:** TLCTC v2.9 (dictionary `tlctc-framework.v2.9.json`, `tlctc_version` 2.9; core paper v2.9, version DOI follows with the release; concept DOI 10.5281/zenodo.20633176)  
**Extension version:** TLCTC+ v0.12  
**Status:** Draft for peer review  
**License:** CC BY 4.0  
**Core thesis:** Keep TLCTC pure. Extend the reporting layer.

> **v0.12 intent (aligned with TLCTC v2.9):** The core now has the two bridges of `#9` itself, so TLCTC+ no longer goes beyond it there. Five things change. (1) **A `#9` step is complete when the person acts** (§4.3). A payment that the person ordered and the bank then stopped is a completed `#9.2` step and a near miss; v0.11 called it an attempt. `averted_next` can therefore also name the payment that did not happen. (2) The core terms **IT System Compromise** (`#1` to `#8`, `#10`) and **Human System Compromise** (`#9`) replace the v0.11 terms *direct* and *induced* SRE. (3) **A consent obtained by deception or coercion carries `[DRE: If]`**, an approved sign-in prompt included. Only for `#9.2` does TLCTC+ leave the `If` out, because every `#9.2` step has it (§4.6). (4) §4.5 settles more cases: the electronic channel, force, manager and clerk, the supplier's hacked mailbox, access granted to an attacker's app, and AI agents. (5) `#9.1` and `#9.2` are now part of the core grammar. Record types, tracks and catalogue codes do not change. v0.11 records stay valid under their own version; §3 says what to check when one is converted.
>
> **v0.11 intent (retained; where v0.12 differs, v0.12 applies) (the two bridges of #9):** A deceived person can open a system to the attacker, or can hand over money. Both use the same weakness, so both are `#9`, but only the first is a cyber threat. Since v0.11 a `#9` step says which bridge was crossed: **`#9.1` Bridge into cyber** (`TLCTC-09.10`) or **`#9.2` Bridge into fraud or extortion** (`TLCTC-09.20`). The test is one question: *what does the deceived person's own action open to the attacker?* (§4.5, rule `R-BRIDGE-9`). `#9.1` leads to a further cluster step or a Data Risk Event; `#9.2` leads to a Business Risk Event. Cyber statistics count `#9.1`, fraud statistics count `#9.2`. The ten clusters, the definition of `#9` and the three record types do not change, and v0.10 records stay valid. A `pure_9_record` may now hold several `#9` steps, because one case can cross both bridges (sextortion: the pictures, then the payment). In four points this goes beyond core v2.8; §4.5 lists them. I propose the first three for the next core version; the fourth is a simplification of TLCTC+ (§4.6).
>
> **v0.10 intent (retained; TLCTC v2.8 & ENISA alignment):** Re-based TLCTC+ from TLCTC v2.7 to canonical **TLCTC v2.8** (`tlctc-framework.v2.8.json`), resolved formal ABNF and data-model defects, and aligned EU regulatory coverage for ENISA / EU CSIRT review: (1) **v2.8 KCI vs. KRI / Near Miss alignment (owner ruling 2026-12-08):** under core v2.8, an attempt stopped by a preventive control records no SRE, is no risk event, and is **KCI evidence** — never a near miss (a true **near miss** in v2.8 is an incident without real business impact: an SRE occurred, typically with a DRE or `averted_next`, and no BRE other than a reporting duty followed, counted in KRI; the wider NIS2/CRA legal term is bridged in §4.4). The third record type `[Attempt: …]` is therefore renamed from `near_miss_record` to **`attempt_record`** (rule `R-ATTEMPT`), keeping blocked attempts and unacted-upon lures strictly in KCI / warning / voluntary-threat statistics. (2) **v2.8 C2 & C3 & C1:** a normative edge may now start at **any event** meeting a norm's condition — **SRE, DRE, or preceding BRE** (e.g., NIS2 Art. 23 reporting duty arising at the SRE once significant; GDPR Art. 33 at the DRE); v2.8 replication groups (`×N`, `×~N`, `×?`, `×*`) are admitted in `compromise_record` paths; and §3 notes that v2.8 C1 moves certificate-validation weaknesses from `#5` to `#4` (`#2/#3 → #4` when broken in code). (3) **Formal ABNF & schema hardening:** converted `grammar/tlctc-plus-attack-path.abnf` to RFC 5234 prefix repetition (`*SP`, `1*SP`), added `REPL_GROUP`, fixed `CODE_FAMILY` so `BRE-3P.*` parses, fixed `IMPACT_VALUE` so multi-impact expressions with `= <value>` (§19.10) do not greedily swallow subsequent nodes, split `OPERATIONAL_BRIDGE` (`TLCTC-08/09/10.xx`) under `BRIDGE_CLUSTER` for `R-BOUNDARY`, aligned §10 with `PAR_GROUP` / `REPL_GROUP`, and published `json-schemas/layer-3/tlctc-plus-record.schema.json`. (4) **Consistency & EU/ENISA regulatory alignment:** removed retired pre-v2.7 phrases (`§8.3` stopping-rule wording; `BRE-REG.11` *"Triggered"* → *"Arisen"*), fixed `R-UNRES-2` → `R-UNRES-3`, fixed JSON Example 18.2 and Examples 19.5–19.6, added `timestamp_aware` / `timestamp_classified` (§17.2), `parents[]` (§17.6), and technical `held_by` values (§17.10); upgraded REPORT to **v0.3** with NIS2 Art. 23(4)(e) Progress Report, NIS2 Art. 30 Voluntary Notification, NIS2 Art. 23(1)/(2) Recipient Notification, and **§15.5 CRA** (`REPORT-CRA.*`) for ENISA's Single Reporting Platform; refined DORA clock semantics (§8.7); and positioned TLCTC+ alongside ENISA TF-CSIRT RSIT (§16).
>
> **v0.9 intent (retained):** Re-based TLCTC+ from TLCTC v2.5.1 to TLCTC v2.7, and added a third record type for near misses. Both core releases are classification-preserving: no existing record type, catalogue code or track changes, and every v0.8 record stays valid after its version fields are updated. From v2.6: a cluster step is recorded only if it succeeded (§4.3). A reported lure nobody acted on, or a blocked attempt, is therefore not an incident; but the attacker did act, and the application companion counts such events as **near misses** per cluster (its §10, Key Risk Indicators). v0.9 gives them a record of their own, the `near_miss_record` (§4.4), written `[Attempt: …]` so that the attempted step is an annotation, never a path step; it carries no SRE, DRE, BRE or Impact and never enters incident statistics. Where a path stopped because a later step was averted, `averted_next` names that step. Also from v2.6: #10 requires that the trusted third party or its artifact was subverted before acceptance (R-SUPPLY). From v2.7: a BRE is reached by a **causal** edge (brought about, after a Δt) or a **normative** edge (a duty arises or a norm is violated, no Δt); a statutory deadline such as the NIS2 24-hour early warning bounds the separate response process from awareness and is never a Δt; a BRE entered directly by a normative edge, with no cluster before it, is compliance risk outside TLCTC+; and the DRE stopping rule uses the v2.7 wording. The BRE edge kind is recorded in the data model (§17.6), not in the notation. The grammar gains one production, the near-miss record; the other productions are unchanged.
>
> **v0.8 intent (retained):** Three sharpenings of v0.7, none of which changes a record type, a catalogue code, or a track. (1) The record-type split is restated as a distinction between two **SRE kinds** — *direct* (any non-#9 step, #8 and #10 included: the system itself leaves its owner's control) and *induced* (#9: the departure is exercised through the manipulated person's action) — replacing the v0.7 wording "technical step vs. reached a person", which misdescribed the bridge clusters. (2) `+ [SRE]` becomes a deterministic **first-direct-SRE marker**, computable from the path; the v0.7 "decisive compromise" conflated the ontic position of a compromise with the reporting choice of which compromise a record foregrounds, and that choice now lives in its own field, `reporting_pivot_step`. (3) The minimal grammar is restructured so that SRE, DRE and Pattern are annotations of a step inside the path rather than tokens that syntactically follow the path; validator constraints V-1…V-6 are listed explicitly.
>
> **v0.7 intent (retained):** Re-based TLCTC+ from TLCTC v2.1 to TLCTC v2.5.1. Core v2.5.1 (§3.4) makes explicit that **every cluster step records its own System Risk Event** — including #9 — so a record type defined by "SRE absent" is no longer expressible. The two record types were kept, with the split moved from *SRE presence* to *path composition*. The DRE tree was aligned to the v2.5 refinements (`Ii`/`If`, `Av`/`Ac`), the cause-side partition (R-SCOPE) adopted as the scope boundary, and the R-CRED self-issued-identity proviso carried into the credential examples.
>
> **v0.6 intent (retained):** Collapsed the v0.5 three-case-class model into two structurally distinct record types (`compromise_record` and `pure_9_record`), aligning the prose with the formal grammar in §10. The former "Core" vs "Hybrid" split is retained only as descriptive language.

---

## 0. One-Sentence Definition

**TLCTC+ is a TLCTC-anchored reporting grammar that connects cyber causes and #9 digital-harm anchors to explicit SRE, DRE, Pattern, BRE, Impact, and Report structures without turning consequences, scams, crimes, actors, or reporting duties into threat clusters.**

---

## 1. Executive Summary

TLCTC+ is a reporting extension for cases that have a TLCTC anchor.

It supports two structurally distinct incident realities, split on the composition of the TLCTC path, and one record for the attacks that did not succeed:

1. **Compromise records** — a TLCTC attack path contains at least one cluster step other than #9, i.e. at least one **IT System Compromise**: the system itself is made to behave outside its owner's control (a function abused, a flaw exploited, a credential applied, a path intercepted, capacity exhausted, content executed, hardware reached, a trust artifact accepted). This single class covers cases historically described as "core cyber incidents" (cyber-side reporting interest, BRE-SVC.* / BRE-DATA.* / BRE-REG.* dominant) and "hybrid cyber-enabled harms" (consequence-side reporting interest, BRE-FIN.* / BRE-ENT.* / BRE-CUS.* dominant). The structural reality — a TLCTC path containing an IT System Compromise — is the same; the difference is downstream consequence dominance, captured in the BRE family selection.
2. **Pure #9 records** — the path contains only #9 steps, usually one: the case is digitally mediated and manipulation-driven, and no IT system is compromised by the attacker directly. The step says which bridge was crossed (§4.5): `#9.2` where the person handed over money, goods or a service (fraud or extortion), `#9.1` where the person opened a system or data and no other cluster step has followed, such as a password that was disclosed but not used. The #9 step still records a System Risk Event, a **Human System Compromise** (core §3.4): the person's decision is under the attacker's control. No step made a system misbehave; a person was made to act. No `+ [SRE]` marker is rendered.
3. **Attempt records** (v0.10; formerly `near_miss_record` in v0.9) — the attacker acted, but no step succeeded because a preventive control held: a lure delivered and reported without anyone acting on it, a campaign filtered before delivery, an exploit blocked. The attempted step is written inside `[Attempt: …]` and is not a path step; the record carries no SRE, DRE, BRE or Impact. A stopped attempt is **KCI (control-side) evidence**, not a risk event and not a near miss in the TLCTC sense (a TLCTC near miss is an incident record whose SRE occurred without real business impact, counted in KRI; NIS2 and the CRA use the word differently, see §4.4). Attempt records never enter incident or KRI statistics; for national centres they are usually the largest share of citizen reports and drive public warnings and voluntary threat notifications (e.g., NIS2 Art. 30).

Under TLCTC (since v2.5.1) "no SRE" means "no cluster" (Failure, Error in Use, Abuse of Rights — see §5). An incident record therefore always has at least one SRE; what distinguishes the two incident record types is the type of System Compromise the path contains: an IT System Compromise, or only a Human System Compromise. The distinction is not between "technical" and "human" steps: #8 and #10 are bridge clusters, and both produce an IT System Compromise.

The phrase "hybrid cyber-enabled fraud" remains a useful descriptor for compromise records with consequence-side dominance, but it is not a separate record type.

TLCTC+ is not a new threat taxonomy. It does not add an eleventh cluster. It does not redefine ransomware, romance scams, account takeover, payment fraud, data breach, or outage as threats. Those are labels, outcomes, or reporting categories. The cause-side threat remains the TLCTC path.

TLCTC+ adds a controlled reporting grammar around the TLCTC path:

```text
TLCTC cause path
+ [SRE]
+ [DRE: C|I|Ii|If|A|Av|Ac]
[Pattern: ...]
+ [BRE: ...]
+ [Impact: ...]
+ [Report: ...]
```

Pattern is cause-side metadata and uses bracket-only notation. SRE, DRE, BRE, Impact, and Report are event or consequence annotations and use additive notation. `+ [SRE]` marks the first IT System Compromise; every cluster step records its own SRE whether or not the marker is rendered (§8.2).

An attempt record has no path, and its record says so in its first token:

```text
[Attempt: #X ...]
[Pattern: ...]
+ [Report: ...]
```

---

## 2. Why Peer Groups Should Care

### 2.1 NCSCs, CERTs, and CSIRTs

NCSCs and CERTs receive heterogeneous reports: malware, outages, phishing, account takeover, romance scams, payment diversion, ransomware, supplier incidents, and citizen harm. TLCTC+ lets them keep one intake grammar without pretending all of these are the same type of event.

**Value:** cleaner triage, better national statistics, stronger warning products, and clearer referral logic between cyber, fraud, consumer-protection, and law-enforcement workflows.

### 2.2 Financial Regulators, Central Banks, and Supervisors

Payment fraud and ICT incidents are often reported through impact categories, authorization status, and procedural reporting stages. TLCTC+ separates the cause path from the fraud/event label and the measured impact.

**Value:** compatible fraud reporting without losing root-cause clarity; better distinction between victim-authorized payments, attacker-executed transactions, system compromise, and pure manipulation.

### 2.3 Banks, PSPs, Fintechs, and Fraud Teams

Fraud teams need labels such as APP fraud, invoice fraud, CEO fraud, mule recruitment, and fake support scams. Security teams need TLCTC cause paths. Risk teams need impact, loss, and obligation data.

**Value:** one case record can serve fraud operations, cyber security, operational risk, compliance, and management reporting without flattening all semantics into “external fraud.”

### 2.4 SOC, CTI, and Incident Response Teams

SOC and CTI teams need cause-side attack paths, not only business labels. A "BEC case" may be a `pure_9_record` (#9 only, no IT system compromised by the attacker), a `compromise_record` dominated by BRE-FIN.* (cyber-enabled fraud, formerly "hybrid"), or a `compromise_record` dominated by BRE-SVC.* (operational impact, formerly "core") — depending on the actual chain (`#9.2`, `#9.1 + [DRE: C]`, `#9.1 → #4`, `#9.1 → #7`, or `#10 → #7`).

**Value:** investigation and detection remain tied to real attack steps; indicators and controls map to the cause lane, not to the reporting label.

### 2.5 GRC, Operational Risk, and Enterprise Risk Management

Operational-risk taxonomies often consume loss-event and consequence labels. TLCTC+ provides the cyber/digital-harm portion while explicitly excluding the three non-cyber rows of the cause-side partition (Failure / external event, Error in Use, Abuse of Rights — core §9, R-SCOPE). Internal fraud inside a conferred mandate is Abuse of Rights, not #1, and is out of TLCTC+ scope even when the consequence looks identical to a cyber-enabled fraud.

**Value:** better bridge between cyber risk and OpRisk without forcing cyber threats into broad loss-event buckets.

### 2.6 Law Enforcement and Fraud / Financial-Crime Units

Law-enforcement categories are legal and investigative categories. TLCTC+ does not replace them. It gives a technical-causal and reporting structure that can coexist with criminal-law labels.

**Value:** clearer distinction between manipulation narrative, identity compromise, transaction event, loss amount, and reporting/referral status.

### 2.7 Insurers, Actuaries, and Loss Modelers

Loss modeling needs consistent separation between cause, event, consequence, and measurement.

**Value:** better scenario construction, cleaner aggregation, and fewer ambiguous labels such as “ransomware loss” or “fraud loss” that hide different causal paths.

### 2.8 Standards Bodies, Researchers, and Framework Designers

Existing frameworks often mix causes, outcomes, actors, and control failures. TLCTC+ demonstrates how to extend reporting semantics without mutating the underlying threat taxonomy.

**Value:** a reusable grammar for harmonization work, comparative reporting, and empirical incident datasets.

---

## 3. Version and Catalogue Status

```text
Specification document version:   TLCTC+ v0.12
Base framework:                   TLCTC v2.9 (dictionary tlctc_version 2.9)
PATTERN catalogue version:        v0.2.1 (disambiguates PATTERN-FIN.18 vs PATTERN-EXT.11)
BRE catalogue version:            v0.5   (adds BRE-FIN.17-.19; BRE-DATA family §13.10 since v0.4)
IMPACT catalogue version:         v0.2
REPORT catalogue version:         v0.3   (adds NIS2 Art. 23(4)(e)/Art. 30/Art. 23(2) & §15.5 CRA SRP)
JSON Schema:                      json-schemas/layer-3/tlctc-plus-record.schema.json
ABNF Grammar:                     grammar/tlctc-plus-attack-path.abnf
```

BRE catalogue v0.4 is a catalogue release within TLCTC+ v0.9: the catalogues are versioned independently of the document. It adds the `BRE-DATA` family, which earlier versions named (§4.1.1, §13.4) without cataloguing, and five catalogue rules for it (D-1…D-5). No existing code is changed, renumbered or removed, and no grammar production changes: `BRE-DATA.11` already parses as a BRE code. Every v0.9 record stays valid.

v0.12 re-bases the profile on TLCTC v2.9. No catalogue changes. v0.11 added the two bridges of `#9` (§4.5) and, in BRE catalogue v0.5, three codes for `#9.2` cases that had none: a card payment (`BRE-FIN.17`), cash handed over (`BRE-FIN.18`) and goods or services handed over (`BRE-FIN.19`). Since core v2.9 both bridges are sub-clusters of the core.

v0.9 re-bases the profile from TLCTC v2.5.1 to TLCTC v2.7, carries the v2.6 and v2.7 doctrine that a reporting profile must state (successful steps only, the subversion test for #10, causal and normative BRE edges, deadlines from awareness), and adds the `near_miss_record`. v0.8 sharpened the v0.7 re-base (direct/induced SRE kinds, deterministic marker plus `reporting_pivot_step`, step-level grammar); v0.7 re-based the profile from TLCTC v2.1 to TLCTC v2.5.1 and changed the record-type split criterion from SRE presence to path composition (see the intent boxes and §23). None of them adds, removes, or renumbers catalogue entries. The v0.5 catalogue decisions remain in force.

`framework_version` in a v0.12 record is `"2.9"`, in a v0.10 or v0.11 record `"2.8"` (`"2.7"` remains accepted for existing v0.9 records, which keep `tlctc_plus_version` `"0.9"`, the record type `near_miss_record` and the BRE field `parent`; the two version fields always go together, and the names of different versions are not mixed in one record). TLCTC v2.9 changes some classifications (core Appendix A); the list below names those that matter here. TLCTC v2.8 is classification-preserving except for change C1: certificate-validation weaknesses classified `#5` under v2.7 move to `#4` (or `#2/#3 → #4` when a designed check is broken in code). Existing v0.9 records migrate to v0.10 by updating the version fields, renaming `near_miss_record` → `attempt_record` where no step succeeded, re-checking any certificate-validation steps against v2.8 C1, and adopting `timestamp_aware` / `parents[]` where applicable. The v2.3 and v2.4 dictionaries are frozen records; records since v0.10 MUST NOT declare them.

v0.11 records stay valid under their own version; nobody has to convert them. Converting one means looking at the case again:

- a payment that the person ordered and that was stopped before execution is a `#9.2` step, no longer an attempt: an `attempt_record` becomes a `pure_9_record`, and `averted_next: "#9.2"` becomes a `#9.2` step with the payment in `averted_next` (§4.3). Where the person did not order it, nothing changes;
- a `#9.2` that was left out because nobody knew whether the money had left is written now, with a BRE of status `open` (§4.3);
- a consent obtained by deception or coercion gains `[DRE: If]` on its `#9.1` step;
- access granted to an attacker's app is `#9.1 → #1`, no longer `#9.1 → #4 → #1`, where the app acts under its own name;
- a `#9.2` without any electronic channel is no TLCTC+ step (§4.5);
- `sre.kind` is `it_system` or `human_system` instead of `direct` or `induced`.

v0.10 records stay valid under their own version; nobody has to convert them. Converting one means looking at the case again, not only at the version number:

- choose the bridge of each `#9` step, also in `attempted_step` and `averted_next`, with the test in §4.5; where the evidence does not show it, the step stays `#9`;
- give a payment the victim was deceived into making its own `#9.2` step, also where v0.10 attached it to an earlier step (for example after a mailbox takeover), and link the BRE to it;
- remove a DRE from a step that only handed over value;
- list the steps in `tlctc_steps[]`, which v0.11 requires, and check the references;
- name the step of every DRE in `linked_to_step` (V-11), and give the BRE of each `#9.2` step `edge: "causal"` and its `linked_to_step` (V-9);
- describe every unresolved step (R-UNRES-8) and every `#9.1` step of a `pure_9_record` that has neither a DRE nor `averted_next` (V-10).

An operational number such as `TLCTC-09.10` in an older record says nothing about the bridge.

---

## 4. Scope

TLCTC+ covers exactly three record types: two incident record types, split on the composition of the TLCTC path (§4.1, §4.2), and the attempt record for attacks in which no step succeeded because a preventive control held (§4.4). Every cluster step records an SRE, so the split cannot be "SRE present / absent"; it is the **type of System Compromise** the path contains (core §3.4). Every step other than #9 records an *IT System Compromise* — the system itself departs from its owner's control. A #9 step records a *Human System Compromise* — the person's decision is brought under the attacker's control by deception or coercion. What a `#9` step opens, a system or a wallet, is a second and separate question, answered by its bridge (§4.5). Bridge topology is not the criterion: #8 and #10 are bridge clusters and produce an IT System Compromise.

### 4.1 Compromise Record

The TLCTC path contains at least one non-#9 cluster step, hence at least one IT System Compromise. The **first IT System Compromise** in path order is marked `+ [SRE]` (status `observed`, `confirmed`, `disputed`, or `retracted`; epistemic uncertainty about the step itself is expressed on the step per core §7.7, not by omitting the marker). The marker is an ontic statement — *here a system first left its owner's control* — and is fully determined by the path. Which compromise a record chooses to foreground for reporting is a separate, representational choice recorded in `reporting_pivot_step` (§17.4), never in the marker.

Canonical chain:

```text
TLCTC path (n steps, n SREs) → first IT System Compromise → DRE* → BRE* → Impact* → Report*
```

This single class covers two reporting flavors that are structurally identical:

**4.1.1 Cyber-side dominance** (formerly "core cyber incident") — the reporting interest is technical compromise, service impact, or regulatory notification. Dominant BRE families: BRE-SVC.*, BRE-DATA.*, BRE-REG.*, BRE-ORG.*.

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]
+ [BRE: BRE-SVC.11 Payment Function Unavailable]
```

**4.1.2 Consequence-side dominance** (formerly "hybrid cyber-enabled harm") — the reporting interest is fraud, citizen harm, identity harm, or downstream financial consequence. Dominant BRE families: BRE-FIN.*, BRE-ENT.*, BRE-CUS.*.

```text
#9.1 ||[email][@External→@Org]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C] → #4 + [SRE] → #1 + [DRE: If] → #9.2 ||[email][@External→@Org]||
+ [BRE: BRE-ENT.13 Email Account Takeover Harm + BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 80,000]
```

This case crosses both bridges. The first person gives away the mailbox password (`#9.1`). The attacker signs in (`#4`) and sends an invoice with the mailbox's own function (`#1`); the message claims an origin it does not have (`If`). A second person believes it and pays (`#9.2`).

The 4.1.1 / 4.1.2 distinction is descriptive, not normative. Both are `record_type = compromise_record`. The dominant BRE family is the observable artefact that lets analysts and statistics consumers tell them apart; it is not a record_type axis.

### 4.2 Pure #9 Record

The path contains only #9 steps, usually one. The manipulation is digital or digitally mediated, the telephone included. No IT system is compromised by the attacker directly; the digital harm is anchored on #9 Social Engineering. There is no IT System Compromise, so `+ [SRE]` is not rendered.

The #9 step's own SRE is a **Human System Compromise** (core §3.4): at the moment the person acts, their decision is under the attacker's control. This holds for both bridges. With `#9.2` the payment system works as designed and is not compromised. The SRE is the loss of control, the BRE is what it brings about: the transfer, the delivery, the service. Both may fall in the same moment.

**Fraud or extortion (`#9.2`)** is the main case: the person ordered a payment, or handed over goods or a service. The step leads directly to the BRE. Its data event, `If`, follows from the bridge and is not written (§4.6).

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

**A bridge into cyber with no other cluster step behind it (`#9.1`)** is the other case: the person disclosed data or a secret, granted access, changed a record, or started something a control then stopped. The DRE hangs off the `#9.1` step's own SRE, so the core chain SRE → DRE is preserved:

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C]
```

If the disclosed credential, token, or identity artifact is later used, the case transitions to a `compromise_record`:

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11] + [DRE: C]
→ #4 + [SRE]
```

Credential acquisition is classified by the enabling cluster. Credential use is #4 provided the identity claimed is not the presenter's own (R-CRED). A credential the target system itself issued to the attacker through a designed enrolment function is not #4 when used; where the enrolment granted an identity or permissions outside their intended population or scope, the enrolment step is #1 (fictitious self-registration: `#1`; enrolment completed as an existing identity: `#1 → #4`).

### 4.3 Successful Steps Only

A cluster assignment asserts the step's SRE, so a TLCTC+ path contains only steps that succeeded (core §3.4, since v2.6). An attempted step stopped by a preventive control records no SRE, is no risk event, and is not a step of the path. A stopped attempt is **KCI (control-side) evidence**, not a KRI risk event and not a near miss. (NIS2 Art. 6(5) uses "near miss" in a wider sense that includes prevented events; see §4.4.)

For a #9 step, success means the manipulation produced the unsafe action it aimed at: the person paid, disclosed, installed, approved, or otherwise acted. A lure that was received and recognised, reported but not acted on, or filtered before delivery, is not a #9 step. Counting it as an incident would turn a measure of control success into a count of compromises. It is recorded as an `attempt_record` instead (§4.4).

**A #9 step is complete when the person acts** (core §3.4). For `#9.2` that is the moment the person orders the payment or hands over the value, not the moment the money arrives. What happens to the payment afterwards belongs to the consequence side:

| After the order | Record |
|---|---|
| The payment was executed | `#9.2` and its BRE, for example `BRE-FIN.11`. Money recalled or refunded afterwards does not undo it. |
| The payment was stopped before execution, by the bank or by the person | `#9.2` without a payment BRE. `averted_next` names the payment that did not happen, for example `"BRE-FIN.11"`; where further steps followed, the field stands on the step itself (§17.3). Without other harm this is a near miss (§4.4). |
| Nobody knows yet | `#9.2`, and in the structured record its BRE with `status: open`. The notation leaves an open BRE out. It is counted in no loss figure until it is confirmed. |

The step is therefore written at once. Reporting deadlines do not wait for the bank's answer.

The same applies inside a path: where a later step was attempted and averted, the path ends at the last step that succeeded, and the averted step is named in `averted_next` (§17.3), never written as a step. A demand for money that the person did not follow after an earlier step had succeeded is such a case: `averted_next: "#9.2"`.

### 4.4 Attempt Record (and Near Misses)

An `attempt_record` (renamed from `near_miss_record` in v0.10 to align with TLCTC v2.8) records an attack in which the attacker acted but a preventive control held before any step succeeded. Because no System Risk Event occurred, the stopped attempt is **KCI evidence** (measuring preventive control effectiveness, block rates, and recipient recognition) — never an incident and never a KRI near miss. An `attempt_record` has:

- one **attempted step**, classified by the cluster the attack aimed at and written inside `[Attempt: …]`, so that it is an annotation and not a path step. Bridge clusters keep their boundary operator (R-BOUNDARY);
- an optional **Pattern**, which carries the narrative for public warnings;
- optional **Report** annotations, such as a citizen report, public-warning flag, or voluntary cyber-threat notification (e.g., `REPORT-NIS2.17`, `REPORT-CRA.14`);
- in the data model, **which control held** (`held_by`) and **where the attack stopped** (`stopped_at`: at `delivery`, before it reached the target, or at the `target`, where the person did not act or a control stopped the action before it took effect). Both are required (V-7).

It has no SRE, no DRE, no BRE and no Impact (`R-ATTEMPT`): nothing left its owner's control, so the consequence chain never began.

```text
[Attempt: #9.1 ||[messaging][@External→@Citizen]||] [Pattern: PATTERN-ID.13 Fake Login Portal]
+ [Report: REPORT-NCSC.11 Voluntary NCSC/CERT Report Filed]
```

Attempt records arrive in volume. A record MAY stand for one campaign rather than one message, with `campaign_id` and `report_count` in the data model (§17.10), so that a thousand forwarded copies of the same text message are one record with a count.

Attempt records never enter incident or KRI statistics. They feed technical **Key Control Indicators (KCIs)** per cluster (block rates, filter catch rates, share of lures recognised by recipients), public warnings, and voluntary threat notifications.

**Near misses (incidents without real business impact).** In TLCTC, since v2.8, a **near miss** is an incident record (`pure_9_record` or `compromise_record`) in which a System Risk Event *did* occur — typically with a Data Risk Event — but no real business impact followed because a later control held or the attacker went no further: no BRE is recorded **other than a reporting duty**. A reporting duty (`BRE-REG.11`, `BRE-REG.17`) is reached by a normative edge and may arise at the SRE itself (§8.5), so it does not show that the business was harmed; a reportable incident can still be a near miss. The credential-phishing case is the standard example: the credential was disclosed (`#9.1 + [DRE: C]`), the victim reported it, and the password was reset before the attacker presented it, averting `#4`. That is a `pure_9_record` with `averted_next: "#4"`: it counts as a `#9.1` **near miss** in the cluster's KRI (an incident without real business impact), while `averted_next: "#4"` records KCI evidence for the `#4` control that held. The second standard example is a stopped payment: a clerk is deceived into ordering a transfer (`#9.2`), and the bank holds it back. That is a `pure_9_record` with `averted_next: "BRE-FIN.11"`: a near miss in the figures for fraud or extortion, not in the cyber KRI, and KCI evidence for the bank's control. `averted_next` is set only where a control is known to have held — a credential revoked, a login blocked by MFA, an execution stopped by an allowlist, a payment held back — not merely because the next step has not been observed yet. The same holds for the near miss itself: in a case still under investigation, a missing BRE does not yet show that no harm was done.

**"Near miss" in EU law is a different term.** NIS2 Art. 6(5) defines a near miss as an event that could have compromised the availability, authenticity, integrity or confidentiality of data or services, but that was successfully prevented from materialising or did not materialise; the Cyber Resilience Act uses the same definition (Art. 3(45)). The legal term therefore includes prevented events, which TLCTC counts as KCI evidence and not as near misses:

```text
TLCTC+ record                                   TLCTC term             NIS2 / CRA term
attempt_record (no step succeeded)              attempt, KCI evidence  usually a near miss (Art. 6(5))
incident record, at most a reporting duty       near miss, KRI         often already an incident (NIS2 Art. 6(6))
```

An `attempt_record` can therefore be filed as a *near miss* under NIS2 Art. 30 or CRA Art. 15 (`REPORT-NIS2.17`, `REPORT-CRA.14`) without becoming a near miss in TLCTC statistics. Wherever this document says "near miss" without naming a law, it means the TLCTC term. Which legal category an event falls under is decided by the regime, not by the record type.

### 4.5 The Two Bridges of #9

A manipulated person can open one of two bridges. The weakness is the same on both, human susceptibility to manipulation, so the cluster is the same. What lies behind the bridge differs, and so do the people who have to act.

| | `#9.1` Bridge into cyber | `#9.2` Bridge into fraud or extortion |
|---|---|---|
| Operational ID | `TLCTC-09.10` | `TLCTC-09.20` |
| What the person's action opens | a system or data: access (logical or physical), a secret, execution of code, a changed setting or record, disclosed protected data | money, goods or a service, ordered or handed over by the person |
| Channel | any | electronic, the telephone included |
| What comes next | usually a further cluster step (`#4`, `#7`, `#1`, `#8` …) or a DRE | a BRE, directly from the step's Human System Compromise |
| DRE on the step | yes, where data changed state, and `If` for a consent obtained by deception or coercion | always `If`; it follows from the bridge and is not written (§4.6) |
| Counted as | cyber | fraud or extortion, not a cyber threat |
| Examples | password on a fake login page; remote-access tool installed; MFA prompt approved; customer list sent out | romance scam payment; CEO fraud; gift card codes sent under threat |

**The test: what does the deceived person's own action open to the attacker?** Deceived includes threatened: a threat manipulates as well, and it need not be false. Force that makes a person decide counts too. Pressing a person's finger onto a sensor does not: that person decides nothing, so it is no `#9`. The action decides. The story of the lure, the size of the loss, the damage at the end and what the attacker finally wanted do not (Axioms III and IV). A stolen password is `#9.1` even if the attacker only wants money, and even if the password is never used.

Consequences of the test:

1. **Approving is not one case.** An approved MFA prompt opens an account: `#9.1 + [DRE: If]`. A payment that the person ordered is `#9.2`, complete with the order (§4.3). If the attacker entered the payment order, with stolen card data or in the victim's session, and the victim only reads out the code or confirms the prompt, that opens the account to somebody else's order: `#9.1`, with `C` for a code read out and `If` for a prompt confirmed. The payment is then the attacker's (point 3). Who entered the order is in the bank's log.
2. **Both bridges in one case are two steps.** A romance scam payment is `#9.2`; if the same victim later gives away a password, that is a second step, `#9.1`, and its use is `#4`. In sextortion the pictures sent are `#9.1 + [DRE: C]` and the payment under threat is `#9.2`. Write `→` between them only where the first step led to the second. Where one act does both at once, for example paying in a fake shop that also takes the card details for itself, neither led to the other: write them in parallel, `(#9.2 … + #9.1 … + [DRE: C])`. The data every payment needs to be processed is not a `#9.1`.
3. **A payment the attacker makes is not `#9.2`.** Where the attacker uses stolen access to move the money, the step is `#4`, `#1` or `#7`, and the payment is unauthorized (`BRE-FIN.21`–`.24`). Where a person is deceived into making it, the record needs a `#9.2` step before the payment event (`BRE-FIN.11`–`.14`, `.16`–`.19`), even late in a longer path. The exceptions are point 4 (the payment follows from a changed record) and point 5 (ransom).
4. **A changed record is `#9.1`.** A clerk deceived into replacing a supplier's bank details has altered data first: `#9.1 + [DRE: Ii]`. The payments that later go to the wrong account follow from the wrong record and are no `#9.2`. The same holds for an employee's account in the payroll and for a SIM card that a deceived operator assigns to the attacker. A clerk deceived into paying one false invoice has paid: `#9.2`. Entering that invoice for payment is part of paying it, also where a second person releases the same order; `#9.1` needs a change to standing data that later payments use.
5. **A ransom paid to undo or stop damage that is already there is not a new `#9.2` step.** Paying to get encrypted data back follows from the lost access and stays a BRE (`BRE-DATA.34 → BRE-FIN.12`, §13.10). This also holds where the same payment is meant to prevent publication, and for a payment to end a flooding attack (`#6`) that is still running. A payment made because of a threat alone is `#9.2`, whether the attacker really holds the data or not: sextortion, a threat to flood a service, or a threat to publish, also where the encrypted data was already restored from a backup.
6. **If the evidence does not show the bridge, or the action opened neither, write `#9`.** It is not a third bridge. Where the bridge is only unknown, `#9` is replaced when the evidence allows. A manager who is deceived into endorsing an invoice has opened neither: nothing is paid until the clerk acts. Where a plain `#9` enables a step of another cluster, the bridge is shown and it counts as `#9.1` (core §4).

**Cases that are easily read two ways:**

| Case | Record |
|---|---|
| Fake shop, card payment, nothing delivered | `#9.2`. Add a parallel `#9.1 + [DRE: C]` only where the evidence shows that the attacker got reusable card data: through a card form of their own, or because the card was used again. Paying through a normal payment provider does not show it. Card data taken and no payment made: `#9.1 + [DRE: C]` alone. A missing delivery alone proves no deception; it can be a commercial dispute. |
| Gift cards | `#9.2` once the person sends the codes. The code is the value itself, not a secret that opens a system. Cards bought and the codes kept: nothing has been handed over yet, no step. Codes sent and blocked before anyone used them: a near miss. |
| Advance fee | `#9.2` with the first payment. Whether the promised prize would have come does not matter. Several payments in the same scheme are one step, with the total as Impact, also where the reason changes (fee, customs, lawyer). A new scheme after the first one has ended, such as a recovery scam (`PATTERN-FIN.17`), is a new step. |
| Money mule | Passing the money on without knowing: `#9.2` (`BRE-FIN.16`). Giving the attacker access to the account: `#9.1`. Agreeing, or only receiving money: no step yet. A person who knows is not a victim of `#9`. |
| MFA prompt approved after many prompts | `#9.1 + [DRE: If] → #4` where the sign-in is evidenced, otherwise `#9.1 + [DRE: If]`. |
| SIM swap by a deceived operator | `#9.1 + [DRE: Ii]`: the operator changed a record. Using the codes that then arrive is `#4`. |
| Identity document sent to a scammer | `#9.1 + [DRE: C]`. Its later use, where evidenced, is `#4`, or `#1 → #4` where a new account is opened in the victim's name (R-CRED). |
| Payment code read out, or a payment prompt confirmed | `#9.1` where the attacker had entered the payment; the payment is `#4` or `#1`, unauthorized (`BRE-FIN.21`–`.23`). `#9.2` where the victim entered it. |
| Name, address or telephone number given in a chat | No step of its own. |
| Remote-access scam | `#9.1` for letting the attacker in, with `If` where the victim approved the session; `#7` if foreign code runs, `#1` if a legitimate tool is abused. Whoever enters the transfer decides the rest: the attacker `#1`, also where the victim confirms it with a code (one more `#9.1`); the victim `#9.2`. |
| Sextortion, attacker already had the pictures or invented them | Only `#9.2`, once paid. How real pictures were obtained is a separate step, if it is known. |
| Threat to publish stolen data | The payment is `#9.2`. The theft is recorded with its own steps, not derived from the threat. |
| Access granted to an attacker's app (OAuth consent) | `#9.1 + [DRE: If] → #1`. The app acts under its own name, so nobody is impersonated and there is no `#4`. Where the attacker obtains a session or token and acts as the person, as in device code phishing, the use is `#4`. |
| A deceived manager endorses an invoice, the clerk then pays it | Two steps: the manager `#9`, the clerk `#9.2`. |
| False invoice from a supplier's hacked mailbox | `#9.2`, not `#10`. The clerk is deceived; no subverted artifact is accepted into the organization's own systems. How the mailbox was taken over is recorded with its own steps, if it is known. |
| Fraud face to face, without any electronic channel | No TLCTC+ record. |
| An AI agent or cloud service is misused with its own access, for example to pay | No `#9`, because no person was deceived: `#1 + [DRE: If]`, then the payment as BRE. `#4` only where someone acts as another identity. |

**The bridge is not the record type.** The record type follows from the whole path. A `compromise_record` often starts with `#9.1`, but it can start with `#10` or `#2`, and it can contain `#9.2`. A `pure_9_record` holds only `#9` steps: usually one `#9.2`, sometimes a `#9.1` that no other cluster step has followed, sometimes both.

**Whose action is checked for entitlement.** R-SCOPE (§20, step 1) asks about the attacker's manipulation, and nobody granted that. The deceived person's own entitlement to pay does not turn the case into Abuse of Rights or Error in Use. What makes the step `#9.2` is that the person hands over the value. An employee who knowingly misuses a mandate was not deceived, and the case is Abuse of Rights.

**Relation to the core.** Since v2.9 the core defines both bridges, their boundary tests, the two types of System Compromise and the separate counting (core §3.3, §3.4, §4, §9). This section only adds cases. One difference in notation remains: the core writes `#9.2 + [DRE: If]`, TLCTC+ leaves the `If` out and lets the BRE follow directly (§4.6). Moving a `#9.2` step between the two means adding or dropping this one tag.

A tool that only knows core v2.8 can read both steps as `#9`. It must not add a `#9.2` to its cyber count. Whether a `#9.2` case has to be reported is decided by the regime: a law may ask for "cyber fraud" under its own terms, and the record answers with the same step.

### 4.6 Remark: `#9.2` Is a Compromise

This section explains the status of `#9.2`. It changes no rule.

**Why it exists.** In public debate, in statistics and in many laws, "cyber" and "digital crime" are mixed. National centres receive both and need one place for both. `#9.2` is my concession to this situation. TLCTC remains a taxonomy of cyber threats, and TLCTC+ does not turn it into a taxonomy of crime.

**The two could be separated strictly.** Fraud would then go to the fraud desk and the police, and only cyber cases to the CSIRT. In practice they converge. A realistic case: a contact starts romantically and gains the victim's trust. The victim gives away a password. The attacker signs in, uses the functions of the account to collect more private data, and then threatens to publish it. The victim pays.

```text
#9.1 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [DRE: C] → #4 + [SRE] → #1 + [DRE: C]
→ #9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-EXT.12 Data Leak Threat]
+ [BRE: BRE-FIN.12 Authorized Crypto Transfer Made]
```

A strict separation would cut this case in two, and neither half would explain it.

**In a layered event model each of these cases has a data event as well.** The model asks at each layer what happened there: to control (SRE), to data (DRE) and to the business or the person (BRE). What looks like pure fraud then shows a record that claims an origin or an authority it does not have, `[DRE: If]`. The record is the payment order, or the person's consent where nothing is written down. It says that the person decided freely. In fact the attacker made the decision, by deception or by coercion. Since v2.9 the core says the same (core §3.4).

| Case | Data Risk Event | Business Risk Event | Impact |
|---|---|---|---|
| Fraud in an online shop | `If`: the order claims a free decision; it was obtained by deception, because the shop and its seller do not exist | a fraudulent payment is executed | personal financial loss |
| Paying in advance after a mere threat, for example to flood a service | `If`: the order claims a free decision; it was coerced | the payment is made under threat | financial loss |
| Extortion with stolen private data | first `C`: the private data was disclosed; then `If`, as above | the payment is made under threat | personal financial loss |
| Money laundering | `If`: the records claim a legal origin the money does not have | the transfer is accepted and executed | depends on the case |

The cause is classified separately, as always. Not every such data event has a cluster step before it.

**Is that a state or only a story?** A Data Risk Event is read off the record, never off the story behind it (§8.3). Missing authority is a state, and it is checked in practice: when the case becomes known, police and banks mark the payment as fraudulent or extorted, and the target account is flagged for suspected money laundering. The marking confirms the state, it does not create it. The word "Authorized" in codes such as `BRE-FIN.11` has its meaning from payment law: the person entered the order themselves. It does not say that the decision was free.

**Nothing is lost by leaving the `If` out.** Every `#9.2` step has it, whether the payment was executed or stopped. It follows from the bridge, so TLCTC+ does not write it. On a `#9.1` step it is written, because there it does not follow: a password read out has `C`, an approved prompt has `If`.

**Why TLCTC+ does not write it yet.** It needs a common understanding of layered event models, and that does not exist today. Two centres would record the same shop fraud differently, one with `If` and one without, and their figures could not be compared. The rule therefore stays simple: a `#9.2` step is written without a DRE, and the BRE follows directly (§4.5, `R-BRE-EDGE`). My paper *Layered Event Modelling* (DOI 10.5281/zenodo.23438101) describes the model behind this remark. Once that understanding exists, `#9.2` can be reviewed and may no longer be needed.

---

## 5. Explicit Non-Scope

TLCTC+ v0.12 does **not** cover:

- the three rows of the TLCTC cause-side partition that are not attacks (core §9, R-SCOPE): Failure / external event, Error in Use, and Abuse of Rights — none has a cluster, none has a System Risk Event, and Abuse of Rights enters the consequence chain at the DRE;
- fraud and extortion without any electronic channel (§4.5);
- compliance events entered directly by a normative edge with no cluster before them (core §9, entry points) — for example a norm amended so that an unchanged process becomes non-compliant;
- complete enterprise operational-risk taxonomies;
- criminal-law classification;
- law-enforcement investigative taxonomies;
- actor attribution taxonomies;
- control-failure taxonomies;
- an ORE notation;
- new TLCTC top-level clusters.

Incorrect:

```text
[ORE: Batch Failure] → [BRE: Payment Function Unavailable]
```

Incorrect:

```text
#11 Romance Scam
```

Incorrect (Abuse of Rights is not #1):

```text
#1 [Pattern: PATTERN-FIN.22 Invoice / Mandate Fraud]      ← clerk posting a false invoice inside their mandate
```

Correct for that case: no TLCTC+ record; the event is operational risk and the chain begins at `[DRE: If]`. The same clerk reaching past their mandate (changing an approval limit they were not granted) is `#1` and in scope.

Correct:

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
```

---

## 6. Design Principles

### 6.1 Preserve TLCTC Core

TLCTC+ SHALL preserve TLCTC semantics. It makes one simplification in notation: a `#9.2` step is written without its `If` (§4.6).

```text
Threats remain causes.
Actors are not threats.
Control failures are not threats.
SRE is the cyber Bow-Tie central event; every cluster step records one (core §3.4).
An entitled actor inside their grant is not cyber (R-SCOPE).
DREs are Data Risk Events read off the record, never off the cause (Axiom III).
Patterns are cause-side descriptors.
BREs are consequence-side events.
Impacts are measurements.
Reports are workflow/procedural artefacts.
```

### 6.2 Cause First

Every incident record MUST begin with a TLCTC cause path or a #9 anchor, every attempt record with one `[Attempt: …]` step.

Correct:

```text
#9.1 ||[email][@External→@Org]|| → #4 + [SRE]
```

Incorrect:

```text
[BRE: Account Takeover] → #4
```

### 6.3 Pattern/Event Separation

Scam names, fraud labels, and criminal playbooks are Patterns, not BREs.

Correct:

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
```

Incorrect:

```text
#9 + [BRE: Romance Scam]
```

### 6.4 BRE/Impact Separation

A BRE is what happened. Impact is how much it hurt.

Correct:

```text
+ [BRE: BRE-CUS.11 Customer Account Closure]
+ [Impact: IMPACT-FIN.16 Customer Churn Loss = EUR 1.2m]
```

Incorrect:

```text
+ [BRE: Financial Loss]
```

### 6.5 REPORT/BRE-REG Separation

BRE-REG codes describe regulatory consequences. REPORT codes describe procedural artefacts or workflow stages.

```text
+ [BRE: BRE-REG.11 Mandatory Notification Obligation Arisen]
+ [Report: REPORT-NIS2.11 24h Early Warning Filed]
```

### 6.6 Cause/Consequence Independence

A TLCTC cluster does not determine the BRE family. The bridge of a `#9` step does not either: `#9.2` says that value was handed over, and the observed event decides the code. The cause-side cluster classifies the generic vulnerability. The BRE family classifies the observed consequence.

Examples:

```text
#4 → BRE-ENT.*    human or organizational identity harm
#4 → BRE-SVC.*    technical-identity use causing service impact
#7 → BRE-FIN.*    malware-enabled fraud consequence
#7 → BRE-SVC.*    malware-enabled service consequence
#9.2 → BRE-FIN.*  payment the person was deceived or pressed into
#9.1 → BRE-CUS.*  customer data disclosed by a deceived employee (via [DRE: C])
#10 → BRE-REG.*   subverted supplier; a notification duty arises (normative edge)
```

---

## 7. Tracks

TLCTC+ uses six tracks. They are tracks, not layers, to avoid collision with TLCTC core layering.

```text
Cause Track       TLCTC path or #9 anchor (#9.1 / #9.2); Pattern attaches here
SRE Track         System Risk Events — one per cluster step (IT or Human System Compromise); the first IT System Compromise is marked
DRE Track         Confidentiality, Integrity (incorrect / misattributed), Availability (unavailable / inaccessible) events
BRE Track         Business, citizen, regulatory, service, legal, or organizational events
Impact Track      Quantified or qualified harm measurement
Report Track      Reporting artefacts, workflow stages, authority filings
```

---

## 8. Notation

### 8.1 Cause Path

TLCTC cause paths use core TLCTC v2.9 notation (core §7): sequence `→`, parallel groups `(#X + #Y)`, replication groups `(<subpath>)×N` / `×~N` / `×?` / `×*` (core §7.8, `R-REPL-1..8`), velocity `→[Δt=…]`, domain boundary `||[context][@Source→@Target]||`, transit `⇒`, intra-system boundaries `|[context][@a→@b]|`, and the epistemic annotations `[conf=low]`, `[inferred]`, `?`, `…`. A Δt on the path is the causal interval between two steps and bounds the window in which detection and response can act (core §7.2).

```text
#9 → #4 → #7                          core notation, shortened: a TLCTC+ record adds the bridge
#9 →[Δt=hours] #4 →[Δt=5m] #1         and the boundary of each #9 step
```

Unresolved-step operators (`?`, `…`) are admitted in a `compromise_record` path under the core R-UNRES rules: they are epistemic annotations rather than clusters (R-UNRES-2), are excluded from statistics (R-UNRES-3), never carry DRE tags (R-UNRES-5), and require a prose note (R-UNRES-8). A `pure_9_record` admits no unresolved-step operators (`?`, `…`) — its path consists of classified `#9` steps, which MAY carry core epistemic annotations such as `[conf=low]` or `[inferred]`.

The bridge of a `#9` step is written in the short form `#9.1` / `#9.2` or in the operational form `TLCTC-09.10` / `TLCTC-09.20`. The two forms are equivalent; refinements `TLCTC-09.11`–`.19` and `TLCTC-09.21`–`.29` belong to the bridge of their tens digit. Other suffixes are not defined in v0.12. `#9` and `TLCTC-09.00` keep their core meaning, the whole cluster; in a record they say that the bridge is not determined or that the action opened neither (§4.5).

Bridge clusters (#8, #9, #10) MUST carry a boundary operator in TLCTC+ records:

```text
#9.1 ||[email][@External→@Org]||
#10 ||[update][@Vendor→@Org]||
```

A #10 step sits at the Trust Acceptance Event and requires that the trusted third party, or the trust artifact it issued, was subverted before acceptance (core R-SUPPLY, since v2.6). A defect in a legitimately supplied component is classified where it is exploited (#2 or #3 per R-ROLE), and a supplier's outage honoured across the boundary is third-party failure, not #10 (core §9). A record that reports a supplier incident therefore names #10 only where the subversion is evidenced.

### 8.2 SRE

```text
+ [SRE]
```

Under the core every cluster step records its own SRE; a path of *n* steps has *n* SREs. TLCTC+ does not annotate each of them. `+ [SRE]` marks the **first IT System Compromise**: it is a step annotation, written once, on the first classified non-#9 cluster step in path order. It is determined by the path and carries no reporting judgement; it states where a system first left its owner's control. In a `compromise_record` it is REQUIRED (R-SRE). In a `pure_9_record` it is not rendered: the #9 step's SRE is a Human System Compromise (R-SRE-9). The compromise a record wants to foreground for reporting purposes is a separate field, `reporting_pivot_step` (§17.4); it may coincide with the marked step and often will, but it is not the marker.

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]        first IT System Compromise at #7
#9.1 ||[email][@External→@Org]|| → #4 + [SRE] → #1                  first IT System Compromise at #4; #1 records its own, unmarked
#10 ||[update][@Vendor→@Org]|| + [SRE] → #7 + [DRE: C, I]        first IT System Compromise at #10 (the TAE); #7 unmarked
```

SRE is never a path step.

Incorrect:

```text
#7 → [SRE]
```

### 8.3 DRE

DRE codes are the core refinement tree (core §7.6; dictionary `data_risk_events`; introduced in v2.5, unchanged since): three parent properties, two admitted refinements each side of I and A.

```text
+ [DRE: C]        Loss of Confidentiality — disclosed (no refinement)
+ [DRE: I]        Loss of Integrity — refinement unknown or irrelevant
+ [DRE: Ii]       incorrect state — correspondence / completeness failed
+ [DRE: If]       misattributed state — provenance / attribution failed; also an order or consent
                  that claims a free decision which was not there (not written on #9.2, §4.6)
+ [DRE: A]        Loss of Availability/Accessibility — refinement unknown or irrelevant
+ [DRE: Av]       unavailable state — data gone or unreachable
+ [DRE: Ac]       inaccessible state — data present but unusable (e.g. ransomware encryption)
+ [DRE: C, Ii]    several outcomes on one step — comma-separated, per core §7.6
```

A parent code (`I`, `A`) stays legal whenever the refinement is unknown or not evidenced; records SHOULD refine where the record's present standing distinguishes the refined state. The core stopping rule (since v2.7) applies: a property is split only where the states differ in the record's present standing — checked against its referent, declared scope, claimed origin or entitled agents — never by the story of how it came to be (mechanism, actor, intent). The vocabulary is closed, by decision, at the two splits above; `C` is not split, and there is no split by cause (Axiom III). Inside `[DRE: …]` the separator is `,`; `+` and `→` are not used there (see R-BRE-OP-SCOPE).

### 8.4 Pattern

Pattern is cause-side metadata and is written without `+`.

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
```

### 8.5 BRE

Single BRE:

```text
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
```

BRE chain:

```text
+ [BRE: BRE-SVC.11 Payment Function Unavailable → BRE-CUS.11 Customer Account Closure]
```

Parallel BREs:

```text
+ [BRE: BRE-SVC.11 → (BRE-CUS.11 + BRE-LGL.11)]
```

The `→` and `+` operators inside `[BRE: ...]` are scoped to the BRE lane and do not change the TLCTC cause path.

Under the core (introduced in v2.7, widened in v2.8 C2; core §3.4, dictionary `consequence_chain`), a BRE is reached by one of two kinds of edge:

```text
causal      the BRE is brought about by a DRE or a preceding BRE, after a Δt
            e.g. BRE-SVC.11 Payment Function Unavailable → BRE-CUS.11 Customer Account Closure
            TLCTC+ writes it directly after a #9.2 step, whose If is left out (R-BRE-EDGE)
            e.g. #9.2 → BRE-FIN.11 Authorized Push Payment Made
normative   a duty arises or a norm is violated from ANY event meeting the norm's condition —
            an SRE, a DRE, or a preceding BRE; nothing propagates, no Δt is defined
            e.g. [SRE] on a significant incident → BRE-REG.11 (NIS2 Art. 23, even before data moves)
            e.g. [DRE: C] on personal data → BRE-REG.11 (GDPR Art. 33)
```

The edge kind belongs to the transition, not to the BRE code: a fine (BRE-REG.13) is imposed after a supervisory process and is reached causally, while the notification duty that preceded it arose normatively. The notation does not mark the edge kind; `→` inside `[BRE: ...]` covers both. Records carry it in the data model (`edge`, §17.6) under R-BRE-EDGE.

### 8.6 Impact

```text
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

Impact measures harm on the SRE, DRE or BRE it is linked to. It is not the core term **Business Impact**, which is a role a BRE can hold: an organization's risk appetite designates a terminal BRE as its Business Impact (core §3.4). A TLCTC+ record does not set that role; it records the BREs and measures them.

### 8.7 Report

```text
+ [Report: REPORT-NIS2.11 24h Early Warning Filed]
```

A statutory deadline (NIS2 Art. 23(4) 24 h early warning and 72 h notification, CRA Art. 14 24 h early warning and 72 h notification, GDPR Art. 33 72 h notification, DORA Art. 19 / Delegated Regulation (EU) 2025/301 4 h initial notification) bounds the response process rather than the attack chain. Its clock starts at the legal anchor the regime defines — **awareness** for NIS2, CRA, and GDPR (`timestamp_aware`), and for DORA **classification as major** (4 h, `timestamp_classified`), at the latest 24 h from **awareness** of the incident (`timestamp_aware`); where the incident is classified as major only after those 24 h, the 4 h from classification apply (Delegated Regulation (EU) 2025/301, Art. 5). It is never a Δt: it does not measure a causal interval between two events in the chain. Deadlines are recorded on the Report track (`timestamp_due`, §17.9).

### 8.8 Attempt (attempt records)

```text
[Attempt: #9.1 ||[email][@External→@Org]||]
[Attempt: #2 ||[web][@External→@Org]||]
```

`[Attempt: …]` encloses exactly one classified cluster step and opens an `attempt_record` (§4.4). It is bracket-only, like Pattern, because it is not a risk event: nothing succeeded and no SRE occurred (KCI evidence). It is never written inside a path, and no SRE, DRE, BRE or Impact annotation may follow it; only an optional Pattern and Report annotations. A bridge cluster inside the brackets keeps its boundary operator. Epistemic annotations (`[conf=low]`) are allowed on the attempted step where the target of the attack is uncertain; the unresolved operators `?` and `…` are not, because an attempt record names the cluster whose control is credited. For an attempted `#9` the bridge is the one the lure aimed at: a fake login page is `#9.1`, a demand for money `#9.2`. An order for payment that the person has given is no attempt any more, also where the bank stops it (§4.3).

---

## 9. Normative Rules

### R-SRE

A `compromise_record` MUST carry exactly one `+ [SRE]` marker, on the first classified non-#9 cluster step in path order — or on the enclosing parenthesised parallel or replication group (`(#X + #Y) + [SRE]`, `(<subpath>)×N + [SRE]`) where the first non-#9 step sits inside a group (the first IT System Compromise). The position is determined by the path; a validator can compute it and MUST reject any other placement. The marker does not assert that other steps lack an SRE (per core §3.4 every classified step records one), and it does not assert that the marked compromise is the one the record reports on — that is `reporting_pivot_step` (§17.4).

### R-SRE-9

A `pure_9_record` SHALL NOT render `+ [SRE]`. The #9 step's SRE, a Human System Compromise (§4.2), is implicit in the classified step. Rendering the marker would assert an IT-system compromise the record does not contain. *(Replaces v0.6 R-SRE-OPTIONAL-9.)*

### R-SRE-EPISTEMIC

Uncertainty about whether the first IT System Compromise occurred is expressed on the step (`#X [conf=low]`, `#X [inferred]`, core §7.7), never by omitting `+ [SRE]` from a `compromise_record`. The `sre.status` field (§17.4) records the evidence status of the marked SRE; it inherits the step's epistemic state. *(Replaces the v0.6 `hypothesized` carve-out.)*

### R-BRIDGE-9

*(New in v0.11, changed in v0.12.)* Every `#9` step is classified by what the manipulated person's own action opens to the attacker.

- **`#9.1` Bridge into cyber:** the action opens a system or data — it grants access (logical or physical), hands over a secret, executes code, changes a setting or record, or discloses protected data. Protected is what the person or the organization keeps from strangers: identity documents, card data, confidential records, intimate pictures. The name, address, telephone number or life story a victim tells during a scam is part of the lure and no step of its own.
- **`#9.2` Bridge into fraud or extortion:** the person, reached through an electronic channel, the telephone included, orders or hands over money, goods or a service. The data that the payment or delivery itself needs is not a `#9.1`; card data the attacker can use again is.

**Who entered the payment order decides who paid.** If the attacker entered it and the person only gave a code or confirmed a prompt, that is `#9.1`, and the payment is the attacker's.

The action decides, never the lure, the loss, the final damage or the attacker's motive. Where an action has both effects, each is its own step: in sequence where one led to the other, in parallel where not. A step whose bridge the evidence does not show is written `#9` and SHOULD be resolved later. A step that opened neither bridge stays `#9`.

- A `#9.1` step often leads to a further cluster step or a DRE, but needs neither. Where a `pure_9_record` shows no DRE and no averted step for it, the record MUST describe what the person opened (V-10).
- A consent or approval obtained by deception or coercion carries `[DRE: If]` on its `#9.1` step.
- A `#9.2` step is complete when the person orders the payment or hands over the value (§4.3). A DRE MUST NOT be written on it; its `If` follows from the bridge. Each `#9.2` step MUST have its own BRE, reached causally from it, with status `open` while the outcome is not known. A duty to report alone is not enough. Only where the payment was stopped does `averted_next` take the place of this BRE (V-9).
- A payment made to undo or stop the damage of a compromise that is already in the path is a BRE of that compromise and not a `#9.2` step: a ransom for encrypted data, also where it is meant to prevent publication as well, or for ending a running `#6`. A payment against a threat alone is `#9.2`. This exception goes first.

**Statistics.** Count cases (`case_id`), not steps, payments or reports. Leave out attempt records and averted steps. Every case falls into exactly one of four groups:

| Group | The case contains |
|---|---|
| cyber only | a cluster step other than `#9`, or a `#9.1` step, and no `#9.2` |
| fraud or extortion only | a `#9.2` step, and neither of the two above |
| both | a `#9.2` step and at least one of the two above |
| bridge not determined | only undivided `#9` steps |

Cyber cases are the first and third group, fraud or extortion cases the second and third. The total is the sum of the four groups, never the sum of the two counts. An undivided `#9` beside other steps does not change the group. A transfer the attacker makes with stolen access is a cyber case with a fraud loss; losses are counted by their `BRE-FIN` codes, not by the bridge. Records from before v0.11 that were not converted are counted separately: they say nothing about the bridge.

A `#9.2` case whose payment was stopped stays in its group and SHOULD be shown there as a near miss, apart from the completed payments. It has no fraud loss. Up to v0.11 such a case was an attempt, so figures of v0.11 and v0.12 are comparable only for completed payments.

### R-DRE-PLACEMENT

A DRE applies to the immediately preceding TLCTC step — that is, to that step's own SRE — unless linked explicitly in a structured record.

```text
#9.1 + [DRE: C] → #4
```

means the confidentiality loss occurred at #9.1 and hangs off the #9.1 SRE.

```text
#9.1 → #4 + [DRE: C]
```

means the confidentiality loss is associated with #4 or the path segment ending in #4, depending on structured linkage.

### R-PATTERN-POSITION

Pattern annotations MUST use bracket-only form:

```text
[Pattern: PATTERN-FIN.11]
```

Pattern MUST NOT use additive form:

```text
+ [Pattern: PATTERN-FIN.11]
```

SRE, DRE, BRE, Impact, and Report MUST use additive form.

### R-PATTERN-SPLIT

Scam, fraud, extortion, and manipulation labels MUST be Patterns, not BREs.

### R-BRE-NOT-PATH

BREs MUST NOT be inserted into the TLCTC path.

Incorrect:

```text
#7 → [BRE: BRE-SVC.11]
```

Correct:

```text
#7 + [SRE] + [DRE: Ac] + [BRE: BRE-SVC.11]
```

### R-BRE-OP-SCOPE

Inside `[BRE: ...]`, `→` expresses a consequence-side transition between BREs (causal or normative, R-BRE-EDGE) and `+` expresses co-realization. Outside annotation brackets, they express TLCTC cause-side path sequence or parallelism. The two scopes MUST NOT mix.

### R-BRE-EDGE

Each BRE is reached by a causal edge (from a DRE, a preceding BRE, or — in this profile — a `#9.2` step) or by a normative edge (from **any** event meeting the norm's condition — an SRE, a DRE, or a preceding BRE, core §3.4). Where a structured record states the edge kind (`edge`, §17.6), a causal edge MAY carry a Δt and a normative edge MUST NOT. A duty arising or a norm being violated — a NIS2 notification obligation arising at the SRE, a GDPR duty arising at a DRE, a deadline missed — is reached by a normative edge; an event brought about by the preceding one — an outage, a payment, a filing, a fine imposed after a supervisory process — by a causal edge. A statutory deadline is never recorded as a Δt; it belongs on the Report track as `timestamp_due`, counted from `timestamp_aware` (under DORA from `timestamp_classified`, capped from `timestamp_aware`).

**Profile rule: a simplification of the core.** In the core, a causal edge to a BRE starts at a DRE or a preceding BRE, and a `#9.2` step has such a DRE, `[DRE: If]`: the order claims a free decision that was not there. Because this holds for every `#9.2` step, it follows from the bridge, and TLCTC+ does not write it (§4.6). It therefore lets the BRE follow directly from a `#9.2` step, and from no other step. This applies to TLCTC+ records only.

### R-SUCCESS

A TLCTC+ path contains only cluster steps that succeeded (core §3.4, since v2.6). An attempted step stopped by a preventive control, and a lure nobody acted on, MUST NOT be recorded as a path step or as an incident record. Where no step succeeded it is an `attempt_record` (KCI evidence); where it followed successful steps it is named in `averted_next` (§4.3, §4.4).

### R-ATTEMPT

*(Renamed from `R-NEAR-MISS` in v0.10 to align with TLCTC v2.8 KCI/KRI doctrine.)* An `attempt_record` carries exactly one attempted step in `[Attempt: …]`, an optional Pattern, and optional Report annotations. It MUST NOT carry `+ [SRE]`, DRE, BRE or Impact annotations, MUST state `held_by` and `stopped_at` in the data model, and MUST NOT be counted in incident or KRI statistics. It is counted as technical KCI evidence for the control that held against the attempted cluster.

### R-IMPACT

Loss amounts, downtime, customer counts, affected record counts, legal costs, regulatory fine amounts, and similar measurements SHOULD be Impact, not BRE.

### R-REPORT

REPORT codes describe reporting artefacts or workflow stages. They SHALL NOT appear inside BRE chains.

### R-BOUNDARY

Every #8, #9, and #10 step — including operational sub-cluster references `TLCTC-08.xx`, `TLCTC-09.xx`, and `TLCTC-10.xx` — in a TLCTC+ record MUST carry an explicit domain boundary operator (core §7.3).

```text
#9.1 ||[email][@External→@Org]||
#10 ||[service][@Provider→@Org]||
```

This is a TLCTC+ profile rule for reporting precision; it does not modify core TLCTC.

### R-RECOVERABILITY

For compromise records, stripping all SRE, DRE, BRE, Impact, Pattern, and Report annotations MUST recover a valid TLCTC v2.9 path (core §7, including any epistemic annotations and replication groups, which belong to the core path and are retained).

For pure #9 records, stripping all annotations MUST recover valid #9 bridge anchors.

Since v2.9 the core grammar accepts the short forms `#9.1` and `#9.2`. For a tool on core v2.8 they are first written out as `TLCTC-09.10` and `TLCTC-09.20`. That is a statement about notation. It does not turn a `#9.2` step into a cyber step (§4.5).

For attempt records, stripping all annotations, `[Attempt: …]` included, leaves no path. That is the intended result: no step succeeded.

### R-CAUSE-CONSEQUENCE-INDEPENDENCE

Consequence-side BRE families MUST be selected from observed harm, not auto-derived from cause-side cluster identity.

### R-NO-FREE-TEXT-BRE

New records MUST use structured BRE codes. Free-text labels may be retained for archival readability but must not be the canonical BRE value.

---

## 10. Minimal Grammar

```text
<tlctc-plus-record> ::= <compromise-record> | <pure-9-record> | <attempt-record>

<compromise-record> ::= <annotated-path> <record-annotation>*

<pure-9-record>     ::= <nine-phase> (<edge-operator> <nine-phase>)* <record-annotation>*
<nine-phase>        ::= <annotated-9-step>
                      | "(" <annotated-9-step> ("+" <annotated-9-step>)+ ")" <pattern-annotation>*

<attempt-record>    ::= <attempt-annotation> <pattern-annotation>? <report-annotation>*
<attempt-annotation> ::= "[Attempt: " <cluster-step> "]"                ; §4.4, §8.8 (KCI evidence)

<annotated-path>    ::= <phase> (<edge-operator> <phase>)*
<phase>             ::= <annotated-step> | <par-group> | <repl-group>
<par-group>         ::= "(" <group-step> ("+" <group-step>)+ ")" <step-annotation>*
<group-step>        ::= <cluster-step> (<dre-annotation> | <pattern-annotation>)* | <unresolved-step>
<repl-group>        ::= <repl-body> <multiplier> <step-annotation>*     ; core §7.8, R-REPL-1..8;
                                                                     ; body of <group-step>s, none unresolved
<annotated-step>    ::= <cluster-step> <step-annotation>* | <unresolved-step>
<annotated-9-step>  ::= ("#9" | "#9.1" | "#9.2" | "TLCTC-09." 2DIG) <boundary-annotation> <intra-boundary>* <core-epistemic>* (<pattern-annotation> | <dre-annotation>)*

<step>              ::= <cluster-step> | <unresolved-step>          ; core v2.9 §7: "#X" / "TLCTC-XX.YY",
                                                                     ; plus "#9.1" / "#9.2" (§4.5)
                                                                     ; with boundary (required for #8/#9/#10),
                                                                     ; transit, intra-system, epistemic
                                                                     ; annotations; "?" | "…"
<edge-operator>     ::= "→" | "→[Δt=" <velocity> "]"                ; core §7.1–7.2 (parallel uses <par-group>)

<step-annotation>   ::= <sre-marker> | <dre-annotation> | <pattern-annotation>
<record-annotation> ::= <bre-annotation> | <impact-annotation> | <report-annotation>
```

Step annotations attach to the step (or group) they follow; record annotations follow the whole path. A step inside a parallel or replication group may carry its own DRE, as in the core, and its own Pattern — `(#1 → #7 + [DRE: Ac])×?` records an accessibility loss at each instance — while the `+ [SRE]` marker always sits on the enclosing group (V-2). `<step>`, `<par-group>`, `<repl-group>`, and `<edge-operator>` mirror the core v2.9 attack-path grammar (core §7; `grammar/tlctc-plus-attack-path.abnf`). The `.abnf` file also accepts the ASCII forms `->`, `...` and `x`; the Unicode forms are the ones to write. The grammar admits more than R-* allows; the following constraints are enforced by the validator, not by the grammar:

```text
V-1  a <compromise-record> contains at least one <cluster-step> other than #9
     (in V-1 to V-3, "#9" includes #9.1, #9.2 and TLCTC-09.xx)
V-2  exactly one <annotated-step>, <par-group>, or <repl-group> in a <compromise-record>
     carries <sre-marker>, positioned on the first <cluster-step> other than "#9" in
     path order (or its enclosing group)                                        (R-SRE)
V-3  a <pure-9-record> carries no <sre-marker>                                  (R-SRE-9)
V-4  an <unresolved-step> carries no <dre-annotation>                           (R-UNRES-5)
V-5  a <pure-9-record> has at least one <dre-annotation> or <bre-annotation>,
     or sets averted_next, or describes its step (V-10)
V-6  reporting_pivot_step, if set, names a <cluster-step> present in the path
V-7  an <attempt-record> states held_by and stopped_at                          (R-ATTEMPT)
V-8  averted_next, if set, appears only on a <compromise-record> or a
     <pure-9-record> and names a cluster, or, where the path ends with a #9.2
     step, the payment or delivery that was stopped (BRE-FIN.11-.19). An earlier #9.2
     step carries its own averted_next in tlctc_steps[]                         (R-SUCCESS)
V-9  a #9.2 step carries no <dre-annotation>; in the structured record each #9.2
     step has at least one BRE with edge = causal that names it in linked_to_step, other than
     a reporting duty (BRE-REG.11, .17), and that BRE has no linked_to_dre; its status is
     open while the outcome is not known. Where the payment was stopped, averted_next
     with a BRE-FIN code takes the place of this BRE                            (R-BRIDGE-9)
V-10 a <pure-9-record> with a #9.1 step and neither a <dre-annotation> nor
     averted_next says in tlctc_steps[].description what the person opened      (R-BRIDGE-9)
V-11 an incident record since v0.11 lists every step of its path in tlctc_steps[], and
     every DRE names its step in linked_to_step, never an unresolved one  (§17.3, R-UNRES-5)
```

The attempt production admits no SRE, DRE, BRE or Impact annotation, so `R-ATTEMPT`'s notation half is enforced by the grammar itself.

```text
<sre-marker>         ::= "+ [SRE]"
<dre-annotation>     ::= "+ [DRE: " <dre-expression> "]"
<pattern-annotation> ::= "[Pattern: " <pattern-expression> "]"
<bre-annotation>     ::= "+ [BRE: " <bre-expression> "]"
<impact-annotation>  ::= "+ [Impact: " <impact-expression> "]"
<report-annotation>  ::= "+ [Report: " <report-expression> "]"
```

```text
<dre-expression> ::= <dre-node> ("," <dre-node>)*
<dre-node>       ::= "C" | "I" | "Ii" | "If" | "A" | "Av" | "Ac"
```

---

## 11. Namespaces

```text
TLCTC-XX.YY       TLCTC operational threat notation (short form #X.Y; TLCTC+ uses #9.1 and #9.2)
SRE               System Risk Event / Loss of Control / System Compromise (one per cluster step; marker = first IT System Compromise)
DRE-X             Data Risk Event (core tree: C, I/Ii/If, A/Av/Ac)
PATTERN-XXX.YY    Cause-side narrative / scam / fraud / crime pattern
Attempt           Attempted cluster step of an attempt record (no SRE; KCI evidence; not a path step)
BRE-XXX.YY        Business Risk Event
IMPACT-XXX.YY     Quantified or qualified impact
REPORT-XXX.YY     Reporting artefact / workflow state
```

Namespaces MUST NOT be collapsed.

---

# 12. Pattern Catalogue v0.2.1

Patterns describe attacker narratives, criminal playbooks, or reporting labels. They are not BREs.

## 12.1 Financial Manipulation Patterns

```text
PATTERN-FIN.00 Financial Manipulation Pattern — reserved
PATTERN-FIN.10 Induced Payment Pattern Family — reserved
PATTERN-FIN.11 Romance / Relationship Scam
PATTERN-FIN.12 Investment / Crypto-Investment Scam
PATTERN-FIN.13 Fake Tech Support Scam
PATTERN-FIN.14 Authority / Government Impersonation Scam
PATTERN-FIN.15 Advance-Fee / Prize / Grant Scam
PATTERN-FIN.16 Online Purchase / Merchandise Scam
PATTERN-FIN.17 Recovery Scam
PATTERN-FIN.18 Sextortion Scam (deprecated alias — prefer PATTERN-EXT.11 for extortion-driven sextortion; retain PATTERN-FIN.18 only for legacy financial-fraud intake mappings)
PATTERN-FIN.19 Mule / Money Transfer Recruitment
PATTERN-FIN.20 Business Payment Manipulation Pattern Family — reserved
PATTERN-FIN.21 Business Email Compromise
PATTERN-FIN.22 Invoice / Mandate Fraud
PATTERN-FIN.23 Payroll Diversion Scam
PATTERN-FIN.24 Supplier Impersonation
PATTERN-FIN.25 CEO / Executive Impersonation
```

## 12.2 Identity and Account Manipulation Patterns

```text
PATTERN-ID.00 Identity / Account Manipulation Pattern — reserved
PATTERN-ID.11 Phishing for Credentials
PATTERN-ID.12 MFA Fatigue / Push Manipulation
PATTERN-ID.13 Fake Login Portal
PATTERN-ID.14 SIM-Swap Inducement
PATTERN-ID.15 Account Recovery Abuse Narrative
PATTERN-ID.16 Social Media Impersonation
```

## 12.3 Coercion and Extortion Patterns

```text
PATTERN-EXT.00 Coercion / Extortion Pattern — reserved
PATTERN-EXT.11 Sextortion Threat
PATTERN-EXT.12 Data Leak Threat
PATTERN-EXT.13 Physical Harm Threat
PATTERN-EXT.14 Reputational Harm Threat
PATTERN-EXT.15 Law-Enforcement Impersonation Threat
```

---

# 13. BRE Catalogue v0.5

BREs are discrete, observable business, citizen, legal, regulatory, service, third-party, or organizational consequence events.

## 13.1 Service / Operations

```text
BRE-SVC.00 Service / Operational Consequence — reserved
BRE-SVC.11 Payment Function Unavailable
BRE-SVC.12 Authentication Service Unavailable
BRE-SVC.13 Customer Portal Unavailable
BRE-SVC.14 Transaction Processing Delayed
BRE-SVC.15 Manual Workaround Activated
BRE-SVC.16 Critical Business Process Interrupted
BRE-SVC.17 Settlement / Clearing Disruption
BRE-SVC.18 Public Service Delivery Disrupted
BRE-SVC.19 Safety-Relevant Service Degraded
```

## 13.2 Customer / Citizen / Market

```text
BRE-CUS.00 Customer / Citizen / Market Consequence — reserved
BRE-CUS.11 Customer Account Closure
BRE-CUS.12 Customer Complaint Received
BRE-CUS.13 Customer Churn Spike Observed
BRE-CUS.14 Customer Compensation Event
BRE-CUS.15 Citizen Harm Case Opened
BRE-CUS.16 Vulnerable-Person Safeguarding Trigger
BRE-CUS.17 Market Confidence Event
```

## 13.3 Financial Event

```text
BRE-FIN.00 Financial Event — reserved
BRE-FIN.10 Authorized Payment Family — reserved
BRE-FIN.11 Authorized Push Payment Made
BRE-FIN.12 Authorized Crypto Transfer Made
BRE-FIN.13 Gift Card / Voucher Transfer Made
BRE-FIN.14 Cash Withdrawal Made
BRE-FIN.15 Goods or Services Paid but Not Received
BRE-FIN.16 Onward Funds Transfer Executed
BRE-FIN.17 Authorized Card Payment Made
BRE-FIN.18 Cash Handed Over
BRE-FIN.19 Goods or Services Handed Over
BRE-FIN.20 Unauthorized Payment Family — reserved
BRE-FIN.21 Unauthorized Bank Transfer Executed
BRE-FIN.22 Unauthorized Card Transaction Executed
BRE-FIN.23 Unauthorized Crypto Transfer Executed
BRE-FIN.24 Unauthorized Payroll Change Executed
BRE-FIN.25 Refund / Reimbursement Diverted to Third Party
```

The `.1x` codes name who acted and what was handed over: the person themselves, by transfer, card, cash, voucher or delivery. `BRE-FIN.14` is the withdrawal of cash, `BRE-FIN.18` its handover. `BRE-FIN.15` comes later and does not replace the payment code. `BRE-FIN.24` is for payroll data the attacker changes with stolen access. Where a deceived payroll clerk changes it (`#9.1 + [DRE: Ii]`), the wrong payout is `BRE-FIN.11`, as in §19.16.

## 13.4 Entity / Identity / Account Harm

`BRE-ENT.*` records consequences where a human or organizational principal is the harmed entity.

```text
BRE-ENT.00 Identity / Account Harm — reserved
BRE-ENT.11 Personal Identity Used Without Consent
BRE-ENT.12 Social Media Account Takeover Harm
BRE-ENT.13 Email Account Takeover Harm
BRE-ENT.14 SIM-Swap Consequence
BRE-ENT.15 Digital Identity Wallet Used Without Consent
BRE-ENT.16 Compromised Credential Used to Authenticate
BRE-ENT.17 Authorization Granted Under False Identity
BRE-ENT.18 Unauthorized Account Creation
BRE-ENT.19 Account Recovery Lockout
```

Technical-identity use remains #4 on the cause side but may produce BRE-SVC, BRE-FIN, BRE-DATA, BRE-ORG, or another observed consequence family rather than BRE-ENT.

`BRE-ENT.18 Unauthorized Account Creation` is a consequence code and does not fix the cause-side cluster: self-registration through a designed enrolment function into a population or scope it was not meant for is `#1` at enrolment (R-CRED), and subsequent use of that self-issued account is not `#4`. Enrolment completed *as an existing identity* is `#1 → #4`.

## 13.5 Legal

```text
BRE-LGL.00 Legal Consequence — reserved
BRE-LGL.11 Customer Legal Claim
BRE-LGL.12 Class Action Filed
BRE-LGL.13 Contractual Claim by Counterparty
BRE-LGL.14 Litigation Settlement
BRE-LGL.15 Criminal Complaint Filed
BRE-LGL.16 Evidence Preservation Obligation
BRE-LGL.17 Insurance Claim Trigger
```

## 13.6 Regulatory / Supervisory

```text
BRE-REG.00 Regulatory Consequence — reserved
BRE-REG.11 Mandatory Notification Obligation Arisen
BRE-REG.12 Supervisory Inquiry Opened
BRE-REG.13 Fine / Sanction Imposed
BRE-REG.14 Remediation Order Issued
BRE-REG.15 License / Authorization Review Opened
BRE-REG.16 Regulatory Inspection Triggered
BRE-REG.17 Cross-Border Authority Notification Obligation
BRE-REG.18 Public Authority Warning Issued
```

## 13.7 Reputation / Public Communication

```text
BRE-REP.00 Reputation / Communication Event — reserved
BRE-REP.11 Public Warning Issued
BRE-REP.12 Media Escalation Occurred
BRE-REP.13 Executive Public Statement Issued
BRE-REP.14 Parliamentary / Political Attention Triggered
BRE-REP.15 Sector-Wide Alert Issued
BRE-REP.16 Public Correction / Clarification Issued
```

## 13.8 Third-Party / Ecosystem Consequence

```text
BRE-3P.00 Third-Party / Ecosystem Consequence — reserved
BRE-3P.11 Supplier Service Failure Observed
BRE-3P.12 Managed Service Disruption Observed
BRE-3P.13 Cloud Dependency Failure Observed
BRE-3P.14 Payment Provider Disruption Observed
BRE-3P.15 Outsourcing Contract Breach Asserted
BRE-3P.16 Concentration-Risk Event Observed
BRE-3P.17 Sector Contagion Event Observed
```

BRE-3P captures observed ecosystem consequences. It is not automatically implied by #10.

## 13.9 Internal Organization

```text
BRE-ORG.00 Internal Organizational Consequence — reserved
BRE-ORG.11 Crisis Team Activated
BRE-ORG.12 Business Continuity Plan Activated
BRE-ORG.13 Disaster Recovery Invoked
BRE-ORG.14 Internal Investigation Opened
BRE-ORG.15 Board Notification Made
BRE-ORG.16 Control Remediation Program Opened
BRE-ORG.17 Staff Productivity Disruption Event
```

## 13.10 Data Consequence (v0.4)

`BRE-DATA.*` records what a Data Risk Event means for the organization that holds the data: its custody of other people's data, its own secrets, its control over its systems, the records it relies on, and whether it can get its data back. The DRE states what happened to the data; a BRE-DATA code states what happened to the business because of it.

```text
BRE-DATA.00 Data Consequence — reserved

BRE-DATA.10 Disclosure Family — reserved              reached from [DRE: C]
BRE-DATA.11 Entrusted Data Exposed
BRE-DATA.12 Proprietary Data Exposed
BRE-DATA.13 Control Material Exposed
BRE-DATA.14 Exposed Data Published
BRE-DATA.15 Exposed Data Offered for Sale
BRE-DATA.16 Exposed Data Used to Target Data Subjects

BRE-DATA.20 Reliance Family — reserved                reached from [DRE: I], [DRE: Ii] or [DRE: If]
BRE-DATA.21 Decision Taken on Incorrect Data
BRE-DATA.22 Incorrect Data Passed to Counterparties
BRE-DATA.23 Records Restatement Required
BRE-DATA.24 Misattributed Record Accepted
BRE-DATA.25 Record Provenance Not Demonstrable

BRE-DATA.30 Recoverability Family — reserved          reached from [DRE: A], [DRE: Av] or [DRE: Ac]
BRE-DATA.31 Data Restored With Loss
BRE-DATA.32 Data Permanently Lost
BRE-DATA.33 Records Reconstructed From Secondary Sources
BRE-DATA.34 Recovery Dependent on Attacker
```

**Structure.** The decades follow the core DRE tree (core §7.6): the decade of a code names the DRE property it is reached from — disclosure from `C`, reliance from `I`, recoverability from `A`. Inside a decade, codes split by the organization's relation to the data — whose data it is, what it does, what relied on it — and never by how the data state came about. This is the business-layer counterpart of the core DRE stopping rule (§8.3): mechanism, actor and intent do not create codes. The decades are keyed to the DRE, which is consequence-side, and never to a cluster (R-CAUSE-CONSEQUENCE-INDEPENDENCE). In the disclosure decade, .11–.13 are the exposure itself, one code per data role; .14–.16 are what happens to exposed data afterwards, reached causally from .11–.13.

| Code | Reached from | Event |
|---|---|---|
| BRE-DATA.11 | `C` | Data the organization holds for others — customers, citizens, employees, clients — has left its control. The custody event. |
| BRE-DATA.12 | `C` | The organization's own confidential information — trade secrets, source code, strategy, pricing or deal data — has left its control. |
| BRE-DATA.13 | `C` | Credentials, keys, tokens, certificates or configurations that grant control over systems have left the organization's control. Every system the material opens is no longer under assured control until it is re-keyed. Exposure is the event: use of the material is a separate `#4` on the cause side (core Axiom X) and need not have occurred. |
| BRE-DATA.14 | .11, .12 or .13; causal | Exposed data is made publicly accessible (leak site, paste site, media). |
| BRE-DATA.15 | .11, .12 or .13; causal | Exposed data is offered to buyers. |
| BRE-DATA.16 | .11 or .13; causal | Exposed data is used to approach the people or organizations it describes, e.g. tailored phishing of customers. The harm to them is recorded in their own records. |
| BRE-DATA.21 | `Ii` or `I` | A business decision, calculation or automated action relied on data in an incorrect state. |
| BRE-DATA.22 | `Ii` or `I` | Incorrect data was passed to customers, partners, markets or authorities. |
| BRE-DATA.23 | `Ii` or `I` | Records the organization answers for — books, statements, registers — must be corrected and reissued. |
| BRE-DATA.24 | `If` or `I` | A business process accepted a record or instruction as authoritative although its claimed origin is false. |
| BRE-DATA.25 | `If` or `I` | The organization can no longer demonstrate who created or changed a set of records — audit trails, signatures, logs. Their evidential value is lost. |
| BRE-DATA.31 | `A`, `Av` or `Ac` | Data was restored, but changes since the last recovery point are lost. |
| BRE-DATA.32 | `Av` or `A` | No recovery path exists; the data is lost. |
| BRE-DATA.33 | `A`, `Av` or `Ac` | Records are recreated from secondary sources — paper, partners, correspondence. |
| BRE-DATA.34 | `Ac` or `A` | The only recovery path for inaccessible data runs through the attacker (decryptor or key); the organization faces the ransom decision. A ransom paid takes the code of the payment, usually `BRE-FIN.12 Authorized Crypto Transfer Made`, reached causally from it. |

Five catalogue rules apply to the family:

```text
D-1  Reachability. A record carrying a BRE-DATA code carries a DRE of the code's decade
     (linked_to_dre, §17.6), and the code is reached from that DRE directly or through
     other BREs. Where a code names a refinement (.21–.23 Ii; .24–.25 If; .32 Av; .34 Ac),
     the DRE is that refinement or its parent. Checkable by a validator.
D-2  One code per role. Data that plays several roles gets one code per role, co-realized
     with "+": (BRE-DATA.11 + BRE-DATA.13). There are no combined codes.
D-3  Specific family first. Where the consequence is a payment (BRE-FIN), an authorization
     or identity harm (BRE-ENT), a stopped process (BRE-SVC), a duty (BRE-REG, BRE-LGL) or
     an ecosystem disruption (BRE-3P), that family is used. BRE-DATA records the
     consequence for the data itself: custody, reliance, recoverability. A payment made on a
     misattributed instruction is a BRE-FIN code, not BRE-DATA.24: .1x where a deceived
     person made it, .2x where the attacker did; a forged
     authorization is BRE-ENT.17.
D-4  Event, not count. Record, account and system counts are IMPACT-DATA.* (R-IMPACT).
D-5  Duties on top. Where the custody event is known, the record SHOULD carry it and reach
     the notification duty from it by a normative edge, so that the first BRE is a business
     event and the duty sits on it: [DRE: C] + [BRE: BRE-DATA.11 → BRE-REG.11]. Reaching
     BRE-REG.11 directly from the DRE (§8.5) remains valid.
```

Examples:

```text
… → #4 ||[auth][@External→@MSP]|| + [SRE] → #1 + [DRE: C]
+ [BRE: (BRE-DATA.11 Entrusted Data Exposed + BRE-DATA.13 Control Material Exposed)
   → (BRE-REG.11 Mandatory Notification Obligation Arisen + BRE-ORG.16 Control Remediation Program Opened)]
```

A managed service provider's document store held its customers' MFA and RMM API keys and backup-storage credentials. The material is both entrusted and control material, so it takes two codes (D-2). The notification duty is reached from BRE-DATA.11 by a normative edge; the remediation programme from BRE-DATA.13 by a causal edge.

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]
+ [BRE: (BRE-SVC.16 Critical Business Process Interrupted + BRE-DATA.34 Recovery Dependent on Attacker)
   → BRE-FIN.12 Authorized Crypto Transfer Made]
```

The stopped process is BRE-SVC.16 and the data's recoverability is BRE-DATA.34: two consequences of one DRE, in two families (D-3). The ransom payment follows from the recoverability event.

---

# 14. Impact Catalogue v0.2

Impacts measure SRE, DRE, or BRE consequences.

## 14.1 Financial

```text
IMPACT-FIN.00 Financial Impact — reserved
IMPACT-FIN.11 Lost Revenue
IMPACT-FIN.12 Direct Fraud Loss
IMPACT-FIN.13 Compensation Paid
IMPACT-FIN.14 Legal Cost
IMPACT-FIN.15 Regulatory Fine Amount
IMPACT-FIN.16 Customer Churn Loss
IMPACT-FIN.17 Recovery Cost
IMPACT-FIN.18 Incident Response Cost
IMPACT-FIN.19 Contractual Penalty
IMPACT-FIN.20 Insurance Deductible / Premium Impact
```

## 14.2 Operational

```text
IMPACT-OPS.00 Operational Impact — reserved
IMPACT-OPS.11 Downtime Duration
IMPACT-OPS.12 Transactions Delayed
IMPACT-OPS.13 Transactions Failed
IMPACT-OPS.14 Manual Workload Hours
IMPACT-OPS.15 Recovery Time
IMPACT-OPS.16 Recovery Point Loss
IMPACT-OPS.17 Service Degradation Duration
```

## 14.3 Customer / Citizen

```text
IMPACT-CUS.00 Customer / Citizen Impact — reserved
IMPACT-CUS.11 Number of Customers Affected
IMPACT-CUS.12 Number of Complaints
IMPACT-CUS.13 Number of Accounts Closed
IMPACT-CUS.14 Vulnerable Persons Affected
IMPACT-CUS.15 Customer Harm Severity
IMPACT-CUS.16 Number of Citizens Affected
```

## 14.4 Regulatory / Legal

```text
IMPACT-REG.00 Regulatory / Legal Impact — reserved
IMPACT-REG.11 Notification Count
IMPACT-REG.12 Jurisdictions Notified
IMPACT-REG.13 Supervisory Findings Count
IMPACT-REG.14 Enforcement Severity
IMPACT-REG.15 Number of Legal Claims
```

## 14.5 Reputation

```text
IMPACT-REP.00 Reputation Impact — reserved
IMPACT-REP.11 Media Articles
IMPACT-REP.12 Social Media Volume
IMPACT-REP.13 Sentiment Change
IMPACT-REP.14 Trust Index Change
IMPACT-REP.15 Public Confidence Indicator Change
```

## 14.6 Data / Resource

```text
IMPACT-DATA.00 Data / Resource Impact — reserved
IMPACT-DATA.11 Records Exposed
IMPACT-DATA.12 Records Modified
IMPACT-DATA.13 Records Rendered Inaccessible
IMPACT-DATA.14 Records Deleted / Unavailable
IMPACT-DATA.15 Systems Affected
IMPACT-DATA.16 Accounts Affected
```

---

# 15. Report Catalogue v0.3

REPORT codes describe procedural artefacts, reporting stages, or workflow states.

## 15.1 NCSC / CERT

```text
REPORT-NCSC.00 NCSC / CERT Reporting — reserved
REPORT-NCSC.11 Voluntary NCSC/CERT Report Filed
REPORT-NCSC.12 Mandatory NCSC/CERT Report Filed
REPORT-NCSC.13 Public Warning Candidate Flagged
REPORT-NCSC.14 Law-Enforcement Referral Candidate Flagged
REPORT-NCSC.15 Cross-Border CSIRT Sharing Candidate Flagged
REPORT-NCSC.16 Sector Alert Candidate Flagged
```

## 15.2 NIS2 (Directive (EU) 2022/2555 & Implementing Regulation (EU) 2024/2690)

```text
REPORT-NIS2.00 NIS2 Reporting — reserved
REPORT-NIS2.11 24h Early Warning Filed                               ; Art. 23(4)(a), from awareness
REPORT-NIS2.12 72h Incident Notification Filed                       ; Art. 23(4)(b) (24h for Trust Service Providers)
REPORT-NIS2.13 Intermediate Report Filed                             ; Art. 23(4)(c), upon CSIRT/authority request
REPORT-NIS2.14 Final Report Filed                                    ; Art. 23(4)(d)/(e), 1m after notification or handling
REPORT-NIS2.15 Cross-Border Impact Indication Filed                  ; Art. 23(4)(a)/(d)
REPORT-NIS2.16 Progress Report Filed                                 ; Art. 23(4)(e), at 1m when incident is still ongoing
REPORT-NIS2.17 Voluntary Cyber Threat / Attempt Notification Filed   ; Art. 30 (incidents, cyber threats, near misses in the sense of Art. 6(5): attempt_record or incident record, §4.4)
REPORT-NIS2.18 Service Recipient Notification Issued                 ; Art. 23(1)/(2), informing affected recipients
```

## 15.3 DORA

```text
REPORT-DORA.00 DORA Reporting — reserved
REPORT-DORA.11 Initial Notification Filed
REPORT-DORA.12 Intermediate Report Filed
REPORT-DORA.13 Final Report Filed
REPORT-DORA.14 Significant Cyber Threat Voluntary Notification Filed
REPORT-DORA.15 Major Operational or Security Payment-Related Incident Report Filed
```

## 15.4 Data Protection (GDPR Art. 33 / Art. 34)

```text
REPORT-DP.00 Data Protection Reporting — reserved
REPORT-DP.11 Data Protection Authority Notification Filed
REPORT-DP.12 Data Subject Notification Filed
REPORT-DP.13 Processor-to-Controller Notification Filed
```

## 15.5 Cyber Resilience Act — ENISA Single Reporting Platform (Regulation (EU) 2024/2847, v0.3)

CRA reporting (Art. 14, routed via ENISA's Single Reporting Platform under Art. 16) covers manufacturer reporting of actively exploited vulnerabilities and severe incidents having an impact on the security of products with digital elements.

```text
REPORT-CRA.00 CRA Reporting — reserved
REPORT-CRA.11 24h Early Warning Filed                                ; Art. 14(2)(a) / 14(4)(a), from awareness
REPORT-CRA.12 72h Vulnerability or Incident Notification Filed       ; Art. 14(2)(b) / 14(4)(b), from awareness
REPORT-CRA.13 Final Report Filed                                     ; Art. 14(2)(c) (14d after fix) / 14(4)(c) (1m after 72h)
REPORT-CRA.14 Voluntary Near-Miss or Unexploited Vulnerability Notification Filed ; Art. 15 (also cyber threats and incidents; near miss as in NIS2 Art. 6(5), via Art. 3(45))
REPORT-CRA.15 User Notification of Actively Exploited Vulnerability or Severe Incident Issued ; Art. 14(8)
```

---

# 16. Regulatory and Reporting Alignment

TLCTC+ should be read as a semantic bridge, not as a replacement for external reporting regimes.

**Why this specification is more complex than the core.** The core needs ten clusters and a small set of rules. Most of the additional complexity of TLCTC+ comes from outside: from legal requirements and reporting obligations that were written separately and overlap. One incident can fall under several of them at once, for example under NIS2, the GDPR and the CRA. Each asks its own questions, uses its own terms and starts its own clock:

- "Near miss" means an incident without business impact in TLCTC, but also a prevented event in NIS2 and the CRA (§4.4).
- The deadlines of NIS2 and the GDPR count from awareness, the 4 hours of DORA from the classification of the incident.
- A payment can be "authorised" in payment law although the person was deceived or coerced into it (§4.6).

Some laws settle this among themselves, as DORA takes precedence over NIS2 for financial entities, but many overlaps remain. TLCTC+ cannot remove them. It keeps them out of the cause: one incident has one path, and each obligation gets its own Report entry. If the obligations were harmonised, this layer could become much shorter, and the core would not change. A smaller part of the complexity comes from `#9.2` (§4.6).

```text
Likely cyber/root cause        → TLCTC path
Loss of control / compromise   → SRE (one per step; the first IT System Compromise is marked; the reporting pivot is a field)
Data/resource effect           → DRE (C, I/Ii/If, A/Av/Ac)
Scam/fraud/crime narrative     → Pattern
Observable consequence         → BRE (causal from DRE/BRE, or from a #9.2 step; normative from SRE, DRE, or BRE)
Severity / magnitude           → Impact
Filing / workflow state        → Report
Statutory deadline             → Report timestamp_due, counted from awareness, under DORA from classification (never a Δt)
Attempt, stopped by control    → attempt_record (KCI evidence, never an incident or KRI; a "near miss" under NIS2 Art. 30 / CRA Art. 15, §4.4)
Incident without business impact → compromise_record or pure_9_record with no BRE other than a reporting duty (TLCTC near miss)
```

This structure supports NCSC/CERT reporting, NIS2 incident and voluntary threat reporting (Directive (EU) 2022/2555 & Implementing Regulation (EU) 2024/2690 — where NIS2 Art. 23 reporting duties arise by a normative edge directly at the SRE), CRA product vulnerability and severe-incident reporting via ENISA's Single Reporting Platform (Regulation (EU) 2024/2847), DORA ICT incident reporting (Regulation (EU) 2022/2554 & Delegated Regulation (EU) 2025/301), GDPR data-protection reporting (normative edge at the DRE), financial-sector fraud reporting, and internal OpRisk aggregation while preserving the cause/effect separation of core TLCTC.

**Complementary alignment with ENISA TF-CSIRT RSIT:** TLCTC+ does not replace the ENISA/TF-CSIRT Reference Security Incident Taxonomy (RSIT, used in IntelMQ and MISP). RSIT captures the operational intake state of a ticket (e.g., `malicious-code/infected-system`, `intrusion-attempts/brute-force`), while TLCTC+ supplies the ordered cause path, SRE/DRE/BRE separation, and regulatory reporting tracks. The canonical 39-entry crosswalk (`mappings/rsit/`) maps RSIT `machinev1` values to TLCTC clusters and identifies which RSIT classes are attempts (`attempt_record`, KCI), exposures, outcomes (DRE), or non-cyber operational events.

External regime labels may be retained as aliases or metadata, but they should not override TLCTC+ semantics.

---

# 17. Minimal Data Model

## 17.1 Record Types

```text
compromise_record
pure_9_record
attempt_record
```

`compromise_record` covers any case whose TLCTC path contains at least one cluster step other than #9 — an IT System Compromise — regardless of whether the dominant downstream BRE family is cyber-side (BRE-SVC.*, BRE-DATA.*, BRE-REG.*) or consequence-side (BRE-FIN.*, BRE-ENT.*, BRE-CUS.*). `pure_9_record` covers manipulation-driven digital harm whose path contains only #9 steps, usually one; its only SREs are the #9 steps' own. The bridge of each step (`#9.1` or `#9.2`, §4.5) is recorded in `tlctc_steps[].cluster`, not in the record type. `attempt_record` (v0.10; formerly `near_miss_record` in v0.9) covers an attack in which no step succeeded because a preventive control held (KCI evidence); it has no path and no SRE, and only its Cause, Pattern and Report fields apply, plus the attempt fields of §17.10.

## 17.2 Required Metadata

```text
case_id
record_type
framework_version            "2.9" ("2.8" for v0.10 and v0.11 records, "2.7" for v0.9 records)
tlctc_plus_version           "0.12"
intake_source
reporting_entity_type
sector
country
timestamp_reported
timestamp_detected
timestamp_aware              OPTIONAL (RECOMMENDED whenever statutory deadlines apply: NIS2/CRA/GDPR clock start, DORA 24h cap)
timestamp_classified         OPTIONAL (DORA clock start for 4h Initial Notification under Delegated Reg. 2025/301)
confidence
```

## 17.3 Cause Fields

```text
tlctc_path                         compromise_record: pure unannotated cause path, core v2.9 (R-RECOVERABILITY)
                                   (pure_9_record: tlctc_anchor)
tlctc_steps[]                      REQUIRED on incident records since v0.11: every step of the path, in the order written;
                                   description says what happened where nothing else in the record shows it (V-10),
                                   and explains an unresolved step (R-UNRES-8)
attempted_step                     attempt_record only: the [Attempt: ...] content, e.g. "#9.1 ||[messaging][@External→@Citizen]||"
averted_next                       OPTIONAL — incident records only: what a control is known to have averted next, a cluster
                                   step (e.g. "#4") or, after a #9.2 step, the payment or delivery (e.g. "BRE-FIN.11");
                                   records KCI evidence for that control (and where no BRE other than a reporting duty
                                   follows, the record is a near miss, §4.4). It refers to the end of the path; a #9.2 step
                                   whose payment was stopped before further steps followed carries the field itself,
                                   in tlctc_steps[]
patterns[]
evidence[]
actor_attribution_optional
```

## 17.4 SRE Fields

The `sre` block describes one SRE: in a `compromise_record` the first IT System Compromise (the step carrying `+ [SRE]`); in a `pure_9_record` the Human System Compromise of the first listed #9 step. The other steps' SREs are implied by `tlctc_steps[]`.

```text
kind: it_system | human_system     it_system for compromise_record (non-#9 step); human_system for pure_9_record (#9);
                                   v0.9 to v0.11 records use direct | induced
status: observed | confirmed | disputed | retracted
epistemic: classified | low_confidence | inferred   mirrors the step annotation (core §7.7)
timestamp
description
scope
linked_to_step                     the marked step; for compromise_record this is derivable (V-2) and MUST agree
confidence
reporting_pivot_step               OPTIONAL — the step whose compromise this record foregrounds for reporting;
                                   a representational choice, independent of the marker; defaults to linked_to_step
```

`present` (v0.6) is removed: under core v2.5.1 an SRE is present for every classified step, so the field carried no information. `decisive` (v0.7) is removed: it conflated the position of the first IT System Compromise with the reporting choice, which `reporting_pivot_step` now carries on its own.

## 17.5 DRE Fields

```text
type: C | I | Ii | If | A | Av | Ac
status
affected_data_or_resource
scope
timestamp_observed
linked_to_step                     REQUIRED since v0.11 (V-11)
linked_to_sre
confidence
```

## 17.6 BRE Fields

```text
code
label
status: observed | confirmed | disputed | retracted | open
                                   open = the outcome is not known yet, e.g. a payment ordered but not confirmed (§4.3)
parents[]                          OPTIONAL — parent BRE code(s) in the chain (array supports co-realized merges;
                                   v0.9 records use the single field parent)
operator: → | +
edge: causal | normative           OPTIONAL — how this BRE is reached from its parent, DRE or SRE (R-BRE-EDGE);
                                   REQUIRED as causal, with linked_to_step, for the BRE of a #9.2 step (V-9)
delta_t                            OPTIONAL — causal interval from the parent event, or from the #9.2 step; only where
                                   edge = causal
timestamp
linked_to_dre
linked_to_sre
linked_to_step
confidence
```

## 17.7 Pattern Fields

```text
code
label
family
linked_to_step
channel
narrative
confidence
national_alias
```

## 17.8 Impact Fields

```text
code
label
amount
currency
unit
estimate_type
timestamp
linked_to_bre
linked_to_dre
linked_to_sre
confidence
```

## 17.9 Report Fields

```text
code
label
reporting_regime
stage
timestamp_due                      deadline set by the regime, counted from timestamp_aware (DORA: from timestamp_classified, capped from timestamp_aware); not a Δt (§8.7)
timestamp_filed
authority
status
linked_to_bre_reg
linked_to_sre
linked_to_dre
```

## 17.10 Attempt Fields

Required on an `attempt_record` (V-7; KCI evidence); not used on incident records, which name an averted step in `averted_next` instead.

```text
held_by: user | filter | network_control | endpoint_control | iam_control | application_control | provider | authority | other
                                   the preventive control that held: recipient recognition (user); mail/SMS/web filter
                                   (filter); WAF/IPS/firewall (network_control); EDR/allowlist (endpoint_control);
                                   MFA/revocation (iam_control); input validation/app logic (application_control);
                                   platform/carrier (provider); takedown/block by authority (authority); or other
stopped_at: delivery | target      delivery = the attack never reached the target; target = it reached the
                                   person or system, and the person did not act or a control stopped the
                                   action before it took effect. A payment the person ordered and the bank
                                   stopped is no attempt but a #9.2 step (§4.3)
campaign_id                        OPTIONAL — groups reports of the same campaign
report_count                       OPTIONAL — number of reports or blocked items this record stands for
first_seen, last_seen              OPTIONAL
```

---

# 18. Example JSON Records

All three examples below validate against `json-schemas/layer-3/tlctc-plus-record.schema.json` and pass `npm run validate-tlctc-plus`, which adds checks a schema cannot express (path syntax, V-1, V-2, V-5, V-6, V-9 to V-11, the DRE a `BRE-DATA` code needs, references to steps and DREs). The validator does not compare `bre_chain.expression` with the nodes, does not check `parents[]` or whether a code is in the catalogues, and cannot judge whether the facts support a bridge. They include all required §17.2 metadata fields, and keep pure unannotated cause strings in `tlctc_path` / `tlctc_anchor` while structured tracks carry SRE, DRE, Pattern, BRE, Impact, and Report objects.

## 18.1 Pure #9 Record — Fraud (#9.2)

```json
{
  "case_id": "case-002",
  "record_type": "pure_9_record",
  "framework_version": "2.9",
  "tlctc_plus_version": "0.12",
  "intake_source": "citizen_portal",
  "reporting_entity_type": "citizen",
  "sector": "individual",
  "country": "CH",
  "timestamp_reported": "2026-11-04T09:15:00Z",
  "timestamp_detected": "2026-11-03T18:00:00Z",
  "timestamp_aware": "2026-11-03T18:00:00Z",
  "confidence": "high",
  "tlctc_anchor": "#9.2 ||[messaging][@External→@Citizen]||",
  "tlctc_steps": [
    {
      "step_id": "step-1",
      "cluster": "#9.2",
      "boundary": "||[messaging][@External→@Citizen]||",
      "epistemic": "classified"
    }
  ],
  "patterns": [
    {
      "code": "PATTERN-FIN.11",
      "label": "Romance / Relationship Scam",
      "linked_to_step": "step-1"
    }
  ],
  "sre": {
    "kind": "human_system",
    "status": "confirmed",
    "linked_to_step": "step-1",
    "description": "Victim deceived into ordering a payment through their own e-banking; no IT system compromised by the attacker"
  },
  "dre": [],
  "bre_chain": {
    "expression": "BRE-FIN.11",
    "nodes": [
      {
        "code": "BRE-FIN.11",
        "label": "Authorized Push Payment Made",
        "edge": "causal",
        "linked_to_step": "step-1"
      }
    ]
  },
  "impact": [
    {
      "code": "IMPACT-FIN.12",
      "label": "Direct Fraud Loss",
      "amount": 4500,
      "currency": "CHF"
    }
  ],
  "report": [
    {
      "code": "REPORT-NCSC.11",
      "label": "Voluntary NCSC/CERT Report Filed"
    }
  ]
}
```

## 18.2 Hybrid BEC / Invoice Fraud (Both Bridges)

A phished password opens a mailbox (`#9.1 → #4`). The attacker sends an invoice from it (`#1`), and a second person pays (`#9.2`).

```json
{
  "case_id": "case-003",
  "record_type": "compromise_record",
  "framework_version": "2.9",
  "tlctc_plus_version": "0.12",
  "intake_source": "csirt_portal",
  "reporting_entity_type": "important_entity",
  "sector": "manufacturing",
  "country": "DE",
  "timestamp_reported": "2026-11-06T11:20:00Z",
  "timestamp_detected": "2026-11-06T07:45:00Z",
  "timestamp_aware": "2026-11-06T08:30:00Z",
  "confidence": "high",
  "tlctc_path": "#9.1 ||[email][@External→@Org]|| → #4 → #1 → #9.2 ||[email][@External→@Org]||",
  "tlctc_steps": [
    {
      "step_id": "step-1",
      "cluster": "#9.1",
      "boundary": "||[email][@External→@Org]||",
      "epistemic": "classified"
    },
    {
      "step_id": "step-2",
      "cluster": "#4",
      "epistemic": "classified"
    },
    {
      "step_id": "step-3",
      "cluster": "#1",
      "epistemic": "classified",
      "description": "Invoice sent with the mailbox's own send function"
    },
    {
      "step_id": "step-4",
      "cluster": "#9.2",
      "boundary": "||[email][@External→@Org]||",
      "epistemic": "classified"
    }
  ],
  "patterns": [
    {
      "code": "PATTERN-ID.11",
      "label": "Phishing for Credentials",
      "linked_to_step": "step-1"
    },
    {
      "code": "PATTERN-FIN.22",
      "label": "Invoice / Mandate Fraud",
      "linked_to_step": "step-4"
    }
  ],
  "sre": {
    "kind": "it_system",
    "status": "confirmed",
    "epistemic": "classified",
    "linked_to_step": "step-2",
    "reporting_pivot_step": "step-2",
    "description": "Mailbox accessed using captured credentials"
  },
  "dre": [
    {
      "type": "C",
      "linked_to_step": "step-1",
      "description": "Credential disclosed through social engineering"
    },
    {
      "type": "If",
      "linked_to_step": "step-3",
      "description": "Message carries the mailbox owner's name, but the owner did not send it"
    }
  ],
  "bre_chain": {
    "expression": "BRE-ENT.13 + BRE-FIN.11",
    "nodes": [
      {
        "code": "BRE-ENT.13",
        "label": "Email Account Takeover Harm",
        "edge": "causal",
        "linked_to_dre": "If",
        "linked_to_step": "step-3"
      },
      {
        "code": "BRE-FIN.11",
        "label": "Authorized Push Payment Made",
        "operator": "+",
        "edge": "causal",
        "delta_t": "2h",
        "linked_to_step": "step-4"
      }
    ]
  },
  "impact": [
    {
      "code": "IMPACT-FIN.12",
      "label": "Direct Fraud Loss",
      "amount": 80000,
      "currency": "EUR"
    }
  ]
}
```

## 18.3 Attempt Record — Reported Fake Login Portal (KCI Evidence)

```json
{
  "case_id": "case-004",
  "record_type": "attempt_record",
  "framework_version": "2.9",
  "tlctc_plus_version": "0.12",
  "intake_source": "citizen_portal",
  "reporting_entity_type": "citizen",
  "sector": "individual",
  "country": "CH",
  "timestamp_reported": "2026-11-07T14:05:00Z",
  "timestamp_detected": "2026-11-07T13:50:00Z",
  "timestamp_aware": "2026-11-07T13:50:00Z",
  "confidence": "high",
  "attempted_step": "#9.1 ||[messaging][@External→@Citizen]||",
  "patterns": [
    {
      "code": "PATTERN-ID.13",
      "label": "Fake Login Portal"
    }
  ],
  "held_by": "user",
  "stopped_at": "target",
  "campaign_id": "camp-2026-118",
  "report_count": 412,
  "report": [
    {
      "code": "REPORT-NCSC.11",
      "label": "Voluntary NCSC/CERT Report Filed"
    },
    {
      "code": "REPORT-NCSC.13",
      "label": "Public Warning Candidate Flagged"
    }
  ]
}
```

No `sre`, `dre`, `bre_chain` or `impact` block: nothing left its owner's control.

---

# 19. Worked Examples

## 19.1 Romance Scam, No Cyber Compromise

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

No `+ [SRE]` marker: the #9 step's SRE (a Human System Compromise: the attacker controlled the victim's decision to pay) is implicit, and no IT system was compromised by the attacker. No DRE is written: with `#9.2` it follows from the bridge (§4.6). The victim ordered the payment, so the step is `#9.2`, and the BRE follows directly from it.

## 19.2 Phishing With Credential Disclosure, No Observed Use Yet

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C]
```

Still a `pure_9_record`, but not a fraud case: the victim opened a secret to the attacker, so the step is `#9.1`, used or not. The DRE hangs off the #9.1 step's own SRE. If the credential is later used, append `→ #4 + [SRE]` — the record becomes a `compromise_record` with the marker at #4. If instead the victim reports it and the password is reset before use, the record stays a `pure_9_record` with `averted_next: "#4"`: a `#9.1` **near miss** (an incident without real business impact, counted in KRI) plus KCI evidence that the `#4` control held (§4.4).

## 19.3 Investment Scam With Account Takeover

```text
#9.1 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.12 Investment / Crypto-Investment Scam]
+ [DRE: C] → #4 + [SRE] → #1 + [DRE: If]
+ [BRE: BRE-FIN.23 Unauthorized Crypto Transfer Executed]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 30,000]
```

Credential acquisition is #9.1. Credential use is #4 (the identity claimed is the victim's, not the presenter's own — R-CRED). The transfer is unauthorized because the attacker executed it through the taken-over account: signing in is #4, using the transfer function is #1, and the order carries the victim's name without coming from them (`If`).

## 19.4 Victim-Authorized Crypto Transfer

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.12 Investment / Crypto-Investment Scam]
+ [BRE: BRE-FIN.12 Authorized Crypto Transfer Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 30,000]
```

No `+ [SRE]` marker and no #4 unless credential use or an IT System Compromise is observed. The victim ordered the transfer; the attacker controlled the victim's decision, not the wallet. Same lure as 19.3, other bridge: the action decides, not the story.

## 19.5 Ransomware-Driven Payment Outage

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]
+ [BRE: BRE-SVC.11 Payment Function Unavailable
   → (BRE-CUS.11 Customer Account Closure + BRE-LGL.11 Customer Legal Claim)]
+ [Impact: IMPACT-FIN.16 Customer Churn Loss + IMPACT-FIN.14 Legal Cost]
```

Ransomware is not the threat cluster. The causal chain is #9.1 → #7. The DRE is Inaccessible state (`Ac`), not Unavailable state (`Av`), unless the underlying data itself is deleted or technically unreachable — the payment service outage is already captured on the business layer as `BRE-SVC.11`.

## 19.6 Supply-Chain Incident With Regulatory Reporting

```text
#10 ||[update][@Vendor→@Org]|| + [SRE] → #7 + [DRE: C, I]
+ [BRE: BRE-REG.11 Mandatory Notification Obligation Arisen
   + BRE-REG.17 Cross-Border Authority Notification Obligation]
+ [Report: REPORT-NIS2.11 + REPORT-NIS2.12 + REPORT-NIS2.14]
```

The #10 step occurs at the Trust Acceptance Event (R-SUPPLY) and is admissible because the vendor's update channel was subverted before the update was accepted; had the vendor shipped a legitimate update with an exploitable defect, the path would start where that defect is exploited. Two IT System Compromises are recorded (#10, #7); the marker sits on #10 because accepting the trust artifact is already the system leaving its owner's control. A record whose reporting interest is the malware execution sets `reporting_pivot_step` to the #7 step; the marker does not move. Reporting obligations are BRE/Report, not threat clusters.

Both BREs are reached by normative edges (R-BRE-EDGE): the NIS2 reporting duties arise directly at the System Compromise (SRE) once the incident meets the significance threshold — whether or not data has yet moved — and no Δt is defined on either. The three filings are causal acts of the response process. Their deadlines are recorded as `timestamp_due` on each Report entry, not as Δt: the early warning (24 h, Art. 23(4)(a)) and incident notification (72 h, Art. 23(4)(b); 24 h for Trust Service Providers) count from `timestamp_aware`; the final report counts one month from the incident notification (Art. 23(4)(d)), or if the incident is still ongoing at one month, a progress report (`REPORT-NIS2.16`, Art. 23(4)(e)) is filed and the final report shifts to one month after incident handling.

## 19.7 Fake Tech Support Without Code Execution

```text
#9.2 ||[phone][@External→@Citizen]|| [Pattern: PATTERN-FIN.13 Fake Tech Support Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 900]
```

No `+ [SRE]` marker, no #7, and no DRE written. The #9.2 SRE is implicit.

## 19.8 Fake Tech Support With Remote Tool Execution

```text
#9.1 ||[phone][@External→@Citizen]|| [Pattern: PATTERN-FIN.13 Fake Tech Support Scam]
→ #7 + [SRE] → #1 + [DRE: If]
+ [BRE: BRE-FIN.21 Unauthorized Bank Transfer Executed]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss]
```

Add #7 only when Foreign Executable Content executes. Here the attacker makes the transfer in the victim's open e-banking session (`#1`), so the payment is unauthorized and there is no `#9.2` step. If the victim only reads out the bank's code for a transfer the attacker entered, that is one more `#9.1 + [DRE: C]` before the `#1`, and the payment stays the attacker's. If the victim is talked into entering the transfer themselves, `→ #9.2 ||[phone][@External→@Citizen]||` takes the place of `→ #1 + [DRE: If]`, with `BRE-FIN.11`.

## 19.9 Legitimate Remote-Access Function Abuse

```text
#9.1 ||[phone][@External→@Citizen]|| [Pattern: PATTERN-FIN.13 Fake Tech Support Scam]
+ [DRE: If] → #1 + [SRE] + [DRE: C]
+ [BRE: BRE-ENT.13 Email Account Takeover Harm]
```

Use #1 when legitimate software functionality is abused without implementation flaw and without FEC execution. Here the victim approves the session of a legitimate remote-access tool, and the approval was obtained by deception (`If`). The attacker then reads the victim's mail through it.

## 19.10 Service-Account Compromise Causing Payment-Service Outage

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: C]
→ #4 → #1 + [DRE: Av]
+ [BRE: BRE-SVC.11 Payment Function Unavailable → BRE-ORG.12 Business Continuity Plan Activated]
+ [Impact: IMPACT-OPS.11 Downtime Duration = 4 hours
   + IMPACT-FIN.11 Lost Revenue = EUR 180,000]
```

The stolen credential is a technical identity. Cause-side credential use is still #4; the attacker then uses the account's own rights (#1) and makes the service's data unreachable (`Av`). Four SREs are recorded, a Human System Compromise at #9.1 and three IT System Compromises at #7, #4 and #1; the marker sits on #7, the first of the three. The consequence is service impact, not automatically BRE-ENT.

## 19.11 Reported Lure, Nobody Acted On

A citizen forwards a text message to the national centre: it imitates their bank and links to a fake login page. They did not open the link. A mobile operator's filter blocked the same campaign for most of its subscribers.

```text
[Attempt: #9.1 ||[messaging][@External→@Citizen]||] [Pattern: PATTERN-ID.13 Fake Login Portal]
+ [Report: REPORT-NCSC.11 Voluntary NCSC/CERT Report Filed + REPORT-NCSC.13 Public Warning Candidate Flagged]
```

No #9.1 step succeeded, so there is no path and no SRE (§4.3, R-SUCCESS). The citizen's report is an `attempt_record` with `held_by: user` and `stopped_at: target`; the operator's blocks are a second one with `held_by: provider`, `stopped_at: delivery` and the blocked count in `report_count`. Both are technical **KCI evidence** and feed the public warning (and voluntary threat reporting such as `REPORT-NIS2.17`); neither is an incident or a KRI near miss. If another recipient enters their credentials on the page, that case is a `pure_9_record`, as in 19.2:

```text
#9.1 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-ID.13 Fake Login Portal]
+ [DRE: C]
```

## 19.12 Exploit Blocked at the Perimeter

A web application firewall blocks an injection attempt against a public portal. Nothing reached the application logic.

```text
[Attempt: #2]
```

A `#2` `attempt_record` (KCI evidence) with `held_by: network_control`, `stopped_at: delivery`. Had the injection reached the application and been rejected by its input validation, `held_by` would be `application_control` and `stopped_at` would be `target`. Either way, no SRE: the system never left its owner's control.

## 19.13 Malicious Attachment Opened, Execution Blocked

An employee opens an attachment from a convincing invoice email; application allowlisting stops the payload from executing.

```text
#9.1 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.22 Invoice / Mandate Fraud]
```

A `pure_9_record` with `averted_next: "#7"`: the manipulation succeeded (the employee acted), and what it opened was a system, not a payment, so `#9.1` recorded a Human System Compromise with no resulting BRE — a TLCTC **near miss** (incident without real business impact, counted in the `#9.1` KRI) — while `averted_next: "#7"` records KCI evidence for the allowlisting control. No DRE and no BRE are needed; V-5 and V-10 are met by `averted_next`.

## 19.14 Romance Scam, Both Bridges

The victim first sends money. Weeks later the same person asks for the e-banking password, gets it, logs in and transfers the rest.

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
→ #9.1 ||[messaging][@External→@Citizen]|| + [DRE: C] → #4 + [SRE] → #1 + [DRE: If]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made + BRE-FIN.21 Unauthorized Bank Transfer Executed]
```

A `compromise_record`, because #4 occurred. The first payment belongs to the `#9.2` step, the second to the attacker's `#1`; the structured record says so in `linked_to_step`. In statistics the case is in the group *both* and counts once in the total (R-BRIDGE-9).

## 19.15 Sextortion

The victim is persuaded to send intimate pictures and is then threatened with their publication. They pay.

```text
#9.1 ||[messaging][@External→@Citizen]|| + [DRE: C]
→ #9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-EXT.11 Sextortion Threat]
+ [BRE: BRE-FIN.12 Authorized Crypto Transfer Made]
```

A `pure_9_record` with two steps: no IT system was compromised. If the attacker only claims to have pictures, the first step is missing and `#9.2` stands alone. If the victim does not order a payment, there is no `#9.2` step either.

## 19.16 Supplier Bank Details Changed

An email in a supplier's name asks accounting to update the supplier's bank account. The clerk changes the master data. The next regular payment run sends the money to the attacker.

```text
#9.1 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.24 Supplier Impersonation]
+ [DRE: Ii]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
```

The clerk's action changed a record, not a payment, so the step is `#9.1` and the DRE is an incorrect state (`Ii`). The payment follows causally from the wrong record. Had the clerk paid one false invoice directly, the step would be `#9.2`. The two cases feel alike because the loss is the same; the controls differ (verifying master-data changes against verifying single payments).

## 19.17 Fake Shop That Keeps the Card Data

A citizen pays by card in a fake shop. Nothing is delivered. The card form belongs to the attacker, who keeps the card data.

```text
(#9.2 ||[web][@External→@Citizen]|| + #9.1 ||[web][@External→@Citizen]|| + [DRE: C])
[Pattern: PATTERN-FIN.16 Online Purchase / Merchandise Scam]
+ [BRE: BRE-FIN.17 Authorized Card Payment Made → BRE-FIN.15 Goods or Services Paid but Not Received]
```

One act crosses both bridges, and neither step led to the other, so they are written in parallel. If nothing shows that the attacker got reusable card data, only `#9.2` remains. A later payment with the stolen card data is `#4`, and the record becomes a `compromise_record`.

## 19.18 Payment Ordered, Stopped by the Bank

An email in the name of the managing director asks accounting for an urgent transfer. The clerk enters and releases it. The bank's fraud monitoring holds the payment back, and a call to the company clears up the case.

```text
#9.2 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.25 CEO / Executive Impersonation]
```

A `pure_9_record` with `averted_next: "BRE-FIN.11"`. The deception succeeded when the clerk ordered the payment, so the step is recorded. No money moved, so there is no BRE and no loss: a near miss, counted with fraud or extortion. While the bank is still checking, the record carries `BRE-FIN.11` with `status: open` instead. Had the clerk recognised the email, it would be an `attempt_record`.

## 19.19 Access Granted to an Attacker's App

An employee follows a link and grants an unknown app access to their mail. The app copies the mailbox.

```text
#9.1 ||[email][@External→@Org]|| + [DRE: If] → #1 + [SRE] + [DRE: C]
+ [BRE: BRE-DATA.12 Proprietary Data Exposed]
```

The consent claims a free decision that was not there (`If`), so it gives the app no entitlement. The app uses a designed function under its own identity (`#1`); nobody signs in as the employee, so there is no `#4`.

---

# 20. Decision Procedure

1. **Is the event in the Attack row?** (core §9, R-SCOPE)  
   Ask in strict order: Is there an actor? Did the actor intend the outcome? Did an accountable grantor confer an entitlement covering this action? No actor → Failure; no intent → Error in Use; entitled, but against the purpose → Abuse of Rights. For social engineering the actor is the manipulator, not the deceived person (§4.5). All three are operational risk, carry no cluster and no SRE, and are outside TLCTC+. Only the Attack row continues.

2. **Did a step succeed, and how is the cause path classified?**  
   Record only steps that succeeded (R-SUCCESS). If no step succeeded — a lure nobody acted on, a blocked attempt — record an `attempt_record` (KCI evidence): write the attempted step in `[Attempt: …]` (for `#9` with the bridge the lure aimed at), state `held_by` and `stopped_at`, attach Pattern and Report where they apply, and stop (§4.4). Otherwise classify each successful step using core TLCTC v2.9 (one cluster per step, R-* rules, epistemic annotations where evidence is thin; #10 only where the subversion of the trusted third party is evidenced, R-SUPPLY). For every step in which a human is manipulated — in a `pure_9_record` through a digital channel, the telephone included; in a `compromise_record` through any channel, also face to face — record `#9` with a boundary operator and ask what the person's own action opened (R-BRIDGE-9): a system or data → `#9.1`; money, goods or a service, ordered or handed over through an electronic channel → `#9.2`; both → two steps; neither, or not known → `#9`. A payment to undo a compromise already in the path is no step (R-BRIDGE-9).

3. **Determine the record type from path composition.**  
   At least one step other than #9 → `compromise_record`; place `+ [SRE]` on the first non-#9 cluster step, or on the group that contains it (R-SRE). Only #9 steps (`#9.1`, `#9.2` or `#9`) → `pure_9_record`; render no `+ [SRE]` (R-SRE-9). Every classified step records its own SRE either way (core §3.4); if the record should foreground a later compromise, set `reporting_pivot_step` rather than moving the marker. If a control is known to have averted the next step, or the payment after a `#9.2` step, set `averted_next`.

4. **Did a Data Risk Event occur?**  
   Attach `+ [DRE: C|I|Ii|If|A|Av|Ac]` to the step whose SRE it belongs to; a consent obtained by deception or coercion has `If`. Do not write a DRE on a `#9.2` step. Refine `I`/`A` only where the state is readable off the record.

5. **Is there a scam/fraud/crime narrative?**  
   Attach `[Pattern: ...]` to the cause-side step.

6. **Did a business, citizen, regulatory, legal, service, third-party, or organizational event occur?**  
   Attach `+ [BRE: ...]`. A payment whose outcome is not known yet has `status: open` (§4.3). In the structured record, state for each BRE whether it was brought about (causal edge, Δt allowed) or arose as a duty or a norm violation (normative edge, no Δt) — R-BRE-EDGE.

7. **Can the harm be measured?**  
   Attach `+ [Impact: ...]`.

8. **Was a report filed, required, or routed?**  
   Attach `+ [Report: ...]`. If an obligation has arisen, also attach the regulatory BRE. Record each deadline as `timestamp_due`, counted from `timestamp_aware` (under DORA from `timestamp_classified`, capped from `timestamp_aware`), never as a Δt.

---

# 21. Conformance

A TLCTC+ v0.12 record is conformant if it:

1. uses a TLCTC path, a #9 anchor, or (as an `attempt_record`) an `[Attempt: …]` step, and lies in the Attack row of the cause-side partition (R-SCOPE);
2. does not introduce new TLCTC top-level clusters;
3. as a `compromise_record`, carries exactly one `+ [SRE]`, on the first non-#9 cluster step in path order or the group that contains it (V-2);
4. as a `pure_9_record`, renders no `+ [SRE]` and has a path of classified #9 steps only;
5. records DREs as `+ [DRE: ...]` using only the core codes `C | I | Ii | If | A | Av | Ac`, never as path steps, and never on unresolved steps;
6. records BREs as `+ [BRE: ...]`, never as path steps;
7. records scam/fraud/crime labels as Pattern, not BRE;
8. records Pattern in bracket-only form, without `+`;
9. records SRE/DRE/BRE/Impact/Report in additive form, with `+`;
10. records measured harm as Impact, not BRE;
11. keeps Report outside the BRE chain;
12. includes a boundary operator on every #8, #9, and #10 step (including operational `TLCTC-08/09/10.xx` references);
13. uses structured BRE codes, not free-text BRE labels;
14. does not use ORE notation;
15. does not classify non-cyber operational failures;
16. selects BRE families from observed harm, not from the cause-side cluster alone;
17. recovers a valid TLCTC v2.9 path or #9 bridge anchor when TLCTC+ annotations are stripped (an `attempt_record` recovers no path);
18. declares `framework_version = "2.9"` and `tlctc_plus_version = "0.12"` (existing v0.11 and v0.10 records keep `"2.8"` with `"0.11"` or `"0.10"`, existing v0.9 records `"2.7"` / `"0.9"`);
19. contains only path steps that succeeded; a stopped attempt or a lure nobody acted on is an `attempt_record` or an `averted_next` entry, never a path step (R-SUCCESS);
20. gives a Δt only to BREs reached by a causal edge (normative edges may start at an SRE, DRE, or BRE and carry no Δt), and records statutory deadlines as Report `timestamp_due`, never as Δt (R-BRE-EDGE);
21. as an `attempt_record`, carries one `[Attempt: …]` step, no SRE, DRE, BRE or Impact, and states `held_by` and `stopped_at` (R-ATTEMPT, V-7);
22. keeps attempt records out of incident and KRI statistics and counts them as KCI control-effectiveness evidence for the attempted cluster (R-ATTEMPT);
23. writes each #9 step as `#9.1` or `#9.2` (or as `TLCTC-09.1x` or `TLCTC-09.2x`) according to what the person's own action opened, and as `#9` only where the evidence does not show it or the action opened neither (R-BRIDGE-9, V-9, V-10);
24. follows every other normative rule (§9), constraint (§10) and catalogue rule (§12–§15) of this specification; this list is a summary and does not replace them.

---

# 22. Future Architecture

TLCTC+ is the first consumer of a broader consequence-side catalogue.

Target architecture:

```text
TLCTC  ─┐
        ├─→ Shared Consequence Catalogue
TLSFC  ─┘
```

In that future architecture:

- TLCTC remains the cause-side cyber-threat taxonomy.
- TLCTC+ remains the TLCTC-anchored cyber/digital-harm reporting profile.
- TLSFC or another failure-cause framework handles the non-cyber rows of the cause-side partition (Failure / external event, Error in Use, Abuse of Rights) — the events that reach the consequence chain with no cluster and, for Abuse of Rights, no SRE.
- BRE, Impact, and Report catalogues may become shared consequence-side assets.

---

# 23. Changelog

## 23.0 v0.12 changes from v0.11 (aligned with TLCTC v2.9)

1. Re-based on TLCTC v2.9 (`framework_version: "2.9"`, `tlctc_plus_version: "0.12"`). References to core §3.5 now point to core §9.
2. A `#9` step is complete when the person acts (§4.3, `R-BRIDGE-9`). A payment ordered and then stopped is a `#9.2` step and a near miss, no longer an attempt. A payment with an unknown outcome is recorded at once, with a BRE of status `open`.
3. `averted_next` may name the payment or delivery that was stopped after a `#9.2` step (`BRE-FIN.11` to `.19`). V-8 and V-9 change accordingly.
4. *IT System Compromise* and *Human System Compromise* replace *direct* and *induced* SRE in the text; `sre.kind` is `it_system` or `human_system`. The position of the `+ [SRE]` marker does not change.
5. A consent obtained by deception or coercion carries `[DRE: If]` on its `#9.1` step (§4.5, §19.9). On `#9.2` it is still left out (§4.6).
6. §4.5: `#9.2` needs an electronic channel, the telephone included; force that makes a person decide is `#9`; plain `#9` also stands for an action that opened neither bridge. New cases: app consent, manager and clerk, supplier's hacked mailbox, fraud face to face, AI agents.
7. The four points in which v0.11 went beyond core v2.8 are settled: the core adopted three, and the direct edge from `#9.2` to a BRE is a simplification in notation.
8. New examples 19.18 (payment stopped by the bank) and 19.19 (access granted to an app).
9. Record types, tracks and catalogue codes do not change. v0.9, v0.10 and v0.11 records stay valid under their own version; §3 lists what to check when a v0.11 record is converted.

## 23.0a v0.11 changes from v0.10 (the two bridges of #9)

1. New §4.5 and rule `R-BRIDGE-9`: a `#9` step is `#9.1` Bridge into cyber (`TLCTC-09.10`) or `#9.2` Bridge into fraud or extortion (`TLCTC-09.20`), decided by what the manipulated person's own action opens. `#9` without a bridge stays valid and means *not determined*.
2. `R-BRE-EDGE`, §8.5: a BRE may follow causally from the induced SRE of a `#9.2` step. It resolves a contradiction carried since v0.9: the pure payment examples had a causal BRE and neither a DRE nor a preceding BRE.
3. A `pure_9_record` may hold more than one `#9` step (§4.2, §10), so that a case crossing both bridges without a system compromise (sextortion) stays one record; two steps may stand in parallel where one act does both.
4. New constraints V-9 to V-11; four statistics groups in `R-BRIDGE-9`; conformance items 23 and 24. `tlctc_steps[]` is required on v0.11 incident records.
5. A `#9.2` step is complete when value has left the person's control (§4.3). A payment stopped by the bank is an attempted `#9.2`.
6. Examples: every `#9` step carries its bridge. The business email compromise (§4.1.2, §18.2) gains the `#9.2` step in which the second person pays, and the `#1` step in which the attacker uses the mailbox. In 19.3, 19.8 and 19.14 the attacker's transfer is now a `#1` step of its own; 19.9 and 19.10 gain the DRE their BRE follows from. New examples 19.14–19.17.
7. Grammar, record schema and validator accept `#9.1` and `#9.2`. No record type and no track changed. v0.10 and v0.9 records stay valid.
8. BRE catalogue v0.5: new codes `BRE-FIN.17` to `.19` for card payments, cash and goods or services handed over; rule D-3 says who made the payment.
9. §4.5 lists the four points in which the two bridges go beyond core v2.8.
10. Two limits make the test decidable (`R-BRIDGE-9`): only protected data counts as disclosed, and whoever entered the payment order made the payment.
11. The validator checks V-5, the refinement of the DRE behind a `BRE-DATA` code (D-1) and `linked_to_dre`.
12. §4.6 (added on 30 December 2026) explains why `#9.2` is a compromise and how a layered event model could explain fraud, money laundering and extortion with the core. §16 explains why this specification is more complex than the core. No rule changes.

## 23.0b v0.10 changes from v0.9 (TLCTC v2.8 & ENISA-Readiness Revision)

1. **Re-based to canonical TLCTC v2.8** (`tlctc-framework.v2.8.json`, DOI `10.5281/zenodo.24987472`, concept DOI `10.5281/zenodo.20633176`; `framework_version: "2.8"`, `tlctc_plus_version: "0.10"`):
   - **KCI vs. KRI / Near Miss alignment (v2.8 owner ruling 2026-12-08):** under core v2.8, a stopped attempt records no SRE and is **KCI evidence**, never a near miss (a true near miss is an incident without real business impact: SRE occurred, no BRE other than a reporting duty followed, counted in KRI). NIS2 Art. 6(5) and CRA Art. 3(45) use the word for prevented events as well; §4.4 bridges the two terms. Renamed `near_miss_record` → `attempt_record` and `R-NEAR-MISS` → `R-ATTEMPT` accordingly, and aligned §4.3, §4.4, §8.8, §17.10, Examples 18.3 and 19.11–19.13, §21, and §24.
   - **Normative edge from any event (v2.8 C2):** updated §8.5, `R-BRE-EDGE`, §16, Example 19.6, and §24 so a normative edge may start at an SRE (e.g., NIS2 Art. 23 reporting duty at System Compromise), a DRE (e.g., GDPR Art. 33), or a preceding BRE.
   - **Replication groups (v2.8 C3):** admitted `REPL_GROUP` (`×N`, `×~N`, `×?`, `×*`; `R-REPL-1..8`) in §8.1, §10, and `grammar/tlctc-plus-attack-path.abnf`.
   - **Certificate validation (v2.8 C1):** noted in §3 that certificate-validation weaknesses move from `#5` to `#4` (or `#2/#3 → #4` when broken in code).
2. **Formal ABNF & JSON Schema hardening:** converted `grammar/tlctc-plus-attack-path.abnf` to RFC 5234 prefix repetition (`*SP`, `1*SP`), fixed `CODE_FAMILY` for `BRE-3P.*`, fixed `IMPACT_VALUE` so multi-impact expressions with `= <value>` (§19.10) split cleanly, split `OPERATIONAL_BRIDGE` (`TLCTC-08/09/10.xx`) under `BRIDGE_CLUSTER` for `R-BOUNDARY`, aligned §10 with `PAR_GROUP` / `REPL_GROUP`, cleaned stale ABNF comments, and added `json-schemas/layer-3/tlctc-plus-record.schema.json` with the validator `scripts/validate-tlctc-plus.js` (part of `npm run validate`).
3. **Consistency & Example Fixes:** removed retired consequence-chain phrases (§8.3 stopping-rule wording; `BRE-REG.11` *"Triggered"* → *"Arisen"*), fixed `R-UNRES-2` → `R-UNRES-3` (§8.1), disambiguated `PATTERN-FIN.18` vs `PATTERN-EXT.11`, tightened Examples 19.5 and 19.6, and aligned JSON Examples 18.1–18.3 with full §17.2 metadata and unannotated `tlctc_path`.
4. **Data Model (§17) & ENISA / EU Regulatory Alignment (REPORT v0.3):** added `timestamp_aware` and `timestamp_classified` (§17.2), `parents[]` (§17.6), expanded technical `held_by` values (§17.10), added `REPORT-NIS2.16` (Art. 23(4)(e) Progress Report), `REPORT-NIS2.17` (Art. 30 Voluntary Notification), `REPORT-NIS2.18` (Art. 23(1)/(2) Service Recipient Notification), and **§15.5 `REPORT-CRA.*`** (Regulation (EU) 2024/2847 Art. 14–16 ENISA Single Reporting Platform); refined DORA clock semantics (§8.7); and positioned TLCTC+ alongside ENISA TF-CSIRT RSIT (§16).

## 23.0c BRE catalogue v0.4 (2026-11-05, within v0.9)

1. Added the `BRE-DATA` family (§13.10): three reserved decades aligned with the core DRE tree — disclosure (`BRE-DATA.10`, from `C`), reliance (`BRE-DATA.20`, from `I`/`Ii`/`If`), recoverability (`BRE-DATA.30`, from `A`/`Av`/`Ac`) — and fifteen codes. Inside a decade, codes split by the organization's relation to the data, never by how the data state came about.
2. Added the catalogue rules D-1 (reachability from a DRE of the code's decade, validator-checkable through `linked_to_dre`), D-2 (one code per data role, co-realized), D-3 (more specific families first), D-4 (counts are Impact) and D-5 (notification duties sit on the custody event).
3. The family closes a gap: since v0.3 the specification referred to `BRE-DATA.*` as a dominant family of cyber-side records (§4.1.1, §13.4, §17.1) without cataloguing a single code, so the first business event of a data breach could not be coded.
4. Did not change any existing code, the PATTERN/IMPACT/REPORT catalogues (v0.2 / v0.2 / v0.2), the grammar, the data model, the record types or the specification version (v0.9).

## 23.1 v0.9 changes from v0.8

1. Re-based the profile from TLCTC v2.5.1 to TLCTC v2.7 (dictionary `tlctc-framework.v2.7.json`, core paper v2.7, DOI 10.5281/zenodo.23437984). `framework_version` is `"2.7"` and `tlctc_plus_version` `"0.9"` (§3, §17.2, §18, conformance 18). References to "core v2.5 notation / path / grammar" now point to v2.7; core section numbers are unchanged. v0.8 records stay readable and convert by changing the two version fields (§3).
2. Carried the v2.6 "successful steps only" doctrine (core §3.4): new §4.3 and rule R-SUCCESS. A lure nobody acted on, or a blocked attempt, is not a path step and not an incident; for #9, success means the unsafe action occurred.
3. Added a third record type, `near_miss_record` (§4.4), for attacks in which the attacker acted and a control held before any step succeeded — the near misses the application companion (§10) counts in every cluster's Key Risk Indicator, and the largest share of citizen reports to national centres. Notation `[Attempt: #X …]` (§8.8), bracket-only so that the attempted step is never a path step; Pattern and Report may follow, SRE, DRE, BRE and Impact may not (R-NEAR-MISS, enforced by the grammar). Data model: `attempted_step`, required `held_by` and `stopped_at` (V-7), optional `campaign_id`, `report_count`, `first_seen`, `last_seen` (§17.10). Near-miss records never enter incident statistics. For averted steps after successful ones, incident records gain the optional field `averted_next` (§17.3, V-8). New: §8.8, §17.10, JSON example 18.3, worked examples 19.11–19.13, decision procedure step 2, conformance 21–22, glossary entries; §1, §3, §4, §10, §11, §16, §17.1 updated. The ABNF grammar gains the NEAR_MISS_RECORD alternative.
4. Carried the v2.6 subversion test for #10 (R-SUPPLY): §8.1 note, example 19.6, §20 step 2. A defect in a legitimately supplied component is classified where it is exploited; a supplier's outage is third-party failure. §6.6 example reworded.
5. Carried the v2.7 consequence chain (core §3.4, dictionary `consequence_chain`): a BRE is reached by a causal edge (with Δt) or a normative edge (no Δt). §8.5 explains the two kinds; new rule R-BRE-EDGE; R-BRE-OP-SCOPE now speaks of a transition, causal or normative; data model §17.6 gains the optional fields `edge` and `delta_t`; both JSON examples in §18 show `edge`; example 19.6 names its normative edges; conformance 20.
6. Stated that a statutory deadline bounds the response process from awareness and is not a Δt (§8.7, R-BRE-EDGE, §16, §17.9 `timestamp_due`, §20 step 8, example 19.6 with the NIS2 Art. 23(4) deadlines).
7. Added the v2.7 entry point "BRE entered directly by a normative edge" (compliance risk, no cluster) to non-scope (§5).
8. Distinguished the Impact track from the core term Business Impact, a role a BRE holds under the organization's risk appetite (§8.6).
9. Restated the DRE stopping rule in the v2.7 wording (§8.3): a split only where states differ in the record's present standing, never by how it came to be; closure at two splits is a decision.
10. Resolved an inconsistency carried since v0.7: V-5 required a BRE on every `pure_9_record`, while §4.2, example 19.2 and proposal B.2 show a pure #9 credential disclosure with a DRE only. V-5 now requires at least one DRE or BRE annotation, or `averted_next` (example 19.13: the person acted, the payload was blocked).
11. Did not change the two incident record types, the SRE marker, PATTERN/BRE/IMPACT/REPORT catalogues (v0.2 / v0.3 / v0.2 / v0.2), the six tracks, the existing notation and grammar productions, boundary-operator requirements, or cause/consequence independence. Did not touch core TLCTC.

## 23.2 v0.8 changes from v0.7

1. Replaced the v0.7 split wording ("did the attacker reach an IT system through a technical step, or only a person") with a distinction between two **SRE kinds**: *direct* — any non-#9 cluster step, #8 and #10 included, makes the system itself depart from its owner's control; *induced* — a #9 step makes a person act, and the departure lands on the system that person operates. Bridge topology is explicitly not the criterion. `sre.kind` values renamed from `technical_compromise | induced_action` to `direct | induced`. Sections 0, 1, 4, 7, 24 reworded.
2. Replaced the v0.7 **decisive-compromise marker** with a deterministic **first-direct-SRE marker**: `+ [SRE]` is a step annotation on the first non-#9 cluster step in path order, computable from the path and validator-enforced (V-2). The v0.7 definition ("the step at which an actor first holds capability over an IT system directly, *or* the step the reporting interest pivots on where several qualify") mixed an ontic fact with a representational choice. That choice is now the optional data-model field `reporting_pivot_step` (§17.4), defaulting to the marked step. `sre.decisive` removed. R-SRE, R-SRE-EPISTEMIC, §4.1, §8.2, §11, §16, §20 step 3, conformance rule 3, glossary updated; example 19.6 moves the marker from #7 to #10, with `reporting_pivot_step` shown as the way to foreground #7.
3. Restructured the minimal grammar (§10): `<compromise-record> ::= <annotated-path> <record-annotation>*`, `<annotated-step> ::= <step> <step-annotation>*`, with `+ [SRE]`, DRE and Pattern as step annotations and BRE, Impact and Report as record annotations. The v0.7 grammar placed `<sre-annotation>` after `<tlctc-path>` while the prose required it mid-path. Validator constraints V-1…V-6 are listed explicitly; core §7 step and operator syntax is referenced, not redefined.
4. Did not change record-type names, PATTERN/BRE/IMPACT/REPORT catalogues (v0.2 / v0.3 / v0.2 / v0.2), the six tracks, boundary-operator requirements, BRE operator scoping, cause/consequence independence, or the base framework (TLCTC v2.5.1).

## 23.3 v0.7 changes from v0.6

1. Re-based the profile from TLCTC v2.1 to TLCTC v2.5.1 (dictionary `tlctc-framework.v2.5.json`, core paper v2.5.1, erratum 2026-09-10). All references to "v2.1 boundary operator" and "valid TLCTC v2.1 path" now point to the v2.5 core (§7). `framework_version` is `"2.5.1"`.
2. Changed the record-type split criterion from **SRE presence** to **path composition**. Core v2.5.1 §3.4 states that every cluster step records its own SRE — including #9, whose loss of control lands on the system the manipulated person operates — so "SRE absent" is no longer an expressible property of a record with a TLCTC anchor. `compromise_record` = path with at least one step other than #9; `pure_9_record` = a single #9 step. Record-type names unchanged.
3. Redefined `+ [SRE]` as a decisive-compromise marker (written once, after the step at which an actor holds capability over an IT system directly), mirroring the v2.5.1 erratum's reframing of the core repository's attack-path records. *(Superseded in v0.8 by the first-direct-SRE marker.)*
4. Replaced R-SRE-OPTIONAL-9 with R-SRE-9 (a `pure_9_record` SHALL NOT render the marker) and added R-SRE-EPISTEMIC (uncertainty about the marked SRE is expressed on the step per core §7.7, never by omitting the marker). Removed the v0.6 `hypothesized` SRE carve-out from the grammar, decision procedure, and conformance rule 4; the SRE annotation became required in a compromise record.
5. Aligned the DRE lane to the core v2.5 refinement tree: `C | I | Ii | If | A | Av | Ac`, parent codes legal when the refinement is not evidenced, comma as the in-bracket separator (`[DRE: C, I]`, previously `[DRE: C + I]`), stopping rule referenced. Updated §8.3, §10, §17.5, §20 step 4, §24, and example 19.6.
6. Adopted the core cause-side partition (core §3.5, R-SCOPE) as the TLCTC+ scope boundary: Failure / external event, Error in Use, and Abuse of Rights are named as explicit non-scope; added an "Abuse of Rights is not #1" counter-example in §5 and made R-SCOPE the first step of the §20 decision procedure. Relevant to fraud teams: internal fraud inside a conferred mandate is not a TLCTC+ record.
7. Carried the R-CRED self-issued-identity proviso into §4.2 and example 19.3: credential use is #4 only where the identity claimed is not the presenter's own; out-of-scope self-enrolment is #1.
8. Data model §17.4: removed `sre.present` (always true under v2.5.1); added `kind`, `decisive`, and `epistemic`; dropped `hypothesized` from `status`. Both JSON examples in §18 updated, with `framework_version` added. *(`decisive` removed again in v0.8.)*
9. Added the core epistemic and unresolved-step operators (`[conf=low]`, `[inferred]`, `?`, `…`) to §8.1 as admissible in a `compromise_record` path under R-UNRES-2/-5; a `pure_9_record` admits none.
10. Updated worked-example prose (19.1, 19.2, 19.4, 19.6, 19.7, 19.10) from "No SRE" to "no `+ [SRE]` marker; the #9 SRE is implicit", and noted per-step SRE counts where a path has several steps.
11. Did not change PATTERN, BRE, IMPACT, or REPORT catalogues (versions remain v0.2 / v0.3 / v0.2 / v0.2), the six tracks, boundary-operator requirements, BRE operator scoping, or cause/consequence independence.
12. Did not touch core TLCTC — this is a TLCTC+ profile change that follows the core; it does not modify the core.

## 23.4 v0.6 changes from v0.5

1. Collapsed the three v0.5 case classes (`core_cyber_incident`, `hybrid_cyber_enabled_harm`, `pure_9_digital_harm`) into two structural record types split on SRE presence: `compromise_record` and `pure_9_record`. The split now matches the formal grammar in §10, which already enumerated only two record variants.
2. Renamed the grammar non-terminal `<cyber-record>` to `<compromise-record>` to align with the new record_type name. `<pure-9-record>` unchanged.
3. Retained "hybrid cyber-enabled fraud" as descriptive prose for compromise records with consequence-side BRE dominance (BRE-FIN.*, BRE-ENT.*, BRE-CUS.*). It is no longer a record_type; it is a sub-pattern derivable from the BRE family selection.
4. Reworded conformance rule 4 to cover SRE omission in two clean cases: `pure_9_record`, or `compromise_record` with `sre.status = hypothesized`.
5. Updated §20 decision procedure step 3 to map directly to the two record_types.
6. Updated both JSON examples in §18 to use the new record_type names and `tlctc_plus_version = 0.6`.
7. Added one glossary entry pointing to §17.1 for the new record_type names.
8. Did not change PATTERN, BRE, IMPACT, or REPORT catalogues (versions remain v0.2 / v0.3 / v0.2 / v0.2).
9. Did not change the six tracks, any R-* rule (other than rule 4's editorial reword), boundary operator requirements, BRE operator scoping, or cause/consequence independence.
10. Did not touch core TLCTC v2.1 — this is a TLCTC+ profile change, not a taxonomy change.

## 23.5 v0.5 changes from v0.4

1. Condensed the document into a shorter implementation specification.
2. Added a peer-facing rationale section for expected interest groups.
3. Kept the three case classes: `core_cyber_incident`, `hybrid_cyber_enabled_harm`, and `pure_9_digital_harm` (later collapsed in v0.6).
4. Kept the six-track model.
5. Kept the Pattern/BRE/Impact/Report separation.
6. Kept explicit SRE semantics and pure-#9 SRE omission rule.
7. Kept mandatory boundary operators for #8/#9/#10 in TLCTC+ records.
8. Kept BRE operator scoping inside `[BRE: ...]`.
9. Kept cause/consequence independence.
10. Removed most detailed v0.1–v0.4 migration prose from the main specification.
11. Did not add, remove, or renumber catalogue codes.

---

# 24. Glossary

## `compromise_record` / `pure_9_record` / `attempt_record`

The three TLCTC+ record types. The two incident types (since v0.6; split on path composition since v0.7): `compromise_record` carries a TLCTC path with at least one IT System Compromise and marks the first of them with `+ [SRE]`; `pure_9_record` carries only #9 steps, usually one, whose SRE is a Human System Compromise, and renders no marker. `attempt_record` (v0.10; formerly `near_miss_record` in v0.9) carries one attempted step in `[Attempt: …]` and no SRE, recording KCI control-effectiveness evidence. See §4, §17.1.

## Attempt

The notation `[Attempt: #X …]` that opens an `attempt_record` (§8.8). It encloses one classified cluster step, the cluster the attack aimed at, and is bracket-only because nothing succeeded: it is KCI evidence, never a path step or a risk event.

## `averted_next`

Optional field on an incident record naming what a control is known to have averted next: a cluster step, or after a `#9.2` step the payment or delivery that was stopped (§4.4, §17.3). Records KCI evidence for that control; where no BRE other than a reporting duty follows, the incident record itself is a near miss.

## Near miss

An incident without real business impact: a System Risk Event occurred (typically with a DRE or `averted_next`), but no Business Risk Event other than a reporting duty (`BRE-REG.11`, `BRE-REG.17`) followed, because a later control held or the attacker went no further. Counted in the cluster's KRI together with incidents that had impact; a `#9.2` near miss, such as a payment the bank stopped, counts with fraud or extortion and not in the cyber KRI. An attempt stopped by a preventive control before any step succeeded is **not** a near miss in this sense — it records no SRE and is KCI evidence (`attempt_record`). NIS2 Art. 6(5), and the CRA through Art. 3(45), use "near miss" as a legal term that does include prevented events; see §4.4.

## Abuse of Rights

An intended action inside an entitlement an accountable grantor genuinely conferred, used against its purpose (core §9, R-SCOPE). Operational risk: no cluster, no SRE, the consequence chain begins at the DRE. Outside TLCTC+ scope. Not an eleventh cluster.

## IT System Compromise / Human System Compromise

The two types of System Compromise (core §3.4, since v2.9). *IT System Compromise:* a step of `#1` to `#8` or `#10` makes a system depart from its owner's control. *Human System Compromise:* a `#9` step brings a person's decision under the attacker's control by deception or coercion; it is recorded at the moment the person acts, on both bridges. The type follows from the cluster and is not a reporting choice. Up to v0.11, TLCTC+ called them direct and induced SRE.

## `#9.1` Bridge into cyber / `#9.2` Bridge into fraud or extortion

The two forms of a #9 step (since v0.11, §4.5, R-BRIDGE-9), told apart by what the manipulated person's own action opens to the attacker. *`#9.1`:* a system or data; it usually leads to a further cluster step or a DRE. *`#9.2`:* money, goods or a service, ordered or handed over through an electronic channel; it leads to a BRE and is not counted as a cyber threat. `#9` alone in a record means that the bridge is not determined or that the action opened neither.

## First IT System Compromise

The SRE of the first non-#9 cluster step in path order. Marked once with `+ [SRE]` (R-SRE, V-2). Computable from the path; carries no reporting judgement.

## Reporting pivot

The compromise a record chooses to foreground (`reporting_pivot_step`, §17.4). A representational choice, independent of the marker; defaults to the marked step.

## BRE — Business Risk Event

A discrete, observable business, citizen, service, legal, regulatory, third-party, or organizational event on the consequence side, reached by a causal edge from a DRE or preceding BRE (in TLCTC+ also directly from a `#9.2` step), or by a normative edge from any event meeting the norm's condition — SRE, DRE, or preceding BRE (core §3.4).

## Causal edge / Normative edge

The two ways a BRE is reached (core §3.4, v2.7; widened in v2.8 C2; R-BRE-EDGE). *Causal:* the BRE is brought about by a DRE or preceding BRE — in TLCTC+ also directly by a `#9.2` step — after a Δt. *Normative:* a duty arises or a norm is violated from any event meeting the norm's condition (SRE, DRE, or preceding BRE — e.g., NIS2 Art. 23 duty arising at the SRE, GDPR Art. 33 at the DRE); nothing propagates and no Δt is defined. A statutory deadline belongs to neither: it bounds the response process from `timestamp_aware` (under DORA from classification, capped from awareness) and is recorded on the Report track.

## DRE — Data Risk Event

An outcome recorded on the record that changed state, never a step and never a classification input (Axiom III). Codes form the core refinement tree (since v2.5): `C` (disclosed); `I` with refinements `Ii` (incorrect state) and `If` (misattributed state); `A` with refinements `Av` (unavailable — gone or unreachable) and `Ac` (inaccessible — present but unusable).

## Impact

A quantified or qualified measurement attached to SRE, DRE, or BRE. Not the core term Business Impact, which is a role a terminal BRE holds under an organization's risk appetite (§8.6).

## Pattern

Cause-side metadata describing the scam, fraud, extortion, manipulation, or reporting narrative instantiated by a TLCTC step.

## Report

A procedural artefact, report filing, workflow stage, authority communication, or routing state.

## Successful step

A cluster step that achieved its effect; only successful steps are recorded (core §3.4, R-SUCCESS). For #9, the manipulated person performed the unsafe action; for `#9.2`, ordering the payment is enough. Stopped attempts and unacted-upon lures are KCI evidence (`attempt_record`), never path steps or near misses (§4.3, §4.4).

## SRE — System Risk Event

Any risk event at the system altitude — the point at which a system's behaviour, privileges, data, or trust relationships depart from what its owner controls, or a person's decision passes under an attacker's control. The SRE of the ten clusters is System Compromise — Loss of Control, reached only through cluster steps; every classified step records one (core §3.4). System Failure sits at the same altitude with no attacker and is operational risk, not TLCTC+ scope. The cyber Bow-Tie central event.

## Technical Identity

A non-human principal or identity artifact such as a service account, API key, machine credential, OAuth client secret, certificate, robot/RPA account, or service ticket. Credential use remains #4 on the cause side, provided the identity claimed is not the presenter's own (R-CRED); the consequence-side BRE depends on observed harm.

## TLCTC+

A TLCTC-anchored reporting profile for compromise records (cyber-side and consequence-side dominant), pure `#9` digital-harm records, and KCI attempt records.

