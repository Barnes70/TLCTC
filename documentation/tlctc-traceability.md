# TLCTC Core — Consolidation & Version Traceability

**v2.3.0** introduced NO new normative content. Every element traces to finalized v2.1 source. **v2.3.1** and **v2.3.2** each add one deliberate, axiom-justified normative correction — see the Erratum sections below. **v2.4** adds one clarifying, backward-compatible change to the interaction model — see the Clarification section below. **v2.5** adds two disambiguation rules (R-CHANNEL, R-SUBSTRATE) and, in a pre-publication consistency pass, retightens the #2/#3 definition strings and formalizes the rule registry — see the v2.5 sections below.

| v2.3 element | Source |
|---|---|
| 10 clusters | `tlctc-framework.v2.3.json` (verbatim) / whitepaper §4.1 |
| 10 axioms | `tlctc-framework.v2.3.json` (verbatim) / whitepaper §2 |
| R-EXEC, R-ROLE, R-FLOOD, R-SUPPLY, R-MITM, R-CRED | `tlctc-framework.v2.3.json` (verbatim) |
| R-TRANSIT-3, R-INTRA-7, R-INTRA-9 | `CLAUDE.md` v2.1 boundary extensions / whitepaper §11 |
| R-UNRES-2/3/5/6/7/8/9 | `CLAUDE.md` v2.1 unresolved-step rules / whitepaper §11 |
| Thought experiment | whitepaper §3 |
| Design principles & topology | whitepaper §2 (framing) + §5 (internal/bridge) |
| Cause–Event–Consequence model (SRE→DRE→BRE) | whitepaper §6.1 / §6.3 / §6.3.1 |
| Per-cluster Boundary Tests | whitepaper §4.1 (verbatim) |
| Strategic/Operational two-layer naming (TLCTC-XX.YY) | whitepaper §4.2.1 |
| Attack-path notation (incl. velocity Δt, DCS) | whitepaper §11 / §12 / §10.6 (condensed) |
| Concise glossary | `tlctc-glossary.md` (subset) |
| References | adjacent frameworks named in spec / Scholar plan WP3 |

Version axes: `tlctc_version` 2.0/2.1 → 2.3; `schema_version` unchanged (2.0.0); tooling semver unchanged.

Deferred (NOT in this spec): application doc, integration doc, old version-string/tag cleanup, Scholar/DOI pipeline.

Core artifacts: `json-schemas/layer-1/tlctc-framework.v2.3.json`, `documentation/tlctc-v2.3-core.md`.

## Erratum — v2.3.1 (2026-07-01)

A single normative correction to the **#4 Identity Theft** cluster. Cluster identity, IDs (`#4` / `TLCTC-04.00`), definition, attacker's view, topology, and all boundary tests are **unchanged**. Two fields were retightened, and one non-normative clarifier was added.

| Field | Before | After |
|---|---|---|
| Generic vulnerability | "Weak identity management processes and/or inadequate credential protection mechanisms throughout the identity lifecycle." | "Insufficient binding, at the point of authentication, between a presented credential and the authentic holder of the identity it claims." |
| Developer's view | "…secure credential lifecycle management: storage, transmission, session handling…" | "…verify at authentication time that the presenter is the credential's authentic holder: enforce MFA, bind and validate sessions, detect credential replay/reuse and anomalous authentication, and apply least privilege…" |
| Scope paragraph | — (added) | "Credential storage and transmission are prevention controls that reduce acquisition; failures there classify to the enabling cluster (#2/#5/#7/#8), not to #4." |

**Justification (axiom-level, per the immutability rule).** The prior generic-vulnerability field claimed scope over the *whole* credential lifecycle — including storage and transmission — while the cluster's own boundary tests and **R-CRED** already assign credential acquisition/exposure/protection failures to the enabling cluster (#2/#5/#7/#8). It therefore contradicted **Axiom VI** (one generic vulnerability → one cluster), **Axiom VII** (classification anchored in the initial cause, not downstream effects), and **Axiom X** (acquisition vs. application are distinct steps). The retightened wording names the flaw #4 actually exploits — the authentication-time identity-artifact binding gap — bringing the field into conformance with the axioms and matching the structural pattern of the other nine clusters (whose generic-vulnerability line is scope-defining and 1:1 with their boundary tests). This also removes a downstream control-ownership error: storage/transmission controls belong to the enabling clusters, not #4.

**Harmonization.** The v2.3.1 wording is applied consistently across `tlctc-framework.v2.3.json`, `tlctc-v2.3-core.md`, `tlctc-glossary.md` (prose + quick-reference), `glossary/tlctc-glossary.json`, `tlctc-v2.0-whitepaper.md`, `README.md`, the `tlctc-classify` skill, and the HTML tools. The generated `okf/` bundle is rebuilt from these sources. The frozen `tlctc-framework.v2.3.json` dictionary is left as the historical v2.0 record.

## Erratum — v2.3.2 (2026-07-26)

A single normative correction to the **#5 Man in the Middle** cluster. Cluster identity, IDs (`#5` / `TLCTC-05.00`), definition, attacker's view, topology, and all boundary tests are **unchanged**. One field was retightened.

| Field | Before | After |
|---|---|---|
| Generic vulnerability | "The lack of sufficient control, integrity protection, or confidentiality over the communication channel/path." | "The lack of sufficient control over the communication path." |

**Justification (axiom-level, per the immutability rule).** The prior generic-vulnerability field named *confidentiality* and *integrity* — the very CIA properties that the framework classifies on the **consequence** side as Data Risk Events. Importing that vocabulary into a cause-side field contradicted **Axiom III** (threats are causes, not outcomes): loss of confidentiality or integrity is what *follows* a successful #5 step, not the weakness the step exploits. The phrase "integrity protection" additionally named a **control** (end-to-end protection, certificate/path validation) rather than a vulnerability, contradicting **Axiom V** (control failure is not a threat) — absent encryption is a missing control that raises likelihood, not the generic vulnerability itself. The retightened wording names the single condition #5 actually requires and exploits: insufficient control over the communication path. This also restores the 1:1 relationship between the field and **R-MITM**, which already frames the cluster in terms of *position on the path* ("gaining the position maps to another cluster; #5 begins once the position is controlled") with no reference to CIA properties.

**Consequence-side note (non-normative).** Confidentiality and integrity outcomes of a #5 step continue to be recorded where they belong — as DRE annotations (`+ [DRE: C]`, `+ [DRE: I]`) on the attack path — not in the cluster's cause-side definition.

**Harmonization.** The v2.3.2 wording is applied consistently across `tlctc-framework.v2.3.json`, `tlctc-v2.3-core.md`, `tlctc-glossary.md`, `glossary/tlctc-glossary.json`, `README.md`, the `tlctc-classify` skill, and the HTML tools (`threat-modeling.html`, `control-matrix.html`, `cbp-app.html`). The generated `okf/` bundle is rebuilt from these sources. The frozen `tlctc-framework.v2.0.json` dictionary and the v2.0 whitepaper are left as the historical v2.0 record.

## Clarification — v2.4 (2026-07-28)

A single clarifying, backward-compatible change to the **interaction model**, touching **Axiom II** and **R-ROLE**. Unlike v2.3.1 and v2.3.2, this is not an erratum: no field was wrong, and no classification changes. Cluster identity, IDs, definitions, attacker's views, generic vulnerabilities, topology, and all boundary tests are **unchanged**; the axiom set is unchanged in count and numbering, and no rule was added or removed. **Classifications valid under v2.3.2 remain valid under v2.4.**

| Element | Before (v2.3.2) | After (v2.4) |
|---|---|---|
| Axiom II statement | "All networked systems can be abstracted as client-server interaction." | "All system interactions, networked or intra-system, can be abstracted as client-server interaction." |
| R-ROLE statement | "Classify by the role of the component containing the flaw relative to the attacker: server-role flaw = #2, client-role flaw = #3." | *(unchanged first sentence)* + "Roles are established by call direction at any interface, including intra-system privilege interfaces (syscall, hypercall, IPC, driver IOCTL); a network is not a precondition." |

**Justification.** The prior Axiom II wording was read by some implementers as making a *network* a precondition of the client–server abstraction, which would place intra-system privilege interfaces — syscall, hypercall, IPC, driver IOCTL — outside the interaction model and leave their exploitation unclassifiable under #2/#3. That reading was never intended: a syscall establishes exactly the same caller–called relation as a remote protocol exchange, and **Axiom I** (the framework is generic and does not differentiate by system type) already forbids treating a transport as a scope boundary. Restating Axiom II without "networked" removes the ambiguity at its source; extending R-ROLE makes the operational consequence explicit, so that a kernel handling a crafted syscall from a lower-privileged process resolves to **server-role (#2)**, and a higher-privileged component consuming data returned from a lower-privileged one resolves to **client-role (#3)**.

**Relationship to R-INTRA-7 (important).** The clarification does **not** make intra-system boundaries a classification input. Per **R-INTRA-7**, the boundary *crossing* remains an observability annotation; the cluster follows from the role at the interface, exactly as it does across a network. The `|[privilege][@user→@root]|` operator records depth of compromise, not category.

**Not promoted to core.** Vertical stack analysis (whitepaper §13.5) remains applied guidance. It introduces no generic vulnerability, axiom, or disambiguation rule, and is fully derivable from Axiom II + R-ROLE + R-INTRA-7 over the intra-system `privilege` boundary context.

**Artifacts.** New dictionary `json-schemas/layer-1/tlctc-framework.v2.4.json` (differs from `tlctc-framework.v2.3.json` in metadata, the Axiom II statement, and the R-ROLE statement, plus explanatory `notes` on those two entries). The v2.3 dictionary is **retained unchanged** as the frozen record for classifications made under 2.3.x.

**Harmonization.** The v2.4 wording is applied consistently across `tlctc-framework.v2.4.json`, `tlctc-v2.3-core.md`, `tlctc-v2.0-whitepaper.md` (Axiom II, R-ROLE Clarification 4, two intra-system rows in the R-ROLE examples table), `tlctc-glossary.md`, `glossary/tlctc-glossary.json`, `README.md`, and the `tlctc-classify` skill. The generated `okf/` bundle is rebuilt from these sources.

## Normative Change — v2.5: R-CHANNEL and R-SUBSTRATE (2026-08-07)

**Normative, and NOT classification-preserving.** Unlike the v2.4 clarification, v2.5 alters decisions that were defensible under v2.4. Two disambiguation rules are added, bringing the rule count from 16 to 18.

| Rule | Statement (abbreviated) |
|---|---|
| **R-CHANNEL** | Where the defective logic is itself a communication-path control — peer authenticity (certificate validation, chain of trust, hostname matching, expiry or revocation checking), channel encryption, or algorithm negotiation — the generic vulnerability is the lack of sufficient control over the communication path and the weakness is `#5`, not `#2`/`#3` under R-ROLE. |
| **R-SUBSTRATE** | Classify as `#8` only where a physical-layer property of the substrate — charge, voltage, electromagnetic emission, temperature, emission-borne timing, wear, material state — is itself the exploited generic vulnerability. Where the physical layer is only the readout channel for a defect in implemented logic, classify by that defect (`#2`/`#3` per R-ROLE). Attacker proximity or possession is not the test. |

**Justification.** Both rules resolve the same structural ambiguity that **R-FLOOD** already resolved for `#6`: a weakness describable either as a specific generic vulnerability or as a generic code defect. In each case the specific reading wins and R-ROLE is the residual test. Two defects motivated the addition:

1. **The `#5` case.** Certificate-validation weaknesses were being classified `#2`/`#3` because they read as "the code failed to validate," leaving CWE-295 and its children at `#3` while CWE-940/757/300/311/319 — the same generic vulnerability — sat at `#5`. The `#5` Developer's View already names "proper certificate/path validation," so the taxonomy was internally inconsistent.
2. **The `#8` case.** `#8` was being assigned on the presence of *hardware*, which is a location rather than a cause. The obvious correction — gating on whether the attacker needs physical access — fails in the other direction, because Rowhammer requires no physical access yet unambiguously abuses a physical property. The discriminator is whether the attack is against the *implemented logic* or the *physical representation* that logic runs on.

**Relationship to existing rules.** R-CHANNEL classifies the weakness; **R-MITM** sequences the attack path (position acquisition versus action) and is unaffected. R-SUBSTRATE is the *admission* test for `#8`; the legacy **R-PHYSICAL** is the *sequencing* rule, and R-PHYSICAL gains a clarification stating this, since its "unauthorized physical interaction" wording could be misread as requiring attacker presence.

**Artifacts.** New dictionary `json-schemas/layer-1/tlctc-framework.v2.5.json`. The v2.4 dictionary is **retained unchanged** as the frozen record for classifications made under 2.4, as v2.3 was before it.

**Classification impact.** The CWE mapping was re-adjudicated: the certificate/peer-authenticity family (CWE-295/296/297/298/299/370/593/599) moved to `#5`; CWE-923/941/614 moved to `#5` as the remainder of R-CHANNEL's scope; and the `#8` bucket was re-audited in full, from 81 entries to 16, with the remainder resolving to `#2` (52), `#2 | #3` (4), `#2 | #8` (7) and `#1` (2). Every decision is recorded per entry in `mappings/mitre-cwe/tlctc-cwe.json` under `metadata.audit_history`.

**Harmonization.** Applied across `tlctc-framework.v2.5.json`, `tlctc-v2.3-core.md` (§6.1 and the `#5`/`#8` boundary tests), `tlctc-v2.0-whitepaper.md` (full rule sections, Step-3 decision table, rule summary table, R-PHYSICAL Clarification 4), `tlctc-v2.3-application.md` (Step-3 reminders), `tlctc-glossary.md`, `mappings/mitre-cwe/decision-tree.md` (Q2 and Q7 guards), the `tlctc-classify` skill, and `tools/cwe-explorer.html`. The generated `okf/` bundle is rebuilt from these sources.

## Editorial Alignment — Canonical-String Harmonization (2026-07-02)

**No normative change.** A repository-wide consistency pass eliminating wording drift between the canonical framework dictionary (`tlctc-framework.v2.3.json`) and every document that restates cluster fields. The v2.3 core paper (§4) already declared that each cluster's **Definition**, **Attacker's View**, and **Generic Vulnerability** are reproduced verbatim from the JSON dictionary; this pass enforces that declaration everywhere else, so that human readers and AI classifiers see one — and only one — string per canonical field.

**Changes:**

1. **Whitepaper §4.1** — Definition/Generic Vulnerability/Attacker's View per cluster replaced with the verbatim JSON strings. The previous long-form operational definitions are preserved under a new **Scope** field (structure is now 7 fields; a normative canonical-source note added to §4.1 states that the three JSON-owned fields are governed by the dictionary and Scope/Developer's View/Boundary Tests are governed by the whitepaper). The §4.2.8 Step-2 generic-vulnerability summary table (rows 4, 5, 9) was aligned to canonical vocabulary. The §14.3.2 example content package — previously a mixed v2.0/v2.3.1 snapshot — is now a verbatim v2.3 excerpt.
2. **`tlctc-classify` skill** — rebaselined from "v2.1" to v2.3 (v2.3.1 erratum applied); cluster sections restructured to canonical Definition + Scope, with Generic Vulnerability and Attacker's View verbatim from the dictionary; canonical-source note added to the preamble.
3. **`README.md`** — generic-vulnerability table aligned to canonical strings; the long-form section retitled from "Canonical Definitions" to "Cluster Scope (operational)" with a pointer to the dictionary.
4. **`tlctc-glossary.md`** — `#8` sub-cluster labels renamed from "Direct/Indirect Physical Access" to the canonical **#8.1 mechanical (contact) / #8.2 signal (no contact)** vector names (entry + RFID Skimming, TEMPEST, Van Eck Phreaking cross-references); `#8` generic-vulnerability sentence aligned.
5. **`tools/threat-modeling.html`** — embedded cluster-definition object aligned to canonical strings.
6. **Agentic-AI attack paths (E–I)** — step notes citing the pre-v2.3 #7 generic-vulnerability wording updated to the canonical string.

**Rationale.** A classification skill inherits whatever ambiguity exists in its references. Divergent restatements of the same canonical field are precisely the edge cases where an LLM classifier diverges run-to-run; this pass freezes a single wording per field across the repository. Long-form operational text was preserved (relabeled as Scope), so no analytical content was lost.

## v2.5 Consistency Pass (2026-08-08)

A repository-wide pass establishing **v2.5 as the single consistent basis**, resolving the version and rule-registry drift accumulated across v2.3–v2.5. Triggered by an external specification review; one normative retightening, everything else is governance/consistency.

**Normative change (documented in the dictionary notes):**

- **#2/#3 substrate-neutral retightening.** `definition` and `attackers_view` for `#2`/`#3` changed from "source code implementation" wording to "implementation flaws within a component acting in a server/client role". This makes the substrate-neutrality already established by R-ROLE and R-SUBSTRATE explicit in the definitions themselves (software, firmware, microcode, and hardware logic all qualify; the role of the flawed component classifies, never the location of the flaw). It also ratifies, at the definition level, the CWE mapping's completed 2026-08-07 R-SUBSTRATE re-audit (full #8 bucket 81 → 16; the entries once parked on the hardware-substrate question were decided there on the property test) — no mapping changes result, and no open question remains on this family. `generic_vulnerability` fields were already substrate-neutral and are unchanged; cluster identity, IDs, and topology unchanged.

**Version governance:**

- Canonical declaration added to the core paper: framework specification = **v2.5**; normative authority = exactly one artifact, `json-schemas/layer-1/tlctc-framework.v2.5.json`; companions declare what they implement.
- Files renamed to match their content: `tlctc-v2.3-core.md` → `tlctc-v2.5-core.md` (it already declared Version 2.5), `tlctc-v2.3-application.md` → `tlctc-v2.5-application.md` (ported 2.3 → 2.5, now carries an explicit **Implements: v2.5** line), PDFs renamed accordingly, this traceability file renamed version-neutral.
- Glossary rebased to **v2.5** (was self-declaring 2.0/2.1 while containing v2.4-marked entries) with an explicit Implements line; `glossary/tlctc-glossary.json` sources updated to v2.5, version 0.2.0.
- Whitepaper currency note updated to v2.5; its §4.1 JSON-owned strings and §14.3.2 dictionary excerpt (which claimed v2.5 but reproduced the v2.4 snapshot) re-synced verbatim.

**Rule-registry formalization:**

- Core paper §6 corrected from "six core rules" to **eight** (R-EXEC, R-ROLE, R-FLOOD, R-SUPPLY, R-MITM, R-CHANNEL, R-SUBSTRATE, R-CRED) and now states the complete 18-rule registry plus the retired-alias policy: a rule ID is never reused with a different proposition.
- **Deprecated aliases enumerated:** R-ABUSE, R-HUMAN, R-PHYSICAL (v2.0 whitepaper) — substance carried by cluster definitions/boundary tests; marked as deprecated aliases in the glossary.
- **Draft-series withdrawal:** the v2.1 draft numberings R-TRANSIT-1/2/4–8, R-INTRA-1–6/8, and R-UNRES-1/4 are withdrawn. The glossary's quick reference now mirrors the canonical 18-rule registry and carries a deprecated-IDs table.
- **Numbering erratum recorded:** draft R-INTRA-7 ("distinct vulnerabilities") ≠ canonical R-INTRA-7 ("no cluster change"); draft R-UNRES-4 (conf=low threshold) ≠ canonical R-UNRES-9. The glossary previously restated the draft meanings under the canonical IDs — a silent semantic change of normative IDs, now corrected and documented in the glossary's R-INTRA entry so it cannot recur.

**Claim hardening (per external review):**

- "Non-overlapping / mutually exclusive **by construction**" reworded throughout the core: completeness is stated as a **falsifiable hypothesis** (no counterexample yet under the stated axioms and rules, with an explicit challenge protocol), and mutual exclusivity as a property **produced by** the definitions, boundary tests, and precedence rules — raw observable properties may overlap; the rules force uniqueness. §3.2 and §8 rewritten accordingly.
- Glossary attack-velocity overclaim ("single most accurate predictor … only metric that truthfully measures control effectiveness") deleted; replaced with the defensible statement that Δt bounds the detection-and-response window.
- DCS entry hardened: DCS measures **detection timing adequacy**, not coverage; a scope note now states that detection probability and rule coverage must be assessed separately.

**Classification fix:**

- Application paper §KRI example corrected: harvested-but-never-used phishing credentials are `#9 + [DRE: C]` with **no** `#4` step (per R-CRED, `#4` exists only at credential presentation); the averted `#4` is the near-miss the KRI counts. The previous text asserted a realized `#9 → #4`, contradicting R-CRED.

**Harmonization.** Applied across `tlctc-framework.v2.5.json`, `tlctc-v2.5-core.md`, `tlctc-v2.5-application.md`, `tlctc-glossary.md`, `glossary/tlctc-glossary.json`, `tlctc-v2.0-whitepaper.md`, `README.md`, `CLAUDE.md`, the `tlctc-classify` skill, `tools/threat-modeling.html`, `tools/radar-tlctc-app.html`, `agentic-ai/attack-paths/path-F-runtime-exploit.json`, and `mappings/mitre-cwe/tlctc-cwe.json` (audit-history ruling entry). The generated `okf/` bundle is rebuilt from these sources.

## v2.5 — R-CRED Self-Issued-Identity Clarification (2026-08-14)

A single normative clarification to **R-CRED** (self-issued identity), applied to the **in-progress v2.5 editing version** — v2.5 remains open in the repository until declared finished, at which point one Zenodo v2.5 deposit is minted; this is v2.5 content, not a post-release erratum. `tlctc_version` stays **2.5** and `schema_version` is unchanged at 2.0.0 — no schema-shape change. No cluster identity, ID, definition, attacker's view, generic vulnerability, or topology changed; the axiom set and rule count (**18**) are unchanged.

| Element | Before | After |
|---|---|---|
| R-CRED statement | "Credential application (use of the credential to authenticate) is ALWAYS classified as #4 Identity Theft, regardless of the acquisition method. These are separate attack steps." | *(unchanged first clause)* + "PROVIDED the identity claimed is not the presenter's own. A credential issued to the presenter by the target system through a designed enrolment function makes the presenter its authentic holder; such use MUST NOT be classified as #4, and where the enrolment function granted the identity or its permissions outside their intended population or scope, the enrolment step maps to #1." |
| Core §4 boundary tests | — | #1 gains an enrolment-scope test (out-of-scope enrolment → #1; authentication as self is not #4); #4 gains a self-issued test (system-issued credential → not #4; enrolment-as-existing-identity → #1 → #4). |
| Canonical declaration | "…supplies the derivation, boundary tests, and notation…" | States explicitly that per-cluster boundary tests are **normative and homed in the core paper (§4)** by design; the dictionary deliberately carries no boundary-test field. |

**Justification.** The #4 generic vulnerability is the binding gap "between a presented credential and **the authentic holder of the identity it claims**." When the target system itself issued the credential to the presenter through a designed enrolment function, that binding is intact — the presenter *is* the authentic holder — so authentication as self exploits no #4 generic vulnerability; the exploited weakness is the scope of the enrolment function and of the permissions attached to the resulting principal, which is **#1 Abuse of Functions**. The clarification promotes into the rule registry a scope the #4 field already implied, closing a gap in which an attacker holding a self-enrolled principal was read as #4 by analogy to "unauthorized account use." The higher-abstraction test is whether the system is *deceived about who is authenticating*; attacker effort is never the criterion (a replayed session cookie is #4; elaborate fraudulent self-registration is #1).

**Not fully classification-preserving.** Unlike the v2.4 clarification, this change can alter a decision: records that classified *use* of a self-enrolled account as #4 SHOULD be re-checked against the proviso. Fictitious/pseudonymous self-registration is #1; enrolment completed as an existing identity is #1 → #4. It joins the v2.5 delta (with R-CHANNEL, R-SUBSTRATE, and the #2/#3 retightening) that makes v2.5 non-classification-preserving relative to v2.4.

**Companion (non-normative).** The TI Sharing Profile gains an optional step-level `extensions.ti.identity_relation` field (`impersonated` | `self-issued` | `unknown`) with a validator consistency check: `#4` + `self-issued` is a mechanical contradiction. No base Layer 3 schema change (reserved `extensions` namespace).

**Harmonization.** Applied across `tlctc-framework.v2.5.json` (R-CRED statement + notes, metadata notes), `tlctc-v2.5-core.md` (declaration, §6 R-CRED, §4 #1/#4 boundary tests), `tlctc-glossary.md` (R-CRED entry, quick-reference table, Credential Application entry), `glossary/tlctc-glossary.json` (R-CRED entry), the `tlctc-classify` skill (R-CRED boundary tests, rule section, Kerberos LOTL worked example), and `tlctc-ti-sharing-profile.md` (§3.1 field + consistency check). The generated `okf/` bundle, HTML docs, and PDFs are rebuilt from these sources.

## Erratum — v2.5.1 (2026-09-10)

A post-deposit erratum to v2.5 (first v2.5 Zenodo deposit: 2026-09-06, version DOI 10.5281/zenodo.22549796). Two normative corrections and three consistency repairs. The framework specification remains **v2.5**; `tlctc_version` in the dictionary is unchanged, as in the 2.3.x errata. **Classification-preserving:** no step classified under v2.5 changes cluster.

| Field | Before | After |
|---|---|---|
| `#8` definition | "Unauthorized physical interaction with or interference to hardware, **facilities**, media, interfaces, or signals—via direct contact or exploitation of physical phenomena/emanations." | "Unauthorized physical interaction with or interference to hardware, media, interfaces, or signals—via direct contact or exploitation of physical phenomena/emanations." |
| `system_risk_event` | two co-equal types at one altitude: `compromise` and `failure` | one defined type, `compromise`; `failure` retained verbatim as the standing example in a new `other_system_altitude_events` block (schema `types` cardinality 2 → 1) |
| `system_risk_event.definition` | silent on cardinality per step | states that every cluster step records an SRE; a path of *n* cluster steps records *n*, each admitting a DRE, a chained SRE, or both |

**Justification (axiom-level, per the immutability rule).** *#8:* the cluster's subject is hardware and OT reached physically; a facility is the envelope through which hardware is reached, not the thing whose behaviour leaves its owner's control. Naming it in the definition invited reading building intrusion with no hardware interaction as a cyber threat step. Attacker's view, generic vulnerability ("physical accessibility of infrastructure"), ID, topology and boundary tests are unchanged. *SRE:* the 2026-09-05 widening named System Failure as a second type of the SRE. The framework's figures draw System Compromise alone, and the ten clusters converge on Compromise and on nothing else, so the text had elevated Failure above what the model shows and presented the clusters' pivot as one of two peers. Re-centering restores the figure/text agreement the widening was meant to achieve. *Per-step rule:* the thought experiment derives each cluster as a distinct generic vulnerability by which control departs from the owner; identifying a cluster therefore asserts that departure, so each classified step is a compromise and records its own SRE. Core §3.4 had already implied this by naming a data-reading SQL injection as a compromise with a simultaneous consequence; it is now explicit in the dictionary. Corollary made explicit in §3.4: a compromise is judged by the behaviour the system was made to perform, never by what the attacker obtained — the latter is the DRE, and letting it settle a cause-side question would breach Axiom III.

**Consistency repairs (non-normative).** (1) Core §6 wording "eighteen rules" corrected to nineteen; the registry was already 19 and the consistency validator checks numerals, not words. (2) Glossary: 80 reference lines cited bare section numbers that exist only in the v2.0 handbook while the glossary declares v2.5; all are now labelled *Handbook §n*, 74 additionally carry a mapped *Core paper §n*, and the preamble states the two labels. (3) Five attack-path records that named a single "SRE for @sphere" were reframed to "decisive compromise", with every step recording its own SRE; the AP-4 asymmetry note no longer describes read-only exploits as disclosing data "without conferring control".

**Harmonization.** Applied across `tlctc-framework.v2.5.json` (#8 definition, `system_risk_event`, partition failure row, metadata notes), `tlctc-framework.schema.json`, `tlctc-v2.5-core.md` (§3.4, §3.5, §4 #8, §6, §9), `tlctc-v2.5-application.md` (§4, §8 pivot wording), `tlctc-glossary.md`, `scripts/build-okf.js`, the OKF bundle, the MISP taxonomy, and the five attack-path records. PDFs rebuilt for this erratum; the core PDF deposited as Zenodo version 2.5.1 of the same record, published 2026-09-10, version DOI 10.5281/zenodo.22697432.

## Normative Change — v2.6: Answers to an External Review (2026-09-23)

v2.6 answers an external review of v2.5 with change items C1–C19. The full table is the core paper's Appendix A; the dictionary records the same items under `changes_from_v2_5`. **NOT classification-preserving.**

| Area | Change |
|---|---|
| #10 Supply Chain Attack | Definition names subversion of the trusted third party; subversion test (a flaw in a legitimately supplied component is classified where it is exploited — Log4Shell is `#2`); falsifier: remove the attacker's subversion of the third party, not the third party itself; planting an attacker-authored artifact in a trusted channel counts as subversion (owner ruling, 2026-09-23); federation is `#4` unless the identity provider was subverted (`#10 → #4`) |
| Rule registry | R-FLOOD, R-CHANNEL and R-SUBSTRATE folded into R-SPECIFIC (capacity, channel, substrate clauses; propositions unchanged; the IDs are retired aliases); 19 → 17 rules |
| Scope and events | Entitlement envelope = scope, purpose = conduct norm (claims-handler pair replaces Adoboli); R-SCOPE step 4 routes to the cluster rules; System Compromise defined by behaviour leaving owner control; successes only — attempts are indicators, not steps |
| Boundaries | Data-vs-code boundary for FEC in the canon (`fec`); prompt injection is `#1`, `#1 → #7` on attacker-controlled execution |
| Other | DCS_d / DCS_c on P90 distributions; VERIS and CAPEC positioning; boundary tests canonical in the core and mirrored into the handbook under a build check; rule statements verbatim from the dictionary |

**Re-qualification.** All 73 Layer-3 records were re-checked against v2.6 and declare 2.6: two blocked attempts left their paths (cozy-bear-oauth-ngo-2025, openai-hf-artifactory-2026) and one path was re-sequenced `#10 → #4` (mandiant-saas-cascade-2025). The CWE mapping was re-audited, the ATT&CK mapping spot-checked, the KEV and Sigma snapshots regenerated, the Mandiant M-Trends mapping aligned with the canonical ATT&CK mapping, and the integrations (MISP, VERIS, ATLAS, Attack Flow, SARIF, SonarQube) migrated.

**Artifacts.** `tlctc-framework.v2.6.json` (new; `tlctc-framework.v2.5.json` retained unchanged), `tlctc-v2.6-core.md`, `tlctc-v2.6-application.md`, glossary v2.6.

**Deposit.** Released as tag `v2.6.0`; both PDFs deposited as new versions of their Zenodo records, published 2026-09-24: core version DOI 10.5281/zenodo.22943490 (concept 10.5281/zenodo.20633176), application version DOI 10.5281/zenodo.22943516 (concept 10.5281/zenodo.22697636).

## Normative Change — v2.7: the Consequence Chain and Layered Event Modelling (2026-10-17)

v2.7 aligns the consequence side of the Cyber Bow-Tie with the Layered Event Modelling method (LEM v1.0, released alongside), with change items C1–C3, and answers an external review of the release candidate with C4–C5. The full table is the core paper's Appendix A; the dictionary records the same items under `changes_from_v2_6`. **Classification-preserving.**

| Item | Change |
|---|---|
| C1 | Δt is the causal interval of a transition and bounds the detection-and-response window; it is not itself the window. The System Compromise clause claims only the window for compromise detection, bounded by the causal Δt |
| C2 | A Business Risk Event is reached by a causal edge (with Δt) or a normative edge (without); a statutory deadline bounds a separate response process whose clock starts at awareness |
| C3 | New dictionary section `consequence_chain`: BRE definition, the two edge kinds, and the entry points into the chain, including a BRE entered directly by a normative edge (compliance risk, no cluster) |
| C4 | The DRE stopping rule is restated around the record's present standing — checked against its referent, declared scope, claimed origin or entitled agents — never the story of how it came to be so; the closure at two splits is stated as a decision. Codes and classifications unchanged |
| C5 | The Detection Coverage Score is a distributional target, not a per-incident guarantee, and is defined for Δt > 0; an instantaneous transition is prevention-only |

**Re-qualification.** None needed: no cluster, axiom, rule, DRE code or topology changed (dictionary diff v2.6 → v2.7: `metadata`, `system_risk_event.types[0].definition`, `data_risk_events.stopping_rule`, the new `consequence_chain`, `changes_from_v2_6`). Layer-3 records, mappings and integrations keep declaring 2.6 and referencing `tlctc-framework.v2.6.json`, which is retained unchanged; a `tlctc_version` states what a record was checked against. Exception, 2026-10-31: the `tlctc-classify` agent skill (plugin 2.7.0, all editions) was ported to v2.7, because it teaches the framework rather than recording a check against it; it carries C1–C5 and tells an analyst that Layer-3 records still declare 2.6.

**Artifacts.** `tlctc-framework.v2.7.json` (new; `tlctc-framework.v2.6.json` retained unchanged), `tlctc-v2.7-core.md`, `tlctc-v2.7-application.md`, glossary v2.7, `tlctc-layered-event-modelling.md` (LEM v1.0; canon quotes guarded by `npm run validate`). The v2.6 in-place corrections of 2026-09-25 (core Figure 6, application §10.4) are carried into the v2.7 deposits.

**Deposit.** Released as tag `v2.7.0`. The core PDF is deposited as a new version of its Zenodo record, version DOI 10.5281/zenodo.23437984 (concept 10.5281/zenodo.20633176); the application PDF as a new version of its record, version DOI 10.5281/zenodo.23438220 (concept 10.5281/zenodo.22697636); Layered Event Modelling v1.0 as a new record, DOI 10.5281/zenodo.23438101, whose reference to TLCTC cites the core v2.7 version DOI.

## Normative Change — v2.8: Certificate Validation as Identity Binding; Replication Groups (2026-12-08)

**Scope.** One reclassification, one widening of the consequence chain, one addition to the notation, and the companion documents and repository brought to the new version. The change items are recorded as C1–C6 in the dictionary's `changes_from_v2_7` section and in Appendix A of the v2.8 core paper.

| Item | Change |
|---|---|
| C1 | Peer authenticity — certificate validation, chain of trust, hostname matching, expiry or revocation checking — leaves the channel clause of R-SPECIFIC and is classified as identity binding under `#4`: a check missing or weak by design is `#4` at the presentation; a designed check broken in code is `#2`/`#3` per R-ROLE, with the presentation a separate `#4` (R-CRED). On a path that cannot be controlled the check is part of the compensating control for `#5`, and the interception that follows a failed check is a separate `#5` step (R-MITM). This revises the v2.5 R-CHANNEL decision recorded above for the certificate family; channel encryption and algorithm negotiation stay `#5` |
| C2 | A normative edge may start at any event that meets a norm's condition — a System Risk Event, a Data Risk Event or a preceding BRE (NIS2 at the SRE, GDPR at the DRE). The causal spine stays SRE → DRE → BRE; Compliance Risk Event and Legal Risk Event are named in the glossary only |
| C3 | Replication groups: `(subpath)×N`, `×~N`, `×?`, `×*`; rules R-REPL-1…8 (the registry grows to 25 rules); Layer 3 gains the `replication_group` sequence item; a group counts once in statistics |
| C4 | Editorial corrections to the core paper, the ABNF and the handbook (worked examples conform to the grammar, VERIS 1.4.2, derivation steps 5 and 9, canonical #5 wording, references to MITRE ATLAS and Layered Event Modelling) |
| C5 | The application paper follows v2.8 and absorbs the parked v2.7.1 revision |
| C6 | Records, mappings and integrations declare v2.8 |

**Re-qualification.** Needed for C1 only. The CWE mapping moves CWE-295, 296, 297, 298, 299, 370, 593 and 599 from `#5` to `#4 | #2 → #4 | #3 → #4` (Allowed-with-Review; verdict counts 714/67/174/57); the CISA KEV overlay follows (four CWE-295 records, primary `#4`). The 75 Layer-3 records were re-checked: none depended on certificate validation being `#5`, so no record changes cluster, and all now declare 2.8 against `tlctc-framework.v2.8.json`. No ATT&CK technique changes cluster; the decision trees' channel guards were rewritten. The classifier skill (plugin 2.8.0) teaches C1–C3.

**Artifacts.** `tlctc-framework.v2.8.json` (new; `tlctc-framework.v2.7.json` retained unchanged), `tlctc-v2.8-core.md`, `tlctc-v2.8-application.md`, glossary v2.8, `grammar/tlctc-attack-path.abnf` (version 2.8), the Layer-3 schema with `replication_group`, the example record `wannacry-2017.json`. The v2.7 papers and their PDFs stay as deposited.

**Deposit.** Released as tag `v2.8.0`. The core PDF is deposited as a new version of its Zenodo record, version DOI 10.5281/zenodo.24987472 (concept 10.5281/zenodo.20633176); the application PDF as a new version of its record, version DOI 10.5281/zenodo.24987486 (concept 10.5281/zenodo.22697636). Both cite Layered Event Modelling v1.0 (10.5281/zenodo.23438101).

## Normative Change — v2.9: Two Bridges of #9; Two Types of System Compromise (2026-12-31)

**Scope.** One division of a cluster into two sub-clusters, one distinction in the central event, one data event for a consent obtained by deception, one reclassified pattern, and a shorter scope rule. The change items are recorded as C1–C6 in the dictionary's `changes_from_v2_8` section and in Appendix A of the v2.9 core paper.

| Item | Change |
|---|---|
| C1 | `#9` has two bridges: `#9.1` (`TLCTC-09.10`) into cyber and `#9.2` (`TLCTC-09.20`) into fraud or extortion, told apart by what the deceived or coerced person's own action opens to the attacker. `#9.2` is not counted as a cyber threat. A plain `#9` that enables no other step is counted separately |
| C2 | System Compromise has two types: IT System Compromise (`#1` to `#8`, `#10`) and Human System Compromise (`#9`). The type follows from the cluster |
| C3 | An order or consent obtained by deception or coercion carries `[DRE: If]`. The BRE tag and the short form `#X.Y` join the core notation; R-UNRES-5 covers BRE tags |
| C4 | OAuth consent phishing is `#9.1 + [DRE: If] → #1`, without `#4`: the app acts under its own identity |
| C5 | The boundary to operational risk moves from core §3.5 to a new Section 9; glossary and references become Sections 10 and 11. R-SCOPE is shorter and says that it comes first; exploiting a flaw within an authorised security test is no attack; for `#9` the questions are asked about the attacker |
| C6 | Corrections of wording: `#8.1` force and `#8.2` energy, the reading of a DCS above 1, R-TRANSIT-3, race conditions in a client, the condition of R-CRED in Axiom X and in the boundary tests of `#1` and `#4`, the start of a statutory deadline |

**Correction of an earlier line.** The v2.7 table above says that the clock of a statutory deadline starts at awareness. The law sets when it starts, often at awareness; under DORA it is the classification of the incident.

**Re-qualification.** Of the Layer-3 records, `ubiquiti-bec-2015.json` becomes `#9.2 + [DRE: If]` and counts as fraud, and the first step of `chaos-muddywater-falseflag-2026.json` becomes `#9.1 + [DRE: C]`. `agent-btz-usb-2008.json` keeps its path; its note now places `#8` at the moment the drive is plugged in. All other records with `#9` have a step of another cluster after it and therefore count as `#9.1`, or show no bridge. In the ATT&CK mapping, T1528 gains the path `#9 → #1` for consent phishing. All records, mappings and integrations declare 2.9.

**Artifacts.** `tlctc-framework.v2.9.json` (new; `tlctc-framework.v2.8.json` retained unchanged), `tlctc-v2.9-core.md`, `tlctc-v2.9-application.md` (with a new section on MISP), glossary v2.9, `grammar/tlctc-attack-path.abnf` (version 2.9), TLCTC+ v0.12, version 5 of the private MISP taxonomy (predicate `bridge`). The MISP galaxy is unchanged, because the ten cluster texts are. The v2.8 papers and their PDFs stay as deposited.

**Deposit.** Released as tag `v2.9.0`. The core PDF is deposited as a new version of its Zenodo record, version DOI 10.5281/zenodo.25838809 (concept 10.5281/zenodo.20633176); the application PDF as a new version of its record, version DOI 10.5281/zenodo.25838812 (concept 10.5281/zenodo.22697636).
