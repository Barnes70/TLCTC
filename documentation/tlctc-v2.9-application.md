# Applying the Top Level Cyber Threat Clusters: Classification, Governance, and Cross-Domain Application

**Author:** Bernhard Kreinz
**Version:** 2.9
**Date:** 2026-12-31
**License:** CC BY 4.0
**Companion to:** *A Cause-Oriented Cyber Threat Taxonomy: The Top Level Cyber Threat Clusters Framework* (the v2.9 core paper) — DOI [10.5281/zenodo.25838809](https://doi.org/10.5281/zenodo.25838809)
**DOI:** [10.5281/zenodo.25838812](https://doi.org/10.5281/zenodo.25838812) (this version); concept DOI [10.5281/zenodo.22697636](https://doi.org/10.5281/zenodo.22697636) (always resolves to the latest version)
**Implements:** TLCTC framework specification v2.9 (canonical dictionary `json-schemas/layer-1/tlctc-framework.v2.9.json`); this paper is the v2.9-compatible application profile and introduces no normative content of its own.

## Abstract

This paper is the application companion to the TLCTC v2.9 core paper, which defines and freezes the taxonomy: ten cause-oriented threat clusters, ten axioms, the classification rules, the attack-path notation, and the two-layer (strategic/operational) model. The companion takes that taxonomy as given and shows how to put it to work. Part A addresses security operations and development audiences: it consolidates the classification procedure into an actionable sequence, condenses the cause-first decision tree, explains how to record outcomes as Data Risk Events without disturbing the cause-side classification, walks through end-to-end worked examples drawn from the published attack-path corpus, and shows how to use the MITRE ATT&CK, MITRE CWE and MITRE ATLAS reference mappings within the weakness → vulnerability → generic-vulnerability → cluster hierarchy. Part B addresses governance and risk audiences: it places the cause–event–consequence bow-tie in a governance context, maps the clusters and the SRE→DRE→BRE chain to the NIST Cybersecurity Framework, the CIS Controls and ISO/IEC 27001, 27002 and 27005, distinguishes local from umbrella controls, and derives velocity-adjusted detection targets together with key risk, control, and performance indicators. Part C addresses integration audiences — architects, tool owners, compliance leads, and developers — and shows the taxonomy applied across five domains: harmonizing it with other threat-modeling methods and standards (STRIDE, the Cyber Kill Chain, the Diamond Model, FAIR, D3FEND); driving multi-regime regulatory reporting from one classified path (GDPR, NIS2, DORA, CRA, IEC 62443); projecting live detection and tooling artifacts (Sigma, SARIF, SOAR, SonarQube) onto clusters and sharing classified incidents in MISP; structuring secure development through the programmer/coder distinction of the Developer's View; and integrating with AI — agentic threats as a consequence amplifier and the Open Knowledge Format view that lets agents consume the framework directly. No cluster, axiom, rule, operator, or model element is redefined here; all are cited from the core.

**Keywords:** cyber threat classification; attack-path analysis; security operations; threat intelligence; cyber risk governance; NIST CSF; CIS Controls; ISO/IEC 27001; security controls; key risk indicators; detection coverage; TLCTC; threat-modeling harmonization; STRIDE; FAIR; regulatory reporting; NIS2; DORA; MISP; secure development; SSDLC; agentic AI; Open Knowledge Format

<!-- toc -->

- [Part A — Classification in Practice](#part-a--classification-in-practice)
  - [1. Introduction](#1-introduction)
  - [2. The Classification Procedure](#2-the-classification-procedure)
  - [3. The Decision Tree](#3-the-decision-tree)
  - [4. Recording Outcomes in Practice](#4-recording-outcomes-in-practice)
  - [5. Worked Examples](#5-worked-examples)
    - [5.1 SolarWinds / SUNBURST (2020)](#51-solarwinds--sunburst-2020)
    - [5.2 Chaos / MuddyWater False-Flag (2026)](#52-chaos--muddywater-false-flag-2026)
    - [5.3 Active Directory Domain-Admin → Ransomware Cascade (Lynx, 2025)](#53-active-directory-domain-admin--ransomware-cascade-lynx-2025)
  - [6. Using the Mappings](#6-using-the-mappings)
    - [6.1 MITRE ATT&CK](#61-mitre-attck)
    - [6.2 MITRE CWE](#62-mitre-cwe)
    - [6.3 MITRE ATLAS and the CISA KEV Catalog](#63-mitre-atlas-and-the-cisa-kev-catalog)
- [Part B — Governance, Controls, and Indicators](#part-b--governance-controls-and-indicators)
  - [7. The Bow-Tie in Governance](#7-the-bow-tie-in-governance)
  - [8. Control Frameworks: NIST CSF, CIS Controls, ISO/IEC 27001](#8-control-frameworks-nist-csf-cis-controls-isoiec-27001)
    - [8.1 NIST CSF 2.0: The TLCTC × CSF Control Matrix](#81-nist-csf-20-the-tlctc--csf-control-matrix)
    - [8.2 NIST CSF 2.0 GOVERN: The Management-System Layer](#82-nist-csf-20-govern-the-management-system-layer)
    - [8.3 NIST CSF 2.0: From Matrix to Practice](#83-nist-csf-20-from-matrix-to-practice)
    - [8.4 CIS Controls v8.1](#84-cis-controls-v81)
    - [8.5 ISO/IEC 27001, 27002 and 27005](#85-isoiec-27001-27002-and-27005)
  - [9. Local and Umbrella Controls](#9-local-and-umbrella-controls)
  - [10. Indicators: KRI, KCI, KPI](#10-indicators-kri-kci-kpi)
    - [10.1 Velocity context: the same MTTD can be effective or ineffective](#101-velocity-context-the-same-mttd-can-be-effective-or-ineffective)
    - [10.2 DCS as a Key Control Indicator](#102-dcs-as-a-key-control-indicator)
    - [10.3 Velocity-adjusted DCS targets](#103-velocity-adjusted-dcs-targets)
    - [10.4 Indicator hierarchy and axiom compliance](#104-indicator-hierarchy-and-axiom-compliance)
  - [11. Risk Appetite and Business Impact](#11-risk-appetite-and-business-impact)
- [Part C — TLCTC Across Domains](#part-c--tlctc-across-domains)
  - [12. Harmonizing Threat-Modeling Methods & Standards](#12-harmonizing-threat-modeling-methods--standards)
    - [12.1 STRIDE](#121-stride)
    - [12.2 Cyber Kill Chain](#122-cyber-kill-chain)
    - [12.3 Diamond Model](#123-diamond-model)
    - [12.4 FAIR](#124-fair)
    - [12.5 MITRE D3FEND and VERIS](#125-mitre-d3fend-and-veris)
    - [12.6 What TLCTC Does Not Replace](#126-what-tlctc-does-not-replace)
  - [13. Regulatory & Compliance Reporting](#13-regulatory--compliance-reporting)
    - [13.1 NIS2](#131-nis2)
    - [13.2 GDPR](#132-gdpr)
    - [13.3 DORA](#133-dora)
    - [13.4 Cyber Resilience Act](#134-cyber-resilience-act)
    - [13.5 IEC 62443](#135-iec-62443)
    - [13.6 Limits of This Section](#136-limits-of-this-section)
  - [14. Detection & Tooling Integration](#14-detection--tooling-integration)
    - [14.1 Sharing Classified Incidents in MISP](#141-sharing-classified-incidents-in-misp)
  - [15. Secure Development (SSDLC): Programmer vs Coder](#15-secure-development-ssdlc-programmer-vs-coder)
  - [16. AI Integration: Agentic Systems and the OKF Agent-Consumable View](#16-ai-integration-agentic-systems-and-the-okf-agent-consumable-view)
  - [17. Limitations and Scope](#17-limitations-and-scope)
  - [18. Glossary (Application Terms)](#18-glossary-application-terms)
  - [19. References](#19-references)

<!-- /toc -->

# Part A — Classification in Practice

## 1. Introduction

The TLCTC v2.9 core paper states the framework: it derives the ten clusters by an analytical decomposition under one stated criterion — a distinct control lever and owner for each generic vulnerability — fixes the ten axioms and the classification rules, defines the attack-path notation and its boundary operators, and establishes the two-layer strategic/operational model and the cause–event–consequence bow-tie. The taxonomy is fixed there. The present paper does not extend, revise, or reinterpret it. Its purpose is narrower and complementary: to operationalize a settled taxonomy so that practitioners can apply it consistently to real work.

A taxonomy is only useful if two analysts looking at the same evidence reach the same classification, and if that classification then connects to the decisions an organization actually makes — where to place a control, how to report an incident, which indicator to watch. This paper supplies the connective tissue between the frozen definitions and those decisions. It introduces no new normative content. Every cluster, axiom, rule, operator, and model element used below is used exactly as defined in the core paper [1] (`documentation/tlctc-v2.9-core.md`); where a definition is needed, it is cited rather than restated. Repository paths in this paper (`json-schemas/…`, `grammar/…`, `mappings/…`, `documentation/…`) are relative to the framework repository, https://github.com/Barnes70/TLCTC, at release tag `v2.9.0`, which this deposit archives. The frameworks, standards and regulations used below are NIST CSF 2.0 [2], the CIS Controls [33], MITRE ATT&CK [3], CWE [4], CVE [5], ATLAS [34] and the CISA KEV catalog [35]; NIS2 [6], DORA [7], the Cyber Resilience Act [8], IEC 62443 [9] and the GDPR [20]; STRIDE [10], FAIR [11], D3FEND [12], the Cyber Kill Chain [22], the Diamond Model [23], VERIS [24], PASTA [25] and SABSA [26]; Sigma [13], SARIF [14] and MISP [32]; NIST SP 800-30 [16], SP 800-37 [17] and SP 800-39 [27], ISO/IEC 27001 [18], 27002 [28] and 27005 [29]; the NIST SSDF [15], the OWASP Top 10 [30] and the SEI CERT coding standards [31].

The paper serves three audiences, and is organized accordingly. **Part A (Classification in Practice)** is written for security operations and development teams — the analysts who triage incidents, the responders who reconstruct attack paths, the engineers who translate vulnerability findings into risk. It consolidates the classification procedure, condenses the cause-first decision tree, explains how to record outcomes faithfully, demonstrates the method on published incidents, and shows how to read the two large reference mappings (MITRE ATT&CK and MITRE CWE). **Part B (Governance, Controls, and Indicators)** is written for governance, risk, and management audiences. It places the bow-tie in a governance frame, maps the framework to the NIST Cybersecurity Framework, the CIS Controls and the ISO/IEC 27000 family, distinguishes local from umbrella controls, and derives velocity-adjusted detection targets and the corresponding key risk, control, and performance indicators. **Part C (TLCTC Across Domains)** is written for integration audiences — architects, tool owners, compliance leads, and developers. It shows the frozen taxonomy applied beyond classification and governance: harmonized with other threat-modeling methods and standards, driving regulatory reporting, projected onto detection and development tooling, structuring secure development, and integrated with AI systems and agent pipelines.

**How to read this paper.** Practitioners who need to classify an incident can read Part A start to finish and keep §2 (the procedure) and §3 (the decision tree) as desk references; §5 supplies models to copy. Governance readers can begin with Part B, treating §4 (outcome recording) as the bridge that explains why cause-side classification and consequence-side reporting stay separate. Either way, the core paper remains the normative authority: when this paper says "#4 Identity Theft" or "R-CRED" or "Trust Acceptance Event," the binding definition lives in the core, and any apparent conflict should be resolved in favor of the core.

**Changes in v2.9.** This version follows the v2.9 core (core Appendix A). `#9` has two bridges, `#9.1` into cyber and `#9.2` into fraud or extortion, and `#9.2` is not counted as cyber (§2, §8.2, §10, §13). System Compromise has two types, IT System Compromise and Human System Compromise (§4). An order or consent obtained by deception or coercion carries `If` (§4, §16). Business events can be tagged in the notation (§4). Corrected: the near miss (§10), the reading of a DCS above 1.0 (§10.2), the row for VC-4 (§10.3), the start of the NIS2 duty (§13), phishing-resistant MFA (§15), and the two examples §5.1 and §5.2, which follow their corrected records. New: a contents page and fourteen figures; CIS Controls (§8.4) and ISO/IEC 27001, 27002 and 27005 (§8.5); a section for each threat-modeling method (§12) and each regulation (§13); MITRE ATLAS and CISA KEV (§6.3); TLCTC in MISP (§14.1). The mapping counts follow CWE 5.1.

**Further reading.** Some sections end with links to articles on tlctc.net. They tell the same story in more detail or for another audience. The paper does not depend on them: everything needed to apply TLCTC is in this paper and in the core, and the web pages may change after this version is deposited.

## 2. The Classification Procedure

Classification operates on **attack steps**, not on incidents as a whole. An incident is decomposed into a sequence of steps, and each step is classified independently into exactly one cluster (Axiom VI). The procedure below consolidates the framework's minimal classification procedure into an actionable checklist. The classification rules referenced by ID (R-SCOPE, R-EXEC, R-ROLE, R-CRED, R-SPECIFIC, R-MITM, R-SUPPLY — the core rules of core §6.1) are defined in full in the core paper; only a one-line reminder and a pointer are given here.

**Step 0 — Settle the row (R-SCOPE).** Ask, in order: is there an actor? Did the actor intend the outcome? Did an accountable grantor confer an entitlement covering this action? No actor is a failure, no intent is Error in Use, and an intended action inside the grant but against its purpose is Abuse of Rights — operational risk with no cluster and no SRE (core §9). An entitlement used for its purpose, an authorised security test included, is legitimate use and no risk event. Only the Attack row is classified, whoever the actor is; a stolen credential never places an action inside a grant. For #9 the questions are asked about the attacker, not about the deceived person.

**Step 1 — Identify the attacker action and target.** State plainly what the attacker did in this step, which asset or component was targeted, and what the step was trying to achieve. A step without a concrete protected asset cannot be classified; abstract descriptions ("they moved laterally") must be resolved to a specific action against a specific target before proceeding.

**Step 2 — Identify the initial generic vulnerability.** Ask the cause question: *what root weakness did the attacker exploit to make this step succeed?* The answer must map to exactly one of the ten generic vulnerabilities underlying the ten clusters — designed functional scope (#1), server-role implementation flaw (#2), client-role implementation flaw (#3), insufficient binding at the point of authentication between a presented credential and the identity it claims (#4), lack of sufficient control over the communication path (#5), finite capacity (#6), the designed capability to execute foreign code (#7), physical accessibility or physical-layer properties of the substrate (#8), human influenceability (#9), or subverted third-party trust (#10). Classify by the cause that made *this* step work, not by the outcome it produced.

**Step 3 — Apply the R-\* rules.** Check each rule for applicability and let it disambiguate:
- **R-ROLE** — implementation flaw? Server-role component = #2, client-role component = #3; the role is set by call direction at any interface, networked or intra-system (core §6.1).
- **R-CRED** — credentials involved? Acquisition maps to the enabling cluster; presenting a credential for an identity that is not the presenter's own is #4 — separate steps. An app or agent that acts under its own identity with access a deceived person granted is #1, not #4. A credential the target issued to the presenter through designed enrolment makes the presenter its authentic holder: no #4, and an enrolment outside its intended scope is #1 (core §6.1).
- **R-MITM** — communication-path position? Gaining position maps to the enabling cluster; interception/modification/relay is #5.
- **R-SPECIFIC** — does the weakness fit both a specific generic vulnerability and a residual one (#1, or #2/#3)? Classify under the specific; core §6.1 gives the three clauses — *capacity* (#6), *channel* (#5: defective channel encryption or algorithm negotiation; an incidental defect in the same code stays #2/#3) and *substrate* (#8). Peer authenticity — certificate validation, chain of trust, hostname matching, expiry or revocation — is identity binding, not a channel control: missing or weak by design is #4, a designed check broken in code is #2/#3 followed by #4; it acts in #5 only as the compensating control for a path that cannot be controlled (core Appendix A, C1).
- **R-EXEC** — does Foreign Executable Content execute here? If yes, a #7 step **must** be recorded at the execution moment (in addition to the enabling cluster). Domain-specific expression languages (SQL, LDAP, XPath, template syntax) are data unless they reach a general-purpose engine; natural-language instructions to a model are not FEC.
- **R-SUPPLY** — third-party trust link? Place #10 at the Trust Acceptance Event — the moment the trust artifact becomes authoritative inside the target domain. #10 needs the trust artifact, or its issuer, to have been subverted before acceptance; a flaw in a legitimately supplied component is classified where it is exploited, by R-ROLE or R-SPECIFIC.

- **The two bridges of #9** — *what does the deceived person's own action open to the attacker?* A system or data: `#9.1`, counted as cyber. Money, goods or a service: `#9.2`, counted as fraud or extortion. If the evidence does not show it, or the action opened neither: plain `#9`, counted separately (core §4, #9).

**Step 4 — Apply tie-breakers if needed.** If more than one cluster still seems plausible, select the cluster matching the **initial** generic vulnerability — the weakness that made the step possible, not a downstream effect. If genuine ambiguity remains, assign the best-supported cluster and record the rationale: a cluster that can be defended only weakly is written `#X [conf=low]` (R-UNRES-9), and the unresolved-step operators `?` and `…` (core §7.7) are reserved for a step no cluster can be defended for.

**Step 5 — Record outcomes separately as DRE.** If the step produced data impact, record it as a Data Risk Event tag appended to the step (`#X + [DRE: C]`, etc.). Outcomes never change the cluster; they are recorded alongside it. The mechanics are detailed in §4.

**Step 6 — Split multi-cause steps.** If what looked like one step actually contains two distinct attacker actions exploiting two different generic vulnerabilities, split it. Each resulting step maps to exactly one cluster, expressed as a path (`#X → #Y`). The canonical case is credential acquisition followed by credential use: two steps, two clusters, never one.

**Step 7 — Document.** Record the cluster assignment (in strategic and/or operational notation), a brief rationale where the classification was non-obvious, any DRE tags, the step's position in the path, and velocity annotations (Δt) where temporal evidence exists. Where one subpath ran many times — an encryptor pushed to two thousand hosts, a worm — write it once as a replication group, `(#1 → #7)×~2000` or `(#2 → #7)×*`; it counts once in statistics and the multiplier is reported as scale (core §7.8, R-REPL-3). Documentation is what makes a classification auditable and reproducible by a second analyst.

The procedure is deliberately cause-first and step-local: never classify the incident, always classify the step; never classify the outcome, always classify the weakness that the step exploited.

## 3. The Decision Tree

The procedure in §2 establishes *what to ask*; the decision tree provides a fast, ordered triage for *answering it*. The two are complementary — the tree is a cause-first shortcut for Steps 2 and 3, not a replacement for the full procedure. It is condensed here; the complete tree, with per-tactic guidance and worked corrections, lives in `mappings/mitre-attack-enterprise/decision-tree.md`.

**Three prerequisites** must be settled before walking the tree:

1. **Row (R-SCOPE).** Is there an actor, did the actor intend the outcome, and does the action fall outside every entitlement an accountable grantor conferred? Only then is the step an attack; failure, Error in Use and Abuse of Rights are operational risk with no cluster (Step 0 of §2; core §9).
2. **Domain.** Where does this step execute relative to the organization? `@Org` → classify. `@AttackerInfra` or `@OtherVictims` (attacker-side preparation, compromise of someone else) → **N/A**: it is threat potential, not a threat to this organization. `@3P` (a third party) → consider **#10** only if a trust boundary is crossed into the environment.
3. **Protected asset.** Name a concrete asset in scope that the step affects. TLCTC requires a concrete target; an abstract technique description without a target asset cannot be classified.

**The ordered questions.** The guard comes first because #1, #2 and #3 are residual clusters (core R-SPECIFIC): a weakness that fits a specific generic vulnerability is classified there, not under the residual test that also describes it. After the guard, walk Q1→Q10 in order and **stop at the first match**; designed-function abuse is tested before implementation flaws.

Figure 1 shows the tree at a glance. The exact wording is in the listing at the end of this section.

![The decision tree: three checks before the tree, the guard for the residual clusters, and ten ordered questions, each leading to one cluster](images/tlctc-app-decision-tree.svg)

*Figure 1 — The decision tree. Three checks decide whether there is a step to classify at all. The guard looks for a more specific cluster. Then the first question answered with yes gives the cluster.*

Three ordering consequences are worth noting. First, because Q1 precedes Q7, the LOLBAS pattern naturally resolves to two steps: the legitimate tool invoked through its designed interface stops at Q1 (#1), and the attacker-supplied content that subsequently runs is a second step at Q7 (#7) — the `#1 → #7` shape required by R-EXEC. Second, because Q4 (credential *application*) sits above the lower mechanics, credential *acquisition* is not classified here at all; it is classified by *how* it was acquired (a separate, earlier step) and only its use lands at Q4. Third, because the tree stops at the first match and Q2/Q3 precede Q5, the channel guard sits in front of the implementation-flaw questions: a defect in channel encryption or algorithm negotiation is both an implementation flaw and a failed communication-path control, and R-SPECIFIC classifies it under the specific cluster, #5, while a memory-corruption bug that merely sits in TLS code still stops at Q2/Q3. A certificate check is not a path control but identity binding: absent or weak by design, it sends the step to Q4 (#4); broken in code, to Q2/Q3, with the presentation a separate #4 (core Appendix A, C1). When a single observation seems to match two questions, that is the signal to split it into separate steps (Step 6 of §2), each re-entering the tree on its own.

**The exact wording.** In case of doubt, this listing decides, not the figure.

```
GUARD before Q1–Q3 (R-SPECIFIC: #1, #2 and #3 are residual)
    Credential, token or key presented as an identity → Q4 (#4)
    Peer authenticity (certificate validation, hostname matching, revocation)
    is identity binding: missing or weak by design → Q4 (#4); a designed
    check broken in code → Q2/Q3, then #4 at the presentation (R-CRED)
    Flawed logic that is itself a communication-path control (channel
    encryption, algorithm negotiation)                → #5 Man in the Middle
    Capacity exhausted by volume → Q6; a physical property of the
    substrate → Q8; a subverted trust artifact accepted → Q10
Q1  Abusing a DESIGNED function/feature/API/config, no implementation flaw,
    no foreign executable content required?           → #1 Abuse of Functions
Q2  Exploiting an IMPLEMENTATION FLAW in a SERVER-role component
    (networked or intra-system; R-ROLE)?              → #2 Exploiting Server
Q3  Exploiting an IMPLEMENTATION FLAW in a CLIENT-role component
    (networked or intra-system; R-ROLE)?              → #3 Exploiting Client
Q4  Acting as a LEGITIMATE IDENTITY by presenting credentials/tokens/keys
    that are not the presenter's own (credential APPLICATION, not
    acquisition; R-CRED)?                             → #4 Identity Theft
Q5  Intercepting/modifying/relaying communication from a privileged position
    on the path?                                      → #5 Man in the Middle
Q6  Overwhelming finite resources by volume or intensity? (an implementation
    flaw that crashes is #2/#3, not #6)               → #6 Flooding Attack
Q7  Is FOREIGN EXECUTABLE CONTENT executing? (if launched via a legitimate
    tool, #1 → #7; R-EXEC)                            → #7 Malware
Q8  Physical interaction with hardware/signals, or a physical-layer property
    of the substrate itself (charge, emission, voltage)? Attacker proximity
    is not the test (R-SPECIFIC, substrate)           → #8 Physical Attack
Q9  Psychologically manipulating a human?             → #9 Social Engineering
    (opens a system or data → #9.1; money, goods or a service → #9.2)
Q10 Exploiting subverted trust in a third-party component/service/update,
    placed at the Trust Acceptance Event (R-SUPPLY)?  → #10 Supply Chain Attack
    └─ no match → re-examine; a well-evidenced step no question fits is a
       candidate counter-example to completeness (core §8): record it.
```

## 4. Recording Outcomes in Practice

The cause–event–consequence model (core §3.4) places the ten clusters on the cause side and outcomes on the consequence side, joined by a pivot — the **System Risk Event (SRE)**, the loss of control / System Compromise, one recorded per cluster step. Consequences then follow a variable-length chain: **SRE → DRE → BRE\***. This section is about the *practice* of recording the consequence side alongside a classified step — when and how to tag — not about redefining the model, for which the core is authoritative.

![Recording one step: cause, compromise, data event and business event, each with its question and its notation](images/tlctc-app-recording-a-step.svg)

*Figure 2 — Recording one step. The cluster is always written. The System Risk Event comes with every step and is not written. Data and business events are added only where they occurred.*

**The hard boundary.** Outcomes are never clusters. A "data breach," a "ransomware impact," an "outage" record *what happened*; none of them is a generic vulnerability and none changes the cluster of the step that caused it. This is the operational form of Axiom III. In practice it means the analyst classifies the step first (§2), and only then asks whether that step also produced a data-level effect worth recording.

**Tagging Data Risk Events.** A DRE is recorded as a tag appended to a classified step: `#X + [DRE: C]`, `#X + [DRE: I]`, `#X + [DRE: A]`. The letters are the impacted property — Confidentiality, Integrity, Availability/Accessibility (general) — and form the refinement tree of core §7.6. When the distinction matters operationally and can be evidenced, use the refinements: for Integrity, `Ii` for an *incorrect state* (correspondence or completeness fails — the content is wrong) and `If` for a *misattributed state* (provenance or attribution fails — the record claims an origin it does not have, and its content may be perfectly accurate); for Availability, `Av` (data gone or unreachable — wiped, deleted) and `Ac` (data present but unusable — encrypted, locked behind a disabled account). Both distinctions are load-bearing for response: `Ac` (ransomware) leaves recovery options that `Av` (wiper) destroys, and `Ii` is answered by validation and reconciliation where `If` is answered by segregation of duties and provenance logging. Refinements are read off the record, never off the actor; the parent code stays legal when the refinement is unknown. Tags may be combined (`+ [DRE: C, I]`). An order or consent obtained by deception or coercion carries `If`: it claims a free decision that was not there. The deceptive message alone gets no `If`. A DRE is recorded at the step where the impact *first occurs* — confidentiality is breached at the read/collection step, not re-cited at every later staging or exfiltration step that handles the same data.

**The SRE pivot, in practice.** The SRE marks the moment the behavior, privileges, data, or trust relationships of a system — or of a communication relationship it takes part in — are brought outside what their owner controls, or a person's decision passes under the attacker's control, in service of the attacker's objective (core §3.4). The type follows from the cluster: #9 records a **Human System Compromise**, the other nine clusters record an **IT System Compromise**. A `#9` step is complete when the person acts. The SRE is not a tag on a step; it is a position in the path. Recording it matters because it opens the detection window: compromise can exist for weeks before any DRE, so naming the SRE tells responders where "we are compromised" began even when no data has yet moved. In some paths the DRE coincides with the SRE (a SQL injection that reads data the instant it succeeds); in others the SRE precedes the first DRE by days. Both are accommodated — the SRE is the pivot regardless of whether consequences are simultaneous or delayed.

**BRE chaining for reporting.** Beyond the DRE, business-level effects are recorded as Business Risk Events (`SRE → DRE → BRE₁ → … → BREₙ`): a payment to the attacker, a declared outage, a regulatory notification, an imposed fine. A duty such as a notification obligation arises by a normative edge from whichever event meets the norm's condition — the SRE under NIS2, the DRE under GDPR — and carries no Δt of its own; the statutory deadline bounds a separate response process, and the law sets when it starts, often at awareness (core §3.4; LEM §6). These chain for reporting and governance (Part B), and the chain can break at any causal transition — not every SRE yields a DRE, and not every DRE yields a BRE. In the notation a BRE is tagged like a DRE, `+ [BRE: …]` (core §7.6); the tag says that the event occurred, not which event caused it. CEO fraud with one payment is `#9.2 ||[email][@External→@Org]|| + [DRE: If] + [BRE: Payment to the attacker]`. A longer business chain is told in prose.

Two practitioner cautions follow directly from the boundary. First, never append a DRE or BRE tag to an unresolved step (`?`/`…`): without a classified cluster there is no causal basis for asserting the effect in notation (core R-UNRES-5); record it in prose if independently confirmed. Second, never let the *name* of an outcome drive classification — a report that says "ransomware" still classifies the encryption execution as #7 and tags `[DRE: Ac]`; the brand is not the cause.

## 5. Worked Examples

The following three examples apply the procedure (§2), the decision tree (§3), and the outcome-recording rules (§4) end to end. Each is drawn from the published attack-path corpus; the source JSON is cited so the full step-by-step analysis can be consulted.

### 5.1 SolarWinds / SUNBURST (2020)

*Scenario.* A trojanized SolarWinds Orion update, digitally signed by the vendor, was distributed through the legitimate update channel; once installed it gave the actor a foothold. A second-stage implant followed, and later forged SAML tokens unlocked cloud resources. Source: `json-schemas/layer-3/examples/solarwinds-2020.json`.

*Path.*
```
#10 ||[update][@Vendor→@Org]|| →[Δt=instant] #7 + [DRE: C] →[Δt=~weeks] #7
   →[Δt=?] … →[Δt=?] #1 + [DRE: C] →[Δt=?] #4 →[Δt=?] #1 + [DRE: C]
```

![SolarWinds as a path of seven positions: #10, #7, #7, an unresolved gap, #1, #4, #1](images/tlctc-app-path-solarwinds.svg)

*Figure 3 — SolarWinds. The dashed box is an unresolved gap: something happened there, but the evidence does not say what. A question mark on an arrow means that the time is unknown.*

*Reasoning.* The first step is **#10 at the Trust Acceptance Event** (R-SUPPLY): the cluster is placed not at the upstream vendor compromise but at the moment the signed update is accepted and becomes authoritative inside `@Org` — the falsifiability test of core §4 holds: remove the attacker's subversion of the update — not the update channel — and the step fails. The signed backdoor DLL then executing in the Orion service is a separate **#7** step (R-EXEC fires; `fec_executed: true`), recorded at the execution moment even though delivery used a designed loading mechanism. On selected victims the backdoor led to a second foreign program, a custom Cobalt Strike loader; it is a **#7** step of its own. How the attacker then obtained administrative rights is not evidenced, neither the number of steps nor their order, so the record holds an **unresolved gap** (`…`, R-UNRES-8) and does not guess. With these rights the attacker read the token-signing certificate through designed administrative access: **#1** with `[DRE: C]`, the *acquisition* of the credential. Forged SAML tokens signed with that key are then *presented* as existing users: credential **application**, **#4** (Axiom X / R-CRED). The final step is **#1**: the forged identity uses the cloud services' APIs as designed, with `[DRE: C]` for the data taken. No source states the later intervals, so they are `?`. No implementation flaw is evidenced anywhere in the path.

### 5.2 Chaos / MuddyWater False-Flag (2026)

*Scenario.* An Iranian state actor used a Microsoft Teams chat impersonating IT support to harvest credentials and hijack MFA enrollment, then deployed RMM tools and an operator-gated RAT, exfiltrating data under a "Chaos ransomware" brand that performed no encryption. Source: `attack-paths/chaos-muddywater-falseflag-2026.json`.

*Path.*
```
#9.1 ||[human][@Attacker⇒@MSTeams→@Org]|| + [DRE: C] →[Δt=?] #4 →[Δt=?] #1 →[Δt=?] #4
   →[Δt=?] #1 →[Δt=~5s] #7 →[Δt=?] #7 + [DRE: C]
```

![Chaos / MuddyWater as a path of seven steps: #9.1, #4, #1, #4, #1, #7, #7](images/tlctc-app-path-chaos.svg)

*Figure 4 — Chaos / MuddyWater. Both data events are losses of confidentiality. Nothing was encrypted, whatever the name on the ransom note says.*

*Reasoning.* The opening step is **#9.1**, the bridge into cyber, with Microsoft Teams marked as **transit** (`⇒@MSTeams`) per core §7.4: Teams relays the deceptive content but is not itself exploited, so it is a carrier, not the attack surface. Credential acquisition happens *inside* the #9.1 step (the enabling cluster): the person types the credentials where the attacker reads them, which is `[DRE: C]`; the subsequent presentation of those credentials to the VPN/SSO is the separate **#4** step (R-CRED / Axiom X). The MFA self-enrollment hijack is **#1**, not #4: a flawlessly implemented self-service enrollment endpoint still permits it, so the cause is designed functional scope, and folding it into the surrounding #4 chain would erase the single highest-leverage detection point. A fresh **#4** records re-authentication now that the attacker controls the second factor. LOLBAS invocation of `curl`/installers is **#1**; the RMM and RAT binaries then executing are **#7** (R-EXEC, including dual-use tools running attacker-controlled content). Critically, the only data event of the path is **confidentiality** — the "ransomware" brand is extortion pressure, not a data event; tagging `[DRE: Ac]` because the report says "ransomware" would violate Axiom III.

### 5.3 Active Directory Domain-Admin → Ransomware Cascade (Lynx, 2025)

*Scenario.* The Lynx intrusion of March 2025 (The DFIR Report, 17 December 2025 [21]): two stolen domain-admin credentials reach a domain controller within ten minutes; the attacker creates and elevates look-alike accounts, uploads archived file shares through a browser, deletes the backups and encrypts servers on day 9. Source: `attack-paths/ad-domain-admin-cascade-2025.json`, rebuilt as an evidence-only path; an earlier composite version of the record carried an actor label ("Storm-0300") that its source does not support, and steps the sources do not document.

*Path.*
```
… → #4 →[Δt=~minutes] #7 →[Δt=~minutes] #4 →[Δt=~minutes] #1 →[Δt=~minutes] #1 →[Δt=~minutes] #7 →[Δt=~5d]
#4 →[Δt=~minutes] #1 →[Δt=~minutes] #7 →[Δt=~minutes] #1 →[Δt=~minutes] #1 + [DRE: C] →[Δt=~3d]
#4 →[Δt=~minutes] #1 + [DRE: Av] →[Δt=~minutes] #1 →[Δt=~minutes] #7 + [DRE: Ac]
```

![The Lynx intrusion as a path in three sessions on day 1, day 6 and day 9](images/tlctc-app-path-lynx.svg)

*Figure 5 — Lynx, one row per session. Within a session the steps follow each other in minutes; between the sessions lie days. Those days are the time in which the attack could still have been stopped.*

*Reasoning.* How the two domain-admin credentials were acquired is not evidenced, so the prefix is an **unresolved gap** (`…`, R-UNRES-8); defenders replace it with their own classified prefix, and the record's notes classify four other documented prefixes (Akira, Storm-2603, Kerberoasting, ZeroLogon). Each RDP logon with a stolen credential is **#4** (R-CRED), recorded once per session. The decisive step is the second #4, ten minutes after the first: a different domain-admin account opens a session on a domain controller, and the attacker's reach becomes domain-wide. The tail is structurally **#1 Abuse of Functions** — look-alike accounts created and added to Domain Admins, NetExec downloaded through the browser, file shares archived and uploaded to a file-sharing site (`[DRE: C]`), Veeam backups deleted in the designed console (`[DRE: Av]`, data gone) — with **#7** wherever foreign executable content runs: the network scanner, AnyDesk, NetExec and finally the Lynx payload, whose encryption is `[DRE: Ac]` (data present but unusable). Steps the source does not document — credential dumping, shadow-copy deletion, log clearing — are not recorded, because a path records evidenced, successful steps only. The ten-minute beachhead-to-DC edge sits in VC-3 and calls for automated containment (`DCS_c < 1`); the gaps between sessions are days.

## 6. Using the Mappings

Two large reference mappings translate established industry taxonomies into TLCTC clusters: MITRE ATT&CK Enterprise (706 techniques, ATT&CK v20) and MITRE CWE (1,013 entries, CWE 5.1). A third covers attacks on AI systems, MITRE ATLAS (§6.3). They sit at different points of one hierarchy:

```
Weakness (CWE) → Vulnerability (CVE) → Generic Vulnerability (TLCTC) → Cluster (#1–#10)
```

A CWE names a *class* of flaw; a CVE is a *specific instance* of a CWE; TLCTC classifies by the *generic vulnerability* the flaw lets an attacker exploit, which resolves to one of the ten clusters. The CWE mapping enters this chain at the weakness end (translating scan and code-audit findings into strategic risk exposure); the ATT&CK mapping enters at the technique/behavior end (translating observed adversary actions into clusters). Both are reference aids for §2 — they accelerate, but do not replace, the per-step procedure, because the same label can map differently by context. §14 (Part C) extends these two *static* reference mappings to *live* operational artifacts — detection rules, scanner findings, and response playbooks.

![CWE and CVE lead from the weakness, ATT&CK and ATLAS from the behavior, to the generic vulnerability and its cluster](images/tlctc-app-mappings.svg)

*Figure 6 — Where the mappings enter. CWE and CVE come from the weakness, ATT&CK and ATLAS from the behavior of the attacker. Both ways meet at the generic vulnerability.*

### 6.1 MITRE ATT&CK

**Using the ATT&CK mapping.** Each entry gives a technique a `tlctcMapping` in attack-path notation. A technique that resolves to a path (`#1 → #7`) is telling the analyst the technique spans more than one step: record both. Three illustrative rows:

| Technique | TLCTC | Why |
|---|---|---|
| T1190 Exploit Public-Facing Application | `#2` | Implementation flaw in a server-role component (R-ROLE). |
| T1078 Valid Accounts | `#4` | Credential application — authenticating with valid/stolen credentials (R-CRED). |
| T1566 Phishing | `#9` | Human psychological manipulation is the operative mechanism. |

The complete 706-technique mapping, with per-technique rationale and the cause-first decision tree, is at `mappings/mitre-attack-enterprise/tlctc-enterprise-attack.json` and `mappings/mitre-attack-enterprise/decision-tree.md`.

### 6.2 MITRE CWE

**Using the CWE mapping.** Each entry classifies a weakness by the generic vulnerability it enables; context-dependent weaknesses carry alternatives (`#2 | #3`) resolved at the CVE instance level by R-ROLE. Three illustrative rows:

| CWE | TLCTC | Why |
|---|---|---|
| CWE-89 SQL Injection | `#2` | Server-side implementation flaw enabling injection. |
| CWE-79 Cross-site Scripting | `#2 → #7 \| #3 → #7` | Script injected through a server-side flaw (stored, reflected) or a client-side flaw (DOM-based), which then executes in the browser (#7, R-EXEC). |
| CWE-787 Out-of-bounds Write | `#2 \| #3` | Role-dependent: server-side = #2, client-side = #3 (R-ROLE). |

The full 1,013-entry mapping, with verdicts, rationale, and CVE references, is at `mappings/mitre-cwe/tlctc-cwe.json` (methodology in `mappings/mitre-cwe/README.md` and `mappings/mitre-cwe/decision-tree.md`).

**A caution on the CWE mapping.** Per its README, the CWE→TLCTC mapping is AI-generated and human-reviewed, and is treated as experimental. It carries an explicit verdict system — `Allowed` (715, high confidence), `Allowed-with-Review` (67, resolve at instance level), `Discouraged` (174, CWE too abstract or consequence-only), `Prohibited` (57, category/view/deprecated node) — and the verdict should be read before relying on any single row. A CWE identifier alone does not decide the cluster: for authorization weaknesses the question is whether a check was omitted by design (#1) or a designed check is broken in code (#2/#3), and for authentication and certificate weaknesses first whether a credential is presented (#4). Umbrella CWEs (e.g. CWE-20 Improper Input Validation) span multiple clusters and are deliberately not given a single cluster. For both mappings, when an entry is context-dependent or carries a path, the analyst still owns the final call via §2; the mapping is a starting point, not an oracle.

### 6.3 MITRE ATLAS and the CISA KEV Catalog

**MITRE ATLAS** [34] describes attacks on systems that use AI. The mapping covers all 208 techniques of ATLAS v2026.09 and three retired ones. Techniques that repeat an ATT&CK technique have the same cluster in both.

| Technique | TLCTC | Why |
|---|---|---|
| AML.T0051 LLM Prompt Injection | `#1` | The model reads text and follows it, as designed. No flaw in the code, no foreign program. |
| AML.T0010.001 AI Supply Chain Compromise: AI Software | `#10 → #7` | A subverted package is accepted as trusted, then its code runs. |
| AML.T0020 Poison Training Data | `#1 \| #10` | Written into a pipeline the attacker can reach (`#1`), or published and accepted as trusted (`#10`). |

No technique needs an eleventh cluster. The mapping (`mappings/mitre-atlas/tlctc-atlas.json`) was drafted with AI and reviewed by a person, not validated independently. More: [tlctc.net/tlctc-mitre-ai.html](https://www.tlctc.net/tlctc-mitre-ai.html).

**The CISA KEV catalog** [35] lists vulnerabilities that are known to be exploited. `mappings/cisa-kev/` derives a cluster for each of 1,568 entries (April 2026) from its CWE. This shows tendencies, not the cause of a single vulnerability.

# Part B — Governance, Controls, and Indicators

## 7. The Bow-Tie in Governance

The core paper anchors TLCTC's cause/outcome separation in a bow-tie risk structure (core §3.4): the ten clusters sit on the cause side, outcomes sit on the consequence side, and the two are joined by a pivot, the **System Risk Event (SRE)** — Loss of Control / System Compromise, one of which is recorded per cluster step, so a multi-step path is a chain of bow-ties. The method behind this reading — event layers joined by typed edges, a cause taxonomy disciplining the left side and edge typing the right — is Layered Event Modelling (LEM §6, §10). This section does not re-derive that model; it operationalizes it as the organizing frame for control placement. A complete bow-tie has five elements, and each element answers a distinct governance question.

| Element | Position | Governance role |
|---|---|---|
| **Threats** | Left (cause) | The initiating forces. In TLCTC these are the ten clusters; an attack path is a sequence of cluster steps on this side. |
| **Preventive controls** | Left | Barriers that reduce the likelihood that a cluster step reaches the central event. |
| **Central event (SRE)** | Knot | The decisive loss-of-control state; the pivot between cause and effect. |
| **Mitigating controls** | Right | Barriers that detect, contain, reduce impact, or enable recovery once compromise has occurred. |
| **Consequences (DRE → BRE\*)** | Right (effect) | The outcome chain — Data Risk Events (loss of C/I/A) cascading into Business Risk Events (core §3.4). |

![The TLCTC Cyber Bow-Tie: the ten threat clusters and preventive controls on the cause side, the System Risk Event as the central knot, and mitigating controls with the DRE → BRE consequence chain on the effect side](images/tlctc-cyber-bow-tie.svg)

*Figure 7 — The Cyber Bow-Tie as the governance frame. Preventive controls act on the cause (left) side against the ten clusters; mitigating controls act on the consequence (right) side after the System Risk Event; control placement follows position relative to the central event, not the imagined outcome. Social Engineering has two bridges: `#9.1` leads into cyber, `#9.2` into fraud or extortion. The dotted lines show `#9.2`: through the Data Risk Event (`If`) to the Business Risk Event, or shortened, directly to it.*

The single most consequential property for governance is that **controls are placed by their position relative to the central event, not by the outcome they are imagined to prevent.** A control's bow-tie position fixes both what it can do and how it is measured.

**Preventive controls** act on the left side. Their objective is to lower the probability that a given cluster step succeeds — input validation against `#2`, phishing-resistant authentication against `#4`, application allowlisting that denies `#7` execution. These map onto PROTECT, which places the barrier directly. IDENTIFY and GOVERN act indirectly, IDENTIFY by finding the weakness and GOVERN by deciding ownership, appetite and resources: a preventive control is only meaningful once the weakness enabling a specific cluster has been identified, and it is then engineered to deny that step. Because each cluster is defined by exactly one generic vulnerability, preventive controls inherit a clean per-cluster structure — the same cluster step always invites the same class of preventive objective, which is what makes control coverage comparable across systems and incidents.

**Mitigating controls** act on the right side, after the SRE. Their objective is no longer to stop the cluster step — that step has, by hypothesis, already reached the central event — but to compress the consequence chain: detect the loss of control, contain and eradicate it, and restore trustworthy capability before a Data Risk Event matures into a Business Risk Event. These map onto DETECT, RESPOND, and RECOVER. EDR recognizing a `#7` execution, token revocation cutting short `#4`, and restoration from known-good backups that limits a `[DRE: Ac]` are all right-side controls, distinguished by which transition in the consequence chain they target.

This placement discipline yields two governance benefits. First, **comparable control mapping**: because threats and outcomes are held apart, every control can be assigned an unambiguous position and function, so two incidents with the same outcome but different causes — `#9 → #4` versus `#2`, both ending in exposed data — are still analyzed and remediated against different left-side controls. Second, the **detection window** the SRE creates is itself a managed object: the span between compromise and consequence is where mitigating controls earn their value, and its existence is precisely why control failure is tracked on a separate dimension from threats rather than folded into an outcome label such as "breach" or "ransomware." Governance therefore reasons about two distinct levers — reduce the likelihood of reaching the SRE (left), and reduce the severity and reach of what follows it (right) — without ever conflating the cause-side cluster with the effect-side outcome.

## 8. Control Frameworks: NIST CSF, CIS Controls, ISO/IEC 27001

Control frameworks say what an organization should do. They do not say against which cause. This section starts with the NIST Cybersecurity Framework, because its six functions give the control matrix its columns. §8.4 and §8.5 then place the CIS Controls and the ISO/IEC 27000 family on the same axis.

The NIST Cybersecurity Framework 2.0 (CSF 2.0) organizes cybersecurity outcomes into six functions — **GOVERN, IDENTIFY, PROTECT, DETECT, RESPOND, RECOVER** — that name *what an organization does* about cyber risk. What neither the CSF Core nor its supporting risk guidance supplies is a usable answer to *what a cyber threat is*. NIST SP 800-30 defines a threat as:

> "Any circumstance or event with the potential to adversely impact organizational operations and assets, individuals, other organizations, or the Nation through an information system via unauthorized access, destruction, disclosure, or modification of information, and/or denial of service."

The definition mentions information systems but does not distinguish cyber threats as a category of their own, and SP 800-30's threat-source taxonomy (Table D-2) offers four sources — adversarial, accidental, structural, environmental — that span all of operational risk rather than delineating cyber causes. The CSF Core itself organizes outcomes by function, not by threat type. The framework therefore asks organizations to "identify threats" and then "apply controls" without saying what constitutes a cyber threat or which controls counter which threats. Each organization fills that gap with its own vocabulary, and the resulting control mappings are neither comparable across organizations nor falsifiable within one.

TLCTC supplies exactly the missing half. The ten clusters name *what was exploited*: clear, distinct, non-overlapping cause categories that separate threats from vulnerabilities and impacts, and a hierarchy that links high-level risk statements to specific technical controls. Clusters are nouns (causes); CSF functions are verbs (responses); they answer different questions and never compete to classify the same thing. Anchoring the functions to the taxonomy yields five properties the function set alone cannot provide: **consistency** — every part of the organization speaks the same threat language; **completeness** — ten non-overlapping clusters intended to leave no cause category silently missed (a falsifiable claim, core §8); **clarity** — threats are communicable internally and to external stakeholders without outcome-label ambiguity; **actionability** — every threat category links directly to control objectives and mitigation strategies; and **scalability** — the same ten rows apply unchanged from a single system to the entire enterprise.

### 8.1 NIST CSF 2.0: The TLCTC × CSF Control Matrix

The integration rule is simple: **for each cluster `#X`, define control objectives and controls under each CSF function.** The result is the TLCTC × CSF control matrix — ten cluster rows crossed with six function columns. Ten causes × six functions yield **60 named control objectives**, and control coverage becomes falsifiable: a gap is not an abstract worry but a named, empty cell. The matrix is a structure for control *objectives*, not a control catalog — what changes by column is the objective type, what changes by row is the cause, the cluster's generic vulnerability — and the bow-tie of §7 fixes each function's position: PROTECT (directly), IDENTIFY and GOVERN (both indirectly) shape the cause side, DETECT and RESPOND straddle the central event, RESPOND and RECOVER act on the consequence side, and GOVERN spans the whole chain. Each cell is realized at two scopes — a **local control** (asset / system specific) and an **umbrella control** (enterprise-wide / shared), the distinction §9 develops.

![The TLCTC × NIST CSF control matrix: ten cluster rows crossed with six function columns, each cell split into a local and an umbrella control bar, with the GOV-umbrella band highlighted as the cross-cutting ERM integration layer](images/tlctc-csf-control-matrix.svg)

*Figure 8 — The TLCTC × CSF control matrix. Ten causes × six functions = 60 named control objectives; each cell realizes its objective at two scopes — a local control (asset / system specific, upper bar) and an umbrella control (enterprise-wide / shared, lower bar). Only the GOV-umbrella cells are cross-cutting: they form the matrix's integration layer to enterprise risk management, while every other cell remains cluster-specific.*

The matrix is the control matrix of the system risk event layer: its rows are the ten clusters that lead to the SRE. Controls further along the consequence chain — on data and business risk events, or circuit breakers between them — are placed by the edge they act on (LEM §10, "Bow-tie controls").

The generic template, applied identically to every cluster:

| NIST CSF Function | Control Objective | Local Controls | Umbrella Controls |
|---|---|---|---|
| GOVERN | Govern the strategy, ownership, and risk appetite for the `#X` cluster | cluster-owner assignment, cluster-specific policy statement | ISMS / RMF integration, board-level risk appetite, per-cluster KRIs/KPIs |
| IDENTIFY | Identify weaknesses enabling a `#X` event | specific measures targeting the threat | overarching detection systems |
| PROTECT | Protect from a `#X` event | direct protection measures | enterprise-wide protection systems |
| DETECT | Detect a `#X` event | local detection mechanisms | security monitoring systems |
| RESPOND | Respond to a `#X` event | immediate response actions | incident-response platforms |
| RECOVER | Recover from a `#X` event | local recovery procedures | business-continuity systems |

A worked example shows the template filled in; the same exercise is performed for each of the ten clusters, with control objectives, local controls, and umbrella controls chosen for the characteristics of that cause.

**Worked example: `#2 Exploiting Server`**

| NIST CSF Function | Control Objective | Local Controls | Umbrella Controls |
|---|---|---|---|
| GOVERN | Govern strategy and ownership for server-exploitation risk | AppSec / server-owner accountability, secure-SDLC policy, patch-SLA standard | risk-register entry for `#2` with appetite and tolerance, vulnerability-management program (ISMS clause) |
| IDENTIFY | Identify failures in the code of the server software | fuzz testing, network-based vulnerability scanning | threat intelligence, CVE subscriptions |
| PROTECT | Protect the server from being exploited | patch management, secure coding | web application firewall (WAF) |
| DETECT | Detect an exploited server | local event logging | security information and event management (SIEM) |
| RESPOND | Respond to an exploited server | emergency patching, CSIRT engagement | exploited-server response plan (e.g., enterprise WAF-rule rollout) |
| RECOVER | Recover from a server-exploit event | maintained repositories, restore procedures | IT service continuity management (IT-SCM) |

International standards slot into this structure as a complement, not a competitor: ISO/IEC 27002's control catalogue and ISO/IEC 27005's risk-management methodology can drive the selection and implementation of the local and umbrella controls inside each function column, aligning the matrix with a certified management system.

### 8.2 NIST CSF 2.0 GOVERN: The Management-System Layer

GOVERN is the specialty function of CSF 2.0, and filling the matrix per cluster makes its distinct nature obvious. The other five functions are *tactical-operational*: they act on the threat itself. GOVERN is *strategic-integrative*: it is the hook that connects each cluster into the organization's broader management system. Per cluster, GOVERN is where TLCTC plugs into an **ISMS (ISO/IEC 27001, clauses 4–10)** — context, leadership, planning, support, operation, performance evaluation, improvement; each cluster carries policy statements, ownership, risk acceptance, KRIs/KPIs, and management-review inputs that live inside those clauses — and into the **NIST RMF (SP 800-37 / SP 800-39)** — the organizational risk frame, risk tolerance, control ownership, and the link from cluster-level risk into the enterprise risk register. This is what Figure 2's highlighted band shows: the GOV-umbrella cells are the matrix's one truly cross-cutting band, its integration layer to enterprise risk management, while GOV-local — cluster owner, cluster policy, exceptions — and every other cell remain cluster-specific. Concrete GOVERN anchors per cluster:

| Cluster | GOVERN anchors |
|---|---|
| `#1` Abuse of Functions | feature/abuse-case review policy, business-logic risk acceptance |
| `#2` Exploiting Server | secure-SDLC policy, patch SLA, vulnerability-management program |
| `#3` Exploiting Client | endpoint-hardening standard, browser/e-mail client governance |
| `#4` Identity Theft | IAM policy, MFA mandate, IAM governance committee, IGA program, PKI / certificate-trust governance (peer authenticity) |
| `#5` Man in the Middle | cryptographic standard, TLS policy, key-management governance for channel protection |
| `#6` Flooding Attack | service-availability tolerance, DDoS-protection program, capacity governance |
| `#7` Malware | anti-malware/EDR policy, FEC-handling rules, enterprise malware-defense program |
| `#8` Physical Attack | site/asset access policy, physical-security program |
| `#9` Social Engineering | acceptable-use and awareness policy, security-awareness program governance; for `#9.2` the approval rules for payments (four-eyes, call-back on a known number, limits) |
| `#10` Supply Chain Attack | vendor-onboarding policy, SBOM mandate, third-party risk management (TPRM) program |

The per-cluster GOV cells are not redundant with the tactical functions: they are the steering layer that decides which local and umbrella controls in the other five columns are prioritized, funded, and reviewed for each cluster. Without GOVERN, the matrix is a control catalogue; with GOVERN, it becomes a managed system. Put concretely: PROTECT-`#2` patches the server; GOVERN-`#2` is the policy that says servers must be patched within *n* days, names the owner accountable when they are not, and feeds residual `#2` risk back to the board. Both belong to cluster `#2` — they operate at different altitudes.

### 8.3 NIST CSF 2.0: From Matrix to Practice

The matrix tells an organization which objective each cell must satisfy for each cause, leaving the choice of specific control products to the implementer. Its practical payoff is incident learning. Given a classified attack path such as `#9 → #7 → #4 → #1 → #7`, an analyst walks the clusters that occurred and, for each, asks which PROTECT objective should have prevented the step, and which IDENTIFY objective should have found its weakness, which DETECT objective should have caught it before the next step (judged against the Δt window of §10), and which RESPOND objective should have contained it. Because the same cluster always maps to the same objective row, post-incident reviews stay comparable across incidents and across the organization. To keep CSF use consistent, TLCTC is adopted as the standard cyber threat taxonomy for **Risk Assessment (ID.RA)**: threat identification under CSF is then expressed as *(cluster(s) + typical path(s))* rather than as outcome labels, and control planning references the matrix cells, which keeps the risk-assessment activity aligned with the cause-side discipline of §7.

The matrix is therefore not an illustration but the **baseline concept for the system-risk layer**: the layer of the bow-tie at which cluster steps are prevented, detected, and contained before a compromise matures into data and business risk events. Its floor is fixed — **at minimum 60 distinct control objectives** (organization-specific refinements may subdivide cells, but never merge them below the 10 × 6 grid) — and that fixed floor enables two strategic integrations. Upward, into metrics: because every cell is a named objective, the indicator system of §10 attaches directly to it — technical KCIs measure whether a cell's objective is achieved in state and coverage, procedural KCIs/KPIs measure how well it performs, and both report against risk-appetite-derived targets per cell rather than against outcome labels. Sideways, into secure development: the umbrella column, read down all ten rows, is where **security architecture** is defined — the enterprise's shared, deliberate capabilities (enterprise IAM, secure SDLC, SIEM/SOC analytics, resilience management) rather than an accumulation of asset-level fixes. Because architecture is the Programmer's responsibility (§15) — the role that designs the system-wide security frame, sets the secure-coding standards, and thereby oversees the Coder's implementation-side work — the umbrella column is the channel that connects governance's control matrix to the development organization: what the enterprise defines as umbrella security architecture becomes the Programmer's design constraints, and through the Programmer it reaches the code.

**The CSF Core on the threat axis.** The 106 subcategories of the CSF 2.0 Core are mapped in `mappings/nist-csf-2.0/`. 55 of them act on named clusters, 28 are the same for every cause, 16 only make other controls possible (log sources, for example, or the ability to respond), 5 belong to the data layer, and 2 have no attacker as a cause. The CSF text itself does not name a cause. The same outcome therefore means different things in different rows. "Incidents are contained" (RS.MI-01) is the revocation of a session for `#4`, the filtering of traffic for `#6`, and the removal of a message from all mailboxes for `#9`. The mapping gives a separate objective for each row. It is a starting point for an own profile and not a NIST product.

*Further reading:* [NIST CSF 2.0 × TLCTC, with the objectives per cluster](https://www.tlctc.net/nist-csf-tlctc.html) (tlctc.net/nist-csf-tlctc.html).

### 8.4 CIS Controls v8.1

The CIS Critical Security Controls [33] are a list of 153 concrete measures, called Safeguards, in 18 groups and three implementation levels. They answer the question *what do I do first?* very well. They do not say which cause a Safeguard acts on, so an organization can fulfil many of them and still not know which cluster is thinly covered.

The mapping in `mappings/cis-controls-v8.1/` places each Safeguard of version 8.1.2 on one of two layers:

| Layer | Safeguards | What happens to them |
|---|---|---|
| System layer: act on a cluster step | 135 | 103 act on named clusters, 12 are the same for every cluster, 19 only make other controls possible, 1 has no attacker as a cause |
| Data layer: act after the compromise | 18 | go into a separate matrix with one row per data event (`C`, `Ii`, `If`, `Av`, `Ac`) |

![Bar chart: placements of CIS Safeguards per cluster, split into prevention and detection or response; #1 has 38, #4 has 36, #6 has 6](images/tlctc-app-cis-coverage.svg)

*Figure 9 — CIS Safeguards per cluster, 201 placements in total. A Safeguard that acts on several clusters is counted in each of them. The number says how much guidance there is, not how well the guidance works.*

Three things become visible that the list alone does not show:

- **The weight is on `#1` to `#4`.** These four clusters hold 132 of the 201 placements. Configuration and accounts are the strength of the CIS Controls.
- **`#6` is covered by accident.** No Safeguard is written for flooding. The six placements are side effects of measures with another purpose.
- **Three data events have no protection beforehand.** The PROTECT Safeguards of the data layer act on `C`, and one of them also on `Ii`. For data that is gone (`Av`) or locked (`Ac`), backups help afterwards. For a misattributed state (`If`), there is neither protection nor recovery.

*How to use it.* Start with the CIS Safeguards that are already in place. Put them into the matrix of §8.1 and look at the empty cells. An empty cell is not automatically a gap: it can be a decision. But then somebody should have made it.

*Caveat.* The placements were made with AI support and are guidance. The mapping contains no text of the CIS Controls, only their numbers and own short descriptions. A log source is not counted as a control: a log tells nobody anything until a rule reads it.

*Further reading:* [A Log Is Not a Control](https://www.tlctc.net/tlctc-a-log-is-not-a-control.html) (tlctc.net/tlctc-a-log-is-not-a-control.html).

### 8.5 ISO/IEC 27001, 27002 and 27005

ISO/IEC 27001 [18] asks for a management system and for a risk assessment. ISO/IEC 27005 [29] describes how such an assessment is done, and ISO/IEC 27002 [28] describes the controls. The family is strong in process and in consequences. One step is left to the user: 27005 asks to identify threats, but there is no closed list of the causes that make a threat a *cyber* threat. TLCTC fills this one step and changes none of the clauses.

![The five steps of the ISO/IEC 27005 process, context, identify, analyze, evaluate and treat, and what TLCTC adds to each](images/tlctc-app-iso-process.svg)

*Figure 10 — TLCTC in the ISO/IEC 27005 process. The process stays as it is. Each step gets an answer to a question that the standard leaves open.*

**Sorting an existing threat list.** Many risk registers still use the "typical threats" from the annex of the 2018 edition of 27005. Three questions (actor? intent? entitlement? §2, Step 0) and the ten clusters sort them. Each entry finds one place, or turns out to be several entries under one name:

| Entry in the list | Where it belongs |
|---|---|
| Fire, water damage, equipment failure | Failure or external event: operational risk, no cluster. A fire set on purpose is `#8`. |
| Error in use | Error in Use: operational risk, no cluster |
| Abuse of rights | Inside the granted rights: Abuse of Rights, operational risk, no cluster. Outside of them: an attack, typically `#1`. |
| Saturation of the information system | `#6` if an attacker causes it; otherwise a failure |
| Eavesdropping | `#5` on the communication path; `#8` if a physical property is used |
| Theft of equipment | `#8` |
| Tampering with software | Several causes: `#10` (subverted update), `#7` (foreign code runs), `#1` (changed through designed functions). Split the entry. |
| Forging of rights | `#4` when a forged or stolen credential is presented; `#2` or `#3` when a flaw in the code grants the rights |
| Corruption of data, disclosure | Not causes: `[DRE: I]` and `[DRE: C]` on the step that produced them |

**The Statement of Applicability.** ISO/IEC 27001 asks for a comparison of the chosen controls with its Annex A. ISO/IEC 27002 already gives every control a set of attributes, among them the cybersecurity concepts Identify, Protect, Detect, Respond and Recover. These are columns of the matrix in §8.1. Add the cluster as an attribute of your own, and the Statement of Applicability shows which cause each control addresses, and which cause has no control.

**Where 27001 looks at the consequence.** Clause 6.1.2 describes risk by the loss of confidentiality, integrity and availability. In the consequence chain this is the Data Risk Event. The event before it, the compromise, is not named. It is worth adding, because that is where the causes meet the consequences and where the time for detection begins.

*Caveat.* There is no mapping of the single Annex A controls to clusters in the repository. This section describes a method, not a finished crosswalk.

*Further reading:* [ISO/IEC 27001, 27005 and TLCTC](https://www.tlctc.net/blog-iso27001-iso27005.html) (tlctc.net/blog-iso27001-iso27005.html); [ISO 27100 Defines a Cyber Threat. What Do We Count?](https://www.tlctc.net/tlctc-iso-27100-what-do-we-count.html) (tlctc.net/tlctc-iso-27100-what-do-we-count.html).

## 9. Local and Umbrella Controls

The per-cluster control objectives of §8 are realized at two different scopes, and the distinction matters for whether a control can actually act on a given attack step. **Local controls** protect or detect a threat on a specific asset or system (or a small set of them): host-based EDR on one server, input validation in a single application, a hardened configuration on one device. **Umbrella controls** operate across a wider scope — network-zone segmentation, enterprise IAM, centralized SOC monitoring, an organization-wide secure-development program. Both populate the same cluster × function cells; what differs is reach. In the worked matrix of §8.1, the "Local Controls" column lists asset-level measures (fuzz testing of one service's code, local event logging on one server), while the "Umbrella Controls" column lists shared capabilities (threat-intelligence and CVE subscriptions, the enterprise WAF, the SIEM) that serve many systems — and several clusters — at once.

The governance-critical property is that **umbrella controls are always scope-limited**, and frequently cannot reach an exposed patient-zero system — or become a target themselves. An internet-facing service under `#2` may sit outside the protective scope of an internal WAF or the corporate EDR fleet; a phishing target under `#9` may be reached on a personal device the enterprise umbrella does not cover. For initial-access clusters, therefore, an organization must verify whether the exposed surface lies inside or outside the umbrella's scope before claiming coverage. This is exactly why TLCTC's domain-boundary operator (`||…||`) and responsibility spheres (`@X`), defined in the core, carry governance weight: an umbrella control may simply not apply across a boundary that an attack path crosses.

![A path of four steps: #2 and #7 on an exposed server outside the umbrella, #4 and #1 inside it; each step has a local control](images/tlctc-app-local-umbrella.svg)

*Figure 11 — Local and umbrella controls along one path. The attack starts where the umbrella does not reach. There, only the local controls can stop it.*

Defense-in-depth across clusters follows directly. Because an attack path is a sequence of distinct cluster steps, a control that is strong against one cluster can be entirely bypassed by an earlier or adjacent step in a different cluster. The canonical case: `#9 Social Engineering` can circumvent the `#4 Identity Theft` controls. Phishing-resistant MFA (a `#4` protective control) raises the cost of credential misuse, but a social-engineering step that induces a help-desk reset reaches loss of control without ever defeating the `#4` control on its own terms — the path moved through `#9` first. The governance consequence is that controls must be assessed per cluster *and* per path: an organization with excellent `#4` coverage but weak `#9` awareness controls has a defense-in-depth gap that a single-cluster control review would miss. After initial access, attacks frequently move laterally and only then enter umbrella scope, so a realistic control posture pairs local controls on exposed surfaces with umbrella controls positioned to catch the later, in-scope steps of the same path.

## 10. Indicators: KRI, KCI, KPI

The cluster × function matrix of §8 becomes measurable through a small hierarchy of strategic indicators, each attached to a different layer of the bow-tie and each anchored, ultimately, to the organization's risk appetite. Three indicator types and one derived measure cover the lifecycle.

**KRI — Key Risk Indicators** sit at the risk-event layer (the consequence side and the realized cluster steps that reach it). A KRI counts *events and incidents* per cluster: how often risk events occur for a given cause, with and without real impact. They are bounded *directly* by risk appetite — their thresholds are the tolerance line. Crucially, KRIs must count **near-misses**, not just incidents: a near-miss is an incident without real impact — the risk event occurred, in most cases with a triggered DRE, but no BRE other than a reporting duty followed. A phishing lure that causes a user to disclose credentials, reported before the attacker ever presents them, is a realized `#9.1 + [DRE: C]` with **no** `#4` step — per R-CRED, `#4` exists only at the moment a credential is used to authenticate, so the harvested-but-unused credential is an *averted* `→ #4`. The near-miss the KRI counts is the `#9` event that happened, not the step that did not. In the same way, a payment that a deceived person ordered and the bank stopped is a completed `#9.2` step and a near-miss. Examples by cluster: successful exploitations of internet-facing services (`#2`), accounts taken over by credential use (`#4`), malware executions (`#7`), each split into near-misses (no real impact) and incidents with impact. An attempt stopped by a control is not a near-miss: it records no SRE and is no event, so it is control-side evidence and belongs to the KCIs (core §3.4).

**`#9` needs three figures.** `#9.1` counts towards the cyber KRI. `#9.2` gets its own figure for fraud and extortion, usually with a different owner, and plain `#9` gets a third; neither counts towards the cyber KRI. Where a plain `#9` enables a step of another cluster, it counts as `#9.1` (core §4, #9). Records without a bridge therefore stay usable: a `#9 → #4` from an earlier version is a `#9.1`.

![The three figures for #9: #9.1 counts to cyber, #9.2 to fraud and extortion, and #9 without a bridge gets its own figure](images/tlctc-app-two-bridges.svg)

*Figure 12 — The two bridges of `#9` and where they count. A `#9` without a bridge is counted on its own until somebody clarifies it, unless a step of another cluster follows: then it is a `#9.1`.*

**KCI — Key Control Indicators** measure the effectiveness of the controls: whether they achieve the control objective of their matrix cell, relative to a target *derived* from risk appetite (core Figure 5). KCIs come in two forms. **Technical KCIs** measure state and coverage — "what *is* the posture?" — against a threshold target, and they include what the preventive controls stopped (blocked exploitation attempts, blocked credential-stuffing volume, blocked executions): percent of privileged accounts with hardware MFA (`#4`), percent of endpoints with application allowlisting (`#7`), percent of internet-facing services with no critical CVEs (`#2`). **Procedural KCIs** measure process performance — "how fast/well do we execute?" — against an SLA/SLO target: mean time to patch critical CVEs (`#2`/`#3`), mean time to revoke compromised tokens (`#4`), mean time to isolate an infected endpoint (`#7`).

**KPI — Key Performance Indicators** are, in this scheme, the procedural KCIs viewed as process-performance measures; the paper treats KPI as the performance facet of KCI rather than a separate fourth indicator type. The distinction that matters strategically is the three-way one — risk exposure (KRI), control state (technical KCI), control performance (procedural KCI/KPI) — all reporting upward against risk-appetite-derived targets.

### 10.1 Velocity context: the same MTTD can be effective or ineffective

A performance indicator measured in isolation is uninterpretable, because control performance is only *sufficient* or *insufficient* relative to attacker speed. Consider an identical four-hour mean time to detect (MTTD) against two attacks:

- **APT campaign**, `#4 →[Δt=14d] #1`: detection occurs roughly 84× faster than the attacker completes the transition (a 4-hour MTTD against a 336-hour transition). The control is highly effective — there is ample buffer.
- **Automated ransomware**, `#4 →[Δt=10m] #1`: detection occurs ~24× *slower* than the transition. The same four-hour MTTD now misses the target: on average, detection comes long after the transition.

![Detection after four hours, shown against an attack whose next step comes after 14 days and one whose next step comes after 10 minutes](images/tlctc-app-same-mttd.svg)

*Figure 13 — The same detection time against two attacks. Four hours are excellent against the slow campaign and useless against the automated attack.*

The MTTD did not change; the verdict did. The missing variable is the attack velocity Δt of the transition being defended (core §7.2) — a duration defined along a causal connection, not between any two labels (LEM §6, note N1).

### 10.2 DCS as a Key Control Indicator

The core (§7.2) defines the **Detection Coverage Score** as the time relationship between the defender's action and the attacker's velocity at an edge, in two forms read at the 90th percentile:

```
DCS_d = TTD_P90 / Δt      (detection)
DCS_c = TTC_P90 / Δt      (containment)
```

The core establishes DCS as a velocity relationship; here it is operationalized as a *control-effectiveness KCI* — the full control-indicator treatment deferred from the core. As a KCI, DCS sits between the control-objectives layer and the risk-event layer: it contextualizes raw time-to-detect and time-to-contain (procedural KCIs) by the threat reality (Δt), turning "how fast do we detect and contain?" into "do we act fast *enough* to matter?" Interpretation, for either form:

- **DCS < 1.0** — at the 90th percentile, detection (DCS_d) or containment (DCS_c) completes before the attacker's fast tail completes the transition; the defender is ahead and the control meets its target. This is a distributional statement: the slowest tenth of incidents can still lose the race.
- **DCS = 1.0** — detection (DCS_d) or containment (DCS_c) matches attack speed; marginal, with no buffer.
- **DCS > 1.0** — the timing target is missed at that edge. This too is a statement about the tail: the score compares a slow defender with a fast attacker and does not say who usually comes first (core §7.2).

Detection alone does not stop a transition: `DCS_d < 1` with `DCS_c > 1` means that the detection target is met and the containment target is missed, so the containment form decides whether the control is expected to prevent the next step. DCS is defined for Δt > 0; a transition recorded as instantaneous is prevention-only (§10.3).

The two scenarios above are DCS ≈ 0.012 (APT, target met with a wide margin) versus DCS ≈ 24 (ransomware, target missed) for the identical MTTD — the mean-based special case (`MTTD / Δt`, core §7.2) and the quantitative form of the velocity verdict. Read at P90 and on containment the ransomware verdict only worsens: containment follows detection and takes longer still.

### 10.3 Velocity-adjusted DCS targets

Because DCS is appetite-bounded, an organization sets a DCS target per velocity class, and the target then *derives* the required P90 detection and containment times that the procedural KCIs must meet. The velocity classes are those of core §7.2.

| Velocity class | Typical Δt | DCS target | Required TTD_P90 / TTC_P90 | Investment focus |
|---|---|---|---|---|
| Strategic (VC-1) | 7 days | ≤ 0.5 | < 3.5 days | Threat-hunting cycles |
| Tactical (VC-2) | 4 hours | ≤ 0.8 | < 3.2 hours | SOC SLA, alert tuning |
| Operational (VC-3) | 10 min | ≤ 0.8 | < 8 min | Automation, playbooks |
| Real-Time (VC-4) | 30 sec | set per automated control | automatic only | Prevention, automatic isolation |

The realtime row carries the most important governance message: below roughly one minute of Δt, detection and response by people is structurally too slow regardless of MTTD investment. What works there is architectural prevention (rate limits, design that denies the step) and automatic isolation. A transition recorded as instantaneous leaves prevention only. For all other classes the table reads top-down: risk appetite fixes the DCS target, the DCS target and the cluster's typical Δt fix the required P90 detection and containment times, and those become the procedural KCIs' SLOs.

### 10.4 Indicator hierarchy and axiom compliance

The indicators nest under risk appetite: appetite sets KRI thresholds (max incidents/near-misses), KCI targets (coverage, TTD and TTC), and DCS targets (per velocity class); operational raw metrics and calculated indicators feed these strategic aggregates from below. Two guardrails preserve framework integrity. First, control failure is never a threat (Axiom V): an indicator must read "lack of MFA reduces control effectiveness against `#4`," not "lack of MFA is a risk," and "a high DCS means the controls miss the timing target for fast-velocity attacks," not "slow detection is a vulnerability." Second, indicators are excluded from threat statistics in the same way the framework keeps causes and outcomes apart — KRIs count realized events per cluster, but they never re-classify a cluster by its control state. This keeps the indicator system measuring the matrix without disturbing the taxonomy it measures against.

## 11. Risk Appetite and Business Impact

Risk appetite is the governance input that closes the loop between the consequence chain and the indicator system. It performs two jobs: it sets the thresholds against which indicators are judged, and it designates the terminal Business Impact in the consequence chain. Both follow from the cause–event–consequence model of the core (core §3.4), and neither introduces a new event type.

**Setting indicator thresholds.** Every target in §10 is *derived* from risk appetite rather than chosen in isolation. Appetite states how much risk exposure the organization will accept, and that statement propagates downward: it fixes the KRI thresholds (the maximum tolerable rate of incidents and near-misses per cluster), the KCI targets (required coverage and process performance), and the DCS targets per velocity class. The DCS target is the sharpest example of appetite expressed as a control objective — declaring "DCS ≤ 0.8 for fast-velocity attacks" is a risk-appetite decision that then derives the required P90 detection and containment times, which become measurable SLOs. Without an appetite statement the indicators have no calibrated meaning; with one, each KRI/KCI/DCS reading is a direct test of whether the organization is operating inside or outside its accepted exposure.

**Designating Business Impact.** On the consequence side, the chain runs `SRE → DRE → BRE*` (core §3.4), and Business Risk Events may cascade — a leaked database gives rise to a notification obligation (a normative edge, with no Δt of its own; LEM §6), then media coverage, then customer churn, then a regulatory fine. Risk appetite determines at which BRE the chain reaches its terminal **Business Impact (BI)**: the consequence threshold beyond which further causal decomposition stops being operationally useful. BI is therefore a **role a BRE can hold, not a separate event type** — what one organization treats as its BI (say, the notification obligation) may be a mid-chain BRE for another whose appetite tolerates more downstream consequence before declaring the terminal point. The framework supplies the chain structure; appetite supplies the cut.

![The consequence chain SRE → DRE → BRE*, drawn for the all-causal case with a causal Δt on each transition and the risk-appetite boundary designating the terminal BRE as Business Impact](images/tlctc-consequence-chain.svg)

*Figure 14 — The consequence chain with the risk-appetite boundary. Each causal transition carries a Δt that bounds the window for detection and response, a BRE reached by a normative edge carries none, all six NIST CSF functions apply at each node, and the organization's risk appetite designates the terminal BRE as its Business Impact.*

These two jobs are the same governance lever viewed from both sides of the bow-tie. On the cause side, appetite-derived DCS and KRI thresholds govern how hard the organization works to keep an attack path from reaching the SRE and progressing along it. On the consequence side, the BI designation fixes how far down the BRE chain the organization is willing to let an event run before it counts as a material loss. Tying the governance targets of §10 back to the consequence chain in this way keeps risk reporting coherent: a breached KRI threshold and a realized terminal BI are two expressions of the same appetite boundary, one measured as exposure and one observed as impact.

*Further reading:* [Propagated Controls: managing controls over event chains](https://www.tlctc.net/tlctc-propagated-controls.html) (tlctc.net/tlctc-propagated-controls.html).

# Part C — TLCTC Across Domains

Parts A and B operationalized the taxonomy for two audiences — analysts who classify and the governance functions that act on those classifications. Part C turns outward to a third: the architects, tool owners, compliance leads, and developers who must connect TLCTC to a method, a regulation, a tool, or a pipeline they already run. Each section takes one such domain and shows the same move — supply the cause layer the domain lacks, and let the ten clusters and the attack-path notation carry across the boundary. As in Parts A and B, nothing here is new taxonomy: every section consolidates published material and cites the core paper or a canonical artifact.

## 12. Harmonizing Threat-Modeling Methods & Standards

TLCTC is routinely mistaken for a competitor to the established threat-modeling methods. It is not. Each of those methods is strong on one axis and silent on another, and the axis they most often leave implicit is *cause*: STRIDE names one cause, spoofing, and otherwise what gets damaged or gained, the Cyber Kill Chain and PASTA describe a process, FAIR quantifies frequency and loss without supplying the discrete threat categories the math needs, and the Diamond Model relates actor, capability, infrastructure, and victim without giving the capability vertex any internal causal structure. TLCTC occupies exactly that empty slot — a mutually exclusive cause taxonomy — and leaves each method's own strength untouched. The result is harmonization, not replacement: a STRIDE finding, a Kill-Chain phase, or a FAIR threat-event category each gains a cluster, and the cluster makes findings from different methods comparable.

| Method / standard | What it is (primary axis) | The gap | What TLCTC supplies |
|---|---|---|---|
| STRIDE | Six letters, each behind a security property (Spoofing…Elevation) | Only Spoofing is close to a cause; the other letters name damage, a missing control or a gain | One cause cluster per step; a single letter spans several clusters |
| Cyber Kill Chain | Linear process phases | Process ≠ taxonomy; no per-step cause | Clusters per phase plus attack-path notation |
| Diamond Model | Relational intrusion vertices | The capability vertex lacks internal causal structure | Cause structure for "capability" |
| FAIR | Quantitative risk (LEF × LM) | Needs discrete threat-event categories to populate frequency | Clusters as the threat-event categories that feed LEF |
| MITRE D3FEND | Defensive countermeasure graph | Threat-axis gap | The cluster as the threat axis countermeasures map to |
| VERIS | Incident-description vocabulary | Cause is implicit in the action grid | A cause cluster per recorded action |

### 12.1 STRIDE

STRIDE [10] gets developers to talk about attacks before the code exists. It works on a drawing of the system, and six letters are easy to remember. The letters answer *what breaks?* The ten clusters answer *why does it work?*

| Letter | Property behind it | What it is in TLCTC |
|---|---|---|
| Spoofing | Authentication | Close to a cause: using the identity of somebody else is `#4` |
| Tampering | Integrity | Damage to data, `[DRE: I]` |
| Repudiation | Non-repudiation | A missing control: nobody can prove who did it |
| Information disclosure | Confidentiality | Damage to data, `[DRE: C]` |
| Denial of service | Availability | Loss of availability, `[DRE: A]` |
| Elevation of privilege | Authorization | What the attacker can do afterwards |

![The STRIDE letter I for a customer list leads to three causes, #4 followed by #1, #2 and #9.1, each with a control of its own](images/tlctc-app-stride-causes.svg)

*Figure 15 — One letter, three causes. A second factor does nothing against the phone call, and the patch does nothing against the stolen password.*

*Worked illustration — one STRIDE letter, three clusters.* "Tampering" classifies differently by cause: tampering through a server-side implementation flaw is **#2** (`#2 + [DRE: I]`); tampering with data in transit from an on-path position is **#5** (`#5 + [DRE: I]`); tampering with a stolen credential is two steps — the presentation **#4** and the write through a designed function **#1** (`#4 → #1 + [DRE: I]`), because R-CRED separates presenting a credential from using what it unlocks. The STRIDE property is stable; the cause — and therefore the control that prevents it — is not. Mapping the property to a cluster is what tells the defender *which* control to reach for.

*How to combine them.* Keep the letters and add one column, "Cause", to the threat model. For every letter, write one line per way in and give it a cluster. Then look for clusters without a line: did anybody think of the phone call, the update of a supplier, or the person at the door of the server room?

*Further reading:* [STRIDE names what breaks](https://www.tlctc.net/tlctc-stride.html) (tlctc.net/tlctc-stride.html).

### 12.2 Cyber Kill Chain

The Cyber Kill Chain [22] answers *where in the attack are we?* That helps a team that is in the middle of an incident. It does not say what was exploited in a phase, and one phase can hide several causes:

| Phase | What can be behind it | Cluster |
|---|---|---|
| Delivery | A message with an attachment, a prepared USB stick, a subverted update | `#9.1`, `#8`, `#10` |
| Exploitation | A flaw in the server, a flaw in the browser, a function used against its purpose, a person who allows a macro | `#2`, `#3`, `#1`, `#9.1 → #7` |
| Installation | Foreign code runs, or a designed function is used to stay | `#7`, `#1` |

*How to combine them.* Keep the phase for the situation report and add the cluster for the decision about controls. The phases before the first contact with the organization, reconnaissance and weaponization, usually have no cluster: they happen outside of its domain (§3).

*Further reading:* [The Kill Chain Fallacy](https://www.tlctc.net/tlctc-KillChainFallacy.html) (tlctc.net/tlctc-KillChainFallacy.html).

### 12.3 Diamond Model

The Diamond Model [23] describes one event with four corners: adversary, capability, infrastructure and victim. It is good at connecting events, from a known server to the attacker and from there to other victims. Its authors say that it is not a taxonomy. The usual mistake is to look for the threat in the corner "capability". This corner describes the tool of the attacker. The tool changes, the weakness it needs stays.

*How to combine them.* The cluster sits on the line between capability and victim, where the tool meets the weakness. The event gets one more field, *why did it work?* When every event of an activity thread has its cluster, the thread can be written as an attack path, and the timestamps of the events give the Δt between the steps.

*Further reading:* [The Diamond Model knows who and with what](https://www.tlctc.net/tlctc-diamond-model.html) (tlctc.net/tlctc-diamond-model.html).

### 12.4 FAIR

FAIR [11] calculates risk from how often a loss event occurs and how large the loss is. It needs clearly separated scenarios, but it does not say how to cut them. If one analyst estimates "ransomware" and another estimates "phishing", the numbers overlap and cannot be added.

*How to combine them.* Use one cluster, or one typical path, as the threat side of a scenario. The frequency is then estimated per cause, and the resistance is that of the controls in this row of the matrix (§8.1). The loss is estimated from the business events at the end of the chain. The KRI counts of §10 give the first real numbers for the frequency. An experimental data format for this is described in `documentation/tlctc-fair-integration-proposal.md`; it is a proposal and written for an earlier version.

### 12.5 MITRE D3FEND and VERIS

**D3FEND** [12] describes defensive techniques and how they relate to digital objects and to attack techniques. It is a catalog for the columns PROTECT and DETECT. The cluster tells you which row a countermeasure belongs to.

**VERIS** [24] describes incidents with actors, actions, assets and attributes. The cause is contained in the action, but it is mixed with vectors and results. The crosswalk in `mappings/veris/` gives each value one of several readings: it stands for a cluster, it needs a rule to decide, it describes the context, it is an outcome, or it is no attack at all. The study in `documentation/tlctc-veris-vcdb-study.md` applies it to 10,047 public records.

*Further reading:* [VERIS has no cause axis](https://www.tlctc.net/tlctc-veris.html) (tlctc.net/tlctc-veris.html).

### 12.6 What TLCTC Does Not Replace

*Caveat.* TLCTC fills the threat-taxonomy slot and only that slot. It does not replace FAIR's quantification, the Kill Chain's sequencing, or SABSA's architectural method; it makes them cause-aware. Where a method already carries a partial cause notion (e.g. ATT&CK techniques), the existing reference mapping (§6) is the bridge. The FAIR pairing is developed further in `documentation/tlctc-fair-integration-proposal.md`.

## 13. Regulatory & Compliance Reporting

The cause–event–consequence chain of §4 and §11 is also a reporting backbone. A regulation fixes a *trigger point* somewhere on the chain and attaches an obligation to it. Where it also asks for the cause, it gives no list to choose from: the final report under NIS2 must name "the type of threat or root cause that is likely to have triggered the incident" (Art. 23(4)(d) [6]). GDPR triggers on a personal-data effect (a Data Risk Event touching PII); NIS2 attaches to the System Risk Event — loss of control, irrespective of whether any data moved — once the incident meets the Directive's significance criteria (Art. 23(3) [6]); DORA triggers on ICT operational impact, a Business Risk Event, and cares about how fast it propagated. The condition is always the one the law states, and it usually needs more than the event alone: a significance threshold, the kind of data, the kind of entity. Each trigger is a normative edge: the duty arises when an event meets the norm's condition and carries no Δt of its own (core §3.4; LEM §6); the glossary names such an event a Compliance Risk Event. Because one classified attack path carries the cluster causes, the SRE pivot, the DRE tags, and the BRE chain all at once, the *same* path can satisfy several regimes without being re-described once per regulator. TLCTC supplies the shared vocabulary that maps each regime to its trigger point on a single artifact.

| Regime | Trigger point on the chain | What TLCTC supplies |
|---|---|---|
| GDPR (Art. 33/34) | Personal-data DRE (C/I/A of PII) | Cause cluster + DRE tag naming the breached property |
| NIS2 | "Significant incident" ≈ IT System Compromise (SRE) | The cluster path that establishes the incident and its cause |
| DORA | ICT operational impact ≈ BRE + velocity | The BRE chain plus Δt for the resilience view |
| CRA | Weakness of a product, before any event; an exploited vulnerability or a severe incident, after it | CWE → cluster on the cause side; the cluster path of the exploitation |
| IEC 62443 (a standard, not a law) | OT threat-identification gap in the risk method | Clusters + velocity classes as the threat layer for the TARA |

![A path of #9.1, #4 and #1 with a business event; NIS2 attaches at #4, GDPR at the data event of #1, DORA at the business event](images/tlctc-app-one-incident-several-laws.svg)

*Figure 16 — One incident, several laws. Which law applies depends on the organization. For financial entities, DORA takes the place of the reporting under NIS2. The business event at the end continues the example of the text.*

*Worked illustration — one path, two regulators.* Consider `#9.1 ||[human][@Attacker⇒@SMSProvider→@Org]|| + [DRE: C] → #4 → #1 + [DRE: C]`. NIS2 is about network and information systems. The `#9.1` step is a Human System Compromise, so the NIS2 duty can start at the first **IT System Compromise** at the earliest, here `#4`, once the incident is significant; the cluster path is what the report describes. GDPR depends on personal data, here on the second **`[DRE: C]`**, when such data is exposed; the report can use the same path's DRE tag and breached property. Neither obligation requires a second incident narrative; they read different nodes of one classified path.

### 13.1 NIS2

NIS2 [6] is about network and information systems. An incident has to be reported if it is significant: it caused or can cause severe operational disruption or financial loss, or considerable damage to others (Art. 23(3)). The duty can therefore exist before any data is lost.

*What to write.* The first step that compromised an IT system marks the possible start. The path is the description of the incident, and the clusters answer the question for the "type of threat or root cause". A pure `#9.2` case, in which a person is deceived into a payment, compromises no IT system; the core treats it as fraud.

### 13.2 GDPR

The GDPR [20] is about personal data. A breach is a breach of security that leads to the destruction, loss, change or unauthorized disclosure of such data, or to unauthorized access to it, by accident or on purpose (Art. 4(12)). The cause does not matter for the duty. A letter sent to the wrong person can be a breach as well; it is Error in Use and has no cluster.

*What to write.* The DRE code names what happened to the data: `C` for disclosure, `Ii` for a wrong content, `Av` for a loss, `Ac` for data that is locked. The cluster path explains how it came about, and that is what the measures against a repetition have to address.

### 13.3 DORA

DORA [7] covers the financial sector. It asks for the identification of ICT risks and cyber threats (Art. 8), but names no categories for the threats. Incidents are classified by their effects (Art. 18): the clients concerned, the duration, the regions, the data losses, the critical services and the economic impact. For data losses it lists availability, *authenticity*, integrity and confidentiality. Authenticity is what the code `If` stands for.

*What to write.* The business events carry the classification, Δt shows how quickly the effect came, and the clusters make the threat side of the ICT risk register comparable. The same clusters can be used to plan threat-led penetration tests: which paths against critical functions have been tested, and which have not?

### 13.4 Cyber Resilience Act

The Cyber Resilience Act [8] is about products. It works on both sides of the event. Before it, the manufacturer has to assess the risks of the product and take them into account in design and development (Art. 13). After it, the manufacturer has to report actively exploited vulnerabilities and severe incidents that affect the security of the product (Art. 14).

*What to write.* For the assessment, go through the ten clusters and state for each of them what the product does about it; the CWE mapping (§6.2) connects findings in the code to the clusters. For the report, the cluster says how the vulnerability was used. A flaw in the code is `#2` or `#3`, depending on the role of the component. A function that is too powerful by design is `#1`, and a patch alone will not solve it.

### 13.5 IEC 62443

IEC 62443 [9] is the family of standards for industrial automation. The risk assessment in part 3-2 divides a plant into zones and conduits, and asks for the threats to each of them. It does not say what the possible threats are. Two good assessors can therefore write two different lists for the same controller, and set different security levels.

*What to write.* Use the ten clusters as the threat list for every zone and every conduit. The clusters are the same as in office IT; only the examples differ. A flaw in the firmware of a controller is `#2` if the controller answers requests, and new control logic loaded by the attacker is `#7` when it runs. The boundary operators of the notation show where a path crosses from one zone to the next. The security levels describe the strength of the attacker; they stay useful for how strong a control has to be, but they do not name the cause.

*Further reading:* [IEC 62443 meets TLCTC](https://www.tlctc.net/tlctc-iec62443-v2.html) (tlctc.net/tlctc-iec62443-v2.html).

### 13.6 Limits of This Section

*Deadlines are left out on purpose.* When this version was written, the EU was still negotiating a proposal (the "Digital Omnibus") that would change reporting channels, deadlines and thresholds. Check the law in force.

*Caveat.* TLCTC supplies the threat and trigger vocabulary, not the legal thresholds, notification timelines, or materiality cuts — those remain regime-specific and are set by counsel, not by the taxonomy. A proposed national-reporting profile, **TLCTC+** (v0.12), operationalizes this mapping for national CERTs and NCSCs with a catalogue of Business Risk Events and separate figures for `#9.1` and `#9.2`; it is a proposal, not part of the frozen core, and is cited here as related work (`documentation/tlctc-plus-specification.md`, `documentation/tlctc-plus-ncsc-proposal.md`). The standing control obligations that regulations impose across event chains are treated in `documentation/propagated-controls.md`.

## 14. Detection & Tooling Integration

§6 read two *static* reference mappings (ATT&CK, CWE) to translate a technique or a weakness into a cluster. The same cause-projection works on the *live* artifacts an operations or development team already produces — and turns each pile of findings into a cluster-level coverage picture. A SIEM's detection rules, a scanner's findings, and a SOAR platform's playbooks all gain a cluster, and once they share that axis the organizing principle inverts: one response playbook per *cause*, not one per outcome. The repository ships these projections as concrete artifacts rather than prose.

| Artifact / tool | What it emits | TLCTC projection | Canonical artifact |
|---|---|---|---|
| Sigma | Detection rules | Cluster-level coverage map (two-hop via ATT&CK) | `mappings/sigma/tlctc-sigma.json` |
| SARIF | Static-analysis findings | Per-finding cluster (via CWE → cluster) | `integrations/sarif/cli/` |
| Cortex XSOAR / XSIAM | Response playbooks | One master playbook per cluster, velocity-routed | `integrations/cortex-xsoar/`, `integrations/cortex-xsoar-8/` |
| SonarQube | SAST findings (CWE) | Cluster via the CWE map | `integrations/sonarqube/` |
| Splunk / Cisco | Detections & telemetry | Cluster mapping | `mappings/splunk-cisco/` |
| MISP | Shared events and indicators | Cluster tags and attack-path objects (§14.1) | `integrations/misp/` |

*Worked illustration — a finding becomes a cause.* A SARIF result whose rule carries CWE-89 (SQL injection) — in its taxa or relationships, or failing those in its tags or `ruleId` — projects through the CWE → cluster map to **#2 Exploiting Server**, and lands in the coverage view beside every other finding tagged by cause. A thousand undifferentiated findings become "N findings enabling #2, M enabling #4" — the same reframing the development view applies in §15.

*Caveat.* A two-hop, mechanically derived map (Sigma → ATT&CK → cluster) inherits the limits of the mapping it rides on; these projections are *coverage audits*, not per-incident classifications. When an artifact is context-dependent, the analyst still owns the final call via the §2 procedure — the projection accelerates triage, it does not replace it. Integration details and conformance notes are in `integrations/README.md`.

### 14.1 Sharing Classified Incidents in MISP

MISP [32] is the platform many CERTs and security teams use to exchange threat information. An event there usually describes what was seen: addresses, hashes, malware names. TLCTC adds *why the attack worked*, and in a form that can be counted across events of different senders.

| Piece | What it does | Where it comes from |
|---|---|---|
| Galaxy `tlctc` | The ten clusters as tags, each with its definition, its generic vulnerability and links to the ATT&CK techniques mapped to it | part of the official MISP galaxy library since December 2026 |
| Objects `tlctc-attack-path`, `tlctc-attack-step` | The ordered path: steps, Δt, boundaries, data events, unresolved steps | this repository |
| Converter | Turns a Layer-3 record into a MISP event that uses both | this repository, `integrations/misp/cli/` |

![An attack-path record becomes a MISP event with tags, path objects and indicators, each with its use for the receiver](images/tlctc-app-misp-flow.svg)

*Figure 17 — From a classified incident to a MISP event. The indicators are useful as long as the attacker keeps them. The cause stays useful afterwards.*

**Tagging an event.** For every step that succeeded, ask which generic vulnerability was exploited, and attach that cluster once per event, for example `misp-galaxy:tlctc="Identity Theft - #4"`. Two rules prevent most mistakes: a blocked attempt gets no cluster, and an action somebody was entitled to gets none either. "Ransomware" is not a cluster: the execution is `#7`, the encryption is its effect.

**Tags and objects answer different questions.** Tags say *which causes* occur in an event, and that is enough for searching, filtering and statistics. They do not say in which order. Whoever needs the path, its speed or its data events uses the objects.

**The two bridges of `#9`.** The galaxy has one value for Social Engineering, because `#9` is one cluster. The bridge is recorded on the step: `#9.1` and `#9.2` are TLCTC-09.10 and TLCTC-09.20 in the Layer-3 record, and the notation in the path object shows them. For tags alone, the private taxonomy of this repository has the additional tag `tlctc:bridge` with the values `9.1-cyber` and `9.2-fraud-extortion`. This matters for statistics: an event whose only step is `#9.2` is a fraud or extortion case. It is worth sharing, but it does not belong in the count of cyber incidents. An event with `Social Engineering - #9` as its only cluster and no bridge is counted separately. If other clusters follow from the `#9` step, it counts as `#9.1`.

*Worked illustration — one event, three tags.* A person types their password into a false login page, the attacker signs in and copies the mailbox. The path is `#9.1 + [DRE: C] → #4 → #1 + [DRE: C]`. The event gets the three tags `Social Engineering - #9`, `Identity Theft - #4` and `Abuse of Functions - #1`, next to the usual indicators such as the address of the false page. A receiving team can see at once which of its own controls the case would have tested, also if none of the indicators ever appears in its network.

*Further reading:* [Tag the cause: TLCTC is a MISP galaxy](https://www.tlctc.net/tlctc-misp-galaxy.html) (tlctc.net/tlctc-misp-galaxy.html).

## 15. Secure Development (SSDLC): Programmer vs Coder

Every TLCTC cluster definition in the core paper carries a **Developer's View**, and it splits secure development into two roles with distinct cluster responsibilities. The **Programmer** works on the cause (left) side of the bow-tie — architecture and strategy — and holds primary responsibility for clusters **#1, #4, #5, and #10 at an architectural level**: what functionality exists and how it could be misused, which authentication and communication architectures are chosen, which third-party trust is accepted. The **Coder** works at the centre, the event — implementation and craftsmanship — and holds primary responsibility for **#2 and #3, and the implementation details of #4, #5, and #7**. The division is deliberately not a clean partition: #4 and #5 are co-owned, architected by the programmer and implemented by the coder, which is precisely TLCTC's #1-by-design versus #2/#3-by-implementation logic projected onto roles. In one line: *the programmer prevents the generic vulnerability from being architected into the system; the coder prevents the specific vulnerability from being written into the code.* Making each SSDLC phase emit cluster-tagged deliverables is what turns "secure by design" from a slogan into a discipline.

| SSDLC phase | Owning role | Clusters emphasized | Primary control |
|---|---|---|---|
| Requirements | Programmer | Cluster-coverage matrix (all ten in/out); misuse cases (#1) | Cluster-tagged threat model + attack-path hypotheses |
| Design / Architecture | Programmer | #1, #4, #5, #10 (architectural decisions) | Attack-path design review with named interruptions |
| Implementation | Coder | #2, #3 + implementation details of #4, #5, #7 | Code review, SAST, CWE → cluster, cluster-tagged commits |
| Testing / Verification | Both | All clusters; verify the interruptions hold | SAST / DAST / SCA / fuzzing, each mapped to its cluster(s) |
| Deployment | Both | #1 baseline, #4 secrets, #5 TLS, #6 rate-limits, #10 → #7 signing | Cluster-mapped operational controls |
| Maintenance / Decommission | Both | Cluster-tagged metrics; #4 revoke, #8 wipe, #10 notify | Incident-as-attack-path; de-provisioning |

*Worked illustration — the interruption table.* The design-review artifact is an attack path with a named interruption at every step. Walking `#9 → #4 → #1 → #7` in review: phishing `#9` is interrupted by e-mail filtering and a reporting button — partly, and the review says so; the use of stolen credentials `#4` by phishing-resistant MFA ✔ (it does not stop the deception, it makes the disclosed password useless); abuse of admin APIs `#1` by step-up authentication — **✘ gap**; malware `#7` by an EDR allowlist ✔. A step without a named interruption is not a diagram annotation; it *is* the review's finding.

*Caveat.* Programmer versus coder is a *responsibility lens* drawn from the Developer's View — it assigns ownership and selects the review type; it does not change the cluster, which is still fixed by the generic vulnerability (Axiom VI). The same CWE-787 is #2 or #3 by execution context (R-ROLE), not by who wrote it. TLCTC sits *above* OWASP, CERT, and the secure-coding standards as a stable threat vocabulary; it does not replace them, and it aligns structurally with the NIST SSDF (SP 800-218) practice groups (PO / PV / PS). The role definitions are canonical in `okf/glossary/programmer.md`, `okf/glossary/coder.md`, and `okf/glossary/developers-view.md`; CWE-to-cluster is in `mappings/mitre-cwe/`.

*Further reading:* [SSDLC for developers](https://www.tlctc.net/tlctc-ssdlc.html) (tlctc.net/tlctc-ssdlc.html).

## 16. AI Integration: Agentic Systems and the OKF Agent-Consumable View

AI meets TLCTC from two directions, and the framework's answer to both is the same discipline that runs through the rest of the paper. *AI as a source of threats* introduces, on the evidence of the ten agentic attack paths in the corpus, no new cluster: agent threats decompose into the existing ten, and what is genuinely new is on the consequence side, where autonomous tool access acts as an amplifier of velocity, scope, and the reach of the eventual Business Risk Event. *AI as a consumer of the framework* is the mirror image: the taxonomy is rendered into a form an agent can read, so that the §2 procedure can be executed by a pipeline rather than only by a human.

| Agent threat | Existing cluster | Amplification dimension |
|---|---|---|
| Direct prompt injection | Abuse of the model's designed instruction-following → #1 | Scope |
| Indirect / poisoned-content injection | Designed ingestion of untrusted content → #1; #3 only on a genuine parser/handler flaw (R-ROLE) | Scope |
| Tool / function misuse by the agent | Abuse of a designed tool API → #1 | Autonomy |
| Model, weights, or plugin supply | Trust acceptance of a subverted third-party artifact → #10 | Scope |
| Excessive agency / autonomous action | *Not a cause* — compresses the SRE → BRE window | Velocity |

The right-hand column is the load-bearing point: an autonomous agent does not invent a new generic vulnerability, it shortens the time and widens the blast radius between loss of control and business impact. That is a consequence-side phenomenon (§11), measured with the same velocity and DCS apparatus of §10, not a new entry on the cause side.

The second direction is the **Open Knowledge Format (OKF) view**. The `okf/` bundle renders the frozen taxonomy — clusters, axioms, rules, spheres, contexts, glossary, attack paths, mappings, and controls — as a tree of single-purpose markdown documents with YAML frontmatter, generated from the canonical sources by `scripts/build-okf.js` and conformance-checked by `scripts/validate-okf.js`. Because it is a deterministic *view*, never a hand-maintained fork, a retrieval-augmented agent can ground each step of the §2 procedure in the authoritative definition of the cluster or R-rule it is applying. This closes the loop with §14: the OKF bundle is *how* an LLM-based tool runs the classification procedure that the tooling integrations consume.

*Worked illustration — the loop closes.* An agent handed a forensic note ("a poisoned web page caused our assistant to call an internal billing tool and move funds") retrieves the OKF documents for the relevant clusters and classifies the path as `#1 → #1 + [DRE: If] + [BRE: Payment to the attacker]` — the agent ingesting and acting on the poisoned content through its designed retrieval capability (#1), then invoking the billing tool through its designed API with the access it holds (#1). It is not #4, because the agent acts under its own identity, and not #9, because no person was deceived. The payment order claims an authority the agent's owner never gave (`If`), and the payment is the business event. The classification also flags the autonomy amplification that let the action complete before a human could intervene. It is the answer §2 yields when applied to the canonical view; the example illustrates the workflow and is not an evaluation of model accuracy. (Had the poisoned page instead exploited a genuine parsing flaw in the agent's content handler, the first step would be #3 by R-ROLE; the brand "prompt injection" does not decide the cluster — the generic vulnerability does.)

*Caveat.* "AI security" is not a cluster. Treating it as one would violate the cause/outcome separation the framework is built on: AI shifts velocity, scope, and consequence, not the cause taxonomy. The OKF bundle is a generated view bound to the core paper, which remains the sole normative authority; agent decomposition examples are catalogued in `agentic-ai/` (`agentic-consequence-chains.json`, `agentic-irreversibility-matrix.json`, `agentic-tool-profiles.json`, and the path studies under `agentic-ai/attack-paths/`), and the bundle itself is described in `okf/README.md`.

## 17. Limitations and Scope

This paper *applies* the TLCTC framework; it does not *validate* it. Two corpus studies have applied the crosswalks at scale — 10,047 VCDB records through the VERIS crosswalk (`documentation/tlctc-veris-vcdb-study.md`) and the 41 MITRE Attack Flow corpus flows (`documentation/tlctc-attack-flow-corpus-study.md`) — but they test the coverage of the mappings, not agreement between analysts; inter-rater agreement on classification is still outstanding. The method that types the consequence chain — its event layers, edge kinds and entry points — is Layered Event Modelling [19]; this paper applies its cyber instantiation and does not restate it.

The control placements, the mappings of the NIST CSF and the CIS Controls, and the indicator targets in Part B are guidance, not prescriptions: they show how to position controls and measure effectiveness against each cluster, but concrete control selection, thresholds, and risk-appetite boundaries are organization-specific. The DCS and velocity-adjusted targets assume an organization can measure attack velocity (Δt) and time to detect and to contain (TTD/TTC, read at P90) with reasonable accuracy — instrumentation many organizations still lack.

The ATT&CK→TLCTC and CWE→TLCTC mappings are reference aids for translating operational artifacts to causes; the CWE mapping in particular is AI-generated and experimental. The cross-domain treatments of Part C are likewise illustrative rather than exhaustive: the method, regulatory, and tooling mappings (§12–§14) show how the cause layer attaches to each domain without claiming to be complete crosswalks, the tooling projections inherit the limits of the upstream maps they ride on (§14), and the TLCTC+ reporting profile (§13) is a proposal, not part of the frozen core. Finally, the taxonomy itself — the ten clusters, the axioms, the rules, and the notation — is defined and bounded by the core paper; this paper neither extends nor alters it.

## 18. Glossary (Application Terms)

This glossary defines only the application- and governance-layer terms used in this paper. For taxonomy terms (cluster, generic vulnerability, attack path, SRE/DRE/BRE, FEC, TAE, topology, and so on) see the core paper and the full `tlctc-glossary.md`.

- **Control objective** — the specific risk-mitigation aim a control is intended to achieve for a particular cluster.
- **Preventive control** — a control on the cause side of the bow-tie that reduces the likelihood of a cluster step reaching the central event: PROTECT directly; IDENTIFY indirectly by finding the weakness the barrier must deny, and GOVERN indirectly by deciding ownership, appetite and resources.
- **Near miss** — a risk event that occurred, often with a DRE, but with no BRE other than a reporting duty. An attempt that a preventive control stopped is no risk event at all; it is KCI evidence.
- **Assurance** — the confidence GOVERN needs to decide; it draws mostly on IDENTIFY data (asset, weakness and risk assessments) about whether the cluster-specific controls are in place and effective.
- **Mitigating control** — a control on the consequence side that detects, contains, or enables recovery after the system risk event (DETECT/RESPOND/RECOVER).
- **Local control** — a control protecting a specific system or asset.
- **Umbrella control** — a control protecting a group of systems at once.
- **KRI (Key Risk Indicator)** — a count of risk events per cluster, near misses included, against a threshold derived from risk appetite.
- **KCI (Key Control Indicator)** — a measure of the effectiveness of a control against its control objective.
- **KPI (Key Performance Indicator)** — a measure of the operational performance of a control or process (e.g. MTTD); the performance facet of a KCI.
- **MTTD (Mean Time to Detect)** — the average elapsed time from the occurrence of an attack step to its detection.
- **TTD / TTC (Time to Detect / Time to Contain)** — the distributions of elapsed time from an attack step to its detection and to its containment; DCS reads them at the 90th percentile (core §7.2). MTTD is the mean of TTD.
- **Risk appetite** — the level of cyber-risk exposure an organization chooses to accept; it sets KRI thresholds, DCS targets, and the terminal Business Impact boundary.
- **Developer's View** — the secure-development field of each cluster definition, split into Programmer (architectural) and Coder (implementation) responsibilities.
- **Programmer / Coder distinction** — a responsibility lens from the Developer's View: the programmer owns the architectural level of #1/#4/#5/#10, the coder owns #2/#3 and the implementation details of #4/#5/#7. It assigns review type, not cluster.
- **Consequence amplifier** — a factor (notably agent autonomy) that increases the velocity, scope, or reach of the consequence chain without introducing a new cause cluster.
- **OKF (Open Knowledge Format)** — the generated, agent-consumable markdown view of the taxonomy under `okf/`, built from the canonical sources; a view, never a normative fork.
- **Harmonization (threat-taxonomy slot)** — using TLCTC to supply the cause-taxonomy layer that other methods (STRIDE, Kill Chain, FAIR, Diamond, D3FEND) leave implicit, without replacing their own axis.

## 19. References

1. Kreinz, B. *A Cause-Oriented Cyber Threat Taxonomy: The Top Level Cyber Threat Clusters Framework* (Version 2.9). Zenodo, 2026. https://doi.org/10.5281/zenodo.25838809 — the core paper this document accompanies.
2. National Institute of Standards and Technology. *The NIST Cybersecurity Framework (CSF) 2.0.* NIST Cybersecurity White Paper NIST CSWP 29, 2024. https://doi.org/10.6028/NIST.CSWP.29
3. MITRE Corporation. *MITRE ATT&CK: Adversarial Tactics, Techniques, and Common Knowledge.* https://attack.mitre.org/
4. MITRE Corporation. *Common Weakness Enumeration (CWE).* https://cwe.mitre.org/
5. MITRE Corporation. *Common Vulnerabilities and Exposures (CVE).* https://www.cve.org/
6. European Parliament and Council. *Directive (EU) 2022/2555 (NIS2).* 2022.
7. European Parliament and Council. *Regulation (EU) 2022/2554 (DORA).* 2022.
8. European Parliament and Council. *Regulation (EU) 2024/2847 (Cyber Resilience Act).* 2024.
9. International Electrotechnical Commission. *IEC 62443: Security for industrial automation and control systems.*
10. Shostack, A. *Threat Modeling: Designing for Security* (STRIDE). Wiley, 2014.
11. The Open Group. *Risk Taxonomy (O-RT) / Open FAIR.* https://www.opengroup.org/
12. MITRE Corporation. *D3FEND: A knowledge graph of cybersecurity countermeasures.* https://d3fend.mitre.org/
13. SigmaHQ. *Sigma — Generic Signature Format for SIEM Systems.* https://github.com/SigmaHQ/sigma
14. OASIS. *Static Analysis Results Interchange Format (SARIF) Version 2.1.0.* 2020.
15. National Institute of Standards and Technology. *Secure Software Development Framework (SSDF) Version 1.1.* NIST SP 800-218, 2022. https://doi.org/10.6028/NIST.SP.800-218
16. National Institute of Standards and Technology. *Guide for Conducting Risk Assessments.* NIST SP 800-30 Rev. 1, 2012. https://doi.org/10.6028/NIST.SP.800-30r1
17. National Institute of Standards and Technology. *Risk Management Framework for Information Systems and Organizations.* NIST SP 800-37 Rev. 2, 2018. https://doi.org/10.6028/NIST.SP.800-37r2
18. International Organization for Standardization / International Electrotechnical Commission. *ISO/IEC 27001:2022 — Information security, cybersecurity and privacy protection — Information security management systems — Requirements.* 2022.
19. Kreinz, B. *Layered Event Modelling: Semantic Separation as a Precondition for Explicit Causal Analysis.* Version 1.0. Zenodo, 2026. https://doi.org/10.5281/zenodo.23438101
20. European Parliament and Council. *Regulation (EU) 2016/679 (General Data Protection Regulation).* OJ L 119, 4.5.2016, pp. 1–88. https://eur-lex.europa.eu/eli/reg/2016/679/oj
21. The DFIR Report. *Cat's Got Your Files: Lynx Ransomware.* 17 December 2025. https://thedfirreport.com/2025/12/17/cats-got-your-files-lynx-ransomware/
22. Hutchins, E. M., Cloppert, M. J., and Amin, R. M. *Intelligence-Driven Computer Network Defense Informed by Analysis of Adversary Campaigns and Intrusion Kill Chains.* Leading Issues in Information Warfare & Security Research, Vol. 1, 2011. Lockheed Martin Corporation.
23. Caltagirone, S., Pendergast, A., and Betz, C. *The Diamond Model of Intrusion Analysis.* Center for Cyber Intelligence Analysis and Threat Research (CCIATR), 2013.
24. Verizon. *The VERIS Framework (Vocabulary for Event Recording and Incident Sharing).* https://veriscommunity.net/
25. UcedaVélez, T., and Morana, M. M. *Risk Centric Threat Modeling: Process for Attack Simulation and Threat Analysis* (PASTA). Wiley, 2015.
26. Sherwood, J., Clark, A., and Lynas, D. *Enterprise Security Architecture: A Business-Driven Approach* (SABSA). CRC Press, 2005.
27. National Institute of Standards and Technology. *Managing Information Security Risk: Organization, Mission, and Information System View.* NIST SP 800-39, 2011. https://nvlpubs.nist.gov/nistpubs/legacy/sp/nistspecialpublication800-39.pdf
28. International Organization for Standardization / International Electrotechnical Commission. *ISO/IEC 27002:2022 — Information security, cybersecurity and privacy protection — Information security controls.* 2022.
29. International Organization for Standardization / International Electrotechnical Commission. *ISO/IEC 27005:2022 — Information security, cybersecurity and privacy protection — Guidance on managing information security risks.* 2022.
30. OWASP Foundation. *OWASP Top 10.* https://owasp.org/Top10/
31. Software Engineering Institute, Carnegie Mellon University. *SEI CERT Coding Standards.* https://wiki.sei.cmu.edu/confluence/
32. MISP Project. *MISP — Open Source Threat Intelligence and Sharing Platform*, and the *MISP galaxy* library. https://www.misp-project.org/ and https://github.com/MISP/misp-galaxy
33. Center for Internet Security. *CIS Critical Security Controls, Version 8.1.2.* March 2025. https://www.cisecurity.org/controls
34. MITRE Corporation. *MITRE ATLAS: Adversarial Threat Landscape for Artificial-Intelligence Systems.* Release v2026.09. https://atlas.mitre.org/
35. Cybersecurity and Infrastructure Security Agency. *Known Exploited Vulnerabilities Catalog.* https://www.cisa.gov/known-exploited-vulnerabilities-catalog
