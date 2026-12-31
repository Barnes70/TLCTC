# TLCTC+ for NCSCs and CERTs: A National Reporting Extension Proposal v0.12

## Policy proposal aligned with TLCTC+ Specification v0.12

**Author:** Bernhard Kreinz  
**Framework version:** TLCTC v2.9 (version DOI follows with the release; concept DOI 10.5281/zenodo.20633176)  
**Document version:** v0.12 proposal, aligned with TLCTC+ Specification v0.12  
**Status:** Draft for peer review (ENISA / EU CSIRT alignment)  
**License:** CC BY 4.0  
**Core thesis:** Keep TLCTC pure. Extend the reporting layer.

> **Companion document:** This proposal explains why NCSCs, CERTs, CSIRTs, regulators, financial institutions, fraud teams, and adjacent peer groups should adopt TLCTC+. The implementation details — grammar, conformance, catalogues, JSON records, and decision procedure — are defined in `tlctc-plus-specification.md`.
>
> **v0.12 (aligned with TLCTC v2.9):** The two bridges of `#9` are now part of the TLCTC core. A payment that a deceived person ordered and the bank then stopped is recorded as a near miss, no longer as an attempt: the deception worked, the damage did not follow (§6.3). A consent or an approved sign-in prompt obtained by deception has a data event of its own (§6.5). Record types and catalogue codes do not change, and v0.11 records stay valid.
>
> **v0.11 (retained; the two bridges of #9):** The proposal separates two bridges a deceived person can open. **`#9.1`** is the bridge into cyber: the person opens a system or data. **`#9.2`** is the bridge into fraud or extortion: the person hands over money, goods or a service. Only `#9.1` counts as a cyber threat. The test is what the person's own action opens to the attacker (§6.5). The ten clusters and the three record types stay as they are.
>
> **v0.10 (retained; TLCTC v2.8 & ENISA alignment):** Re-based on canonical **TLCTC v2.8**. Under v2.8, an attempt stopped by a preventive control (a reported lure nobody acted on, a filtered campaign, a blocked exploit) records no SRE and is **KCI (control-side) evidence**, not a KRI near miss (a near miss in v2.8 is an incident record whose SRE occurred without real business impact; NIS2 Art. 6(5) uses the word for prevented events as well, see §6.4). The `[Attempt: …]` record is therefore named `attempt_record` (formerly `near_miss_record` in v0.9). Also carried from v2.8: a normative edge may start at **any event** meeting a norm's condition — including the System Risk Event directly (e.g., NIS2 Art. 23 reporting duty arising at the SRE once significant), while GDPR Art. 33 arises at the DRE; and §11 adds alignment with ENISA's CRA Single Reporting Platform (`REPORT-CRA.*`) and TF-CSIRT RSIT.
>
> **Notation policy:** This proposal follows TLCTC+ v0.12 (base framework TLCTC v2.9). Scam, fraud, extortion, and manipulation labels are recorded as `[Pattern: PATTERN-XXX.YY ...]` on the cause-side step. Consequence-side events are recorded as structured BRE codes: `+ [BRE: BRE-XXX.YY ...]`. The first IT System Compromise is marked `+ [SRE]` (every cluster step records its own SRE; a pure #9 record renders no marker). Data/resource impact is recorded as `+ [DRE: C|I|Ii|If|A|Av|Ac]`. Measurements are recorded as `+ [Impact: ...]`. Procedural filings and workflow states are recorded as `+ [Report: ...]`. Free-text BRE labels are not conformant.

---

## 0. One-Sentence Proposal

**TLCTC+ should be adopted as a TLCTC-anchored national reporting grammar that connects cyber causes and #9 digital-harm anchors to explicit SRE, DRE, Pattern, BRE, Impact, and Report structures without turning scams, crimes, outcomes, actors, or reporting duties into threat clusters.**

---

## 1. Executive Summary

National Cyber Security Centres (NCSCs), CERTs, and CSIRTs increasingly handle two structurally distinct incident realities, split on the composition of the TLCTC path, and a large volume of attacks that did not succeed:

1. **Compromise records** — a TLCTC attack path contains at least one cluster step other than #9, i.e. at least one IT System Compromise. Within this single class, two reporting flavors are common: cyber-side dominance (the historic "core cyber incident" — technical compromise, service outage, regulatory notification) and consequence-side dominance (the historic "hybrid cyber-enabled harm" — fraud, citizen harm, identity harm, financial loss). The structural reality is the same; the distinction is which BRE family dominates downstream.
2. **Pure #9 records** — the case is digitally mediated and manipulation-driven, and no IT system is compromised by the attacker directly. The path contains only #9 steps, usually one; it records a Human System Compromise (the person's decision is under the attacker's control), and no `+ [SRE]` marker is rendered. The step says which bridge was crossed (§6.5): `#9.2` where the person handed over money, goods or a service, `#9.1` where the person opened a system or data and nothing has followed yet.
3. **Attempt records** (`attempt_record`, formerly `near_miss_record` in v0.9) — the attacker acted, but a preventive control held before any step succeeded: a fake bank message reported by a citizen who did not click, a campaign blocked by a mobile operator, an exploit stopped at the perimeter. These are **KCI control-effectiveness evidence**, not incidents and not KRI near misses; they drive public warnings and voluntary threat notifications (e.g., NIS2 Art. 30).

Core TLCTC already solves the cause-side problem. It classifies cyber threats by the generic vulnerability initially exploited and keeps threats, actors, control failures, data risk events, and business consequences separate.

The reporting problem is different. National centres must also process reports about romance scams, fake support scams, CEO fraud, invoice diversion, mule recruitment, sextortion, payment manipulation, account takeover, supplier incidents, ransomware service impact, and regulatory notification obligations. These labels are operationally important, but they are not TLCTC threat clusters.

TLCTC+ solves this by keeping the TLCTC cause path intact and adding a reporting layer around it:

```text
TLCTC cause path
+ [SRE]
+ [DRE: C|I|Ii|If|A|Av|Ac]
[Pattern: ...]
+ [BRE: ...]
+ [Impact: ...]
+ [Report: ...]
```

The key design move is the split between **Pattern** and **BRE**:

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

“Romance scam” is the manipulation narrative. It is therefore a Pattern. The authorized payment is the observable business/citizen event. It is therefore a BRE. The loss amount is an Impact. The cause remains `#9`, and because the victim handed over money, the step is `#9.2`: a bridge into fraud, not into cyber.

This lets national centres use one reporting ecosystem across cyber incidents, cyber-enabled fraud, and pure manipulation-driven digital harm without pretending those cases are the same thing.

---

## 2. Why Peer Groups Should Care

### 2.1 NCSCs, CERTs, and CSIRTs

NCSCs and CERTs receive heterogeneous reports: malware, phishing, credential disclosure, service outages, ransomware, supplier incidents, romance scams, fake support scams, account takeover, payment diversion, and citizen harm. TLCTC+ gives them one intake grammar while preserving the difference between technical compromise and pure manipulation.

**Policy value:** cleaner triage, comparable national statistics, stronger warnings, better referral logic, and fewer recurring debates over whether a scam, outage, or fraud label is a “cyber threat.”

### 2.2 Financial Regulators, Central Banks, and Supervisors

Financial regulators need to compare ICT incidents, payment fraud, operational disruptions, reimbursement-relevant distinctions, and procedural reporting obligations. Existing reporting often mixes authorization status, fraud narrative, impact, and root cause.

**Policy value:** TLCTC+ separates the cause path from the payment/fraud event and measured impact. It can distinguish victim-authorized payments, attacker-executed transactions, system compromise, and pure social manipulation in one structure.

### 2.3 Banks, PSPs, Fintechs, and Fraud Teams

Banks and payment-service providers need labels such as APP fraud, invoice fraud, CEO fraud, mule recruitment, fake support scam, and account takeover. Security teams need attack paths. Risk teams need losses, obligations, and controls.

**Policy value:** one case record can support fraud operations, cybersecurity, compliance, operational risk, loss reporting, and executive reporting without flattening everything into “external fraud.”

### 2.4 SOC, CTI, and Incident Response Teams

SOC and CTI teams need cause-side attack paths. A BEC label is not enough: it may represent `#9.2` alone, `#9.1 + [DRE: C]`, `#9.1 → #4 → #1 → #9.2`, `#9.1 → #7`, `#10 → #7`, or another path.

**Policy value:** investigation, detection, and controls remain tied to the real attack steps. Reporting labels do not overwrite causality.

### 2.5 GRC, Operational Risk, and Enterprise Risk Management

Operational-risk functions often work with loss-event categories and consequence labels. TLCTC+ gives them the cyber/digital-harm slice while explicitly excluding non-cyber operational failures.

**Policy value:** better bridge between cyber risk and operational risk, without forcing cyber threats into broad loss buckets or turning non-cyber failures into TLCTC records.

### 2.6 Law Enforcement and Financial-Crime Units

Law enforcement needs legal and investigative categories. TLCTC+ does not replace them. It provides a structured case record that can coexist with criminal-law classification.

**Policy value:** clearer distinction between manipulation narrative, identity compromise, transaction event, loss amount, system compromise, and referral state.

### 2.7 Insurers, Actuaries, and Loss Modelers

Insurance and loss modeling need consistent separation between cause, event, consequence, and measurement.

**Policy value:** better scenario construction and loss aggregation. Labels like “ransomware loss” or “fraud loss” become decomposable into cause path, DRE, BRE, and Impact.

### 2.8 Standards Bodies, Researchers, and Framework Designers

Cybersecurity frameworks often mix causes, outcomes, actors, control failures, and reporting duties. TLCTC+ gives a clean separation model that can be tested and mapped.

**Policy value:** a stable conceptual bridge between threat taxonomies, incident reporting, fraud reporting, operational-risk reporting, and regulatory notification.

---

## 3. Problem Statement

National reporting ecosystems usually suffer from semantic mixing before they suffer from data scarcity.

Reports from critical sectors, financial institutions, citizen portals, public hotlines, fraud desks, data-protection channels, and mandatory incident regimes often mix:

- threat categories,
- incident labels,
- scam and crime labels,
- actor labels,
- consequence labels,
- impact measurements,
- reporting workflow states,
- control failures,
- sector-specific terminology.

The result is predictable:

- weak comparability between reports;
- unstable national statistics;
- blurred boundaries between cyber incidents and digital harms;
- repeated terminology debates;
- weak routing between cyber, fraud, consumer protection, law enforcement, and regulatory workflows;
- poor alignment between cause-side controls and consequence-side reporting.

Some cases are classical cyber incidents. Some are manipulation-driven digital harms with no direct system compromise. Others combine both. A national reporting model must handle all three without collapsing them into a vague “cybercrime” bucket.

---

## 4. Scope of the Proposal

TLCTC+ is proposed for:

- mandatory cyber incident reporting;
- voluntary NCSC/CERT intake;
- sectoral cyber incident notification;
- citizen-facing digital-harm reporting;
- financial fraud and cyber-fraud intake where a TLCTC anchor exists;
- national statistics and trend reporting;
- warning, awareness, and prevention messaging;
- routing to law enforcement, consumer protection, data protection, financial supervisors, and sector regulators.

TLCTC+ does **not** aim to:

- redefine criminal-law categories;
- replace law-enforcement taxonomies;
- replace sector-specific legal obligations;
- replace fraud typologies;
- classify all operational risk;
- classify non-cyber operational failure;
- create an eleventh TLCTC cluster;
- change the normative semantics of core TLCTC.

TLCTC+ is a reporting profile, not a new threat taxonomy.

---

## 5. Normative Design Principle

**TLCTC+ shall preserve TLCTC core semantics.** It makes one simplification in notation, named in §6.6.

That means:

```text
Threats remain causes.
Actors are not threats.
Control failures are not threats.
Scam labels are not threats.
Ransomware is not a threat cluster.
Data breach is not a threat cluster.
Service outage is not a threat cluster.
SRE is the cyber Bow-Tie centre.
DREs are data/resource risk events.
Patterns are cause-side descriptors.
BREs are consequence-side events.
Impacts are measurements.
Reports are workflow/procedural artefacts.
```

If a TLCTC+ implementation weakens this separation, it fails.

---

## 6. Core Model

TLCTC+ uses six tracks.

```text
Cause Track       TLCTC path or #9 anchor; Pattern attaches here
SRE Track         System Risk Events — one per cluster step (IT or Human System Compromise); the first IT System Compromise is marked
DRE Track         Confidentiality, Integrity (incorrect / misattributed), Availability (unavailable / inaccessible)
BRE Track         Business, citizen, legal, regulatory, service, organizational events
Impact Track      Quantified or qualified measurements
Report Track      Filing, routing, notification, or workflow artefacts
```

The tracks are independent dimensions of one case record. They must not be collapsed.

### 6.1 Compromise Record

The TLCTC path contains at least one cluster step other than #9, hence at least one IT System Compromise; the first is marked `+ [SRE]`. This single record class covers two reporting flavors that are structurally identical.

**Cyber-side dominance** (formerly "core cyber incident") — reporting interest is technical compromise, service impact, or regulatory notification; dominant BRE families are BRE-SVC.*, BRE-DATA.*, BRE-REG.*, BRE-ORG.*.

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]
+ [BRE: BRE-SVC.11 Payment Function Unavailable]
+ [Impact: IMPACT-OPS.11 Downtime Duration = 6 hours]
```

**Consequence-side dominance** (formerly "hybrid cyber-enabled harm") — reporting interest is fraud, citizen harm, identity harm, or downstream financial consequence; dominant BRE families are BRE-FIN.*, BRE-ENT.*, BRE-CUS.*.

```text
#9.1 ||[email][@External→@Org]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C] → #4 + [SRE] → #1 + [DRE: If] → #9.2 ||[email][@External→@Org]||
+ [BRE: BRE-ENT.13 Email Account Takeover Harm + BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 80,000]
```

This case crosses both bridges. The first person gives away the mailbox password (`#9.1`). The attacker signs in (`#4`) and sends an invoice with the mailbox's own function (`#1`); the message claims an origin it does not have (`If`). A second person believes it and pays (`#9.2`).

Both flavors are `record_type = compromise_record`. The dominant BRE family is the observable artefact that lets statistics and triage workflows tell the two flavors apart; it is not a record_type axis.

### 6.2 Pure #9 Record

No IT system is compromised by the attacker directly. The case is digitally mediated and manipulation-driven. The #9 step records a Human System Compromise: at the moment the person acts, their decision is under the attacker's control. A payment system works as designed and is not compromised, so no `+ [SRE]` marker is rendered. The main case is **fraud or extortion (`#9.2`)**: the person ordered a payment, or handed over goods or a service.

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

The other case is a bridge into cyber with no other cluster step behind it (`#9.1`): the person disclosed data or a secret, granted access, changed a record, or started something a control then stopped. The DRE hangs off the `#9.1` step's own SRE:

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C]
```

If the disclosed credential, token, session artifact, or identity artifact is later used, the case transitions to a `compromise_record`:

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C] → #4 + [SRE]
```

Credential acquisition is classified by the enabling cluster. Credential use is `#4` whenever the identity claimed is not the presenter's own (R-CRED).

### 6.3 Successful Steps Only

TLCTC records steps that succeeded. A `#9` step succeeds when the person performs the unsafe action the lure aimed at: pays, discloses, installs or approves. A lure that a citizen received and reported without acting on it, or a phishing campaign a filter blocked, is therefore not a `#9` step and not an incident. Counting it as one would turn a measure of control success into a count of compromises.

**A `#9` step is complete when the person acts.** A payment counts as a `#9.2` step once the person has ordered it. If the bank then stops it, the deception worked but the damage did not follow: a near miss. If the outcome is not known yet, the step is recorded at once and the payment is marked as open. Reporting deadlines do not wait for the bank's answer.

### 6.4 Attempt Record (and Near Misses)

The attacker still acted, and the control that held is valuable evidence. A stopped attempt records no SRE and is **KCI (control-side) evidence** — never an incident and never a KRI near miss. TLCTC+ records such stopped attempts as an `attempt_record`, written so that the attempted step can never be read as a path step:

```text
[Attempt: #9.1 ||[messaging][@External→@Citizen]||] [Pattern: PATTERN-ID.13 Fake Login Portal]
+ [Report: REPORT-NCSC.11 Voluntary NCSC/CERT Report Filed]
```

An `attempt_record` names the cluster the attack aimed at, the pattern for public warnings, and any reports (such as citizen reports or voluntary NIS2 Art. 30 / CRA Art. 15 threat notifications). It has no System, Data or Business Risk Event and no Impact, because nothing left its owner's control. In the case database it states which preventive control held (`held_by`) and whether the attack stopped at delivery or at the target (`stopped_at`). One record may stand for a whole campaign, with a report count, so that a thousand forwarded copies of the same message are one record.

Where a path succeeded up to a point (an SRE occurred) and the next step was averted with no resulting business impact (no BRE other than a reporting duty), the incident record is a **near miss in the TLCTC sense** and names what was averted in `averted_next` (KCI evidence for the control that held). A phishing victim who discloses a password and resets it before use is a `#9.1` near miss (`pure_9_record` with `[DRE: C]` and `averted_next: "#4"`). A clerk who is deceived into ordering a transfer that the bank holds back is a `#9.2` near miss (`averted_next: "BRE-FIN.11"`). It is counted with fraud or extortion, not with cyber.

**The legal term is wider.** In NIS2 Art. 6(5), and in the Cyber Resilience Act through its Art. 3(45), a "near miss" includes events that were successfully prevented. A TLCTC+ `attempt_record` will usually be a near miss in that legal sense and can be notified voluntarily as one (NIS2 Art. 30, CRA Art. 15), while in TLCTC statistics it stays KCI evidence. The specification (§4.4) sets the two terms side by side.

### 6.5 The Two Bridges of #9

A manipulated person can open one of two bridges. The weakness is the same on both, human susceptibility to manipulation, so the cluster is the same. What lies behind the bridge differs, and so do the people who have to act: a CSIRT in the first case, a bank and the police in the second.

|  | `#9.1` Bridge into cyber | `#9.2` Bridge into fraud or extortion |
|---|---|---|
| What the person's action opens | a system or data: access, a secret, execution of code, a changed setting or record, disclosed protected data | money, goods or a service, ordered or handed over by the person |
| Channel | any | electronic, the telephone included |
| What comes next | usually a further cluster step (`#4`, `#7`, `#1` …) or a Data Risk Event | a Business Risk Event, directly |
| Counted as | cyber | fraud or extortion, not a cyber threat |
| Examples | password on a fake login page; remote-access tool installed; MFA prompt approved | romance scam payment; CEO fraud; gift card codes sent under threat |

**The test is one question: what does the deceived person's own action open to the attacker?** Deceived includes threatened, and force that makes a person decide. The action decides. The story of the lure, the size of the loss and what the attacker finally wanted do not.

- A stolen password is `#9.1`, even if it is never used and even if the attacker only wants money.
- A case that crosses both bridges has two steps, written in parallel where neither led to the other. In sextortion the pictures sent are `#9.1 + [DRE: C]` and the payment under threat is `#9.2`.
- A payment the attacker makes with stolen access is not `#9.2`. Whoever entered the payment order made the payment: if the attacker entered it and the victim only read out a code or confirmed a prompt, the victim's step is `#9.1`.
- A consent obtained by deception claims a free decision that was not there. An approved sign-in prompt and access granted to an attacker's app are therefore `#9.1 + [DRE: If]`.
- A payment a person is deceived into making needs a `#9.2` step, even late in a longer path. The exception is a ransom paid to get encrypted data back or to stop a running attack: it follows from damage that is already there and is no new step.
- A clerk deceived into changing a supplier's bank details has altered a record first: `#9.1 + [DRE: Ii]`, and the wrong payment follows from it. A clerk deceived into paying one false invoice has paid: `#9.2`.
- Protected data is what a person or an organization keeps from strangers: identity documents, card data, confidential records, intimate pictures. A name, an address or a telephone number told during a scam is no step of its own.
- An invoice from a supplier's hacked mailbox is `#9.2`, not `#10`: the clerk is deceived, and nothing subverted enters the organization's own systems.
- If the evidence does not show the bridge, or the action opened neither, the step stays `#9`. It is not a third bridge.

The bridge is not the record type. A `compromise_record` often starts with `#9.1`, but it can start with `#10` or `#2`, and it can contain `#9.2`. A `pure_9_record` holds only `#9` steps: usually one `#9.2`, sometimes a `#9.1` that no other cluster step has followed, sometimes both.

**Counting.** Cases are counted, not steps or payments. Every case is in exactly one of four groups: cyber only, fraud or extortion only, both, or bridge not determined. A case in the group *both* appears in the cyber count and in the fraud count, and once in the total. Fraud cases whose payment was stopped are shown separately as near misses.

The ten clusters, the definition of `#9` and the axioms do not change. Since TLCTC v2.9, `#9.1` and `#9.2` are sub-clusters of the core (`TLCTC-09.10` and `TLCTC-09.20`), with the same test and the same separate counting. The specification (§4.5) settles further cases such as gift cards, money mules, SIM swaps, fake shops and AI agents.

### 6.6 Remark: Why `#9.2` Is a Compromise

In public debate, in statistics and in many laws, "cyber" and "digital crime" are mixed. National centres receive both. `#9.2` is my concession to this situation: it gives fraud and extortion a place in the same record without counting them as cyber threats.

The two could be separated strictly, but in practice they converge. A contact starts romantically and gains the victim's trust. The victim gives away a password. The attacker signs in, uses the functions of the account to collect more private data, and then extorts the victim with it. A strict separation would cut this case in two, and neither half would explain it.

In a layered event model, such cases have a data event as well, and since v2.9 the TLCTC core says so. Fraud in an online shop shows it: the payment order claims that the person decided freely, but the decision was obtained by deception (`[DRE: If]`, a misattributed state). The business event follows, a fraudulent payment is executed, and the impact is a personal financial loss. The same holds for paying in advance after a mere threat: that decision was coerced. This can be checked in practice. When a case becomes known, police and banks mark the payment as fraudulent or extorted, and the target account is flagged for suspected money laundering. Money laundering itself also starts from such a data event: the records claim a legal origin the money does not have.

Recording it needs a common understanding of layered event models, and that does not exist today. Until then, TLCTC+ keeps the simple rule: on a `#9.2` step the data event is not written, and the business event follows directly. Nothing is lost, because every `#9.2` step has the same data event. The specification (§4.6) explains this in more detail; the model itself is described in my paper *Layered Event Modelling* (DOI 10.5281/zenodo.23438101).

---

## 7. Why the Extension Anchors on #9

The first TLCTC+ extension point is `#9 Social Engineering`, not because `#9` is incomplete, but because it already classifies the cause correctly: exploitation of human psychology.

Many nationally relevant digital-harm reports begin with manipulation:

- a citizen is persuaded to transfer money;
- an employee is persuaded to approve a payment;
- a user is persuaded to disclose credentials;
- a victim is coerced into paying;
- a customer is persuaded to install software;
- an employee is deceived into changing bank details.

Sometimes that manipulation opens a system (`#9.1`). Sometimes it opens a wallet (`#9.2`). The cause-side cluster is still `#9`.

The structural gap is therefore not the classification of the cause. The gap is the reporting of the consequence when there is no IT System Compromise, or when the reporting interest sits downstream of the marked SRE.

TLCTC+ fills that gap by attaching Pattern metadata to the cause-side step and adding BRE / Impact / Report structures on the consequence side.

---

## 8. Why Pattern + BRE Is the Correct Split

A scam label is not a threat cluster. It is also not, by itself, a business event.

“Romance scam” describes the narrative.  
“Authorized Push Payment Made” describes the event.  
“Direct Fraud Loss = CHF 4,500” describes the measured impact.  
`#9.2` describes the cause and the bridge.

Correct:

```text
#9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-FIN.11 Romance / Relationship Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 4,500]
```

Incorrect:

```text
#9 + [BRE: Romance Scam]
```

This split is the central improvement over flat “cybercrime type” lists. It allows statistics to answer different questions without semantic confusion:

```text
What caused the case?             → TLCTC path
Did the person open a system or hand over value? → #9.1 or #9.2
What manipulation narrative?      → Pattern
Was there system compromise?      → SRE
Was data/resource affected?       → DRE
What event happened?              → BRE
How large was the harm?           → Impact
Was a filing/referral made?       → Report
Did a preventive control hold before any step succeeded? → attempt_record (KCI evidence)
```

---

## 9. Boundary Conditions

TLCTC+ must not:

- create new TLCTC top-level clusters;
- redefine scam labels as threats;
- turn ransomware, BEC, APP fraud, data breach, or outage into threat clusters;
- collapse BREs into threat categories;
- auto-derive BRE families from TLCTC cluster identity;
- count fraud or extortion (`#9.2`) as a cyber threat;
- write a data event on a `#9.2` step; it follows from the bridge (§6.6);
- replace criminal-law categories;
- replace law-enforcement investigative taxonomies;
- classify non-cyber operational failures;
- count attempts, blocked steps or lures nobody acted on as incidents or KRI near misses (they are `attempt_record` KCI evidence);
- overload the TLCTC sequence operator `→`;
- write a statutory deadline as a time interval in the chain;
- use free-text BREs in conformant records.

TLCTC+ must remain an extension profile around TLCTC, not a mutation of TLCTC.

---

## 10. Intake and Triage Workflow

A national portal or analyst workflow can use the following decision flow.

1. **Is it an attack?**  
   Failures, honest mistakes and the misuse of a right somebody was given are operational risk and outside TLCTC+ (R-SCOPE). In social engineering the attacker is the person who manipulates, not the person who was deceived.

2. **Which steps succeeded?**  
   Classify each successful step using TLCTC `#1`–`#10`. A supplier incident is `#10` only where the supplier or its artifact was subverted before acceptance. For each `#9` step, ask what the person's own action opened (§6.5): a system or data → `#9.1`; money, goods or a service, ordered or handed over through an electronic channel → `#9.2`; both → two steps; neither, or not known → `#9`. A ransom for damage that is already there is no `#9.2`. If nothing succeeded, record an `attempt_record` (§6.4) and stop.

3. **Determine the record type from path composition.**  
   At least one step other than #9 → `compromise_record`; mark the first non-#9 cluster step with `+ [SRE]`. Only #9 steps → `pure_9_record`; render no `+ [SRE]`. If the record should put a later compromise first, set `reporting_pivot_step`. If a control stopped the next step, or the payment after a `#9.2` step, name it in `averted_next`.

4. **Did a DRE occur?**  
   Attach `+ [DRE: C|I|Ii|If|A|Av|Ac]` to the step it belongs to; a consent obtained by deception has `If`. Do not write it on a `#9.2` step.

5. **Is there a scam, fraud, extortion, or manipulation label?**  
   Attach `[Pattern: PATTERN-XXX.YY ...]` to the cause-side step.

6. **Did a business, citizen, service, legal, regulatory, reputation, third-party, or organizational event occur?**  
   Attach `+ [BRE: BRE-XXX.YY ...]`. In the case database, record whether each BRE was brought about (causal) or arose as a duty or a norm violation (normative). A payment whose outcome is not known yet is marked as open.

7. **Can the harm be measured?**  
   Attach `+ [Impact: IMPACT-XXX.YY = <value>]`.

8. **Was a filing, referral, or procedural stage reached?**  
   Attach `+ [Report: REPORT-XXX.YY ...]`, with each deadline counted from the moment the regime names: awareness for NIS2, CRA and GDPR, classification for DORA (§11).

If there is no TLCTC path and no #9 anchor, the case is outside TLCTC+. If the report describes only a lure nobody acted on or a blocked attempt, record it as an `attempt_record`: it feeds warnings, voluntary threat sharing, and KCI statistics, and never counts as an incident or KRI near miss.

---

## 11. Regulatory and Reporting Alignment

**Why TLCTC+ is more complex than the core.** The core needs ten clusters and a small set of rules. Most of the additional complexity of TLCTC+ comes from outside: from legal requirements and reporting obligations that were written separately and overlap. One incident can fall under several of them at once, for example under NIS2, the GDPR and the CRA. Each asks its own questions, uses its own terms and starts its own clock:

- "Near miss" means an incident without business impact in TLCTC, but also a prevented event in NIS2 and the CRA (§6.4).
- The deadlines of NIS2 and the GDPR count from awareness, the 4 hours of DORA from the classification of the incident.
- A payment can be "authorised" in payment law although the person was deceived or coerced into it (§6.6).

Some laws settle this among themselves, as DORA takes precedence over NIS2 for financial entities, but many overlaps remain. TLCTC+ cannot remove them. It keeps them out of the cause: one incident has one path, and each obligation gets its own Report entry. If the obligations were harmonised, this layer could become much shorter, and the core would not change. A smaller part of the complexity comes from `#9.2` (§6.6).

### 11.1 NIS2-Style Reporting

NIS2-style reporting needs incident severity, root cause, impact, mitigation, and cross-border relevance.

TLCTC+ maps this as:

```text
Root cause / likely threat        → TLCTC cause path
System compromise                 → SRE
Data or resource impact           → DRE
Service / business consequence    → BRE
Notification obligation           → BRE-REG (reached by a normative edge: the duty arises)
Severity and scope                → Impact
Notification stages               → Report
Notification deadlines            → Report due timestamp, counted from awareness (not a Δt)
Cross-border relevance            → BRE-REG / Report metadata
```

In TLCTC (since v2.8) a notification duty is a business risk event reached by a normative edge from **any event** meeting the norm's condition: a NIS2 Art. 23 duty arises directly at the **System Risk Event** once the incident is significant (whether or not data moved), while a GDPR Art. 33 duty arises at the **Data Risk Event**. Nothing propagates, so no time interval is defined on that edge. The 24-hour early warning (Art. 23(4)(a)) and 72-hour incident notification (Art. 23(4)(b); 24 h for Trust Service Providers) bound the response process from `timestamp_aware`; if the incident is still ongoing at one month, a progress report (`REPORT-NIS2.16`, Art. 23(4)(e)) is filed before the final report; voluntary cyber-threat notifications under Art. 30 pair directly with `attempt_record` + `REPORT-NIS2.17`.

### 11.1a CRA Single Reporting Platform & ENISA RSIT Alignment

Under the Cyber Resilience Act (Regulation (EU) 2024/2847, Art. 14–16), manufacturers report actively exploited vulnerabilities and severe product incidents through **ENISA's Single Reporting Platform (SRP)** on a 24 h / 72 h / 14-day or 1-month cadence (`REPORT-CRA.11`–`.15`). TLCTC+ also complements **ENISA's TF-CSIRT Reference Security Incident Taxonomy (RSIT)** used in IntelMQ and MISP: RSIT records operational ticket state, while TLCTC+ captures the ordered cause path, SRE/DRE/BRE chain, and regulatory filings (crosswalk in `mappings/rsit/`).

### 11.2 DORA-Style Reporting

DORA-style ICT reporting needs affected clients, affected transactions, duration, downtime, data loss, criticality, geographical spread, economic impact, and reporting stages.

TLCTC+ maps this as:

```text
ICT/cyber cause                   → TLCTC cause path
Loss of control                   → SRE
Data loss or resource impact      → DRE + IMPACT-DATA
Critical service impact           → BRE-SVC
Clients / transactions            → IMPACT-CUS / IMPACT-OPS
Economic impact                   → IMPACT-FIN
DORA filing stages                → REPORT-DORA (4h Initial Notification from classification, max 24h from awareness, Delegated Reg. (EU) 2025/301 Art. 5)
```

### 11.3 Payment Fraud and Financial-Crime Reporting

Payment fraud reporting often needs authorization status, fraud narrative, channel, transaction event, reimbursement relevance, and measured loss.

TLCTC+ maps this as:

```text
Manipulation / compromise cause   → TLCTC path (#9.2 = the victim handed over value, #9.1 = the victim opened access)
Fraud narrative                   → Pattern
Victim-authorized transaction     → BRE-FIN.11 to .14 and .16 to .19 (transfer, crypto, voucher, card, cash, goods)
Attacker-executed transaction     → BRE-FIN.21 / BRE-FIN.22 / BRE-FIN.23 / BRE-FIN.24
Loss amount                       → IMPACT-FIN.12
Referral or report status         → REPORT-NCSC / REPORT-DORA / national extension
```

### 11.4 Operational-Risk Positioning

TLCTC+ can feed operational-risk reporting, but it is not a complete OpRisk taxonomy.

Example:

```text
External fraud
```

may arise from many cause paths:

```text
#9.2
#9.1 + [DRE: C] → #4
#5 → #4
#7 → #4
#2 → #7
#10 → #7
```

Therefore, TLCTC+ must not reduce external fraud to `#9`. The TLCTC path records the cause. Pattern, BRE, Impact, and Report record the reporting dimensions.

---

## 12. Minimal Data Model

A conformant TLCTC+ v0.12 record uses one of three record types:

```text
compromise_record
pure_9_record
attempt_record
```

`compromise_record` covers cases whose TLCTC path contains at least one cluster step other than #9 (an IT System Compromise) — regardless of whether the dominant downstream BRE family is cyber-side (BRE-SVC.*, BRE-DATA.*, BRE-REG.*) or consequence-side (BRE-FIN.*, BRE-ENT.*, BRE-CUS.*). The historical "core cyber incident" and "hybrid cyber-enabled harm" labels remain useful descriptive prose but have not been separate record types since v0.6. `attempt_record` (v0.10; formerly `near_miss_record` in v0.9) covers attacks in which no step succeeded (KCI evidence); it has cause, pattern and report fields only, plus `held_by`, `stopped_at` and, optionally, `campaign_id` and `report_count`.

Minimum metadata:

```text
case_id
record_type
framework_version
tlctc_plus_version
intake_source
reporting_entity_type
sector
country
timestamp_reported
timestamp_detected
timestamp_aware
timestamp_classified (optional, DORA)
confidence
```

Minimum track fields:

```text
Cause:      tlctc_path or tlctc_anchor, tlctc_steps[], patterns[], evidence[]
SRE:        kind, status, epistemic, timestamp, linked_to_step, reporting_pivot_step, scope
DRE:        type, status, affected_data_or_resource, linked_to_step, linked_to_sre
BRE:        code, label, status, parents[], operator, edge (causal | normative), delta_t (causal only),
            timestamp, linked_to_step/dre/sre
Impact:     code, label, amount/value, unit/currency, estimate_type, linked_to_bre/dre/sre
Report:     code, label, regime, stage, due timestamp (from awareness), filed timestamp, authority, status
```

---

## 13. Illustrative JSON Records

Both records are shortened: metadata and the list of steps (`tlctc_steps[]`) are left out. Complete, valid records are in the specification (§18).

### 13.1 Pure #9 Record: Fraud (#9.2)

```json
{
  "case_id": "case-002",
  "record_type": "pure_9_record",
  "framework_version": "2.9",
  "tlctc_plus_version": "0.12",
  "tlctc_anchor": "#9.2 ||[messaging][@External→@Citizen]||",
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

### 13.2 Compromise Record — BEC / Invoice Fraud (Consequence-Side Dominance)

```json
{
  "case_id": "case-003",
  "record_type": "compromise_record",
  "framework_version": "2.9",
  "tlctc_plus_version": "0.12",
  "tlctc_path": "#9.1 ||[email][@External→@Org]|| → #4 → #1 → #9.2 ||[email][@External→@Org]||",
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
      "description": "Credentials disclosed through social engineering"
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
        "linked_to_step": "step-3"
      },
      {
        "code": "BRE-FIN.11",
        "label": "Authorized Push Payment Made",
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

---

## 14. Governance Model

Ownership should be split clearly.

### 14.1 Core TLCTC

Core TLCTC remains external, canonical, and unchanged by national reporting needs.

### 14.2 TLCTC+ Profile

The TLCTC+ profile is versioned separately from core TLCTC. It defines the reporting grammar and conformance rules for TLCTC-anchored digital-harm records.

### 14.3 Consequence Catalogues

PATTERN, BRE, IMPACT, and REPORT catalogues are versioned independently from the document.

Current v0.12 status:

```text
Specification document version:   TLCTC+ v0.12
Base framework:                   TLCTC v2.9 (dictionary tlctc_version 2.9)
PATTERN catalogue version:        v0.2.1
BRE catalogue version:            v0.5   (adds BRE-FIN.17-.19; BRE-DATA family since v0.4)
IMPACT catalogue version:         v0.2
REPORT catalogue version:         v0.3   (adds NIS2 Art. 23(4)(e)/Art. 30/Art. 23(2) & CRA SRP)
JSON Schema:                      json-schemas/layer-3/tlctc-plus-record.schema.json
```

BRE catalogue v0.4 adds the `BRE-DATA` family, the consequences of a Data Risk Event for the organization that holds the data. Its three decades follow the core DRE tree — disclosure (from `C`), reliance (from `I`), recoverability (from `A`) — and inside each, codes split by the organization's relation to the data: data held for others, its own secrets, control material such as credentials and keys, the records it relies on. A breach of personal data can then be recorded with a business event first and the notification duty on top of it: `BRE-DATA.11 Entrusted Data Exposed → BRE-REG.11 Mandatory Notification Obligation Arisen`.

National aliases and national extensions may be added under national governance, but core catalogue codes should remain stable enough for cross-border comparability.

### 14.4 Future Shared Consequence Catalogue

In the long-term architecture, BRE, Impact, and Report catalogues may be extracted into a shared consequence-side specification usable by both TLCTC+ and future TLSFC-aligned profiles:

```text
TLCTC  ─┐
        ├─→ Shared Consequence Catalogue
TLSFC  ─┘
```

---

## 15. Benefits

### 15.1 Semantic Benefits

- one language across cyber incident intake and broader digital-harm intake;
- clearer separation between causes, system compromise, data risk, business events, impact, and reports;
- less semantic drift between reporting years;
- fewer debates about whether “ransomware,” “BEC,” “APP fraud,” or “romance scam” is a threat.

### 15.2 Operational Benefits

- better triage between cyber, fraud, law enforcement, and regulatory workflows;
- cleaner routing and escalation;
- stronger link between public warnings and observed Patterns;
- fraud and cyber cases counted apart, although both begin with a deceived person;
- usable structure for SOC, fraud, IR, and GRC teams.

### 15.3 Strategic Benefits

- more comparable national statistics;
- better aggregation across sectors;
- stronger basis for policy communication;
- improved supervisory analysis;
- a reporting model that survives annual changes in buzzwords.

---

## 16. Risks and Mitigations

### Risk 1 — TLCTC+ Becomes an “Everything Digital” Bucket

**Mitigation:** keep strict scope. A case needs a TLCTC path or a pure #9 digital-harm anchor. Non-cyber operational failure remains outside TLCTC+.

### Risk 2 — Conflict With Legal Categories

**Mitigation:** TLCTC+ is a reporting grammar, not a legal ontology. Legal categories may coexist as external labels.

### Risk 3 — Semantic Leakage Into Core TLCTC

**Mitigation:** the ten TLCTC clusters remain unchanged. TLCTC+ is versioned separately and cannot create new clusters.

### Risk 4 — BRE Vocabulary Inflation

**Mitigation:** use controlled catalogues, versioned changes, national aliases, and periodic review. Prefer event-shaped BREs over story-shaped labels.

### Risk 5 — Notation Drift

**Mitigation:** no new path operator. SRE/DRE/BRE/Impact/Report use additive notation. Pattern remains bracket-only cause-side metadata.

### Risk 6 — Free-Text BREs Return

**Mitigation:** conformant records use structured BRE codes. Scam and fraud names belong in Pattern, not free-text BREs.

### Risk 7 — Auto-Filling BREs From Clusters

**Mitigation:** enforce cause/consequence independence. A cluster never determines a BRE family automatically.

### Risk 8 — Over-Decomposition of Human Psychology

**Mitigation:** keep `#9` one cluster and divide it only by where the bridge leads (§6.5), never by psychology. Human micro-factors may be useful in research, but they should not destabilize the reporting grammar.

---

## 17. Proposed Adoption Path

### Phase 1 — Adopt Core TLCTC

Use TLCTC as the stable cause-oriented taxonomy for cyber threats against IT systems.

### Phase 2 — Adopt TLCTC+ v0.12 as a Reporting Profile

Publish TLCTC+ as a national reporting extension for TLCTC-anchored digital harms.

### Phase 3 — Start With Fraud and Extortion (#9.2)

Begin with:

```text
#9.2 ||[ctx][@Source→@Target]|| [Pattern: PATTERN-XXX.YY]
+ [BRE: BRE-XXX.YY]
+ [Impact: IMPACT-XXX.YY]
```

This addresses the widest gap between cyber incident reporting and digital-harm reporting.

### Phase 4 — Add Compromise Records

Extend to `compromise_record` cases where `#9`, `#4`, `#7`, `#10`, or other TLCTC steps produce nationally relevant fraud, service, identity, legal, regulatory, or organizational consequences — both the cyber-side-dominant flavor (service outages, ransomware, supplier-driven compromise) and the consequence-side-dominant flavor (BEC, account takeover, invoice fraud).

### Phase 5 — Integrate Into Forms, Databases, and Statistics

Implement the six tracks in intake portals, case databases, public warnings, dashboards, and annual reporting.

### Phase 6 — Review Without Reopening TLCTC Core

Review catalogues and national aliases annually. Do not reopen the ten clusters unless core TLCTC itself changes.

---

## 18. Formal Recommendation

NCSCs, CERTs, CSIRTs, regulators, and financial-sector reporting bodies should adopt TLCTC as the stable cause-oriented taxonomy for cyber threats and TLCTC+ v0.12 as the controlled reporting extension for TLCTC-anchored digital harms.

TLCTC+ should begin with the Pattern + BRE model anchored at `#9 Social Engineering` for manipulation-driven digital harm (`pure_9_record`), while supporting the full six-track form for compromise records — both cyber-side-dominant and consequence-side-dominant flavors:

```text
Cause (with Pattern) / SRE / DRE / BRE / Impact / Report
```

The guiding principle remains:

**Keep TLCTC pure. Extend the reporting layer.**

---

## Appendix A — Notation Summary

Cause side:

```text
#1–#10                         TLCTC clusters
#9.1 / #9.2                    bridge into cyber / bridge into fraud or extortion
→                              sequential cause-side progression
(#X + #Y)                      parallel cause-side steps
||[ctx][@A→@B]||               bridge boundary operator
||[ctx][@A⇒@Transit→@B]||      transit boundary operator
|[type][@from→@to]|            intra-system boundary operator
[Pattern: PATTERN-XXX.YY]      cause-side pattern metadata
```

Consequence side:

```text
+ [SRE]                        first IT System Compromise (marker)
+ [DRE: C|I|Ii|If|A|Av|Ac]     Data/resource risk event
+ [BRE: BRE-XXX.YY]            Business/citizen/service/regulatory event
+ [Impact: IMPACT-XXX.YY]      measurement
+ [Report: REPORT-XXX.YY]      procedural artefact or workflow state
```

Attempt records (no step succeeded — KCI evidence):

```text
[Attempt: #X ...]              attempted cluster step; opens an attempt record
```

Conformance reminders:

- Pattern uses bracket-only notation.
- SRE/DRE/BRE/Impact/Report use additive notation.
- Every #8/#9/#10 step in a TLCTC+ record carries a boundary operator.
- BREs are structured codes, not free text.
- Stripping TLCTC+ annotations recovers a valid TLCTC path or #9 anchor (an attempt record recovers none).
- Only successful steps are path steps; a reported lure nobody acted on is an `attempt_record` (KCI evidence), never an incident or KRI near miss.
- A Δt belongs only to causal transitions; statutory deadlines go on the Report track, counted from awareness (under DORA from classification).

---

## Appendix B — Sample Cases

### B.1 CEO Fraud, No Direct System Compromise

```text
#9.2 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.25 CEO / Executive Impersonation]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 250,000]
```

### B.2 Phishing With Credential Disclosure, No Observed Use

```text
#9.1 ||[email][@External→@Citizen]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C]
```

### B.3 Account-Takeover-Enabled Fraud

```text
#9.1 ||[email][@External→@Org]|| [Pattern: PATTERN-ID.11 Phishing for Credentials]
+ [DRE: C] → #4 + [SRE] → #1 + [DRE: If] → #9.2 ||[email][@External→@Org]||
+ [BRE: BRE-ENT.13 Email Account Takeover Harm + BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = EUR 80,000]
```

### B.4 Ransomware-Driven Service Outage

```text
#9.1 ||[email][@External→@Org]|| → #7 + [SRE] + [DRE: Ac]
+ [BRE: BRE-SVC.11 Payment Function Unavailable → BRE-ORG.12 Business Continuity Plan Activated]
+ [Impact: IMPACT-OPS.11 Downtime Duration = 6 hours]
```

Ransomware is not the threat cluster. The cause path is `#9.1 → #7`. The DRE is Loss of Accessibility (`Ac`).

### B.5 Supply-Chain Incident With Regulatory Reporting

```text
#10 ||[update][@Vendor→@Org]|| + [SRE] → #7 + [DRE: C, I]
+ [BRE: BRE-REG.11 Mandatory Notification Obligation Arisen
   + BRE-REG.17 Cross-Border Authority Notification Obligation]
+ [Report: REPORT-NIS2.11 24h Early Warning Filed
   + REPORT-NIS2.12 72h Incident Notification Filed]
```

`#10` applies because the vendor's update channel was subverted before the update was accepted; the first IT System Compromise is marked there. Both obligations are reached by normative edges. The 24-hour and 72-hour deadlines count from awareness and sit on the Report entries, not in the chain.

### B.6 Fake Tech Support Without Code Execution

```text
#9.2 ||[phone][@External→@Citizen]|| [Pattern: PATTERN-FIN.13 Fake Tech Support Scam]
+ [BRE: BRE-FIN.11 Authorized Push Payment Made]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss = CHF 900]
```

### B.7 Fake Tech Support With Remote Tool Execution

```text
#9.1 ||[phone][@External→@Citizen]|| [Pattern: PATTERN-FIN.13 Fake Tech Support Scam]
→ #7 + [SRE] → #1 + [DRE: If]
+ [BRE: BRE-FIN.21 Unauthorized Bank Transfer Executed]
+ [Impact: IMPACT-FIN.12 Direct Fraud Loss]
```

### B.8 Reported Fake Bank Message, Nobody Clicked

```text
[Attempt: #9.1 ||[messaging][@External→@Citizen]||] [Pattern: PATTERN-ID.13 Fake Login Portal]
+ [Report: REPORT-NCSC.11 Voluntary NCSC/CERT Report Filed + REPORT-NCSC.13 Public Warning Candidate Flagged]
```

A `#9.1` `attempt_record` (KCI evidence): the recipient recognised the lure (`held_by: user`, `stopped_at: target`). It feeds the public warning and KCI statistics, not the incident or KRI count.

### B.9 Sextortion, Both Bridges

```text
#9.1 ||[messaging][@External→@Citizen]|| + [DRE: C]
→ #9.2 ||[messaging][@External→@Citizen]|| [Pattern: PATTERN-EXT.11 Sextortion Threat]
+ [BRE: BRE-FIN.12 Authorized Crypto Transfer Made]
```

The victim sends intimate pictures (`#9.1`, a disclosure) and then pays under the threat of publication (`#9.2`). One `pure_9_record` with two steps: no IT system was compromised.

### B.10 Payment Ordered, Stopped by the Bank

```text
#9.2 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.25 CEO / Executive Impersonation]
```

A clerk is deceived into ordering an urgent transfer, and the bank holds it back. The step is recorded, because the deception worked. No money moved, so there is no business event and no loss. The record names the payment that did not happen (`averted_next: "BRE-FIN.11"`): a near miss, and evidence that the bank's control held.

---

## Appendix C — Why Not Split #9 Into Human Micro-Vulnerabilities?

A common objection is that `#9 Social Engineering` could be split into greed, fear, loneliness, urgency, authority bias, curiosity, fatigue, distraction, obedience, shame, or similar psychological factors. The two bridges of §6.5 are not such a split: they ask what the person's action opened, which can be observed, and not why the person acted.

TLCTC+ should not do this at the strategic layer.

The reason is simple: **NCSCs need a threat language, not a psychology taxonomy.**

Three arguments support this design choice:

1. **Human factors overlap.** Real cases combine urgency, trust, fear, authority, curiosity, and dependency.
2. **Human factors chain.** Curiosity creates engagement; engagement creates trust; trust enables payment or disclosure.
3. **It is the wrong professional layer.** National reporting needs stable case grammar. Psychological micro-factor analysis may be valuable for research and awareness design, but it should not destabilize the core reporting model.

Therefore:

```text
Strategic cause:        #9 Social Engineering
Bridge:                 #9.1 into cyber | #9.2 into fraud or extortion
Operational narrative:  [Pattern: ...]
Consequence event:      + [BRE: ...]
Measured harm:          + [Impact: ...]
```

---

## Closing Sentence

**TLCTC identifies the cause. TLCTC+ structures the reporting consequence. That is enough for NCSCs, CERTs, and peer communities to stop debating labels and start building stable national practice.**
