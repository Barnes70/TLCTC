# TLCTC Tools

Standalone, self-contained HTML applications that implement the TLCTC framework. No build system, no backend — open any file directly in a browser.

## Available Tools

| Tool | File | Description |
|------|------|-------------|
| **Threat Modeling** | [`threat-modeling.html`](threat-modeling.html) | Design threat models by placing components on a canvas, define interfaces, auto-assign threat clusters, generate threat registers and attack chain analysis |
| **Attack Path Architect** | [`attack-path-architect.html`](attack-path-architect.html) | Document cyber incidents as TLCTC attack paths with velocity analysis, MITRE/CVE references, DRE outcomes, and compliant JSON export for CTI exchange |
| **Path Atlas** | [`path-atlas.html`](path-atlas.html) | Corpus statistics over TLCTC attack paths: 10×10 cluster transition matrix, attack velocity per transition (VC-1…VC-4, min/median/max Δt), entry and exit clusters, and Data Risk Events by cluster — every number drills down to the steps behind it. Default dataset: the `attack-paths/` records; import your own Layer-3 files or a folder (kept in memory only). Counts per transition or per incident; exports CSV and `path-atlas-stats.json` |
| **Classification Trainer** | [`classification-trainer.html`](classification-trainer.html) | Classify real attack-path steps into the ten clusters. **Practice**: scenarios drawn evenly across clusters, instant feedback with the record's original analysis, the canonical definition and generic vulnerability, and the rules it cites. **Study**: every rater enters the same study code and gets the same fixed, cluster-stratified scenario set without feedback, then downloads a rating sheet. **Results**: pools rating sheets — Fleiss' κ overall and per cluster, each rater's match and Cohen's κ against the record key, a key × answer confusion matrix, and the scenarios with split answers |
| **Actor Profile Designer** | [`actor-profile-designer.html`](actor-profile-designer.html) | Build threat actor capability profiles scored across all 10 TLCTC clusters, link observed incidents, compare actors side-by-side, and export for CTI sharing. Includes 59 expert-scored profiles (Google/Mandiant, CrowdStrike) and 514 heuristic-scored profiles from ETDA ThaiCERT Threat Group Cards |
| **Threat Radar** | [`radar-tlctc-app.html`](radar-tlctc-app.html) | Direct-manipulation threat radar for CISO reporting: radius encodes the threat value (thresholds sit on the ring lines), drag a bubble radially to assess, click it to edit in place, hover for details. Sector chips with visibility toggles and spotlight, one-click label declutter, trend tracking (old vs current values), report/tolerance flags, undo/redo, report title block, presentation mode, and PNG / SVG / clipboard export with optional legend |
| **Control Matrix** | [`control-matrix.html`](control-matrix.html) | NIST CSF 2.0 × TLCTC control matrix for mapping controls across all 10 clusters and 6 CSF functions, with maturity scoring, three-layer control effectiveness model (CDE_max, CDE_fitness, COE → ECR), cell-level aggregation (essential floor + complementary ceiling raise), DCS integration for DETECT cells, residual ceiling gap tracking, multi-environment support, shared controls library, and reporting |
| **Control Work Planner** | [`control-work-planner.html`](control-work-planner.html) | For project managers: plan and track the work that raises control maturity, per cell of the 10 × 6 cluster × CSF matrix. A work item covers one or more cells: **Local** work (pin) serves one environment, **Umbrella** work (umbrella) is one enterprise-wide capability, counted once. Each item is set done per cell; a cell shows it as done only then, and the item can be set to Done only when every cell is. Matrix (progress, remaining effort or overdue shading; hatched = no work), Board (drag between statuses, Local and Umbrella lanes), List, Timeline (grouped Gantt with milestones), Plan (programme, environments, milestones, RAID log). Derived RAG per item and programme, checklists, dependencies, status updates, effort and cost. Reports: status, matrix coverage, workload, exceptions, RAID log, work-item register (print to PDF). Imports a Control Matrix export (controls below target → work items, shared controls → one Umbrella item); JSON import/export, CSV export, browser-only storage |
| **DRE Matrix** | [`dre-matrix.html`](dre-matrix.html) | Companion to the Control Matrix for the data-risk layer: controls that act after the System Risk Event (encryption at rest, retention, DLP, backups, provenance controls), across the five Data Risk Event codes (C, Ii, If, Av, Ac) and six CSF functions. Per-cell controls with maturity, scope and owner; best-control cell score, row minimum, gaps and below-target counts; starters, JSON import/export, browser-only storage |
| **Business Impact Analysis** | [`business-impact-analysis.html`](business-impact-analysis.html) | The business layer on top of the DRE and Control matrices: start basic process management and a BIA. Describe products/services, processes, functions and the information they use **in your own words** (an indented outline) or from a template (Bank: deposit, payments, lending, FX trading, securities trading (shares and other instruments), trade finance, custody, asset management, private banking, wealth management, investment banking and corporate finance through an 8-stage product lifecycle; generic core processes). Each function × information × CIIAA code (C · Ii · If · Av · Ac, the five Data Risk Event codes) becomes a generated, editable business risk event rated on classes A Existence · B Major · C Medium · D Low · E Very low; Av and Ac get a time profile (1 h · 4 h · 1 d · 3 d · 1 w) that yields MTPD and RTO. The BIA grid is a collapsible tree (product › process › function › information) with a detail switch; every product, process and function row shows the maximum class per code below it (Av/Ac per window) and its MTPD, and the column heads stay visible while scrolling. Three roles: the Business Architect keeps services, processes and functions and flags the **critical** ones (for critical-infrastructure organizations; the flag flows down to information, data, systems and IT services), the Information Architect keeps the catalogue of business information, the IT Architect maps it per IT service to data objects (data layer) and systems (system layer). Per product/service, the Risk Manager keeps risk owner, appetite and KRIs with tolerance against the BIA rolled up, and the Compliance Officer records the business model (markets, clients, channels, licence: the condition that decides the norm regime) and the obligations, each attached by a normative edge to doing business, an SRE, a DRE or a BRE₁, with a regulatory impact class and a deadline, and linked to the rated BIA events that meet its condition (a rule on scope, codes, information and class proposes, the user confirms, excludes or adds by hand; a § marker on the grid, the obligations in the rating editor and in both registers) (examples for GDPR, revFADP, NIS2, DORA, ISG, FINMA, PSD2, AMLA, CCA, MiFIR, EMIR, FMIA, MAR (insider lists, market soundings, STOR), MiFID II, CSDR, BankA, UCP 600, SLA). Business information inherits the highest class of the functions that use it, data objects that of the information they realise, systems that of their data and of every system running on them. That maximum is the default: an **override raises it (cumulation) or lowers it (distribution: the object touches only part of what it inherits from)**, always with a reason and never for a control; a lowering holds only for the inherited value it was made against — when that changes, the maximum returns and the override is flagged for review. Information, data objects, systems and IT services can be overridden; the report lists every override with its state. **Two paths to IT, checked against each other:** the IT services that hold information a function uses are *derived* through the data layer (shown dashed on the map, in the process and function editors; no link needed), while a process link says the service *carries* the function (its worst Av/Ac); a linked service that holds none of the function's information is listed for review until confirmed as an **enabling service** (identity and access, network, workflow …). An IT service marked **access control** (identity and access management, privileged access, key management) takes the worst of every IT service, all five codes — at IT-service level only: the BIA does not decompose to configuration items (ITIL CI level); which system guards which, and controls per event, belong to the risk event inventory. Both templates ship IAM that way. A **How to** tab guides each role (order of work, steps, what you get and give, pitfalls, its live checks). A process also names the **systems that implement its functions** (business layer → application layer, narrowable to single functions): they inherit those functions' availability (Av, Ac) and criticality, and their compromise or failure reaches the functions' availability events — confidentiality and integrity reach a system only through the data it stores, processes or transmits; a system can **call the API** of another, which then inherits the caller's availability and whose failure makes the caller fail. A **risk event register** derives the consequence chain from the model: per system a System Compromise (cause side: the cluster rows its attributes allow, switchable per system) and a System Failure (no cluster; cause side: Error in Use (coding / configuration), Abuse of Rights, API failure of another system; hardware failure, capacity exhaustion and external events optional; switchable per system); a DRE per data object and code; the rated BRE₁ events; and the duty BREs, each attached by a normative edge at the SRE, DRE or BRE₁ its trigger names. Every event shows where it is reached from and what it leads to (CSV of events and of edges). The IT layers (IT services, data objects, systems) show **C · I · A** by default: I is the worse of Ii and If, A the worse of Av and Ac in every time window, with a small "via" naming the refinement that sets it; one switch drills down to all five codes, and the refinements stay the place where an override is set. The same switch sets the data risk events of the register (C · I · A, or the five codes). An **availability reference** in Settings (1 h … 1 w, default 1 w = the whole profile) sets the availability classification: Av and Ac take their class after that outage duration, and A is the worse of the two there; the profile bar outlines the reference window, while MTPD, RTO and the windows in which duties arise stay as rated. The bank template has 25 products (retail to investment banking, incl. mortgages, cards, leasing, securities lending and borrowing with agency lending and Agency Lending Disclosure (ALD), repo, a fund depositary, and corporate actions as seven asset-servicing products: income events, mandatory reorganisations, elective events, general meetings and proxy voting, withholding tax, issuer agency, class actions) plus treasury / ALM, grouped in the product picker along the securities lifecycle, and an IT layer (25 IT services, 68 data objects realising all 213 information objects, 63 systems, 461 process links); a second template is a **fund management company** (UCITS management company / AIFM) with portfolio management in-house or delegated (10 IT services; UCITS Art. 13 / AIFMD Art. 20 delegation duties; the depositary under UCITS Art. 22 sits in the bank template); templates use international (EU/US) terms, national law comes as library obligations (e.g. Swiss CISA / FinIA); templates can bring obligations from the library, linked to processes and information — the bank template gives securities lending and repo theirs (SFTR Art. 4 and 15, CSDR Art. 7, MiFID II client consent, Agency Lending Disclosure, GMSLA / GMRA); pick the products your organization offers before adding, or delete a product on the process map. IT service chips show C · I · A at the availability reference. Processes link **IT services** as well as single systems (from the process map: select a process; or from the IT service); a service and every system in it inherit the supported functions’ availability and criticality, and the map chips show the IT links. A generic BIA built on Layered Event Modelling (TLCTC classifies only the attack row of the cause side): a **risk classification** is the class of the worst business consequence an event can reach — only business events are rated, every data and system event derives its class from what it reaches; the Start tab and the report explain per layer what is classified and how it is represented, and every system event shows its reach (data and process events, functions, processes, products, worst class per code, duties). Optional mature mode with amount thresholds and loss figures. Process map, role-grouped progress checklist, report (critical-service dependencies, products with risk and compliance, obligation register (CSV), BIA register, information, IT service, data and system classification, open items), CSV/JSON export, browser-only storage. Logic in [`lib/bia-core.js`](lib/bia-core.js) |
| **Δt Race** | [`delta-t-race.html`](delta-t-race.html) | Race an attack path's transitions against your detection and containment times: per transition `DCS_d = TTD_P90 / Δt` and `DCS_c = TTC_P90 / Δt` (core §7.2), read as contained / seen but not stopped / attacker first, real-time transitions (VC-4) flagged prevention-only, targets per velocity class (application §10.3 examples, editable), and the first transition you would contain. Δt from the path itself or the corpus P10 of that transition (the Path Atlas corpus); defender times typed per cluster or imported from a Control Matrix export (DETECT `dcs_mttd`, RESPOND `dcs_ttc`); CSV / JSON export |
| **CBP** | [`cbp-app.html`](cbp-app.html) | Capability-Based Planning — map organizational capabilities across 10 TLCTC clusters × 6 CSF functions, with maturity at capability and component level, three dimensions (Controls, Workforce, Data Level), control effectiveness model (role, CDE_max, CDE_fitness, COE metrics → ECR), cell-level aggregation with DCS for DETECT cells, shared controls library, gap analysis, and multi-environment support |
| **Actor Story Designer** | [`actor-story-designer.html`](actor-story-designer.html) | Turn an actor capability profile into a Diamond Model-framed story (adversary, capability, infrastructure, victim) with an auto-generated narrative assessment. Shares its actor library with the Actor Profile Designer |
| **Tech Enablers Radar** | [`tech-enablers-radar.html`](tech-enablers-radar.html) | Monitor emerging technology enablers (AI, agentic AI, quantum, …) across the 10 clusters, by adoption level and actor archetype (Nation State, Extortion, Fraud, Hacktivist, Amateur), with trend markers |
| **ATT&CK Explorer** | [`attck-explorer.html`](attck-explorer.html) | Browse the MITRE ATT&CK Enterprise → TLCTC mapping ([`mappings/mitre-attack-enterprise/`](../mappings/mitre-attack-enterprise/)) with multi-select cluster filtering, search by technique ID, name or mapping argument, and the per-technique mapping rationale |
| **CWE Explorer** | [`cwe-explorer.html`](cwe-explorer.html) | Browse the MITRE CWE → TLCTC mapping ([`mappings/mitre-cwe/`](../mappings/mitre-cwe/)) with multi-select cluster filtering, search by CWE ID, name, mapping argument or CVE, and the per-weakness mapping rationale |
| **ATT&CK Phase Heatmap** | [`attck-phase-heatmap.html`](attck-phase-heatmap.html) | Heatmap of a report's ATT&CK techniques per attack phase and TLCTC cluster; loads a phase-mapping JSON with a top-level `phases` array (default: the Mandiant M-Trends 2026 mapping in `mappings/mandiant-2026/`) |

## How to Use

1. Open the HTML file in any modern browser
2. No installation, no server, no API keys required (the libraries load from public CDNs)
3. Models persist in browser `localStorage`
4. Export/import models as JSON for sharing

Buttons that load a bundled example or default file (Tech Enablers Radar, ATT&CK Phase Heatmap, the Control Matrix and CBP starters) fetch it over HTTP, which browsers block for a page opened from disk. Serve the folder instead (for example `npx serve .` in the repo root, then open `/tools/…`), or use the tool's Import button with the JSON file.

The Path Atlas, the Classification Trainer and the Δt Race are not single files: they load `data/path-corpus.js` (the bundled records, generated by `npm run build-path-corpus`), `data/tlctc-canon.js` (cluster canon and rule statements verbatim from the dictionary, generated by `npm run build-tool-canon`), `lib/path-stats.js`, `lib/trainer-core.js` and `lib/race-core.js` (the counting, agreement and DCS logic, tested in Node by `scripts/test-path-stats.js`, `scripts/test-trainer-core.js` and `scripts/test-race-core.js`) as relative `<script src>` files, so copy the `data/` and `lib/` folders along with them. Both load from disk without a server.

## Repo copy vs. tlctc.net copy

These files are the single source for the tools published at `https://www.tlctc.net/tools/`. `npm run site` copies them to the site tree and rewrites every CDN library to its self-hosted `/vendor/` copy (table: [`scripts/lib/tool-vendor-map.js`](../scripts/lib/tool-vendor-map.js)), so the site makes no third-party requests. Edit the tool here, never the site copy.

`npm run validate` runs [`scripts/validate-tools.js`](../scripts/validate-tools.js), which fails when:

- an embedded generic vulnerability, attacker's view or definition is not verbatim the current dictionary (`json-schemas/layer-1/`),
- a cluster's short gloss still uses wording an erratum retired (#8 "facilities", #2/#3 "source code"),
- a tool loads a `/vendor/` path (only the site has those) or a library the vendor map does not cover,
- a tool is missing from the table above.

## Template Files

Starter templates are provided in [`examples/`](examples/) for each tool. Import them directly into the app or use them as a reference for building JSON programmatically.

| Template | For Tool | Description |
|----------|----------|-------------|
| [`template-attack-path.json`](examples/template-attack-path.json) | Attack Path Architect | 4-step phishing→credential→malware→exfil path with instructional descriptions |
| [`template-threat-model.json`](examples/template-threat-model.json) | Threat Modeling | 3-component web app (browser, API, database) with group, interfaces, and threat register |
| [`template-actor-profile.json`](examples/template-actor-profile.json) | Actor Profile Designer | 3 actor archetypes: blank template, nation-state APT, ransomware operator |
| [`template-control-work-plan.json`](examples/template-control-work-plan.json) | Control Work Planner | Two work items (a Local item over two cells with one cell done, an Umbrella item over seven cells), a milestone, a dependency and a RAID entry; every import field in place. Format: [blog post](https://www.tlctc.net/tlctc-control-work-planner.html) |
| [`control-matrix-starter.json`](control-matrix-starter.json) | Control Matrix | Pre-populated control matrix with 558 controls across 60 cells, including a worked effectiveness example in DE×#7 (EDR, SIEM, sandbox) |
| [`control-matrix-starter-nist-csf2.json`](control-matrix-starter-nist-csf2.json) | Control Matrix | The 106 NIST CSF 2.0 Core subcategories (verbatim, CSWP 29): cluster-specific ones as Local controls in their rows, cluster-neutral ones as 67 shared Umbrella controls. Generated by `scripts/build-csf2.js` from [`mappings/nist-csf-2.0/`](../mappings/nist-csf-2.0/) — edit the mapping, not this file |
| [`control-matrix-starter-cis-v8.1.json`](control-matrix-starter-cis-v8.1.json) | Control Matrix | The 135 system-layer CIS Controls v8.1.2 Safeguards by security function: local ones as Local controls in their rows; umbrella (enterprise-wide) ones as one shared control per row, named with that row's objective (inventories: the attribute an entry must carry), linked only into that row; the GOVERN band and threat modelling as shared controls in every row. Log sources, the SIEM platform, an inventory feed and response capability (19) are enablers, not controls: they sit in no cell and are listed under `enablers` (the 18 data-layer Safeguards are in the DRE Matrix starter below). Ids and TLCTC topics only (CIS text is CC BY-NC-ND 4.0); generated by `scripts/build-cis.js` from [`mappings/cis-controls-v8.1/`](../mappings/cis-controls-v8.1/) |
| [`dre-matrix-starter-nist-csf2.json`](dre-matrix-starter-nist-csf2.json) | DRE Matrix | The 5 data-layer NIST CSF 2.0 outcomes (PR.DS-01, PR.DS-10, PR.DS-11, RC.RP-03, ID.AM-07), verbatim, placed by DRE code. Generated by `scripts/build-csf2.js` from [`mappings/nist-csf-2.0/`](../mappings/nist-csf-2.0/) |
| [`dre-matrix-starter-cis-v8.1.json`](dre-matrix-starter-cis-v8.1.json) | DRE Matrix | The 18 data-layer CIS Controls v8.1.2 Safeguards placed by DRE code and security function (the data management process as an umbrella control in all five rows; the data inventories 3.2, 3.7, 3.8 split per DRE code with the attribute each row needs). Ids and TLCTC topics only; generated by `scripts/build-cis.js` from [`mappings/cis-controls-v8.1/`](../mappings/cis-controls-v8.1/) |
| [`cbp-starter.json`](cbp-starter.json) | CBP | Pre-populated capability matrix with all 60 capabilities (names, control objectives, starter components), including a worked effectiveness example in DE×#7 |

### Example Data Files

> **Note:** Example and starter data in the tools is AI-generated based on real-world threat reports. Quality improves with evolving AI capabilities. These examples illustrate the practical application of the TLCTC framework — answering the "So What?" when reading the foundational taxonomy.

| File | For Tool | Content |
|------|----------|---------|
| [`CTA-CrowdStrike2025.json`](examples/CTA-CrowdStrike2025.json) | Actor Profile Designer | Threat actor profiles from CrowdStrike Global Threat Report 2025 |
| [`CTA-Google-APT-Groups.json`](examples/CTA-Google-APT-Groups.json) | Actor Profile Designer | APT group profiles from Google Threat Intelligence |
| *ETDA TGC (embedded)* | Actor Profile Designer | 514 heuristic-scored actors from ETDA ThaiCERT Threat Group Cards, calibrated against expert-scored Mandiant/CrowdStrike data (65% exact, 96% within ±1). Generated by [`score_etda.py`](score_etda.py) |
| [`npm-chalk-debug-phishing-2025.json`](examples/npm-chalk-debug-phishing-2025.json) | Attack Path Architect | Chalk/Debug npm phishing campaign (7 steps) |
| [`npm-s1ngularity-nx-2025.json`](examples/npm-s1ngularity-nx-2025.json) | Attack Path Architect | S1ngularity CI abuse via malicious nx packages (10 steps) |
| [`npm-shai-hulud-worm-2025.json`](examples/npm-shai-hulud-worm-2025.json) | Attack Path Architect | Shai-Hulud recursive worm propagation (14 steps) |
| [`ncsc-google-2024-JB-bericht.json`](examples/ncsc-google-2024-JB-bericht.json) | Threat Radar | Swiss NCSC/BACS 2024 annual report — national overview (CH vs Global) |
| [`ncsc-google-2024-JB-bericht-sectors.json`](examples/ncsc-google-2024-JB-bericht-sectors.json) | Threat Radar | Swiss NCSC 2024 — by industry sector (Financial, Government, IT, Healthcare, Telecom, Retail) |
| [`ncsc-google-2024-JB-bericht-actors.json`](examples/ncsc-google-2024-JB-bericht-actors.json) | Threat Radar | Swiss NCSC 2024 — by threat actor type (Criminals, APTs, Hacktivists) |
| [`ncsc-google-2024-JB-bericht-cia.json`](examples/ncsc-google-2024-JB-bericht-cia.json) | Threat Radar | Swiss NCSC 2024 — by CIA impact (Confidentiality, Integrity, Availability) |
| [`ncsc-google-2024-JB-bericht-it-types.json`](examples/ncsc-google-2024-JB-bericht-it-types.json) | Threat Radar | Swiss NCSC 2024 — by IT asset type (Servers, Endpoints, Network Devices, Cloud) |

---

## JSON Format Reference

Each tool uses a distinct JSON schema. Below are the key structures for programmatic integration.

### Attack Path Architect

**Schema identifier:** Internal format (compatible with `tlctc-attack-sequence.schema.json` on export)

```jsonc
{
  "title": "Incident Title",
  "metadata": {
    "sequence_id": "INC-YYYY-NNN",          // required
    "description": "...",
    "analyst": "Name",
    "organization": "Org",
    "threat_actor": {
      "name": "...",
      "motivation": "financial | espionage | hacktivism | destructive | unknown",
      "sophistication": "basic | intermediate | advanced | state-level"
    },
    "created": "ISO-8601",                   // required
    "modified": "ISO-8601",                  // required
    "framework_version": "2.1"               // required
  },
  "path": [                                  // required — array of steps
    {
      "id": 1,                               // unique step ID
      "cluster": 9,                          // 1–10, required
      "sphere": "Org | Vendor | Customer | External | Maintainer(Name)",
      "dtVal": "24",                         // delta-t value (optional)
      "dtUnit": "s | m | h | d | w",        // delta-t unit
      "velocityClass": "VC-1 | VC-2 | VC-3 | VC-4",
      "description": "...",                  // required
      "mitre": "T1566.002",                 // comma-separated MITRE TIDs
      "cve": "CVE-2024-XXXXX",              // comma-separated CVEs
      "confidence": "high | medium | low",
      "stage": "initial | intermediate | final",
      "boundary": {                          // required for bridge clusters #8, #9, #10
        "context": "human | physical | update | dev | auth | api | cloud",
        "source": "SphereA",
        "target": "SphereB",
        "transit": ["Carrier1"]              // optional, v2.1 transit parties
      },
      "intraBoundaries": [                   // optional, v2.1
        { "type": "sandbox | privilege | process | hypervisor", "from": "x", "to": "y" }
      ],
      "dre": {                               // Data Risk Event, optional
        "types": ["C", "I", "Ii", "If", "A", "Av", "Ac"],
        "title": "Short title",
        "desc": "Description"
      },
      "bizRisk": {                           // Business impact, optional
        "title": "Impact category",
        "desc": "Description"
      },
      "evidence": "Source citation"
    }
  ]
}
```

**Key rules:**
- One step = one cluster (Axiom VI). Split dual-cluster actions into separate steps or use `cluster2` for parallel execution.
- Credential use is always `cluster: 4` regardless of acquisition method (R-CRED).
- FEC execution requires a `cluster: 7` step at the execution moment (R-EXEC).
- Bridge clusters (#8, #9, #10) require a `boundary` object.

### Path Atlas

**Input:** any Layer-3 attack-path record (`json-schemas/layer-3/tlctc-attack-path.schema.json`) — an object with a `path_sequence` array. Other JSON is skipped and listed.

**Counting rules** (`tools/lib/path-stats.js`, pinned by `scripts/test-path-stats.js`):
- A transition is an ordered pair of *adjacent* positions in `path_sequence`. A parallel group fans out from the position before it and in to the position after it; there are no transitions inside a group (`(#X + #Y)` asserts no order).
- Unresolved items (`?`/`…`) never form transitions (R-UNRES-3); each break is counted in `dropped_transitions`.
- Δt = `delta_t_to_next` of the earlier position (a group's own value, else its first member's). `~7d` approximate, `<10m` upper bound, `~hours` qualitative (class only), `instant` = 0 s, `?` unknown.
- Velocity classes are binned by the tool at <60 s VC-4, <60 min VC-3, <24 h VC-2, else VC-1 — a tool convention; the core paper defines the classes by scale only.
- DRE refinements also count to their parent (`Ii`, `If` → `I`; `Av`, `Ac` → `A`).
- Unit `incidents`: records whose `metadata.incident_id` differs only by a trailing `-AP<n>` form one incident; each (from, to) pair counts once per incident.

**Export — `path-atlas-stats.json`** (the interface for tools built on the Atlas):

```jsonc
{
  "schema": "tlctc-path-atlas-stats.v1",
  "corpus_hash": "dbeea95f…",          // sha256 of the bundled records; null for an imported corpus
  "unit": "transitions | incidents",
  "filters": { "corpus": "repo", "sources": ["repo"], "confidence": ["high", "medium", "low", "unspecified"] },
  "velocity_binning": "tool convention: <60s VC-4, <60min VC-3, <24h VC-2, else VC-1",
  "records": 59, "steps": 331, "total_transitions": 273, "dropped_transitions": 1,
  "transitions": [{
    "from": "#4", "to": "#1", "count": 59,
    "delta_t": { "n": 59, "n_numeric": 51, "min_s": 0, "median_s": 300, "max_s": 2592000,
                 "vc": { "VC-1": 7, "VC-2": 10, "VC-3": 14, "VC-4": 23 }, "n_upper": 0, "n_qualitative": 3, "n_unknown": 5 }
  }],
  "entry": { "#1": 6, "#4": 13, "#9": 24, "none": 1, … },   // one key per cluster + "none"
  "exit":  { "#1": 39, "#7": 12, "none": 0, … },
  "dre":   { "#1": { "C": 62, "I": 15, "Ii": 1, "If": 1, "A": 8, "Av": 1, "Ac": 2 }, … }
}
```

(Values: the 59 `attack-paths/` records, per transition, at corpus hash `dbeea95f`; `…` marks omitted keys — every cluster appears in `entry`, `exit` and `dre`.)

### Classification Trainer

**Scenarios** are the classified steps of the `attack-paths/` records. Their notes were written as analyses and usually state the answer, so each scenario keeps only the sentences that describe what happened: a sentence is dropped when it names a cluster (`#4`, "Identity Theft"), cites a rule or axiom (`R-CRED`, "Axiom X"), uses boundary/sphere notation, or argues the classification ("a designed function", "this step"). Steps with fewer than 80 characters left are not used. The full notes are shown after the answer. The redaction patterns live in `tools/lib/trainer-core.js`; `scripts/test-trainer-core.js` checks that no scenario in the corpus still contains one.

**The key** is the record's classification — one analyst's reviewed reading, not ground truth. Agreement *between raters* (Fleiss' κ) is the reproducibility measure; match with the key is a prompt for discussion.

**Study sets** are deterministic: the study code (seed), the size and the corpus hash select the same scenarios in the same order for every rater, round-robin across the ten clusters so rare clusters are present. A sheet from a different corpus version gets a different `study_id` and is not pooled.

**Rating sheet** (`rating-sheet-<study_id>-<rater>.json`):

```jsonc
{
  "schema": "tlctc-rating-sheet.v1",
  "study_id": "tlctc-study-1-20-dbeea95f",   // seed-size-corpus hash
  "seed": "tlctc-study-1", "n": 20, "corpus_hash": "dbeea95f…", "tlctc_version": "2.6",
  "rater": "analyst-3", "started": "ISO-8601", "finished": "ISO-8601",
  "answers": [ { "item": "attack-paths/capital-one-2019.json#s2-iam-credential-use", "answer": "#4", "ms": 18250 } ]
}
```

**Results export** (`agreement-<study_id>.json`, schema `tlctc-agreement-results.v1`): raters (match with key, Cohen's κ vs key), `fleiss_kappa`, per-cluster share and κ, the key × answer confusion matrix, and per-scenario answer counts and pairwise agreement. Readings follow Landis & Koch (1977) — a convention, not a test.

### Δt Race

**Canon** (core §7.2, application §10.2–10.3): `DCS_d = TTD_P90 / Δt`, `DCS_c = TTC_P90 / Δt`. Below 1 the defender acts before the attacker completes the transition; 1 is marginal; above 1 the step completes first. Only `DCS_c < 1` stops a transition — `DCS_d < 1` with `DCS_c > 1` is *seen but not stopped*. A Δt distribution is read at P10. Below about a minute (VC-4) the target is prevention, not a faster DCS. A mean (MTTD/MTTC) is the special case where no P90 exists.

**Tool conventions** (shown in the UI): a transition X → Y is measured against the defender times for X, the step the attacker is leaving; VC binning as in the Path Atlas; a Δt recorded as an upper bound (`<10m`) makes the scores lower bounds; unresolved steps break the chain; corpus P10 needs at least 3 measured values of that transition, otherwise the path's own Δt is used. The Control Matrix's five-band DCS labels are not used here — only the canonical reading.

**Export** (`dt-race.json`, schema `tlctc-dt-race.v1`): the path file, Δt source, corpus hash, the defender profile in seconds, the targets, a summary (`counts` per outcome, `interception` = index of the first contained transition) and one entry per transition (`from`, `to`, steps, `dt`, `ttd_s`, `ttc_s`, `dcs_d`, `dcs_c`, `outcome`, target checks). Outcomes: `contained`, `seen`, `missed`, `prevention-only`, `no-data`, `unknown-dt`.

### Threat Modeling

**Schema identifier:** `tlctc-threat-identification-v2`

```jsonc
{
  "$schema": "tlctc-threat-identification-v2",
  "tlctc_version": "2.3",
  "metadata": {
    "name": "Project Name",                  // required
    "version": "1.0.0",                      // required
    "author": "Name",
    "sdlcPhase": "Design | Development | Testing | Operations | Deployment | Decommissioned",
    "description": "...",
    "created": "ISO-8601"
  },
  "system_model": {
    "groups": [{                             // container/trust zones
      "id": "unique-id",
      "name": "Group Name",
      "type": "group-server | group-container | group-pod",
      "position": { "x": 0, "y": 0 },
      "size": { "width": 500, "height": 300 },
      "metadata": {
        "owner": "@Org | @Vendor | @Customer | @User | ...",
        "isThirdParty": false,
        "environment": "Production | Staging | Development"
      }
    }],
    "components": [{                         // system components
      "id": "unique-id",
      "type": "api-endpoint | web-server | database | client-browser | ...",
      "name": "Component Name",
      "layer": "infrastructure | platform | runtime | application | library | external",
      "groupId": "parent-group-id | null",
      "position": { "x": 0, "y": 0 },
      "metadata": {
        "owner": "@Org | @Vendor | ...",
        "isThirdParty": false,
        "criticality": "Low | Medium | High | Critical"
      },
      "threats": [{
        "cluster": { "strategic": "#1", "operational": "TLCTC-01.00" },
        "applicable": true,
        "status": "Identified | Accepted | Mitigated | Verified",
        "velocity_class": "VC-1 | VC-2 | VC-3 | VC-4",
        "residual_risk": "Low | Medium | High | Critical",
        "notes": "Threat description",
        "control_ref": "Control reference"
      }]
    }],
    "interfaces": [{                         // connections between components
      "id": "unique-id",
      "name": "From → To",
      "from": "component-id",               // required
      "to": "component-id",                 // required
      "protocol": "HTTPS | TCP | WebSocket | ...",
      "port": "443",
      "clientComponentId": "id",
      "serverComponentId": "id",
      "crossesTrustBoundary": true,
      "sourceSphere": "@User",
      "targetSphere": "@Org",
      "threats": [/* same structure as component threats */]
    }]
  },
  "threat_register": [{                     // flattened threat list
    "elementType": "component | interface",
    "componentId": "id",
    "componentName": "Name",
    "cluster": "#1",
    "clusterName": "Abuse of Functions",
    "status": "Identified",
    "velocityClass": "VC-3",
    "residualRisk": "High",
    "notes": "...",
    "controlRef": ""
  }]
}
```

**Component types:** `vm`, `container`, `serverless`, `host`, `os-linux`, `os-windows`, `k8s-pod`, `runtime-node`, `runtime-jvm`, `runtime-python`, `runtime-dotnet`, `api-endpoint`, `web-server`, `app-logic`, `auth-module`, `file-handler`, `queue-consumer`, `db-client`, `http-client`, `auth-library`, `crypto-library`, `framework`, `orm`, `database`, `cache`, `queue`, `storage`, `idp`, `third-party-api`, `cdn`, `user`, `admin`, `client-browser`, `client-mobile`

### Actor Profile Designer

**Schema identifier:** `tlctc-actor-profile.v2`

```jsonc
{
  "schema_version": "tlctc-actor-profile.v2",
  "score_scale": "1=Low,2=Medium,3=High,4=Champion",
  "exported_at": "ISO-8601",
  "actors": [{
    "threat_actor": "Actor Name",            // required
    "tlctc_scores": {                        // required — capability per cluster
      "TLCTC-01.00": 1,                     // 1=Low, 2=Medium, 3=High, 4=Champion
      "TLCTC-02.00": 1,
      "TLCTC-03.00": 1,
      "TLCTC-04.00": 1,
      "TLCTC-05.00": 1,
      "TLCTC-06.00": 1,
      "TLCTC-07.00": 1,
      "TLCTC-08.00": 1,
      "TLCTC-09.00": 1,
      "TLCTC-10.00": 1
    },
    "notes": "Operational profile summary",
    "sources": ["Intelligence source"],
    "sequence": "#09 → #04 → #07",          // typical attack chain notation
    "last_updated": "YYYY-MM-DD",
    "origin_country": "Country or Unknown",
    "motivation": ["Financial Gain", "Espionage", "Hacktivism", "Destructive"],
    "target_sectors": ["Technology", "Financial Services"],
    "observed_paths": [{                     // linked incident data, optional
      "incident_id": "INC-YYYY-NNN",
      "notation": "#9 → #4 → #7 + [DRE: C]",
      "cluster_sequence": [9, 4, 7],
      "dre_outcomes": { "C": 1, "I": 0, "A": 0, "Ac": 0 }
    }]
  }]
}
```

**Alternate score formats accepted on import:**
- Object with `cluster_01` … `cluster_10` keys
- Array of 10 integers: `[3, 1, 1, 2, 1, 1, 3, 1, 4, 1]`

### Threat Radar

**Format:** Radar configuration JSON (import/export via the Data toolbar)

```jsonc
{
  "sectors": [{                                // one sector = one ring on the radar
    "id": "unique-id",
    "name": "Sector Name",                    // displayed around the radar
    "color": "#e74c3c",                       // bubble/line color
    "backgroundColor": "rgba(R,G,B,A)",       // sector background fill
    "activeThreats": {                         // which clusters are enabled (keyed 1–10)
      "1": true, "2": true, /* ... */ "10": true
    },
    "values": {                                // current threat levels per cluster (0–100)
      "1": 13, "2": 11, /* ... */ "10": 16
    },
    "oldValues": {                             // previous period values for trend comparison
      "1": 12, "2": 7, /* ... */ "10": 11
    },
    "zoneLimits": {                            // per-cluster zone thresholds
      "1": { "latent": 0, "low": 10, "medium": 16, "high": 26 },
      // ... one entry per cluster
    },
    "toBeReported": { "1": false, /* ... */ }, // report flag (!) per cluster
    "riskToleranceCrashed": { "1": false },    // tolerance flag (⚡) per cluster
    "visible": true,                           // sector shown on the radar (V5, optional)
    "collapsed": false                         // editor panel state
  }],
  // Optional global settings (included on export):
  "radarTitle": "",                            // report title block (V5, optional)
  "radarSubtitle": "",                         // report subtitle (V5, optional)
  "trendDisplay": "changed",                   // changed | all | off (V5, optional)
  "zoneTintEnabled": true,                     // zone severity tint (V5, optional)
  "radarBgColor": "#FFFFFF",                   // radar canvas background
  "radarTextColor": "#111827",                 // sector name / line color
  "zoneLabelColor": "#374151",                 // zone name label color
  "zoneLineStyle": "dashed",                   // dashed | solid | dotted
  "radarShape": "full",                        // full (360°) | half (180°)
  "clusterDisplayMode": "name",                // name | number | both
  "zoneSizeMultipliers": {                     // bubble size per zone
    "latent": 0.8, "low": 0.9, "medium": 1.05, "high": 1.2
  },
  "oldBubbleSizeMultiplier": 0.8,              // trend bubble relative size
  "threatClustersData": [/* cluster definitions with custom shortNames */]
}
```

**Key concepts:**
- Each **sector** is an independent ring on the radar (e.g., "Financial Services", "Government", or "Confidentiality Impact").
- **values** vs **oldValues** enable trend visualization — current bubbles are filled, old bubbles are outlined.
- **zoneLimits** define the thresholds that place bubbles into latent/low/medium/high zones per cluster.
- **Radius encodes the value** (V5): a bubble's radial position is linear in its value within the zone's value range, so threshold values sit exactly on the ring lines and 100 is the center. Dragging a bubble radially (Assess mode) changes its value; Arrange mode nudges label placement cosmetically.
- **Flags** mark clusters for special attention: `toBeReported` (!) and `riskToleranceCrashed` (⚡).
- Multiple analytical perspectives from one report (by sector, by actor, by CIA, by asset type) are modeled as separate JSON files with different sector configurations.

### Control Matrix

**Schema identifier:** Internal format

```jsonc
{
  "version": "1.0.0",
  "tool": "TLCTC Control Matrix Manager",
  "exportDate": "ISO-8601",
  "orgName": "Organization Name",
  "targetMaturity": 3,                        // 0–5 target maturity level
  "sharedControls": [{                        // shared controls library
    "id": "unique-id",
    "name": "Shared Control Name",
    "description": "...",
    "kind": "tech | org",
    "scope": "all | applications | platform | infra-sw | infra-hw",
    "ownerName": "Owner Name",
    "ownerOrgChart": "URL",
    "linkMore": "URL",
    "linkJira": "URL",
    "cde_max": {                              // design effectiveness ceiling
      "value": 0.85,
      "rationale": "...",
      "set_by": "CISO",
      "last_reviewed": "2026-01-15",
      "review_trigger": "Quarterly"
    }
  }],
  "environments": [{
    "id": "unique-id",
    "name": "Environment Name",
    "cells": {
      "7-DE": {                               // key = {clusterId}-{csfFunction}
        "local": [{                           // local (system-specific) controls
          "id": "unique-id",
          "name": "EDR (Behavioral)",
          "description": "...",
          "kind": "tech | org",
          "maturity": 3,                      // 0–5
          "ownerName": "SOC Team",
          "ownerOrgChart": "URL",
          "linkMore": "URL",
          "linkJira": "URL",
          "role": "essential | complementary",
          "cde_max": {
            "value": 0.85,                    // 0.00–0.99, never 1.0
            "rationale": "Misses novel fileless techniques",
            "set_by": "CISO",
            "last_reviewed": "2026-01-15",
            "review_trigger": "Zero-day, quarterly"
          },
          "cde_fitness": {
            "target_velocity_class": "VC-3",
            "fit": true,
            "factor": 1.0,                    // 1.0 | 0.5 | 0.0
            "rationale": "Automated response within seconds"
          },
          "coe": {
            "metrics": [{
              "metric_id": "m-unique-id",
              "name": "Active agent %",
              "type": "coverage | currency | mode | configuration | performance",
              "value": 0.97,
              "target": 0.99,
              "unit": "ratio",
              "source": "EDR console API",
              "measured_at": "ISO-8601"
            }],
            "aggregation_method": "weighted_mean | worst_of | geometric_mean",
            "weights": { "m-unique-id": 0.50 },
            "composite_coe": 0.97
          },
          "ecr": 0.82                         // calculated: COE × CDE_max × fitness_factor
        }],
        "umbrella": [{                        // shared control references
          "id": "unique-id",
          "sharedControlId": "ref-to-shared",
          "maturity": 3
        }],
        "velocity_context": {                 // attack velocity context for this cell
          "primary_velocity_class": "VC-3",
          "delta_t": "PT10M",                 // ISO 8601 duration
          "delta_t_source": "TI-derived",
          "delta_t_confidence": "medium"
        },
        "controls_meta": {
          "expected_count": 3                  // governance: how many controls needed
        },
        "dcs_mttd": "PT8M",                   // MTTD for DETECT cells
        "manualMaturity": null,                // optional maturity override
        "comments": "",                        // cell notes
        "tasks": []                            // cell task list
      }
    }
  }]
}
```

**Key concepts:**
- **10×6 matrix**: 10 TLCTC threat clusters × 6 NIST CSF functions (GV, ID, PR, DE, RS, RC) = 60 cells.
- **Local vs Umbrella**: Local controls are system-specific; umbrella controls reference the shared library.
- **Control Effectiveness Model** — three-layer assessment per control:
  - **CDE_max** (0.00–0.99): theoretical detection/prevention ceiling. Never 1.0 — no control is perfect.
  - **CDE_fitness** (factor 1.0/0.5/0.0): whether the control can structurally act within the cell's Δt window.
  - **COE**: measured operational performance from typed metrics (coverage, currency, mode, configuration, performance).
  - **ECR** = COE × CDE_max × fitness_factor.
- **Cell aggregation**: essential controls → worst-of floor; complementary controls → probabilistic ceiling raise. Cell ECR = floor + raise.
- **Residual ceiling gap** = 1.0 − cell CDE_max composite — risk that cannot be closed by operations, only by adding new control types or accepting the gap.
- **DCS** (DETECT cells only) = MTTD / Δt. Verdicts: effective (<0.5), adequate (0.5–0.8), marginal (0.8–1.0), ineffective (1.0–2.0), structurally failed (>2.0).
- **Multi-environment**: track controls across environments (e.g., Production, Staging); aggregated view uses worst-of across environments.

### CBP (Capability-Based Planning)

**Schema identifier:** Internal format

```jsonc
{
  "version": "1.0.0",
  "tool": "TLCTC CBP App",
  "exportDate": "ISO-8601",
  "orgName": "Organization Name",
  "targetMaturity": 3,                        // 0–5 target maturity level
  "sharedControls": [{                        // shared controls library
    "id": "unique-id",
    "name": "Shared Control Name",
    "description": "...",
    "kind": "tech | org",
    "status": "open | in-progress | done | not-applicable",
    "maturity": 0,                            // 0–5
    "scope": "all | applications | platform | infra-sw | infra-hw",
    "ownerName": "Owner Name",
    "ownerOrgChart": "URL to org chart",
    "linkMore": "URL to documentation",
    "linkJira": "URL to ticket"
  }],
  "environments": [{
    "id": "unique-id",
    "name": "Environment Name",
    "cells": {
      "1-GV": {                               // key = {clusterId}-{csfFunction}
        "capability": {
          "id": "unique-id",
          "name": "Capability Name",           // e.g., "Function Governance"
          "controlObjective": "What must be true for this capability to be effective",
          "maturity": 0,                       // 0–5, assessed at capability level
          "components": {
            "controls": [{                     // technical + organizational measures
              "id": "unique-id",
              "name": "Control name",
              "description": "...",
              "kind": "tech | org",            // technical or organizational
              "status": "open | in-progress | done | not-applicable",
              "maturity": 0,                   // 0–5, per-control maturity
              "scope": "all | applications | platform | infra-sw | infra-hw",
              "ownerName": "Owner Name",
              "ownerOrgChart": "URL",
              "linkMore": "URL",
              "linkJira": "URL",
              // Control Effectiveness fields:
              "role": "essential | complementary",  // aggregation role
              "cde_max": {                     // design effectiveness ceiling (0.00–0.99)
                "value": 0.85,
                "rationale": "Why this ceiling — what can't it detect/prevent",
                "set_by": "CISO / TI Lead",
                "last_reviewed": "2026-01-15",
                "review_trigger": "Zero-day, quarterly review"
              },
              "cde_fitness": {                 // velocity fitness
                "target_velocity_class": "VC-1 | VC-2 | VC-3 | VC-4",
                "fit": true,
                "factor": 1.0,                 // 1.0 = fit, 0.5 = marginal, 0.0 = unfit
                "rationale": "Why this fitness level"
              },
              "coe": {                         // operational effectiveness
                "metrics": [{
                  "metric_id": "m-unique-id",
                  "name": "Active agent %",
                  "type": "coverage | currency | mode | configuration | performance",
                  "value": 0.97,               // 0.0–1.0
                  "target": 0.99,
                  "unit": "ratio",
                  "source": "EDR console API",
                  "measured_at": "ISO-8601"
                }],
                "aggregation_method": "weighted_mean | worst_of | geometric_mean",
                "weights": { "m-unique-id": 0.50 },
                "composite_coe": 0.97          // calculated
              },
              "ecr": 0.82                      // calculated: COE × CDE_max × fitness_factor
            }],
            "workforce": [{                    // roles and competencies
              "id": "unique-id",
              "name": "Role or competency name",
              "description": "...",
              "status": "open | in-progress | done | not-applicable",
              "maturity": 0,                   // 0–5, per-role maturity
              "scope": "all | applications | platform | infra-sw | infra-hw",
              "ownerName": "Owner Name",
              "ownerOrgChart": "URL",
              "linkMore": "URL",
              "linkJira": "URL"
            }],
            "dataLevel": [{                    // data quality and automation feeding the capability
              "id": "unique-id",
              "name": "Data source name",
              "description": "...",
              "dataType": "generic | automated | semi-automated | manually",
              "dataQuality": "low | medium | good"
            }]
          },
          "subCapabilities": [{                // optional nested decomposition
            "id": "unique-id",
            "name": "Sub-capability name",
            "controlObjective": "...",
            "maturity": 0,
            "notes": ""
          }],
          "notes": "",
          // Effectiveness fields (per-capability):
          "velocity_context": {                // attack velocity for this cell
            "primary_velocity_class": "VC-1 | VC-2 | VC-3 | VC-4",
            "delta_t": "PT10M",               // ISO 8601 duration
            "delta_t_source": "TI report or framework default",
            "delta_t_confidence": "low | medium | high"
          },
          "controls_meta": {
            "expected_count": 3                // governance decision: how many controls needed
          },
          "dcs_mttd": "PT8M"                  // MTTD for DETECT cells (ISO 8601 duration)
        },
        "umbrella": [{                         // shared control references per cell
          "id": "unique-id",
          "sharedControlId": "ref-to-shared",  // links to sharedControls[].id
          "maturity": 0                        // 0–5, per-link maturity override
        }]
      }
    }
  }]
}
```

**Key concepts:**
- Each cell (cluster × CSF function) holds exactly **one capability** — not a list of controls.
- **Maturity** is tracked at both the **capability level** (overall assessment) and **per component** (controls and workforce each have their own maturity 0–5).
- Three **dimensions**: Controls (what delivers it), Workforce (who operates it), Data Level (how informed — automation type and quality).
- **Control Effectiveness Model** — each control has a three-layer effectiveness assessment:
  - **CDE_max** (Design Effectiveness Ceiling, 0.00–0.99): structural detection/prevention limit, never 1.0.
  - **CDE_fitness** (Velocity Fitness): whether the control can act within the cell's Δt window (factor 1.0/0.5/0.0).
  - **COE** (Operational Effectiveness): measured performance via typed metrics (coverage, currency, mode, configuration, performance).
  - **ECR** = COE × CDE_max × fitness_factor — the effective contribution of a single control.
- **Cell-level aggregation**: essential controls use worst-of (floor), complementary controls use probabilistic ceiling-raising. Residual ceiling gap = 1.0 − cell CDE_max composite.
- **DCS** (Detection Coverage Score) = MTTD / Δt — calculated for DETECT cells only. Verdicts: effective (<0.5), adequate (0.5–0.8), marginal (0.8–1.0), ineffective (1.0–2.0), structurally failed (>2.0).
- **Shared Controls Library** — define controls once, link to many cells via the `umbrella` array with per-link maturity. Compatible with Control Matrix shared controls for cross-tool import.
- **Sub-capabilities** allow optional decomposition without deep nesting.
- Cell keys follow the pattern `{clusterId}-{funcId}` (e.g., `"7-DE"` for Malware × Detect).

## Technology

All tools are single-file HTML applications using:
- React with in-browser Babel (Threat Modeling, Threat Radar, Control Matrix, CBP, Tech Enablers Radar); the others are plain JavaScript
- Tailwind CSS
- Libraries from public CDNs in the repo copy, self-hosted under `/vendor/` on tlctc.net
- SVG rendering
- Browser localStorage for persistence

## License

CC BY 4.0 — See [LICENSE](../LICENSE).
