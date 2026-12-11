/*
 * bia-core.js — the Business Impact Analysis tool's logic. No DOM: runs in the browser
 * (window.TLCTCBia) and in Node, where scripts/test-bia-core.js pins it.
 *
 * Layers (LEM consequence chain read from the business end), each with its role:
 *   business     Business Architect — products/services → processes → functions, with the
 *                critical-service flag. A rating = function × business information × DRE leaf
 *                code (C · Ii · If · Av · Ac, "CIIAA") carries a generated business risk event
 *                (BRE₁, a process/function event) and an impact class A–E; Av and Ac carry a
 *                time profile (1 h · 4 h · 1 d · 3 d · 1 w)
 *   information  Information Architect — the catalogue of business information; each object
 *                inherits, per code, the highest class of every function that uses it
 *   data         IT Architect, per IT service — data objects realise business information and
 *                inherit the highest class of what they realise
 *   system       IT Architect, per IT service — a system inherits the highest class of the data
 *                it stores, processes or transmits, and of every system that runs on it; for
 *                availability (Av, Ac) also of the functions it implements and the systems calling it
 *   IT service   the worst of its data and systems and — availability only — of the functions it supports
 *   Criticality flows the same way: critical service → processes → functions → information →
 *   data → systems (and what they run on) → IT services.
 *
 * Per product/service, beside the layers:
 *   business model  markets, clients, channels, licence — the CONDITION that decides which norm
 *                   regime applies (compliance risk is born in the business model)
 *   risk            Risk Manager (controlling) — risk owner, appetite statement, KRIs with appetite
 *                   and tolerance, exposure figures (mature mode); the BIA rolls up per product
 *   compliance      Compliance Officer — the obligations the product is under, each with the
 *                   event that meets its condition (doing business, SRE, DRE or BRE₁; a normative
 *                   edge, never a Δt), a regulatory impact class A–E and a deadline (a separate
 *                   response process, not a Δt)
 *
 * Tool conventions (stated in the UI, not canon):
 *   - maximum rule for inheritance (as BSI IT-Grundschutz) as the default. An override raises
 *     (cumulation) or lowers (distribution) a code, with a reason; a lowering holds only for the
 *     inherited value it was made against — when that changes, the maximum returns until confirmed
 *   - MTPD = the first window whose class reaches the intolerance threshold ("restore before")
 *   - RTO defaults to the window before the MTPD
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLCTCBia = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CODES = ['C', 'Ii', 'If', 'Av', 'Ac'];
  const CIA_CODES = ['C', 'I', 'A'];
  const PROFILE_CODES = ['Av', 'Ac'];
  const MODES = ['light', 'advanced'];
  const CLASSES = ['A', 'B', 'C', 'D', 'E'];
  const WINDOWS = ['1h', '4h', '1d', '3d', '1w'];
  const WINDOW_LABELS = { '1h': '1 h', '4h': '4 h', '1d': '1 d', '3d': '3 d', '1w': '1 w' };
  const SEV = { A: 5, B: 4, C: 3, D: 2, E: 1, NR: 0 };
  const STAGES = [
    { id: 'pm',   label: 'Product management', hint: 'incl. pricing' },
    { id: 'acq',  label: 'Acquisition',        hint: 'incl. advertising' },
    { id: 'onb',  label: 'Onboarding',         hint: 'contract' },
    { id: 'ord',  label: 'Order instruction',  hint: '' },
    { id: 'exe',  label: 'Execution',          hint: 'fulfilment, processing' },
    { id: 'bill', label: 'Billing & charging', hint: '' },
    { id: 'pos',  label: 'Position keeping',   hint: '' },
    { id: 'rep',  label: 'Reporting',          hint: '' },
  ];
  const STAGE_KEYWORDS = [
    ['pm',   /product\s*manag|pricing|product\s*design|product\s*develop/i],
    ['acq',  /acqui|advertis|marketing|sales|lead/i],
    ['onb',  /onboard|contract|account\s*opening|kyc|application/i],
    ['ord',  /order|instruction/i],
    ['exe',  /execut|fulfil|processing|settle|disburse/i],
    ['bill', /billing|charg|fee|invoic|interest\s*calc/i],
    ['pos',  /position|keeping|ledger|balance|servic/i],
    ['rep',  /report|statement|disclos/i],
  ];
  const TAGS = ['operational', 'financial', 'customer', 'compliance', 'legal / contract', 'reputational'];
  const USAGES = ['create', 'read', 'update', 'use'];
  const SYSTEM_TYPES = ['application', 'platform', 'infrastructure', 'service'];
  const SPHERES = ['@Org', '@Vendor', '@External'];
  const INFO_ROLES = ['stores', 'processes', 'transmits', 'copy'];
  const INFO_ROLE_LABELS = { stores: 'stores', processes: 'processes', transmits: 'transmits', copy: 'copy (read-only)' };
  const SYSTEM_ROLE_ATTRS = [
    { id: 'server', label: 'Server role', hint: 'answers requests from others' },
    { id: 'client', label: 'Client role', hint: 'consumes content from others' },
    { id: 'credentials', label: 'Holds credentials', hint: 'stores or verifies secrets, tokens, keys' },
    { id: 'physical', label: 'Physically exposed', hint: 'hardware or media reachable by hand or signal' },
    { id: 'external', label: 'Externally supplied', hint: 'code, updates or service from a third party' },
    { id: 'commPath', label: 'Controls a communication path', hint: 'routes, relays or terminates traffic' },
  ];

  // ─── per product/service: compliance ───────────────────────────────────────────
  // Where a duty attaches. The edge from the event to the duty is normative (no Δt).
  const TRIGGERS = [
    { id: 'activity', label: 'Doing business', hint: 'The norm applies to the activity itself, set by the business model (markets, clients, product). A breach is a compliance event with no compromise needed.' },
    { id: 'SRE', label: 'Compromise (SRE)', hint: 'The duty arises when a system is compromised, e.g. a significant cyber incident or cyber attack.' },
    { id: 'DRE', label: 'Data risk event (DRE)', hint: 'The duty arises when data lose a property, e.g. a personal data breach.' },
    { id: 'BRE1', label: 'Process event (BRE₁)', hint: 'The duty arises when the service is hit, e.g. a major incident affecting clients or a missed service level.' },
  ];
  const OBLIGATION_KINDS = ['regulatory', 'contract', 'internal policy'];
  // Starting points, not legal advice: the legal texts govern; check jurisdiction and entity type.
  const OBLIGATION_LIBRARY = [
    { regime: 'GDPR', ref: 'Art. 33', jurisdiction: 'EU', kind: 'regulatory', trigger: 'DRE', codes: ['C', 'Ii', 'If', 'Av', 'Ac'], duty: 'Notify the supervisory authority of a personal data breach', deadline: '72 h after becoming aware' },
    { regime: 'GDPR', ref: 'Art. 34', jurisdiction: 'EU', kind: 'regulatory', trigger: 'DRE', codes: ['C', 'Ii', 'If', 'Av', 'Ac'], duty: 'Communicate a personal data breach likely to result in a high risk to the data subjects', deadline: 'without undue delay' },
    { regime: 'revFADP (DSG)', ref: 'Art. 24', jurisdiction: 'CH', kind: 'regulatory', trigger: 'DRE', codes: ['C', 'Ii', 'If', 'Av', 'Ac'], duty: 'Report a data security breach likely to result in a high risk to the FDPIC', deadline: 'as soon as possible' },
    { regime: 'NIS2', ref: 'Art. 23', jurisdiction: 'EU', kind: 'regulatory', trigger: 'SRE', codes: [], duty: 'Report a significant incident to the CSIRT or competent authority', deadline: '24 h early warning · 72 h notification · 1 month final report' },
    { regime: 'DORA', ref: 'Art. 19', jurisdiction: 'EU', kind: 'regulatory', trigger: 'BRE1', codes: ['Av', 'Ac', 'C', 'Ii', 'If'], duty: 'Report a major ICT-related incident to the competent authority', deadline: 'initial notification per the RTS (4 h after classification as major, at the latest 24 h after awareness)' },
    { regime: 'ISG', ref: 'Art. 74a ff.', jurisdiction: 'CH', kind: 'regulatory', trigger: 'SRE', codes: [], duty: 'Report a cyber attack on a critical infrastructure to the NCSC (BACS)', deadline: '24 h after discovery' },
    { regime: 'FINMA Guidance 05/2020', ref: 'Art. 29 para. 2 FINMASA', jurisdiction: 'CH', kind: 'regulatory', trigger: 'SRE', codes: [], duty: 'Report a cyber attack on critical functions to FINMA', deadline: '24 h initial notification · 72 h report' },
    { regime: 'PSD2', ref: 'Art. 97', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['If'], duty: 'Apply strong customer authentication when the payer initiates an electronic payment', deadline: '' },
    { regime: 'AMLA (GwG)', ref: 'Art. 3–4', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If'], duty: 'Verify the contracting party and establish the beneficial owner', deadline: '' },
    { regime: 'CCA (KKG)', ref: 'Art. 28', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii'], duty: "Assess the consumer's creditworthiness before granting credit", deadline: '' },
    { regime: 'MiFIR', ref: 'Art. 26', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report complete and accurate details of transactions in financial instruments to the competent authority', deadline: 'as quickly as possible, at the latest by the close of the following working day' },
    { regime: 'EMIR', ref: 'Art. 9', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report the details of derivative contracts (incl. FX forwards and swaps) to a trade repository', deadline: 'at the latest the working day following conclusion, modification or termination' },
    { regime: 'FMIA (FinfraG)', ref: 'Art. 104', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report derivatives transactions to an authorised or recognised trade repository', deadline: 'as set by the FMIO (FinfraV)' },
    { regime: 'MAR', ref: 'Art. 16', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Detect and report suspicious orders and transactions (STOR) to the competent authority', deadline: 'without delay' },
    { regime: 'MiFID II', ref: 'Art. 25(2)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii'], duty: 'Assess suitability before investment advice or portfolio management', deadline: '' },
    { regime: 'MiFID II', ref: 'Art. 16(8)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: "Safeguard clients' ownership rights in financial instruments held for them", deadline: '' },
    { regime: 'MiFID II', ref: 'Art. 25(6)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report to the client on the service provided, incl. a suitability statement for advice', deadline: '' },
    { regime: 'BankA (BankG)', ref: 'Art. 47', jurisdiction: 'CH', kind: 'regulatory', trigger: 'DRE', codes: ['C'], duty: 'Keep client data secret (banking secrecy): disclosure is a criminal offence', deadline: '' },
    { regime: 'AMLA (GwG)', ref: 'Art. 9', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report a well-founded suspicion of money laundering to MROS', deadline: 'immediately' },
    { regime: 'MAR', ref: 'Art. 18', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Keep insider lists of everyone with access to inside information and provide them to the authority on request', deadline: 'as soon as possible on request' },
    { regime: 'MAR', ref: 'Art. 11', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['C', 'Ii'], duty: 'Conduct and record market soundings: assess whether inside information is disclosed, record what was said', deadline: '' },
    { regime: 'MiFID II', ref: 'Art. 23', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['C', 'Ii'], duty: 'Identify, prevent or manage conflicts of interest (information barriers)', deadline: '' },
    { regime: 'CSDR', ref: 'Art. 7', jurisdiction: 'EU', kind: 'regulatory', trigger: 'BRE1', codes: ['Av', 'Ac', 'Ii'], duty: 'Settlement discipline: settlement fails are reported and incur cash penalties', deadline: 'on the intended settlement date' },
    { regime: 'SFTR', ref: 'Art. 4', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Report the details of securities financing transactions (conclusion, modification, termination) to a trade repository', deadline: 'no later than the working day following the event' },
    { regime: 'SFTR', ref: 'Art. 15', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If'], duty: 'Reuse financial instruments received as collateral only after informing the provider in writing of the risks and with its prior express consent', deadline: 'before any reuse' },
    { regime: 'MiFID II Delegated Directive (EU) 2017/593', ref: 'Art. 5', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If'], duty: "Enter into securities financing transactions with clients' financial instruments only with the client's express prior consent on specified terms, evidenced in writing", deadline: 'before the first transaction' },
    { regime: 'GMSLA (ISLA master agreement)', ref: 'collateral and redelivery', jurisdiction: '', kind: 'contract', trigger: 'BRE1', codes: ['Ii', 'Av'], duty: 'Deliver and maintain collateral as the securities lending agreement requires, and redeliver equivalent securities on recall or termination', deadline: 'as the agreement sets' },
    { regime: 'GMRA (ICMA master agreement)', ref: 'margin and repurchase', jurisdiction: '', kind: 'contract', trigger: 'BRE1', codes: ['Ii', 'Av'], duty: 'Maintain margin on the repo transactions and deliver the purchased securities back on the repurchase date', deadline: 'as the agreement sets' },
    { regime: 'Agency Lending Disclosure (RMA market practice)', ref: 'ALD', jurisdiction: '', kind: 'contract', trigger: 'activity', codes: ['C', 'Ii', 'Av'], duty: 'As agent lender, disclose the principal lenders to each borrower loan by loan, so the borrower can approve them and measure its counterparty credit exposure', deadline: 'daily disclosure files, as agreed with the borrowers' },
    { regime: 'UCITS Directive', ref: 'Art. 22(3)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If'], duty: 'As depositary, check that the sale, issue, redemption and valuation of units, the execution of instructions and the use of income comply with the law and the fund rules', deadline: '' },
    { regime: 'UCITS Directive', ref: 'Art. 22(4)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: "As depositary, monitor the fund's cash flows", deadline: '' },
    { regime: 'UCITS Directive', ref: 'Art. 22(5)', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If', 'Av'], duty: "As depositary, hold the fund's financial instruments in custody and verify the ownership of its other assets", deadline: '' },
    { regime: 'UCITS Directive', ref: 'Art. 22a', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Delegate safekeeping to third parties only under the conditions set; select and monitor them with due skill, care and diligence', deadline: '' },
    { regime: 'UCITS Directive', ref: 'Art. 13', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Delegate functions (incl. investment management) only under the conditions set and never to the depositary; the management company stays liable', deadline: '' },
    { regime: 'AIFMD', ref: 'Art. 20', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Delegate only with objective reasons and supervise the delegate; never to the extent of becoming a letter-box entity', deadline: '' },
    { regime: 'CISA (KAG)', ref: 'Art. 73 para. 1', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If', 'Av'], duty: 'As depositary bank, keep the fund assets in safe custody and handle the issue and redemption of fund units and the payment transactions', deadline: '' },
    { regime: 'CISA (KAG)', ref: 'Art. 73 para. 2–2bis', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Delegate safekeeping only to third-party or central custodians where proper safekeeping requires it, and check and monitor them continuously', deadline: '' },
    { regime: 'CISA (KAG)', ref: 'Art. 73 para. 3', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If'], duty: 'Check that the fund management company or SICAV complies with the law and the fund regulations, in particular its investment decisions', deadline: '' },
    { regime: 'FinIA (FINIG)', ref: 'Art. 35', jurisdiction: 'CH', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Never delegate the management of the fund; delegate investment decisions and partial tasks only in the interest of proper management', deadline: '' },
    { regime: 'SRD II', ref: 'Art. 3a', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Identify shareholders: communicate their identity to the company, or to a third party it nominates, on its request', deadline: 'without delay; per Implementing Regulation (EU) 2018/1212 at the latest the business day after the request' },
    { regime: 'SRD II', ref: 'Art. 3b', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Transmit information on general meetings and other corporate events from the company to the shareholders, and from the shareholders back to the company', deadline: 'without delay; per Implementing Regulation (EU) 2018/1212 by the end of the business day of receipt' },
    { regime: 'SRD II', ref: 'Art. 3c', jurisdiction: 'EU', kind: 'regulatory', trigger: 'activity', codes: ['Ii', 'If', 'Av'], duty: 'Facilitate the exercise of shareholder rights, incl. participation and voting in general meetings, and pass on the confirmation that votes were recorded', deadline: '' },
    { regime: 'US Qualified Intermediary agreement (IRS)', ref: 'Rev. Proc. 2022-43', jurisdiction: 'US', kind: 'contract', trigger: 'activity', codes: ['Ii', 'Av'], duty: 'Document account holders, withhold US tax at the correct rate on US-source income and report the payments (Form 1042-S)', deadline: 'Form 1042-S by 15 March of the following year' },
    { regime: 'Paying agency agreement', ref: 'payment date', jurisdiction: '', kind: 'contract', trigger: 'BRE1', codes: ['Ii', 'Av'], duty: "Pay the issuer's dividends, coupons and redemption amounts to the holders on the payment date, out of the funds the issuer provides", deadline: 'on the payment date' },
    { regime: 'UCP 600 (ICC)', ref: 'Art. 14(b)', jurisdiction: '', kind: 'contract', trigger: 'BRE1', codes: ['Ii', 'If', 'Av'], duty: 'Examine a presentation under a letter of credit and determine whether it complies', deadline: 'max. five banking days following the day of presentation' },
    { regime: 'Client contract / SLA', ref: '', jurisdiction: '', kind: 'contract', trigger: 'BRE1', codes: ['Av', 'Ac'], duty: 'Deliver the service within the agreed service level', deadline: 'as agreed' },
  ];

  // ─── the cause side, per system: which clusters can reach its System Compromise ──
  // Names and generic vulnerabilities as in tlctc-framework.v2.8.json; "rule" is this tool's
  // default reading of the system attributes (R-ROLE for #2/#3); every system can switch any row.
  const CLUSTERS = [
    { id: '#1', name: 'Abuse of Functions', rule: 'always', why: 'every system has designed functions and configuration' },
    { id: '#2', name: 'Exploiting Server', rule: 'server', why: 'server role (R-ROLE)' },
    { id: '#3', name: 'Exploiting Client', rule: 'client', why: 'client role (R-ROLE)' },
    { id: '#4', name: 'Identity Theft', rule: 'credentials', why: 'authenticates: a credential is presented here' },
    { id: '#5', name: 'Man in the Middle', rule: 'communicates', why: 'communicates over a path (server, client or path role)' },
    { id: '#6', name: 'Flooding Attack', rule: 'always', why: 'finite capacity in any system component' },
    { id: '#7', name: 'Malware', rule: 'always', why: 'the software environment executes code' },
    { id: '#8', name: 'Physical Attack', rule: 'physical', why: 'physically exposed' },
    { id: '#9', name: 'Social Engineering', rule: 'hand', why: 'people who operate or use it can be influenced — set by hand' },
    { id: '#10', name: 'Supply Chain Attack', rule: 'external', why: 'externally supplied code, updates or service' },
  ];
  // The cause side of System Failure (operational risk, no cluster): the owner's list. Same
  // mechanics as the cluster rows — a rule proposes, every system can switch a row.
  // Abuse of Rights is NOT an SRE cause (R-SCOPE / LEM §10): an entitled actor acting within
  // their grant does not make the system fail; the chain enters directly at the DRE.
  const FAILURE_CAUSES = [
    { id: 'eiu', name: 'Error in Use (coding / configuration)', rule: 'always', why: 'people code, change and configure it: an unintended act can break it' },
    { id: 'api', name: 'API failure of another system', rule: 'calls', why: 'it calls the API of another system (Calls)' },
    { id: 'hw', name: 'Hardware failure', rule: 'hand', why: 'a component breaks — switch on where it matters' },
    { id: 'cap', name: 'Capacity exhaustion (no attacker)', rule: 'hand', why: 'load beyond capacity without an attacker — switch on where it matters' },
    { id: 'ext', name: 'External event (power, fire, flood)', rule: 'hand', why: 'an event outside the system — switch on where it matters' },
  ];
  // [{ id, name, on, byRule, overridden, why }]
  function systemFailureCauses(sys) {
    const ov = sys.failureCauses || {};
    return FAILURE_CAUSES.map((c) => {
      const byRule = c.rule === 'always' ? true : c.rule === 'calls' ? (sys.calls || []).length > 0 : false;
      const has = Object.prototype.hasOwnProperty.call(ov, c.id);
      return { id: c.id, name: c.name, why: c.why, byRule, on: has ? !!ov[c.id] : byRule, overridden: has && !!ov[c.id] !== byRule };
    });
  }

  function clusterRule(c, sys) {
    const r = sys.roles || {};
    if (c.rule === 'always') return true;
    if (c.rule === 'hand') return false;
    if (c.rule === 'communicates') return !!(r.server || r.client || r.commPath);
    return !!r[c.rule];
  }
  // [{ id, name, on, byRule, overridden, why }]
  function systemClusters(sys) {
    const ov = sys.clusters || {};
    return CLUSTERS.map((c) => {
      const byRule = clusterRule(c, sys);
      const has = Object.prototype.hasOwnProperty.call(ov, c.id);
      return { id: c.id, name: c.name, why: c.why, byRule, on: has ? !!ov[c.id] : byRule, overridden: has && !!ov[c.id] !== byRule };
    });
  }

  // Generated BRE₁ text: the record's state and the process consequence, never a mechanism,
  // an actor or an intent (DRE stopping rule, Axiom III).
  const EVENT_TEMPLATES = {
    C:  '{information} disclosed to a party not entitled to it (in {function})',
    I:  '{function} works on incorrect or misattributed {information}',
    Ii: '{function} works on incorrect or incomplete {information}',
    If: '{function} acts on {information} whose claimed origin is false',
    A:  '{information} unavailable or unusable for {function}',
    Av: '{information} unavailable to {function}',
    Ac: '{information} present but unusable for {function}',
  };

  const DEFAULT_SCALE = [
    { cls: 'A', label: 'Existence', desc: 'Threatens the existence of the organization or a licence to operate', amount: null },
    { cls: 'B', label: 'Major',     desc: 'Major damage; board and regulator involved; recovery takes months', amount: null },
    { cls: 'C', label: 'Medium',    desc: 'Noticeable damage; management involved; recovery within weeks', amount: null },
    { cls: 'D', label: 'Low',       desc: 'Limited damage, absorbed by the line organization', amount: null },
    { cls: 'E', label: 'Very low',  desc: 'Hardly noticeable; no escalation', amount: null },
  ];

  let idCounter = 0;
  const newId = (prefix) => `${prefix}-${Date.now().toString(36).slice(-4)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const isProfileCode = (code) => PROFILE_CODES.includes(code);
  const sev = (cls) => (cls == null || !(cls in SEV) ? -1 : SEV[cls]);
  const ratingKey = (functionId, infoId, code) => `${functionId}|${infoId}|${code}`;

  function worstOf(list) {
    let best = null;
    for (const c of list) if (sev(c) > sev(best)) best = c;
    return best;
  }
  const atLeast = (cls, threshold) => sev(cls) >= sev(threshold) && sev(cls) > 0;

  // ─── model ──────────────────────────────────────────────────────────────────────

  function emptyModel(mode) {
    const m = mode === 'light' ? 'light' : 'advanced';
    return {
      schema: 'tlctc-bia/1',
      org: { name: 'My Organization', currency: 'CHF', threshold: 'B', mode: m, mature: false, criticalInfra: false, itView: 'CIA', availabilityRef: '1w', scale: DEFAULT_SCALE.map((s) => ({ ...s })) },
      // Business Architect: products/services, processes, functions (with the critical flag)
      products: [], processes: [], functions: [],
      // Information Architect: the catalogue of business information
      information: [],
      ratings: {},
      // IT Architect: IT services, their data objects (data layer) and systems (system layer)
      itServices: [], dataObjects: [], systems: [],
    };
  }

  function newProduct(name, kind) {
    return {
      id: newId('p'), name, kind: kind === 'generic' ? 'generic' : 'product', desc: '', owner: '', critical: false, criticalNote: '',
      businessModel: { markets: '', clients: '', channels: '', licence: '' },
      risk: { owner: '', appetite: '', reviewDate: '', revenue: null, customers: null, kris: [] },
      obligations: [],
    };
  }

  function newObligation(from) {
    const o = from || {};
    return { id: newId('ob'), regime: o.regime || '', ref: o.ref || '', duty: o.duty || '', kind: OBLIGATION_KINDS.includes(o.kind) ? o.kind : 'regulatory',
             trigger: TRIGGERS.some((t) => t.id === o.trigger) ? o.trigger : 'activity', codes: (o.codes || []).filter((c) => CODES.includes(c)),
             impact: null, deadline: o.deadline || '', owner: '', processIds: [], note: '',
             // the link to rated BIA events: which information, from which class; rule matches can be excluded, others included by hand
             infoIds: [], minClass: null, excluded: [], included: [] };
  }

  function detectStage(name) {
    for (const [id, re] of STAGE_KEYWORDS) if (re.test(name)) return id;
    return null;
  }

  const validCls = (c, allowNR) => (CLASSES.includes(c) || (allowNR && c === 'NR') ? c : null);
  function cleanProfile(p) {
    const out = {};
    if (p && typeof p === 'object') for (const w of WINDOWS) { const c = validCls(p[w], true); if (c) out[w] = c; }
    return out;
  }

  // Accept anything shaped like an export; unknown fields are dropped, missing ones created.
  function normalise(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.products)) throw new Error('not a BIA file (no "products" list)');
    const m = emptyModel();
    const o = data.org || {};
    m.org.name = typeof o.name === 'string' ? o.name : m.org.name;
    m.org.currency = typeof o.currency === 'string' ? o.currency : m.org.currency;
    m.org.threshold = CLASSES.slice(0, 3).includes(o.threshold) ? o.threshold : 'B';
    m.org.mode = o.mode === 'light' ? 'light' : 'advanced';
    m.org.mature = !!o.mature;
    m.org.criticalInfra = !!o.criticalInfra;
    m.org.itView = o.itView === 'CIIAA' ? 'CIIAA' : 'CIA';
    m.org.availabilityRef = WINDOWS.includes(o.availabilityRef) ? o.availabilityRef : '1w';
    if (Array.isArray(o.scale)) m.org.scale = DEFAULT_SCALE.map((d) => {
      const s = o.scale.find((x) => x && x.cls === d.cls) || {};
      return { cls: d.cls, label: typeof s.label === 'string' ? s.label : d.label, desc: typeof s.desc === 'string' ? s.desc : d.desc,
               amount: typeof s.amount === 'number' && isFinite(s.amount) ? s.amount : null };
    });
    const str = (v) => (typeof v === 'string' ? v : '');
    const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
    m.products = data.products.filter((p) => p && p.id && p.name).map((p) => {
      const bm = p.businessModel || {}; const rk = p.risk || {};
      return {
        id: p.id, name: p.name, kind: p.kind === 'generic' ? 'generic' : 'product', desc: str(p.desc), owner: str(p.owner),
        critical: !!p.critical, criticalNote: str(p.criticalNote),
        businessModel: { markets: str(bm.markets), clients: str(bm.clients), channels: str(bm.channels), licence: str(bm.licence) },
        risk: { owner: str(rk.owner), appetite: str(rk.appetite), reviewDate: str(rk.reviewDate), revenue: num(rk.revenue), customers: num(rk.customers),
                kris: (Array.isArray(rk.kris) ? rk.kris : []).filter((k) => k && typeof k === 'object').map((k) => ({
                  id: str(k.id) || newId('k'), name: str(k.name), appetite: str(k.appetite), tolerance: str(k.tolerance), value: str(k.value) })) },
        obligations: (Array.isArray(p.obligations) ? p.obligations : []).filter((o) => o && typeof o === 'object').map((o) => ({
          ...newObligation(o), id: str(o.id) || newId('ob'), impact: validCls(o.impact, false), owner: str(o.owner), note: str(o.note),
          processIds: Array.isArray(o.processIds) ? o.processIds.filter((x) => typeof x === 'string') : [],
          infoIds: Array.isArray(o.infoIds) ? o.infoIds.filter((x) => typeof x === 'string') : [], minClass: validCls(o.minClass, false),
          excluded: Array.isArray(o.excluded) ? o.excluded.filter((x) => typeof x === 'string') : [],
          included: Array.isArray(o.included) ? o.included.filter((x) => typeof x === 'string') : [] })),
      };
    });
    const pid = new Set(m.products.map((p) => p.id));
    m.processes = (data.processes || []).filter((p) => p && p.id && p.name && pid.has(p.productId)).map((p) => ({
      id: p.id, productId: p.productId, name: p.name, stage: STAGES.some((s) => s.id === p.stage) ? p.stage : null,
      desc: str(p.desc), owner: str(p.owner), ratedBy: str(p.ratedBy), reviewDate: str(p.reviewDate), critical: !!p.critical,
      systems: Array.isArray(p.systems) ? p.systems : [], services: Array.isArray(p.services) ? p.services : [] }));
    const prid = new Set(m.processes.map((p) => p.id));
    for (const p of m.products) for (const o of p.obligations) o.processIds = [...new Set(o.processIds)].filter((id) => m.processes.some((x) => x.id === id && x.productId === p.id));
    m.information = (data.information || []).filter((i) => i && i.id && i.name).map((i) => ({ id: i.id, name: i.name, desc: str(i.desc), owner: str(i.owner), override: cleanOverride(i.override) }));
    const iid = new Set(m.information.map((i) => i.id));
    m.functions = (data.functions || []).filter((f) => f && f.id && f.name && prid.has(f.processId)).map((f) => ({
      id: f.id, processId: f.processId, name: f.name, desc: str(f.desc), owner: str(f.owner), critical: !!f.critical,
      uses: (f.uses || []).filter((u) => u && iid.has(u.infoId)).map((u) => ({ infoId: u.infoId, usage: USAGES.includes(u.usage) ? u.usage : 'use' })) }));
    const fid = new Set(m.functions.map((f) => f.id));
    for (const [k, r] of Object.entries(data.ratings || {})) {
      if (!r || !fid.has(r.functionId) || !iid.has(r.infoId) || !CODES.includes(r.code)) continue;
      m.ratings[ratingKey(r.functionId, r.infoId, r.code)] = {
        functionId: r.functionId, infoId: r.infoId, code: r.code, text: str(r.text), textEdited: !!r.textEdited,
        cls: validCls(r.cls, true), profile: cleanProfile(r.profile), rto: WINDOWS.includes(r.rto) || r.rto === '<1h' ? r.rto : null,
        rationale: str(r.rationale), tags: Array.isArray(r.tags) ? r.tags.filter((t) => TAGS.includes(t)) : [],
        quant: r.quant && typeof r.quant === 'object' ? cleanQuant(r.quant) : {} };
    }
    m.itServices = (data.itServices || []).filter((s) => s && s.id && s.name).map((s) => ({ id: s.id, name: s.name, desc: str(s.desc), owner: str(s.owner), override: cleanOverride(s.override), ...(s.accessControl ? { accessControl: true } : {}) }));
    const svc = new Set(m.itServices.map((s) => s.id));
    m.dataObjects = (data.dataObjects || []).filter((d) => d && d.id && d.name).map((d) => ({
      id: d.id, name: d.name, desc: str(d.desc), itServiceId: svc.has(d.itServiceId) ? d.itServiceId : null,
      realises: [...new Set((d.realises || []).filter((x) => iid.has(x)))], override: cleanOverride(d.override) }));
    const did = new Set(m.dataObjects.map((d) => d.id));
    const sid = new Set((data.systems || []).filter((s) => s && s.id).map((s) => s.id));
    m.systems = (data.systems || []).filter((s) => s && s.id && s.name).map((s) => ({
      id: s.id, name: s.name, desc: str(s.desc), type: SYSTEM_TYPES.includes(s.type) ? s.type : 'application', owner: str(s.owner),
      sphere: SPHERES.includes(s.sphere) ? s.sphere : '@Org', itServiceId: svc.has(s.itServiceId) ? s.itServiceId : null,
      data: (s.data || []).filter((l) => l && did.has(l.dataId)).map((l) => ({ dataId: l.dataId, role: INFO_ROLES.includes(l.role) ? l.role : 'stores' })),
      runsOn: (s.runsOn || []).filter((x) => sid.has(x) && x !== s.id),
      calls: [...new Set((s.calls || []).filter((x) => sid.has(x) && x !== s.id))],
      failureCauses: Object.fromEntries(FAILURE_CAUSES.filter((c) => s.failureCauses && typeof s.failureCauses[c.id] === 'boolean').map((c) => [c.id, s.failureCauses[c.id]])),
      roles: Object.fromEntries(SYSTEM_ROLE_ATTRS.map((a) => [a.id, !!(s.roles && s.roles[a.id])])),
      clusters: Object.fromEntries(CLUSTERS.filter((c) => s.clusters && typeof s.clusters[c.id] === 'boolean').map((c) => [c.id, s.clusters[c.id]])),
      ...(s.accessControl ? { accessControl: true } : {}),
      override: cleanOverride(s.override) }));
    // a process names the systems that implement its functions; no function ids = all of them
    const sysIds = new Set(m.systems.map((x) => x.id));
    for (const p of m.processes) {
      const own = new Set(m.functions.filter((x) => x.processId === p.id).map((x) => x.id));
      const seen = new Set();
      p.systems = p.systems.filter((l) => l && sysIds.has(l.systemId) && !seen.has(l.systemId) && seen.add(l.systemId))
        .map((l) => ({ systemId: l.systemId, functionIds: [...new Set((l.functionIds || []).filter((x) => own.has(x)))], ...(l.enabling ? { enabling: true } : {}) }));
      const seenSvc = new Set();
      p.services = p.services.filter((l) => l && svc.has(l.serviceId) && !seenSvc.has(l.serviceId) && seenSvc.add(l.serviceId))
        .map((l) => ({ serviceId: l.serviceId, functionIds: [...new Set((l.functionIds || []).filter((x) => own.has(x)))], ...(l.enabling ? { enabling: true } : {}) }));
    }
    for (const p of m.products) for (const o of p.obligations) {
      o.infoIds = [...new Set(o.infoIds)].filter((x) => iid.has(x));
      o.excluded = [...new Set(o.excluded)].filter((k) => m.ratings[k]);
      o.included = [...new Set(o.included)].filter((k) => m.ratings[k]);
    }
    if (Array.isArray(data.chains)) m.chains = data.chains; // v2 hook: carried, not interpreted
    return m;
  }

  function cleanOverride(o) {
    const out = {};
    if (!o || typeof o !== 'object') return out;
    for (const code of CODES) {
      const v = o[code];
      if (!v || typeof v !== 'object') continue;
      const reason = typeof v.reason === 'string' ? v.reason : '';
      const f = v.from && typeof v.from === 'object' ? v.from : null;
      const from = f ? (isProfileCode(code) ? { from: { profile: cleanProfile(f.profile) } } : { from: { cls: validCls(f.cls, true) } }) : {};
      if (isProfileCode(code)) { const p = cleanProfile(v.profile); if (Object.keys(p).length) out[code] = { profile: p, reason, ...from }; }
      else { const c = validCls(v.cls, false); if (c) out[code] = { cls: c, reason, ...from }; }
    }
    return out;
  }
  function cleanQuant(q) {
    const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
    const out = { loss: num(q.loss), customers: num(q.customers), metric: num(q.metric), metricLabel: typeof q.metricLabel === 'string' ? q.metricLabel : '' };
    if (q.lossByWindow && typeof q.lossByWindow === 'object') {
      out.lossByWindow = {};
      for (const w of WINDOWS) { const v = num(q.lossByWindow[w]); if (v != null) out.lossByWindow[w] = v; }
    }
    return out;
  }

  // ─── "in my words" outline ──────────────────────────────────────────────────────

  function stageFromMarker(t) {
    const k = norm(t);
    const s = STAGES.find((x) => x.id === k || norm(x.label) === k);
    return s ? s.id : null;
  }

  // Trailing [markers] on a name: "Payments [critical]", "Daily close [pos, critical]". Returns the
  // bare name, the critical flag, the stage (process lines only) and any unknown marker.
  const CRITICAL_TOKENS = ['critical', '!', 'crit'];
  function takeMarkers(name, allowStage) {
    let n = name;
    const tokens = [];
    let mk;
    while ((mk = /\s*\[([^\]]*)\]\s*$/.exec(n))) { tokens.unshift(...mk[1].split(',').map((t) => t.trim()).filter(Boolean)); n = n.slice(0, mk.index); }
    const out = { name: n.trim(), critical: false, stage: null, unknown: [] };
    for (const t of tokens) {
      if (CRITICAL_TOKENS.includes(norm(t))) out.critical = true;
      else if (allowStage && stageFromMarker(t)) out.stage = stageFromMarker(t);
      else out.unknown.push(t);
    }
    return out;
  }
  const markerHelp = (allowStage) => `use [critical]${allowStage ? ` or a stage (${STAGES.map((s) => s.id).join(', ')})` : ''}`;

  // Levels: 0 product/service (or "Generic: …" group) · 1 process · 2 function [: info, info]
  function parseOutline(text) {
    const errors = [];
    const tree = [];
    const stack = []; // { indent, level, node, childIndent }
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
      const line = i + 1;
      const expanded = raw.replace(/\t/g, '    ');
      const trimmed = expanded.trim();
      if (!trimmed || trimmed.startsWith('//')) return;
      const indent = expanded.length - expanded.trimStart().length;
      while (stack.length && stack[stack.length - 1].indent > indent) stack.pop();
      let level;
      if (!stack.length) level = 0;
      else {
        const top = stack[stack.length - 1];
        if (top.indent === indent) { level = top.level; stack.pop(); }
        else {
          if (top.childIndent != null && top.childIndent !== indent) {
            errors.push({ line, msg: 'indentation does not line up with the lines above it' });
            return;
          }
          level = top.level + 1;
        }
      }
      if (level > 2) { errors.push({ line, msg: 'too deep: the outline has three levels (product › process › function)' }); return; }
      const body = trimmed.replace(/^[-*•]\s+/, '');
      const colon = body.indexOf(':');
      let name = colon >= 0 ? body.slice(0, colon).trim() : body;
      const after = colon >= 0 ? body.slice(colon + 1) : '';
      let node;
      if (level === 0) {
        const generic = /^generic$/i.test(name);
        if (colon >= 0 && !generic) { errors.push({ line, msg: 'information belongs on a function line (third level); a product line takes no ":"' }); return; }
        const mk = takeMarkers(generic ? after : name, false);
        if (mk.unknown.length) { errors.push({ line, msg: `unknown marker [${mk.unknown.join(', ')}] — ${markerHelp(false)}` }); return; }
        name = mk.name || (generic ? 'Generic core processes' : '');
        if (!name) { errors.push({ line, msg: 'empty name' }); return; }
        const kind = generic ? 'generic' : 'product';
        node = tree.find((p) => norm(p.name) === norm(name) && p.kind === kind);
        if (!node) { node = { name, kind, line, critical: false, processes: [] }; tree.push(node); }
        if (mk.critical) node.critical = true;
      } else if (level === 1) {
        if (colon >= 0) { errors.push({ line, msg: 'information belongs on a function line (third level); a process line takes no ":"' }); return; }
        const mk = takeMarkers(name, true);
        if (mk.unknown.length) { errors.push({ line, msg: `unknown marker [${mk.unknown.join(', ')}] — ${markerHelp(true)}` }); return; }
        name = mk.name;
        if (!name) { errors.push({ line, msg: 'empty process name' }); return; }
        const parent = stack[stack.length - 1].node;
        node = parent.processes.find((p) => norm(p.name) === norm(name));
        if (!node) { node = { name, line, stage: mk.stage, critical: false, functions: [] }; parent.processes.push(node); }
        else if (mk.stage) node.stage = mk.stage;
        if (mk.critical) node.critical = true;
      } else {
        const mk = takeMarkers(name, false);
        if (mk.unknown.length) { errors.push({ line, msg: `unknown marker [${mk.unknown.join(', ')}] — ${markerHelp(false)}` }); return; }
        name = mk.name;
        if (!name) { errors.push({ line, msg: 'empty function name' }); return; }
        const parent = stack[stack.length - 1].node;
        node = parent.functions.find((f) => norm(f.name) === norm(name));
        if (!node) { node = { name, line, critical: false, info: [] }; parent.functions.push(node); }
        if (mk.critical) node.critical = true;
        for (const inf of after.split(/[,;]/).map((s) => s.trim()).filter(Boolean)) {
          if (!node.info.some((x) => norm(x) === norm(inf))) node.info.push(inf);
        }
      }
      if (stack.length) stack[stack.length - 1].childIndent = indent;
      stack.push({ indent, level, node, childIndent: null });
    });
    return { tree, errors };
  }

  // Merge a parsed outline into the model by name path. Adds what is missing, never deletes;
  // merging the same outline twice changes nothing.
  function mergeOutline(model, tree) {
    const m = JSON.parse(JSON.stringify(model));
    const added = { products: 0, processes: 0, functions: 0, information: 0, uses: 0 };
    for (const p of tree) {
      let prod = m.products.find((x) => norm(x.name) === norm(p.name) && x.kind === p.kind);
      if (!prod) { prod = newProduct(p.name, p.kind); m.products.push(prod); added.products++; }
      if (p.critical) prod.critical = true; // a marker sets the flag; it never clears one
      for (const pr of p.processes) {
        let proc = m.processes.find((x) => x.productId === prod.id && norm(x.name) === norm(pr.name));
        if (proc && pr.stage && p.kind === 'product') proc.stage = pr.stage;
        if (!proc) {
          proc = { id: newId('pr'), productId: prod.id, name: pr.name, stage: p.kind === 'product' ? pr.stage || detectStage(pr.name) : null, desc: '', owner: '', ratedBy: '', reviewDate: '', critical: false };
          m.processes.push(proc); added.processes++;
        }
        if (pr.critical) proc.critical = true;
        for (const f of pr.functions) {
          let fn = m.functions.find((x) => x.processId === proc.id && norm(x.name) === norm(f.name));
          if (!fn) { fn = { id: newId('f'), processId: proc.id, name: f.name, desc: '', owner: '', critical: false, uses: [] }; m.functions.push(fn); added.functions++; }
          if (f.critical) fn.critical = true;
          for (const iname of f.info) {
            let info = m.information.find((x) => norm(x.name) === norm(iname));
            if (!info) { info = { id: newId('i'), name: iname, desc: '', owner: '', override: {} }; m.information.push(info); added.information++; }
            if (!fn.uses.some((u) => u.infoId === info.id)) { fn.uses.push({ infoId: info.id, usage: 'use' }); added.uses++; }
          }
        }
      }
    }
    return { model: m, added };
  }

  // Merge an IT layer (a template's `it`) into the model by name. Adds what is missing, never
  // deletes; merging twice changes nothing. Names are matched exactly, or by a unique prefix
  // (products, processes, functions). spec: { services: [{ name, desc,
  //   data: [[name, [information names]]],
  //   systems: [{ name, type, sphere, desc, roles: [attr ids], stores|processes|transmits: [data names], runsOn: [system names], calls: [system names] }],
  //   supports: [[product, process, [functions]?]] }] }
  // → { model, added, missing: [unresolved names] }
  // opts.onlySupported: skip a service none of whose process links resolves (a template loaded
  // with fewer products) and a data object none of whose information exists; skipped names are
  // not reported as missing.
  function mergeIT(model, spec, opts) {
    const m = JSON.parse(JSON.stringify(model));
    const only = !!(opts && opts.onlySupported);
    const added = { itServices: 0, dataObjects: 0, systems: 0, links: 0 };
    const missing = [];
    const pick = (list, key) => {
      const k = norm(key);
      const exact = list.filter((x) => norm(x.name) === k);
      if (exact.length === 1) return exact[0];
      const pre = list.filter((x) => norm(x.name).startsWith(k));
      return pre.length === 1 ? pre[0] : null;
    };
    const byName = (list, name) => list.find((x) => norm(x.name) === norm(name));
    const resolves = ([pname, prname]) => { const prod = pick(m.products, pname); return !!(prod && pick(m.processes.filter((x) => x.productId === prod.id), prname)); };
    const services = ((spec && spec.services) || []).filter((sv) => !only || !(sv.supports || []).length || sv.supports.some(resolves));
    const skippedData = new Set();
    const skippedSystems = new Set(only ? ((spec && spec.services) || []).filter((sv) => !services.includes(sv)).flatMap((sv) => (sv.systems || []).map((x) => norm(x.name))) : []);
    for (const sv of only ? (spec && spec.services) || [] : []) for (const [dname, infos] of sv.data || []) {
      if (!services.includes(sv) || !(infos || []).some((i) => byName(m.information, i))) skippedData.add(norm(dname));
    }
    // pass 1: services, data objects, systems
    for (const sv of services) {
      let svc = byName(m.itServices, sv.name);
      if (!svc) { svc = { id: newId('svc'), name: sv.name, desc: sv.desc || '', owner: sv.owner || '', override: {}, ...(sv.accessControl ? { accessControl: true } : {}) }; m.itServices.push(svc); added.itServices++; }
      for (const [dname, infos] of sv.data || []) {
        if (skippedData.has(norm(dname))) continue;
        let d = byName(m.dataObjects, dname);
        if (!d) { d = { id: newId('d'), name: dname, desc: '', itServiceId: svc.id, realises: [], override: {} }; m.dataObjects.push(d); added.dataObjects++; }
        for (const iname of infos || []) {
          const info = byName(m.information, iname);
          if (!info) { if (!only) missing.push('information: ' + iname); continue; }
          if (!d.realises.includes(info.id)) d.realises.push(info.id);
        }
      }
      for (const x of sv.systems || []) {
        if (byName(m.systems, x.name)) continue;
        m.systems.push({ id: newId('s'), name: x.name, desc: x.desc || '', type: SYSTEM_TYPES.includes(x.type) ? x.type : 'application', owner: '',
          sphere: SPHERES.includes(x.sphere) ? x.sphere : '@Org', itServiceId: svc.id, data: [], runsOn: [], calls: [], failureCauses: {}, clusters: {},
          roles: Object.fromEntries(SYSTEM_ROLE_ATTRS.map((a) => [a.id, (x.roles || []).includes(a.id)])), ...(x.accessControl ? { accessControl: true } : {}), override: {} });
        added.systems++;
      }
    }
    // the products this template speaks about: those its supports resolve to
    const tplProducts = new Set();
    for (const sv of services) for (const [pname] of sv.supports || []) { const prod = pick(m.products, pname); if (prod) tplProducts.add(prod.id); }
    // pass 2: data links, runs on, calls, process links (names may point forward)
    for (const sv of services) {
      const svc = byName(m.itServices, sv.name);
      for (const x of sv.systems || []) {
        const sys = byName(m.systems, x.name);
        for (const role of INFO_ROLES) for (const dname of x[role] || []) {
          const d = byName(m.dataObjects, dname);
          if (!d) { if (!skippedData.has(norm(dname))) missing.push('data object: ' + dname); continue; }
          if (!sys.data.some((l) => l.dataId === d.id)) sys.data.push({ dataId: d.id, role });
        }
        for (const [field, list] of [['runsOn', x.runsOn], ['calls', x.calls]]) for (const tname of list || []) {
          const t = byName(m.systems, tname);
          if (!t || t.id === sys.id) { if (!skippedSystems.has(norm(tname))) missing.push('system: ' + tname); continue; }
          sys[field] = sys[field] || [];
          if (!sys[field].includes(t.id)) sys[field].push(t.id);
        }
      }
      for (const [pname, prname, fnames] of sv.supports || []) {
        const prod = pick(m.products, pname);
        const proc = prod && pick(m.processes.filter((x) => x.productId === prod.id), prname);
        if (!proc) { if (!only) missing.push('process: ' + pname + ' › ' + prname); continue; }
        const own = m.functions.filter((x) => x.processId === proc.id);
        const fids = [];
        for (const fname of fnames || []) {
          const fx = pick(own, fname);
          if (!fx) { missing.push('function: ' + proc.name + ' › ' + fname); continue; }
          fids.push(fx.id);
        }
        if (fnames && fnames.length && !fids.length) continue;   // never widen to all functions by mistake
        proc.services = proc.services || [];
        const link = proc.services.find((l) => l.serviceId === svc.id);
        if (!link) { proc.services.push({ serviceId: svc.id, functionIds: fids, ...(sv.enabling ? { enabling: true } : {}) }); added.links++; }
        else if (link.functionIds.length) link.functionIds = fids.length ? [...new Set(link.functionIds.concat(fids))] : [];
      }
      // supportsAll: every process of the template's products (e.g. identity and access management);
      // enabling: the links are confirmed enabling-service links (the service holds none of the information)
      if (sv.supportsAll) for (const proc of m.processes.filter((x) => tplProducts.has(x.productId))) {
        proc.services = proc.services || [];
        const link = proc.services.find((l) => l.serviceId === svc.id);
        if (!link) { proc.services.push({ serviceId: svc.id, functionIds: [], ...(sv.enabling ? { enabling: true } : {}) }); added.links++; }
        else { link.functionIds = []; if (sv.enabling) link.enabling = true; }
      }
    }
    return { model: m, added, missing };
  }

  // Merge a template's obligations: [{ product, regime, ref, processes: [names], infos: [names] }].
  // Each points at a library duty (regime + ref) and is attached to the product, linked to the
  // named processes and information. Idempotent: a product never gets the same duty twice.
  // opts.onlySupported: products not in the model are skipped silently.
  function mergeObligations(model, list, opts) {
    const m = JSON.parse(JSON.stringify(model));
    const only = !!(opts && opts.onlySupported);
    const missing = [];
    let added = 0;
    const pick = (xs, key) => {
      const k = norm(key);
      const exact = xs.filter((x) => norm(x.name) === k);
      if (exact.length === 1) return exact[0];
      const pre = xs.filter((x) => norm(x.name).startsWith(k));
      return pre.length === 1 ? pre[0] : null;
    };
    for (const t of list || []) {
      const prod = pick(m.products, t.product);
      if (!prod) { if (!only) missing.push('product: ' + t.product); continue; }
      const libo = OBLIGATION_LIBRARY.find((o) => o.regime === t.regime && o.ref === t.ref);
      if (!libo) { missing.push('library: ' + t.regime + ' ' + t.ref); continue; }
      if (prod.obligations.some((o) => o.regime === libo.regime && o.ref === libo.ref && o.duty === libo.duty)) continue;
      const o = newObligation(libo);
      for (const pn of t.processes || []) {
        const pr = pick(m.processes.filter((x) => x.productId === prod.id), pn);
        if (!pr) { missing.push('process: ' + prod.name + ' › ' + pn); continue; }
        if (!o.processIds.includes(pr.id)) o.processIds.push(pr.id);
      }
      for (const iname of t.infos || []) {
        const info = m.information.find((x) => norm(x.name) === norm(iname));
        if (!info) { missing.push('information: ' + iname); continue; }
        if (!o.infoIds.includes(info.id)) o.infoIds.push(info.id);
      }
      prod.obligations.push(o);
      added++;
    }
    return { model: m, added, missing };
  }

  function modelToOutline(model) {
    const out = [];
    const marks = (list) => (list.length ? ` [${list.join(', ')}]` : '');
    for (const p of model.products) {
      const pm = marks(p.critical ? ['critical'] : []);
      out.push(p.kind === 'generic' ? `Generic: ${p.name}${pm}` : `${p.name}${pm}`);
      for (const pr of model.processes.filter((x) => x.productId === p.id)) {
        const tok = [];
        if (p.kind === 'product' && pr.stage && pr.stage !== detectStage(pr.name)) tok.push(pr.stage);
        if (pr.critical) tok.push('critical');
        out.push(`  ${pr.name}${marks(tok)}`);
        for (const f of model.functions.filter((x) => x.processId === pr.id)) {
          const info = f.uses.map((u) => (model.information.find((i) => i.id === u.infoId) || {}).name).filter(Boolean);
          out.push(`    ${f.name}${marks(f.critical ? ['critical'] : [])}${info.length ? ': ' + info.join(', ') : ''}`);
        }
      }
    }
    return out.join('\n');
  }

  // A soft hint, never a block: a business risk event describes the process-level outcome; the
  // cause (cluster), the actor and the mechanism belong to the layers below (Axiom III, Axiom IV).
  const CAUSE_WORDS = ['hacker', 'attacker', 'cyber ?attack', 'malware', 'ransomware', 'phishing', 'exploit', 'virus', 'trojan',
    'ddos', 'insider', 'criminal', 'stolen credential', 'social engineering', 'man[- ]in[- ]the[- ]middle', 'vulnerabilit'];
  const CAUSE_RE = new RegExp('\\b(' + CAUSE_WORDS.join('|') + ')', 'gi');
  function lintEventText(text) {
    const found = new Set();
    for (const m of String(text || '').matchAll(CAUSE_RE)) found.add(m[0].toLowerCase());
    return [...found];
  }

  // ─── ratings, profiles, MTPD ────────────────────────────────────────────────────

  function eventText(code, functionName, infoName) {
    const t = EVENT_TEMPLATES[code] || '';
    const s = t.replace('{function}', functionName || 'the function').replace('{information}', infoName || 'the information');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function isMonotonic(profile) {
    let prev = -1;
    for (const w of WINDOWS) {
      const c = profile && profile[w];
      if (c == null) continue;
      if (sev(c) < prev) return false;
      prev = sev(c);
    }
    return true;
  }
  const profileComplete = (profile) => !!profile && WINDOWS.every((w) => validCls(profile[w], true)) && isMonotonic(profile);
  // The class of a time profile: the worst class up to and including the reference window
  // (org.availabilityRef; without one, over the whole profile — on a complete, monotonic profile
  // that is the 1 w class).
  const refWindows = (ref) => (ref && WINDOWS.includes(ref) ? WINDOWS.slice(0, WINDOWS.indexOf(ref) + 1) : WINDOWS);
  const profileWorst = (profile, ref) => worstOf(refWindows(ref).map((w) => profile && profile[w]));

  // index into WINDOWS of the first window reaching the threshold; WINDOWS.length = "> 1 w"; null = no data
  function mtpdIndex(profile, threshold) {
    if (!profile || !WINDOWS.some((w) => profile[w])) return null;
    const i = WINDOWS.findIndex((w) => atLeast(profile[w], threshold));
    return i < 0 ? WINDOWS.length : i;
  }
  const mtpdLabel = (idx) => (idx == null ? '—' : idx >= WINDOWS.length ? '> 1 w' : '< ' + WINDOW_LABELS[WINDOWS[idx]]);
  // RTO default: the window before the MTPD; '<1h' when the MTPD is already the first window
  function defaultRto(profile, threshold) {
    const i = mtpdIndex(profile, threshold);
    if (i == null || i >= WINDOWS.length) return null;
    return i === 0 ? '<1h' : WINDOWS[i - 1];
  }
  const rtoIndex = (rto) => (rto === '<1h' ? -1 : WINDOWS.indexOf(rto));
  const rtoLabel = (rto) => (rto == null ? '—' : rto === '<1h' ? '< 1 h' : WINDOW_LABELS[rto]);
  function rtoValid(rto, profile, threshold) {
    if (rto == null) return true;
    const m = mtpdIndex(profile, threshold);
    if (m == null || m >= WINDOWS.length) return true;
    return rtoIndex(rto) < m;
  }

  // the class of a rated event; Av / Ac at the reference window (ref = org.availabilityRef)
  function ratingWorst(r, ref) {
    if (!r) return null;
    if (r.cls === 'NR') return 'NR';
    return isProfileCode(r.code) ? profileWorst(r.profile, ref) : r.cls || null;
  }
  // true when the event has any real impact across the full profile (independent of availabilityRef)
  const ratingHasImpact = (r) => sev(ratingWorst(r)) > 0;
  function ratingDone(r) {
    if (!r) return false;
    if (r.cls === 'NR') return true;
    return isProfileCode(r.code) ? profileComplete(r.profile) : CLASSES.includes(r.cls);
  }
  const effectiveCls = (v) => worstOf([v && v.cls, v && v.regCls]);

  // ─── Light ↔ Advanced helpers (same tlctc-bia/1 data model) ─────────────────────
  const ciaParts = (code) => (code === 'I' ? ['Ii', 'If'] : code === 'A' ? ['Av', 'Ac'] : [code]);
  const sameProfile = (a, b) => WINDOWS.every((w) => ((a || {})[w] || null) === ((b || {})[w] || null));
  function isAccessControlSystem(model, sys) {
    if (!sys) return false;
    if (sys.accessControl) return true;
    if (!sys.itServiceId) return false;
    const sv = (model.itServices || []).find((x) => x.id === sys.itServiceId);
    return !!(sv && sv.accessControl);
  }
  // Light mode links business information straight to IT systems via a transparent 1:1 data object.
  function ensureDataForInfo(model, infoId) {
    let d = model.dataObjects.find((x) => x.realises.length === 1 && x.realises[0] === infoId);
    if (!d) {
      const info = model.information.find((i) => i.id === infoId);
      d = { id: newId('d'), name: info ? info.name : 'Data object', desc: '', itServiceId: null, realises: [infoId], override: {} };
      model.dataObjects.push(d);
    }
    return d;
  }
  // Read a C · I · A view over the canonical five leaf ratings (C, Ii, If, Av, Ac) without losing splits.
  function readCiaRating(model, functionId, infoId, parentCode) {
    const parts = ciaParts(parentCode);
    const rs = parts.map((c) => model.ratings[ratingKey(functionId, infoId, c)] || null);
    const ref = model.org.availabilityRef;
    if (parentCode === 'C') {
      const r = rs[0];
      return { code: 'C', cls: r ? r.cls : null, profile: {}, rto: null, done: ratingDone(r), partial: false, split: false,
               parts: { C: r }, rationale: (r && r.rationale) || '', tags: (r && r.tags) ? r.tags.slice() : [],
               text: (r && r.textEdited && r.text) ? r.text : '', textEdited: !!(r && r.textEdited) };
    }
    if (parentCode === 'I') {
      const [r1, r2] = rs;
      const d1 = ratingDone(r1); const d2 = ratingDone(r2);
      const split = d1 && d2 && r1.cls !== r2.cls;
      const cls = worstOf([r1 && r1.cls, r2 && r2.cls]);
      const base = r1 || r2;
      return { code: 'I', cls, profile: {}, rto: null, done: d1 && d2, partial: d1 !== d2, split,
               parts: { Ii: r1, If: r2 }, rationale: (base && base.rationale) || '', tags: (base && base.tags) ? base.tags.slice() : [],
               text: (base && base.textEdited && base.text) ? base.text : '', textEdited: !!(base && base.textEdited) };
    }
    // parentCode === 'A'
    const [r1, r2] = rs;
    const d1 = ratingDone(r1); const d2 = ratingDone(r2);
    const bothNR = !!(r1 && r2 && r1.cls === 'NR' && r2.cls === 'NR');
    const oneNR = (r1 && r1.cls === 'NR') !== (r2 && r2.cls === 'NR');
    const split = d1 && d2 && (oneNR || (!bothNR && !sameProfile(r1.profile, r2.profile)));
    const profile = {};
    if (!bothNR) for (const w of WINDOWS) {
      const c = worstOf([r1 && r1.cls !== 'NR' && r1.profile && r1.profile[w], r2 && r2.cls !== 'NR' && r2.profile && r2.profile[w]]);
      if (c) profile[w] = c;
    }
    const cls = bothNR ? 'NR' : (Object.keys(profile).length ? profileWorst(profile, ref) : ((r1 && r1.cls === 'NR') || (r2 && r2.cls === 'NR') ? 'NR' : null));
    const rtos = [r1 && r1.rto, r2 && r2.rto].filter(Boolean).sort((a, b) => rtoIndex(a) - rtoIndex(b));
    const base = r1 || r2;
    return { code: 'A', cls, profile, rto: rtos[0] || null, done: d1 && d2, partial: d1 !== d2, split,
             parts: { Av: r1, Ac: r2 }, rationale: (base && base.rationale) || '', tags: (base && base.tags) ? base.tags.slice() : [],
             text: (base && base.textEdited && base.text) ? base.text : '', textEdited: !!(base && base.textEdited) };
  }
  // Write a C · I · A edit onto the underlying canonical leaf ratings (mutates model).
  function writeCiaRating(model, functionId, infoId, parentCode, patch) {
    for (const c of ciaParts(parentCode)) {
      const k = ratingKey(functionId, infoId, c);
      if (!model.ratings[k]) model.ratings[k] = { functionId, infoId, code: c, text: '', textEdited: false, cls: null, profile: {}, rto: null, rationale: '', tags: [], quant: {} };
      const r = model.ratings[k];
      if (Object.prototype.hasOwnProperty.call(patch, 'cls')) r.cls = patch.cls;
      if (Object.prototype.hasOwnProperty.call(patch, 'profile')) r.profile = { ...(patch.profile || {}) };
      if (Object.prototype.hasOwnProperty.call(patch, 'rto')) r.rto = patch.rto;
      if (Object.prototype.hasOwnProperty.call(patch, 'rationale')) r.rationale = patch.rationale;
      if (Object.prototype.hasOwnProperty.call(patch, 'tags')) r.tags = (patch.tags || []).slice();
      if (Object.prototype.hasOwnProperty.call(patch, 'textEdited')) {
        r.textEdited = !!patch.textEdited;
        r.text = patch.textEdited ? (patch.text || '') : '';
      }
    }
  }
  // Detect whether the model uses Advanced-only features (all kept intact if switching back to Light).
  function hasAdvancedFeatures(model) {
    const details = [];
    let splits = 0;
    for (const f of model.functions) for (const u of f.uses) {
      if (readCiaRating(model, f.id, u.infoId, 'I').split) splits++;
      if (readCiaRating(model, f.id, u.infoId, 'A').split) splits++;
    }
    if (splits) details.push(`${splits} split Ii/If or Av/Ac rating(s)`);
    if (model.itServices.length) details.push(`${model.itServices.length} IT service(s)`);
    const multiData = model.dataObjects.filter((d) => d.realises.length > 1).length;
    if (multiData) details.push(`${multiData} multi-information data object(s)`);
    const obls = model.products.reduce((a, p) => a + (p.obligations || []).length, 0);
    if (obls) details.push(`${obls} compliance obligation(s)`);
    const calls = model.systems.reduce((a, s) => a + (s.calls || []).length, 0);
    if (calls) details.push(`${calls} API call link(s)`);
    if (model.org.mature) details.push('quantitative (mature) mode');
    return { any: details.length > 0, details };
  }

  // Mature mode: amount thresholds read "from this amount on"; the worst class whose threshold is met
  function suggestClass(amount, scale) {
    if (typeof amount !== 'number' || !isFinite(amount)) return null;
    const withAmount = (scale || []).filter((s) => typeof s.amount === 'number');
    if (!withAmount.length) return null;
    for (const c of CLASSES) {
      const s = withAmount.find((x) => x.cls === c);
      if (s && amount >= s.amount) return c;
    }
    return 'E';
  }
  // classes the user set that disagree with the figure entered (window → {set, suggested})
  function quantMismatch(r, scale) {
    if (!r || !r.quant || r.cls === 'NR') return [];
    const out = [];
    if (isProfileCode(r.code)) {
      for (const w of WINDOWS) {
        const sug = suggestClass(r.quant.lossByWindow && r.quant.lossByWindow[w], scale);
        if (sug && r.profile[w] && r.profile[w] !== sug) out.push({ window: w, set: r.profile[w], suggested: sug });
      }
    } else {
      const sug = suggestClass(r.quant.loss, scale);
      if (sug && r.cls && r.cls !== sug) out.push({ window: null, set: r.cls, suggested: sug });
    }
    return out;
  }

  // ─── inheritance ────────────────────────────────────────────────────────────────

  function fnIndex(model) {
    const procById = new Map(model.processes.map((p) => [p.id, p]));
    return new Map(model.functions.map((f) => [f.id, { fn: f, proc: procById.get(f.processId) }]));
  }

  // one code's value: { cls, profile?, setBy: [sourceId] }
  function combine(code, entries, ref) {
    // entries: [{ source, cls, profile }]
    if (isProfileCode(code)) {
      const profile = {};
      for (const w of WINDOWS) {
        const c = worstOf(entries.map((e) => e.profile && e.profile[w]));
        if (c) profile[w] = c;
      }
      const cls = worstOf(entries.map((e) => e.cls).concat([profileWorst(profile, ref)]));
      const setBy = entries.filter((e) => sev(cls) > 0 && WINDOWS.some((w) => e.profile && e.profile[w] && e.profile[w] === profile[w] && sev(profile[w]) > 0)).map((e) => e.source);
      return { cls, profile, setBy };
    }
    const cls = worstOf(entries.map((e) => e.cls));
    return { cls, setBy: sev(cls) > 0 ? entries.filter((e) => e.cls === cls).map((e) => e.source) : [] };
  }

  // An override sets one code by hand, always with a reason (as BSI IT-Grundschutz):
  //   raise  — the cumulation effect: many dependants together are worse than the worst one. Kept.
  //   lower  — the distribution effect: the object touches only part of what it inherits from.
  //            Lower for scope, never for a control (backup, redundancy): controls lower likelihood,
  //            not impact. A lowering holds only with a reason and only for the inherited value it
  //            was made against (ov.from); when that changes, the maximum returns until the owner
  //            confirms again (lowerHeld: 'reason' | 'stale').
  // The inherited value an override is made against: what overrideFrom() stamps into ov.from.
  function overrideFrom(code, v) {
    return isProfileCode(code) ? { profile: { ...((v && (v.inheritedProfile || v.profile)) || {}) } } : { cls: (v && (v.inheritedCls !== undefined ? v.inheritedCls : v.cls)) || null };
  }
  function sameInherited(code, from, inh) {
    if (isProfileCode(code)) return WINDOWS.every((w) => ((from.profile || {})[w] || null) === ((inh.profile || {})[w] || null));
    return (from.cls || null) === (inh.cls || null);
  }
  function applyOverride(code, inherited, override, ref) {
    const prof = isProfileCode(code);
    const base = { ...inherited, inheritedCls: inherited.cls, ...(prof ? { inheritedProfile: inherited.profile || {} } : {}) };
    const quiet = { raised: false, lowered: false, overridden: false, overrideNoEffect: false, stale: false, lowerHeld: null };
    if (!override || !override[code]) return { ...base, ...quiet };
    const ov = override[code];
    const reason = String(ov.reason || '').trim();
    let wantsLower;
    if (prof) { const ip = inherited.profile || {}; wantsLower = WINDOWS.some((w) => ov.profile[w] && sev(ov.profile[w]) < sev(ip[w])); }
    else wantsLower = sev(ov.cls) < sev(inherited.cls);
    // no stamp: an old raise-only override stays as it was; an unstamped lowering waits for a confirmation
    const stale = ov.from ? !sameInherited(code, ov.from, inherited) : wantsLower;
    const mayLower = wantsLower && !!reason && !stale;
    const lowerHeld = wantsLower && !mayLower ? (!reason ? 'reason' : 'stale') : null;
    let out;
    if (prof) {
      const ip = inherited.profile || {};
      const profile = { ...ip };
      for (const w of WINDOWS) {
        const o = ov.profile[w];
        if (o && (sev(o) > sev(profile[w]) || mayLower)) profile[w] = o;
      }
      // keep the effective profile monotonic: a later window is at least as severe as an earlier one
      let run = null;
      for (const w of WINDOWS) { if (sev(profile[w]) < sev(run) && run) profile[w] = run; run = worstOf([run, profile[w]]); }
      const raised = WINDOWS.some((w) => sev(profile[w]) > sev(ip[w]));
      const lowered = WINDOWS.some((w) => sev(profile[w]) < sev(ip[w]));
      out = { cls: profileWorst(profile, ref), profile, raised, lowered };
    } else {
      const cls = sev(ov.cls) > sev(inherited.cls) || mayLower ? ov.cls : inherited.cls;
      out = { cls, raised: sev(cls) > sev(inherited.cls), lowered: sev(cls) < sev(inherited.cls) };
    }
    return { ...base, ...out, overridden: out.raised || out.lowered, overrideNoEffect: !out.raised && !out.lowered && !lowerHeld,
             stale, lowerHeld, reason: ov.reason, from: ov.from || null };
  }

  // Normative (S5) impact carried side-by-side — never merged into BIA (S2) classes.
  function combineReg(entries) {
    let best = null;
    for (const e of entries) if (e && sev(e.regCls) > sev(best)) best = e.regCls;
    if (sev(best) <= 0) return { regCls: null, regBy: [] };
    const by = new Set();
    for (const e of entries) if (e && e.regCls === best) for (const b of e.regBy || []) by.add(b);
    return { regCls: best, regBy: [...by] };
  }
  // infoId → code → { regCls, regBy: ['Regime Ref'] }
  function obligationInfoImpact(model, links) {
    const lk = links || obligationLinks(model);
    const out = new Map(model.information.map((i) => [i.id, Object.fromEntries(CODES.map((c) => [c, []]))]));
    const put = (infoId, code, impact, label) => {
      if (!impact || !out.has(infoId) || !out.get(infoId)[code]) return;
      out.get(infoId)[code].push({ regCls: impact, regBy: [label] });
    };
    for (const p of model.products) for (const o of p.obligations || []) {
      if (!o.impact) continue;
      const label = [o.regime, o.ref].filter(Boolean).join(' ') || o.duty || 'Obligation';
      // 1. through linked rated BIA events
      for (const l of (lk.byObligation[o.id] || [])) {
        if (!l.linked) continue;
        const r = model.ratings[l.key];
        if (r) put(r.infoId, r.code, o.impact, label);
      }
      // 2. directly scoped information objects (so C duties like BankG Art. 47 / GDPR apply even if BIA C is mild or open)
      const codes = o.codes && o.codes.length ? o.codes : CODES;
      for (const iid of o.infoIds || []) for (const c of codes) put(iid, c, o.impact, label);
    }
    const res = {};
    for (const [iid, byCode] of out.entries()) {
      res[iid] = Object.fromEntries(CODES.map((c) => [c, combineReg(byCode[c])]));
    }
    return res;
  }

  // information id → { codes: { code: { cls, profile?, regCls, regBy, setBy:[functionId], overridden, … } }, usedBy:[functionId] }
  function inheritInformation(model, links) {
    const out = {};
    const regInfo = obligationInfoImpact(model, links);
    const users = new Map(model.information.map((i) => [i.id, []]));
    for (const f of model.functions) for (const u of f.uses) if (users.has(u.infoId)) users.get(u.infoId).push(f.id);
    for (const info of model.information) {
      const usedBy = users.get(info.id);
      const codes = {};
      for (const code of CODES) {
        const entries = [];
        for (const fid of usedBy) {
          const r = model.ratings[ratingKey(fid, info.id, code)];
          if (!r) continue;
          if (r.cls === 'NR') entries.push({ source: fid, cls: 'NR', profile: {} });
          else entries.push({ source: fid, cls: isProfileCode(code) ? null : r.cls, profile: r.profile || {} });
        }
        const reg = (regInfo[info.id] && regInfo[info.id][code]) || { regCls: null, regBy: [] };
        codes[code] = { ...applyOverride(code, combine(code, entries, model.org.availabilityRef), info.override, model.org.availabilityRef), ...reg };
      }
      out[info.id] = { codes, usedBy };
    }
    return out;
  }

  // data object id → { codes } — the maximum over the business information it realises
  function inheritData(model, infoInh) {
    infoInh = infoInh || inheritInformation(model);
    const out = {};
    for (const d of model.dataObjects) {
      const codes = {};
      for (const code of CODES) {
        const rel = d.realises.filter((id) => infoInh[id]);
        const entries = rel.map((id) => ({ source: 'info:' + id, cls: infoInh[id].codes[code].cls, profile: infoInh[id].codes[code].profile }));
        const reg = combineReg(rel.map((id) => infoInh[id].codes[code]));
        codes[code] = { ...applyOverride(code, combine(code, entries, model.org.availabilityRef), d.override, model.org.availabilityRef), ...reg };
      }
      out[d.id] = { codes };
    }
    return out;
  }

  // system id → [{ processId, functionId }]: the functions a system implements (process links;
  // a link without function ids covers every function of the process)
  // For a multi-system IT service linked on a process, only systems authoritatively holding the
  // function's information implement it — avoiding fan-out onto unrelated reporting/copy systems
  // in the same service. Where no system in the service holds the function's information (e.g. an
  // enabling service like IAM, or before data mapping), all systems in the service implement it.
  // A direct system link always applies and wins over the service link.
  const linkedFns = (model, p, l) => (l.functionIds && l.functionIds.length ? l.functionIds : model.functions.filter((x) => x.processId === p.id).map((x) => x.id));
  function implementedFunctions(model) {
    const out = new Map(model.systems.map((x) => [x.id, []]));
    const add = (sid, e) => { if (out.has(sid) && !out.get(sid).some((x) => x.functionId === e.functionId)) out.get(sid).push(e); };
    for (const p of model.processes) for (const l of p.systems || []) for (const fid of linkedFns(model, p, l)) add(l.systemId, { processId: p.id, functionId: fid });
    const bySvc = serviceFunctions(model);
    const dataById = new Map(model.dataObjects.map((d) => [d.id, d]));
    const fnById = new Map(model.functions.map((f) => [f.id, f]));
    // precompute per system the Set of information ids it authoritatively handles (role !== 'copy')
    const authInfos = new Map(model.systems.map((s) => {
      const set = new Set();
      for (const l of s.data) if (l.role !== 'copy') { const d = dataById.get(l.dataId); if (d) for (const iid of d.realises) set.add(iid); }
      return [s.id, set];
    }));
    const sysBySvc = new Map((model.itServices || []).map((sv) => [sv.id, model.systems.filter((s) => s.itServiceId === sv.id)]));
    for (const [svcId, fns] of bySvc.entries()) {
      const svSys = sysBySvc.get(svcId) || [];
      if (!svSys.length) continue;
      for (const e of fns) {
        let targets = svSys;
        if (svSys.length > 1) {
          const fn = fnById.get(e.functionId);
          const uses = fn ? fn.uses.map((u) => u.infoId) : [];
          const holders = svSys.filter((s) => { const ai = authInfos.get(s.id); return uses.some((iid) => ai.has(iid)); });
          if (holders.length) targets = holders;
        }
        for (const s of targets) add(s.id, { ...e, serviceId: svcId });
      }
    }
    return out;
  }

  // IT service id → [{ processId, functionId }]: the functions an IT service supports (process links)
  function serviceFunctions(model) {
    const out = new Map((model.itServices || []).map((x) => [x.id, []]));
    for (const p of model.processes) for (const l of p.services || []) {
      if (!out.has(l.serviceId)) continue;
      for (const fid of linkedFns(model, p, l)) if (!out.get(l.serviceId).some((e) => e.functionId === fid)) out.get(l.serviceId).push({ processId: p.id, functionId: fid });
    }
    return out;
  }

  // Function → IT service dependencies along the two paths, side by side (the consistency check).
  //   derived   the IT services whose data realises information the function uses — the data
  //             object belongs to the service, or a system of the service stores, processes or
  //             transmits it. The IT Architect's data layer: classes already flow this way, per
  //             information (shown dashed; no link needed).
  //   linked    the Business Architect's links (process → IT service, or → a system in a service):
  //             the service carries the function itself and inherits its worst Av/Ac.
  //     holding   linked, and it also holds some of the function's information (the usual case)
  //     enabling  linked, and it holds none of the function's information (identity and access,
  //               network, workflow …): only the link tells the model the function needs it. Listed
  //               for review until a link marks it as a confirmed enabling service (link.enabling).
  //               Only judged once every information the function uses is realised by data —
  //               before that the service may still turn out to hold some of it.
  // → { byFunction: { fnId: { linked, holding, enabling: [{ serviceId, confirmed }], derived: [{ serviceId,
  //     infoIds, dataIds }], pending } }, byProcess: { procId: { derived: [{ serviceId, functionIds,
  //     infoIds }], enabling: [{ serviceId, functionIds, confirmed }] } }, totals }
  function serviceDependencies(model) {
    const svcIds = new Set(model.itServices.map((s) => s.id));
    const dataById = new Map(model.dataObjects.map((d) => [d.id, d]));
    const sysById = new Map(model.systems.map((s) => [s.id, s]));
    const held = new Map(); // info id → service id → Set(data id)
    const put = (infoId, svcId, dataId) => {
      if (!svcIds.has(svcId)) return;
      if (!held.has(infoId)) held.set(infoId, new Map());
      const m = held.get(infoId);
      if (!m.has(svcId)) m.set(svcId, new Set());
      m.get(svcId).add(dataId);
    };
    for (const d of model.dataObjects) if (d.itServiceId) for (const iid of d.realises) put(iid, d.itServiceId, d.id);
    for (const s of model.systems) if (s.itServiceId) for (const l of s.data) { const d = dataById.get(l.dataId); if (d) for (const iid of d.realises) put(iid, s.itServiceId, d.id); }
    const realised = new Set(model.dataObjects.flatMap((d) => d.realises));
    // fn id → service id → [{ processId, field, key }] (the links naming it)
    const linked = new Map(model.functions.map((f) => [f.id, new Map()]));
    const addLink = (fid, sid, src) => {
      if (!linked.has(fid) || !svcIds.has(sid)) return;
      const m = linked.get(fid);
      if (!m.has(sid)) m.set(sid, []);
      m.get(sid).push(src);
    };
    for (const p of model.processes) {
      for (const l of p.services || []) for (const fid of linkedFns(model, p, l)) addLink(fid, l.serviceId, { enabling: !!l.enabling });
      for (const l of p.systems || []) { const s = sysById.get(l.systemId); if (s && s.itServiceId) for (const fid of linkedFns(model, p, l)) addLink(fid, s.itServiceId, { enabling: !!l.enabling }); }
    }
    const byFunction = {};
    const byProcess = Object.fromEntries(model.processes.map((p) => [p.id, { derived: [], enabling: [] }]));
    const totals = { derived: 0, holding: 0, enabling: 0, unconfirmed: 0, pending: 0 };
    for (const f of model.functions) {
      const lk = linked.get(f.id);
      const der = new Map(); // service id → { infoIds, dataIds }
      for (const u of f.uses) for (const [sid, dids] of held.get(u.infoId) || []) {
        if (!der.has(sid)) der.set(sid, { infoIds: new Set(), dataIds: new Set() });
        der.get(sid).infoIds.add(u.infoId);
        for (const d of dids) der.get(sid).dataIds.add(d);
      }
      const pending = f.uses.some((u) => !realised.has(u.infoId));
      const holding = [...lk.keys()].filter((sid) => der.has(sid));
      const enabling = pending ? [] : [...lk.entries()].filter(([sid]) => !der.has(sid)).map(([serviceId, srcs]) => ({ serviceId, confirmed: srcs.some((x) => x.enabling) }));
      const derived = [...der.entries()].filter(([sid]) => !lk.has(sid)).map(([serviceId, v]) => ({ serviceId, infoIds: [...v.infoIds], dataIds: [...v.dataIds] }));
      byFunction[f.id] = { linked: [...lk.keys()], holding, enabling, derived, pending };
      totals.derived += derived.length; totals.holding += holding.length; totals.enabling += enabling.length;
      totals.unconfirmed += enabling.filter((e) => !e.confirmed).length;
      if (pending && lk.size) totals.pending++;
      const bp = byProcess[f.processId];
      if (!bp) continue;
      for (const d of derived) {
        let x = bp.derived.find((y) => y.serviceId === d.serviceId);
        if (!x) { x = { serviceId: d.serviceId, functionIds: [], infoIds: [] }; bp.derived.push(x); }
        x.functionIds.push(f.id);
        for (const i of d.infoIds) if (!x.infoIds.includes(i)) x.infoIds.push(i);
      }
      for (const e of enabling) {
        let x = bp.enabling.find((y) => y.serviceId === e.serviceId);
        if (!x) { x = { serviceId: e.serviceId, functionIds: [], confirmed: true }; bp.enabling.push(x); }
        x.functionIds.push(f.id);
        if (!e.confirmed) x.confirmed = false;
      }
    }
    return { byFunction, byProcess, totals };
  }

  // system id → { codes, cycle, callsCycle, accessControl, supports: [systemId], calledBy: [systemId], implements: [{ processId, functionId }] }
  // Fixed-point inheritance (order-independent even on runsOn or calls cycles):
  //   - authoritative data (stores, processes, transmits): all five codes + S5 regCls
  //   - read-only copy (role === 'copy'): C in full; Ii/If/Av/Ac only from functions this system implements
  //   - implements (process/service link) & calls (API): availability only (Av, Ac)
  //   - runsOn: all five codes from every hosted system
  //   - accessControl (IAM): all five codes from every protected (non-AC) IT service / system,
  //     then propagated down to any platform / infrastructure hosting the IAM system
  function inheritSystems(model, dataInh, infoInh) {
    infoInh = infoInh || inheritInformation(model);
    dataInh = dataInh || inheritData(model, infoInh);
    const ref = model.org.availabilityRef;
    const byId = new Map(model.systems.map((s) => [s.id, s]));
    const dataById = new Map(model.dataObjects.map((d) => [d.id, d]));
    const supporters = new Map(model.systems.map((s) => [s.id, []])); // T → [S that run on T]
    for (const s of model.systems) for (const t of s.runsOn) if (supporters.has(t)) supporters.get(t).push(s.id);
    const callers = new Map(model.systems.map((s) => [s.id, []])); // T → [S that call T's API]
    for (const s of model.systems) for (const t of s.calls || []) if (callers.has(t)) callers.get(t).push(s.id);
    const impl = implementedFunctions(model);
    const fnSum = impl.size && [...impl.values()].some((l) => l.length) ? functionSummary(model) : {};
    const acMap = new Map(model.systems.map((s) => [s.id, isAccessControlSystem(model, s)]));

    // Precompute each system's own (non-system-dependent) entries + reg entries per code
    const ownEntries = new Map();
    const ownReg = new Map();
    for (const sys of model.systems) {
      const byC = Object.fromEntries(CODES.map((c) => [c, []]));
      const byR = Object.fromEntries(CODES.map((c) => [c, []]));
      const myImpl = impl.get(sys.id) || [];
      for (const code of CODES) {
        if (isProfileCode(code)) {
          for (const e of myImpl) {
            const v = fnSum[e.functionId] && fnSum[e.functionId].codes[code];
            if (v) byC[code].push({ source: 'fn:' + e.functionId, cls: v.cls, profile: v.profile });
            const fn = model.functions.find((f) => f.id === e.functionId);
            if (fn) for (const u of fn.uses) if (infoInh[u.infoId]) byR[code].push(infoInh[u.infoId].codes[code]);
          }
        }
        for (const l of sys.data) {
          const dd = dataInh[l.dataId];
          if (!dd) continue;
          if (l.role !== 'copy') {
            byC[code].push({ source: 'data:' + l.dataId, cls: dd.codes[code].cls, profile: dd.codes[code].profile });
            byR[code].push(dd.codes[code]);
          } else if (code === 'C') {
            byC[code].push({ source: 'data:' + l.dataId, cls: dd.codes.C.cls, profile: dd.codes.C.profile });
            byR[code].push(dd.codes.C);
          } else if (!isProfileCode(code)) {
            // Read-only copy: Ii/If only from functions THIS system implements that use information in this copy
            const dObj = dataById.get(l.dataId);
            if (dObj) for (const e of myImpl) for (const iid of dObj.realises) {
              const r = model.ratings[ratingKey(e.functionId, iid, code)];
              if (r) byC[code].push({ source: 'fn:' + e.functionId, cls: r.cls, profile: {} });
              if (r && sev(r.cls) > 0 && infoInh[iid]) byR[code].push(infoInh[iid].codes[code]);
            }
          }
        }
      }
      ownEntries.set(sys.id, byC);
      ownReg.set(sys.id, byR);
    }

    const emptyCodes = () => Object.fromEntries(CODES.map((c) => [c, { cls: null, ...(isProfileCode(c) ? { profile: {} } : {}), setBy: [], regCls: null, regBy: [] }]));
    const state = new Map(model.systems.map((s) => [s.id, emptyCodes()]));
    const sig = (codes) => CODES.map((c) => {
      const v = codes[c];
      return (v.cls || '') + '/' + (v.regCls || '') + '/' + (v.profile ? WINDOWS.map((w) => v.profile[w] || '').join(',') : '');
    }).join('|');

    function evalOne(sys, extraByCode, extraRegByCode) {
      const codes = {};
      const deps = supporters.get(sys.id);
      const apis = callers.get(sys.id);
      for (const code of CODES) {
        const entries = ownEntries.get(sys.id)[code].slice();
        const regs = ownReg.get(sys.id)[code].slice();
        if (isProfileCode(code)) for (const sid of apis) {
          const dv = state.get(sid)[code];
          entries.push({ source: 'api:' + sid, cls: dv.cls, profile: dv.profile });
          regs.push(dv);
        }
        for (const sid of deps) {
          const dv = state.get(sid)[code];
          entries.push({ source: 'sys:' + sid, cls: dv.cls, profile: dv.profile });
          regs.push(dv);
        }
        if (extraByCode && extraByCode[code]) entries.push(...extraByCode[code]);
        if (extraRegByCode && extraRegByCode[code]) regs.push(...extraRegByCode[code]);
        const comb = combine(code, entries, ref);
        const reg = combineReg(regs);
        codes[code] = { ...applyOverride(code, comb, sys.override, ref), ...reg };
      }
      return codes;
    }

    const maxIter = Math.max(4, model.systems.length + 2);
    // Pass 1: fixed-point over all non-access-control systems
    const nonAc = model.systems.filter((s) => !acMap.get(s.id));
    for (let it = 0; it < maxIter; it++) {
      let changed = false;
      for (const sys of nonAc) {
        const prev = sig(state.get(sys.id));
        const next = evalOne(sys);
        state.set(sys.id, next);
        if (sig(next) !== prev) changed = true;
      }
      if (!changed) break;
    }

    // Build access-control pool from every non-AC IT service (if any) and every non-AC system / data object
    const acSys = model.systems.filter((s) => acMap.get(s.id));
    const acExtra = Object.fromEntries(CODES.map((c) => [c, []]));
    const acReg = Object.fromEntries(CODES.map((c) => [c, []]));
    if (acSys.length) {
      const nonAcSvcs = model.itServices.filter((sv) => !sv.accessControl);
      const fnSumAll = nonAcSvcs.length ? functionSummary(model) : {};
      const svcFnsAll = nonAcSvcs.length ? serviceFunctions(model) : new Map();
      for (const code of CODES) {
        for (const sv of nonAcSvcs) {
          const sData = model.dataObjects.filter((d) => d.itServiceId === sv.id);
          const sSys = nonAc.filter((s) => s.itServiceId === sv.id);
          const sFns = isProfileCode(code) ? (svcFnsAll.get(sv.id) || []) : [];
          const svEntries = sData.map((d) => ({ source: 'data:' + d.id, cls: dataInh[d.id].codes[code].cls, profile: dataInh[d.id].codes[code].profile }))
            .concat(sSys.map((s) => ({ source: 'sys:' + s.id, cls: state.get(s.id)[code].cls, profile: state.get(s.id)[code].profile })))
            .concat(sFns.filter((e) => fnSumAll[e.functionId] && fnSumAll[e.functionId].codes[code].cls)
              .map((e) => ({ source: 'fn:' + e.functionId, cls: fnSumAll[e.functionId].codes[code].cls, profile: fnSumAll[e.functionId].codes[code].profile })));
          const svComb = applyOverride(code, combine(code, svEntries, ref), sv.override, ref);
          const svReg = combineReg(sData.map((d) => dataInh[d.id].codes[code]).concat(sSys.map((s) => state.get(s.id)[code])));
          acExtra[code].push({ source: 'svc:' + sv.id, cls: svComb.cls, profile: svComb.profile });
          acReg[code].push(svReg);
        }
        // Also cover unassigned non-AC systems and unassigned data objects (e.g. Light mode without IT services)
        for (const s of nonAc.filter((x) => !x.itServiceId)) {
          const v = state.get(s.id)[code];
          acExtra[code].push({ source: 'sys:' + s.id, cls: v.cls, profile: v.profile });
          acReg[code].push(v);
        }
        for (const d of model.dataObjects.filter((x) => !x.itServiceId)) {
          const v = dataInh[d.id].codes[code];
          acExtra[code].push({ source: 'data:' + d.id, cls: v.cls, profile: v.profile });
          acReg[code].push(v);
        }
      }
      for (const sys of acSys) state.set(sys.id, evalOne(sys, acExtra, acReg));
      // Pass 2: propagate AC systems down into their runsOn hosts and API targets
      for (let it = 0; it < maxIter; it++) {
        let changed = false;
        for (const sys of model.systems) {
          const prev = sig(state.get(sys.id));
          const next = acMap.get(sys.id) ? evalOne(sys, acExtra, acReg) : evalOne(sys);
          state.set(sys.id, next);
          if (sig(next) !== prev) changed = true;
        }
        if (!changed) break;
      }
    }

    const hasCycle = (startId, edgeFn) => {
      const seen = new Set();
      const walk = (id) => {
        for (const t of edgeFn(byId.get(id))) {
          if (t === startId) return true;
          if (!seen.has(t)) { seen.add(t); if (walk(t)) return true; }
        }
        return false;
      };
      return walk(startId);
    };
    const out = {};
    for (const s of model.systems) {
      out[s.id] = {
        codes: state.get(s.id),
        supports: supporters.get(s.id).slice(),
        calledBy: callers.get(s.id).slice(),
        implements: impl.get(s.id).slice(),
        accessControl: acMap.get(s.id),
        cycle: hasCycle(s.id, (x) => (x && x.runsOn) || []),
        callsCycle: hasCycle(s.id, (x) => (x && x.calls) || []),
      };
    }
    return out;
  }

  // Critical services (critical infrastructure: NIS2 essential services, DORA critical or important
  // functions …). The Business Architect flags a product/service — or a single process or function;
  // the flag flows down: service → its processes → their functions → the business information they
  // use → the data objects realising it → the systems authoritatively holding them (or implementing
  // critical functions) → what those run on / call → access-control systems & services → IT services.
  function criticality(model) {
    const prod = new Map(model.products.map((p) => [p.id, p]));
    const process = {}; const fn = {}; const info = {}; const data = {}; const system = {}; const itService = {};
    for (const p of model.processes) {
      const viaService = !!(prod.get(p.productId) || {}).critical;
      process[p.id] = { critical: viaService || p.critical, own: p.critical, viaService };
    }
    for (const f of model.functions) {
      const pc = process[f.processId] || { critical: false };
      fn[f.id] = { critical: pc.critical || f.critical, own: f.critical, viaProcess: pc.critical };
    }
    for (const i of model.information) info[i.id] = { critical: false, functions: [] };
    for (const f of model.functions) if (fn[f.id].critical) for (const u of f.uses) if (info[u.infoId]) { info[u.infoId].critical = true; info[u.infoId].functions.push(f.id); }
    for (const d of model.dataObjects) data[d.id] = { critical: d.realises.some((id) => info[id] && info[id].critical) };
    const impl = implementedFunctions(model);
    // Read-only copies do not make an unrelated system critical unless it implements a critical function
    for (const s of model.systems) system[s.id] = { critical: s.data.some((l) => l.role !== 'copy' && data[l.dataId] && data[l.dataId].critical) || impl.get(s.id).some((e) => fn[e.functionId] && fn[e.functionId].critical) };
    const propagateSystems = () => {
      let changed = true;
      while (changed) {
        changed = false;
        for (const s of model.systems) if (system[s.id].critical) for (const t of s.runsOn.concat(s.calls || [])) if (system[t] && !system[t].critical) { system[t].critical = true; changed = true; }
      }
    };
    propagateSystems();
    const svcFns = serviceFunctions(model);
    const computeServices = () => {
      for (const sv of model.itServices) {
        itService[sv.id] = { critical: model.dataObjects.some((d) => d.itServiceId === sv.id && data[d.id].critical) || model.systems.some((s) => s.itServiceId === sv.id && system[s.id].critical)
          || (svcFns.get(sv.id) || []).some((e) => fn[e.functionId] && fn[e.functionId].critical) };
      }
    };
    computeServices();
    // access control reaches every IT service / system: critical when any non-AC service or system is — and propagates to its hosts
    const anyNonAcCrit = model.itServices.some((o) => !o.accessControl && itService[o.id].critical) || model.systems.some((s) => !isAccessControlSystem(model, s) && system[s.id].critical);
    if (anyNonAcCrit) {
      for (const sv of model.itServices) if (sv.accessControl) itService[sv.id].critical = true;
      for (const s of model.systems) if (isAccessControlSystem(model, s)) system[s.id].critical = true;
      propagateSystems();
      computeServices();
      for (const sv of model.itServices) if (sv.accessControl) itService[sv.id].critical = true;
    }
    const services = model.products.filter((p) => p.critical).map((p) => p.id);
    return { process, fn, info, data, system, itService, services, any: services.length > 0 || model.processes.some((p) => p.critical) || model.functions.some((f) => f.critical) };
  }

  // IT service id (or '' for unassigned) → { codes, data: [id], systems: [id] }
  // The parent codes of the DRE refinement tree, for layers that do not (yet) tell the
  // refinements apart: I is the worse of Ii and If, A the worse of Av and Ac in every window.
  const CIA = [
    { code: 'C', parts: ['C'] },
    { code: 'I', parts: ['Ii', 'If'] },
    { code: 'A', parts: ['Av', 'Ac'] },
  ];
  // codes: { C, Ii, If, Av, Ac } as the inheritance gives them →
  // { C, I, A }: { cls, profile? (A), regCls, regBy, setBy, via: [refined codes that reach the value], parts: { code: value }, overridden }
  function rollupCIA(codes, ref) {
    const out = {};
    for (const p of CIA) {
      const parts = Object.fromEntries(p.parts.map((c) => [c, codes[c] || { cls: null, setBy: [], regCls: null, regBy: [] }]));
      const comb = combine(p.parts[0], p.parts.map((c) => ({ source: c, cls: parts[c].cls, profile: parts[c].profile })), ref);
      const reg = combineReg(p.parts.map((c) => parts[c]));
      // via: the refinements whose own class (at the reference, for Av/Ac) is the rolled-up class
      const via = sev(comb.cls) > 0 ? p.parts.filter((c) => parts[c].cls === comb.cls) : [];
      const setBy = [...new Set(via.flatMap((c) => parts[c].setBy || []))];
      const any = (k) => p.parts.some((c) => !!parts[c][k]);
      out[p.code] = { cls: comb.cls, ...(comb.profile ? { profile: comb.profile } : {}), ...reg, setBy, via, parts, overridden: any('overridden'),
                      raised: any('raised'), lowered: any('lowered'), review: any('stale') || any('lowerHeld') };
    }
    return out;
  }

  // IT service id (or '' for unassigned) → { codes, data, systems, supports }: the worst of its data
  // and its systems and — availability only — of the functions it supports; then its own override.
  // An access-control service (accessControl: identity and access management, privileged access,
  // key management) controls access to every IT service: whoever controls it can read, change and
  // act as anyone in all of them. Both the IT service and its systems take the worst of every other
  // IT service, all five codes, propagating down to the infrastructure hosting them.
  function itServiceSummary(model, dataInh, sysInh) {
    const out = {};
    const svcFns = serviceFunctions(model);
    const fnSum = [...svcFns.values()].some((l) => l.length) ? functionSummary(model) : {};
    const ordered = [{ id: '' }].concat(model.itServices.filter((s) => !s.accessControl), model.itServices.filter((s) => s.accessControl));
    for (const sv of ordered) {
      const supports = svcFns.get(sv.id) || [];
      const data = model.dataObjects.filter((d) => (d.itServiceId || '') === sv.id).map((d) => d.id);
      const systems = model.systems.filter((s) => (s.itServiceId || '') === sv.id).map((s) => s.id);
      const codes = {};
      for (const code of CODES) {
        const ownSys = sv.accessControl ? systems.filter((id) => { const x = model.systems.find((s) => s.id === id); return x && x.override && x.override[code]; }) : systems;
        const entries = data.map((id) => ({ source: 'data:' + id, cls: dataInh[id].codes[code].cls, profile: dataInh[id].codes[code].profile }))
          .concat(ownSys.map((id) => ({ source: 'sys:' + id, cls: sysInh[id].codes[code].cls, profile: sysInh[id].codes[code].profile })))
          .concat(supports.filter((e) => isProfileCode(code) && fnSum[e.functionId] && fnSum[e.functionId].codes[code].cls)
            .map((e) => ({ source: 'fn:' + e.functionId, cls: fnSum[e.functionId].codes[code].cls, profile: fnSum[e.functionId].codes[code].profile })))
          .concat(sv.accessControl ? model.itServices.filter((o) => !o.accessControl && out[o.id]).map((o) => ({ source: 'svc:' + o.id, cls: out[o.id].codes[code].cls, profile: out[o.id].codes[code].profile })) : []);
        const regs = data.map((id) => dataInh[id].codes[code])
          .concat(systems.map((id) => sysInh[id].codes[code]))
          .concat(sv.accessControl ? model.itServices.filter((o) => !o.accessControl && out[o.id]).map((o) => out[o.id].codes[code]) : []);
        const reg = combineReg(regs);
        codes[code] = { ...applyOverride(code, combine(code, entries, model.org.availabilityRef), sv.override, model.org.availabilityRef), ...reg };
      }
      out[sv.id] = { codes, data, systems, supports };
    }
    return out;
  }

  // The maximum per code over a set of functions × their information (Av/Ac: per window), the
  // shortest MTPD and the rating progress. sourceOf(f, u) names what "set by" points at.
  function aggregateFunctions(model, fns, sourceOf) {
    const codes = {};
    let rated = 0; let total = 0;
    for (const code of CODES) {
      const entries = [];
      for (const f of fns) for (const u of f.uses) {
        total++;
        const r = model.ratings[ratingKey(f.id, u.infoId, code)];
        if (ratingDone(r)) rated++;
        if (r) entries.push({ source: sourceOf(f, u), cls: isProfileCode(code) ? (r.cls === 'NR' ? 'NR' : null) : r.cls, profile: r.cls === 'NR' ? {} : r.profile || {} });
      }
      codes[code] = combine(code, entries, model.org.availabilityRef);
    }
    const idx = PROFILE_CODES.map((c) => mtpdIndex(codes[c].profile, model.org.threshold)).filter((i) => i != null);
    return { codes, mtpd: idx.length ? Math.min(...idx) : null, rated, total };
  }

  // process id → { codes: { code: { cls, profile?, setBy:[functionId] } }, mtpd, rated, total }
  function processSummary(model) {
    const out = {};
    for (const p of model.processes) out[p.id] = aggregateFunctions(model, model.functions.filter((f) => f.processId === p.id), (fn) => fn.id);
    return out;
  }

  // function id → the same, over the function's own information (setBy: [infoId])
  function functionSummary(model) {
    const out = {};
    for (const fn of model.functions) out[fn.id] = aggregateFunctions(model, [fn], (x, u) => u.infoId);
    return out;
  }

  // ─── obligations ↔ rated BIA events (normative edges) ───────────────────────────
  // Does a rated event of the obligation's product meet the obligation's condition?
  function obligationMatches(o, r, proc) {
    if (o.processIds.length && !o.processIds.includes(proc.id)) return false;
    if (o.codes.length && !o.codes.includes(r.code)) return false;
    if (o.infoIds.length && !o.infoIds.includes(r.infoId)) return false;
    if (o.minClass && !atLeast(ratingWorst(r), o.minClass)) return false;
    return true;
  }
  // Av/Ac: the first window in which the event reaches the obligation's class — the duty arises from then on
  function obligationFrom(o, r) {
    if (!isProfileCode(r.code) || !o.minClass || r.cls === 'NR') return null;
    return WINDOWS.find((w) => atLeast(r.profile && r.profile[w], o.minClass)) || null;
  }
  // { byObligation: { id: [{ key, rule, linked, from }] }, byRating: { key: [{ productId, obligationId }] } }
  // Only rated events (a class, not "not relevant") of the obligation's own product take part.
  function obligationLinks(model) {
    const fi = fnIndex(model);
    const byObligation = {}; const byRating = {};
    const rated = Object.entries(model.ratings).map(([key, r]) => ({ key, r, x: fi.get(r.functionId) }))
      .filter((e) => e.x && e.x.proc && ratingHasImpact(e.r));
    for (const p of model.products) for (const o of p.obligations) {
      const ex = new Set(o.excluded); const inc = new Set(o.included);
      const list = [];
      for (const { key, r, x } of rated) {
        if (x.proc.productId !== p.id) continue;
        const rule = obligationMatches(o, r, x.proc);
        if (!rule && !inc.has(key)) continue;
        const linked = rule ? !ex.has(key) : true;
        list.push({ key, rule, linked, from: obligationFrom(o, r) });
        if (linked) (byRating[key] = byRating[key] || []).push({ productId: p.id, obligationId: o.id });
      }
      list.sort((a, b) => sev(ratingWorst(model.ratings[b.key], model.org.availabilityRef)) - sev(ratingWorst(model.ratings[a.key], model.org.availabilityRef)));
      byObligation[o.id] = list;
    }
    return { byObligation, byRating };
  }
  // Toggle one event's link to an obligation (mutates the obligation): a rule match is excluded or
  // restored; anything else is included by hand or dropped again.
  function toggleObligationLink(o, key, rule) {
    if (rule) o.excluded = o.excluded.includes(key) ? o.excluded.filter((k) => k !== key) : [...o.excluded, key];
    else o.included = o.included.includes(key) ? o.included.filter((k) => k !== key) : [...o.included, key];
  }

  // product id → the BIA rolled up per product/service, plus its compliance figures
  function productSummary(model, procSum, links) {
    const ps = procSum || processSummary(model);
    const lk = links || obligationLinks(model);
    const fi = fnIndex(model);
    const out = {};
    for (const p of model.products) {
      const procs = model.processes.filter((x) => x.productId === p.id);
      const pset = new Set(procs.map((x) => x.id));
      const codes = {};
      for (const code of CODES) codes[code] = combine(code, procs.map((x) => ({ source: x.id, cls: ps[x.id].codes[code].cls, profile: ps[x.id].codes[code].profile || {} })), model.org.availabilityRef);
      const idx = PROFILE_CODES.map((c) => mtpdIndex(codes[c].profile, model.org.threshold)).filter((i) => i != null);
      let rated = 0; let total = 0;
      for (const x of procs) { rated += ps[x.id].rated; total += ps[x.id].total; }
      let intolerable = 0; let complianceTagged = 0;
      for (const r of Object.values(model.ratings)) {
        const x = fi.get(r.functionId);
        if (!x || !x.proc || !pset.has(x.proc.id) || !ratingDone(r)) continue;
        if (atLeast(ratingWorst(r, model.org.availabilityRef), model.org.threshold)) intolerable++;
        if (r.tags.includes('compliance') || r.tags.includes('legal / contract')) complianceTagged++;
      }
      out[p.id] = {
        processes: procs.map((x) => x.id), codes, mtpd: idx.length ? Math.min(...idx) : null, rated, total, intolerable, complianceTagged,
        obligations: p.obligations.length, worstImpact: worstOf(p.obligations.map((o) => o.impact)),
        intolerableObligations: p.obligations.filter((o) => atLeast(o.impact, model.org.threshold)).length,
        byTrigger: Object.fromEntries(TRIGGERS.map((t) => [t.id, p.obligations.filter((o) => o.trigger === t.id).length])),
        linkedEvents: new Set(p.obligations.flatMap((o) => lk.byObligation[o.id].filter((l) => l.linked).map((l) => l.key))).size,
        unlinkedObligations: p.obligations.filter((o) => !lk.byObligation[o.id].some((l) => l.linked)).length,
      };
    }
    return out;
  }

  function obligationRegister(model, links) {
    const lk = links || obligationLinks(model);
    const procName = new Map(model.processes.map((x) => [x.id, x.name]));
    const rows = [];
    for (const p of model.products) for (const o of p.obligations) rows.push({
      product: p.name, critical: p.critical ? 'yes' : '', regime: o.regime, ref: o.ref, duty: o.duty, kind: o.kind,
      trigger: (TRIGGERS.find((t) => t.id === o.trigger) || {}).label || o.trigger, codes: o.codes.join(' '), impact: o.impact || '',
      deadline: o.deadline, owner: o.owner, scope: o.processIds.length ? o.processIds.map((id) => procName.get(id)).join('; ') : 'all processes', note: o.note,
      condition: [o.infoIds.length ? o.infoIds.map((id) => (model.information.find((i) => i.id === id) || {}).name).join(', ') : '', o.minClass ? 'from class ' + o.minClass : ''].filter(Boolean).join(' · '),
      events: lk.byObligation[o.id].filter((l) => l.linked).length,
      worstEvent: worstOf(lk.byObligation[o.id].filter((l) => l.linked).map((l) => ratingWorst(model.ratings[l.key], model.org.availabilityRef))) || '',
    });
    rows.sort((a, b) => sev(b.impact) - sev(a.impact) || a.product.localeCompare(b.product) || a.regime.localeCompare(b.regime));
    return rows;
  }

  // ─── overrides set by hand ───────────────────────────────────────────────────────
  // [{ layer, id, name, code, direction: 'raise'|'lower'|'none', inheritedCls, inheritedProfile?, cls, profile?, reason, state }]
  // state: 'applied' · 'no effect' · 'needs a reason' · 'review' (the inherited value changed since)
  function overrideRegister(model, pre) {
    const p = pre || {};
    const infoInh = p.infoInh || inheritInformation(model);
    const dataInh = p.dataInh || inheritData(model, infoInh);
    const sysInh = p.sysInh || inheritSystems(model, dataInh);
    const svcSum = p.svcSum || itServiceSummary(model, dataInh, sysInh);
    const rows = [];
    const layers = [['information', model.information, infoInh], ['IT service', model.itServices, svcSum], ['data', model.dataObjects, dataInh], ['system', model.systems, sysInh]];
    for (const [layer, list, inh] of layers) for (const x of list) for (const code of CODES) {
      if (!x.override || !x.override[code] || !inh[x.id]) continue;
      const v = inh[x.id].codes[code];
      const direction = v.lowered || v.lowerHeld ? 'lower' : v.raised ? 'raise' : 'none';
      const state = v.lowerHeld === 'reason' || !String(v.reason || '').trim() ? 'needs a reason' : v.stale ? 'review' : v.overrideNoEffect ? 'no effect' : 'applied';
      rows.push({ layer, id: x.id, name: x.name, code, direction, inheritedCls: v.inheritedCls || null, ...(isProfileCode(code) ? { inheritedProfile: v.inheritedProfile, profile: v.profile } : {}),
                  cls: v.cls || null, reason: v.reason || '', state });
    }
    return rows;
  }

  // ─── the risk event register: SRE → DRE → BRE₁ → duty BREs ─────────────────────
  // Every node is a risk event; edges are causal (SRE → DRE → BRE₁, and chained SREs along
  // runs-on / API calls, scoped by the DRE codes they can carry) or normative (a duty branches
  // off the event that meets its condition: SRE, DRE or BRE₁). v1 records no Δt.
  // Returns { sre, dre, bre, duty, edges, byKey }. Keys:
  //   SRE|C|systemId  SRE|F|systemId  DRE|d:dataId|code  DRE|i:infoId|code (information not yet
  //   realised by data)  BRE1|ratingKey (or BRE1|fn|info|I|A in Light)  DUTY|obligationId
  const CODE_BIT = { C: 1, Ii: 2, If: 4, I: 6, Av: 8, Ac: 16, A: 24 };
  const ALL_BITS = 31;
  const FAILURE_CODES = ['C', 'Ii', 'Av', 'Ac'];
  const scopeMask = (scope) => (!scope || !scope.length ? ALL_BITS : scope.reduce((m, c) => m | (CODE_BIT[c] || 0), 0));
  const nodeMask = (node) => (!node ? 0 : (node.layer === 'DRE' || node.layer === 'BRE1') ? (CODE_BIT[node.code] || ALL_BITS) : ALL_BITS);

  function riskEventRegister(model, pre) {
    const p = pre || {};
    const lk = p.links || obligationLinks(model);
    const infoInh = p.infoInh || inheritInformation(model, lk);
    const dataInh = p.dataInh || inheritData(model, infoInh);
    const sysInh = p.sysInh || inheritSystems(model, dataInh, infoInh);
    const crit = criticality(model);
    const fi = fnIndex(model);
    const th = model.org.threshold;
    const ref = model.org.availabilityRef;
    const isLight = model.org.mode === 'light';
    const worstCodes = (x, list) => worstOf((list || CODES).map((c) => x.codes[c].cls));
    const worstReg = (x, list) => worstOf((list || CODES).map((c) => x.codes[c].regCls));
    const mtpdOf = (x) => { const idx = PROFILE_CODES.map((c) => mtpdIndex(x.codes[c].profile, th)).filter((i) => i != null); return idx.length ? Math.min(...idx) : null; };
    const edges = []; const edgeMap = new Map();
    const edge = (from, to, kind, note, scope) => {
      const k = from + '>' + to;
      const sc = scope && scope.length ? [...new Set(scope)] : null;
      if (edgeMap.has(k)) {
        const ex = edgeMap.get(k);
        // Merge scope by union (null = unrestricted wins)
        if (!sc || !ex.scope) delete ex.scope;
        else ex.scope = [...new Set(ex.scope.concat(sc))];
        if (note && ex.note && !ex.note.split(' · ').includes(note)) ex.note += ' · ' + note;
        else if (note && !ex.note) ex.note = note;
        return;
      }
      const obj = { from, to, kind, note: note || '', ...(sc ? { scope: sc } : {}) };
      edgeMap.set(k, obj);
      edges.push(obj);
    };

    // SRE: per system, Compromise (cluster rows, all 5 codes) and Failure (operational risk, no cluster, C/Ii/Av/Ac — never If)
    const sre = [];
    for (const sys of model.systems) {
      const x = sysInh[sys.id];
      const base = { systemId: sys.id, system: sys.name, mtpd: mtpdOf(x), critical: crit.system[sys.id].critical, owner: sys.owner, sphere: sys.sphere, itServiceId: sys.itServiceId, accessControl: !!x.accessControl };
      sre.push({ ...base, key: 'SRE|C|' + sys.id, layer: 'SRE', kind: 'compromise', name: sys.name + ' compromised', cls: worstCodes(x, CODES), regCls: worstReg(x, CODES), clusters: systemClusters(sys).filter((c) => c.on).map((c) => c.id) });
      sre.push({ ...base, key: 'SRE|F|' + sys.id, layer: 'SRE', kind: 'failure', name: sys.name + ' fails', cls: worstCodes(x, FAILURE_CODES), regCls: worstReg(x, FAILURE_CODES), clusters: [], causes: systemFailureCauses(sys).filter((c) => c.on).map((c) => c.id) });
    }
    // runsOn: compromise passes all 5 codes; host failure passes availability only (Av, Ac)
    for (const sys of model.systems) for (const t of sys.runsOn) {
      edge('SRE|C|' + t, 'SRE|C|' + sys.id, 'causal', 'runs on');
      edge('SRE|F|' + t, 'SRE|F|' + sys.id, 'causal', 'runs on', PROFILE_CODES);
    }
    // calls (API): both failure AND attack-induced disruption of a called API cause availability failure at the caller
    // (never passes compromise or C/I across an API call)
    for (const sys of model.systems) for (const t of sys.calls || []) {
      edge('SRE|F|' + t, 'SRE|F|' + sys.id, 'causal', 'API', PROFILE_CODES);
      edge('SRE|C|' + t, 'SRE|F|' + sys.id, 'causal', 'API (attack disrupts service)', PROFILE_CODES);
    }

    // DRE: per data object × code with impact; information not realised by data stands in.
    // The codes follow the IT view (org.itView; always CIA in Light unless explicitly overridden).
    const rolled = p.view ? p.view !== 'CIIAA' : (isLight ? true : model.org.itView !== 'CIIAA');
    const codeOf = (code) => (rolled ? (code === 'Ii' || code === 'If' ? 'I' : code === 'Av' || code === 'Ac' ? 'A' : code) : code);
    const dreCodes = (codes) => (rolled
      ? CIA.map((x) => { const v = rollupCIA(codes, ref)[x.code]; return { code: x.code, v, via: x.parts.length > 1 ? v.via : [] }; })
      : CODES.map((c) => ({ code: c, v: codes[c], via: [] })));
    const isProf = (code) => isProfileCode(code) || code === 'A';
    const dreHasImpact = (code, v) => sev(v.cls) > 0 || (isProf(code) && sev(profileWorst(v.profile)) > 0);
    const dre = [];
    const realisedBy = {};
    for (const d of model.dataObjects) for (const iid of d.realises) (realisedBy[iid] = realisedBy[iid] || []).push(d.id);
    for (const d of model.dataObjects) for (const { code, v, via } of dreCodes(dataInh[d.id].codes)) {
      if (!dreHasImpact(code, v)) continue;
      const key = 'DRE|d:' + d.id + '|' + code;
      dre.push({ key, layer: 'DRE', dataId: d.id, infoIds: d.realises.slice(), code, via, name: d.name, cls: v.cls, regCls: v.regCls || null, regBy: v.regBy || [], profile: v.profile || null,
                 mtpd: isProf(code) ? mtpdIndex(v.profile, th) : null, critical: crit.data[d.id].critical, itServiceId: d.itServiceId, mapped: true, directCauses: ['Abuse of Rights', 'Error in Use'] });
      for (const sys of model.systems) {
        const link = sys.data.find((l) => l.dataId === d.id);
        if (!link) continue;
        if (link.role === 'copy') {
          // Read-only downstream copy: compromise or failure can disclose it (C), never corrupt or down the authoritative DRE
          if (code === 'C') {
            edge('SRE|C|' + sys.id, key, 'causal', 'copy');
            edge('SRE|F|' + sys.id, key, 'causal', 'copy', ['C']);
          }
          continue;
        }
        edge('SRE|C|' + sys.id, key, 'causal', link.role);
        // System Failure reaches C (e.g. a defect serves one party's data to another), Ii and Av/Ac/A;
        // never If: a failure does not forge the claimed origin of data
        if (isProf(code)) edge('SRE|F|' + sys.id, key, 'causal', link.role, code === 'A' ? PROFILE_CODES : [code]);
        else if (code === 'C' || code === 'Ii') edge('SRE|F|' + sys.id, key, 'causal', link.role, [code]);
        else if (code === 'I' && sev(dataInh[d.id].codes.Ii.cls) > 0) edge('SRE|F|' + sys.id, key, 'causal', link.role, ['Ii']);
      }
    }
    for (const i of model.information) {
      if (realisedBy[i.id]) continue;
      for (const { code, v, via } of dreCodes(infoInh[i.id].codes)) {
        if (!dreHasImpact(code, v)) continue;
        dre.push({ key: 'DRE|i:' + i.id + '|' + code, layer: 'DRE', dataId: null, infoIds: [i.id], code, via, name: i.name, cls: v.cls, regCls: v.regCls || null, regBy: v.regBy || [], profile: v.profile || null,
                   mtpd: isProf(code) ? mtpdIndex(v.profile, th) : null, critical: crit.info[i.id].critical, itServiceId: null, mapped: false, directCauses: ['Abuse of Rights', 'Error in Use'] });
      }
    }
    // a BRE₁ on Ii/If is reached from the I event, on Av/Ac from the A event (rolled view)
    const dreKeysFor = (infoId, code) => (realisedBy[infoId] ? realisedBy[infoId].map((d) => 'DRE|d:' + d + '|' + codeOf(code)) : ['DRE|i:' + infoId + '|' + codeOf(code)]);
    // a system that implements a function reaches the availability DREs (Av, Ac) of the information
    // that function works with: if it is down, the function stops. C and I only through its own data.
    const dreKeys = new Set(dre.map((d) => d.key));
    const impl = implementedFunctions(model);
    for (const sys of model.systems) for (const e of impl.get(sys.id)) {
      const fnx = model.functions.find((x) => x.id === e.functionId);
      if (!fnx) continue;
      for (const u of fnx.uses) for (const code of PROFILE_CODES) {
        const rr = model.ratings[ratingKey(fnx.id, u.infoId, code)];
        if (!ratingHasImpact(rr)) continue;
        for (const dk of dreKeysFor(u.infoId, code)) if (dreKeys.has(dk)) {
          const note = 'implements ' + fnx.name + (e.serviceId ? ' (IT service ' + ((model.itServices.find((x) => x.id === e.serviceId) || {}).name || '?') + ')' : '');
          edge('SRE|C|' + sys.id, dk, 'causal', note, [code]);
          edge('SRE|F|' + sys.id, dk, 'causal', note, [code]);
        }
      }
    }

    // BRE₁: every rated business risk event with impact across its full profile.
    // In Light mode (CIA view), un-split Ii/If and Av/Ac pairs collapse into one I or A BRE₁.
    const bre = [];
    const breKeyMap = new Map(); // canonical ratingKey → emitted BRE1 key
    const collapseBre = isLight && rolled && p.view !== 'CIIAA';
    const emitted = new Set();
    const pushLeafBre = (rk, r, x, info) => {
      const key = 'BRE1|' + rk;
      breKeyMap.set(rk, key);
      bre.push({ key, layer: 'BRE1', ratingKey: rk, functionId: r.functionId, processId: x.proc.id, productId: x.proc.productId, infoId: r.infoId, code: r.code,
                 name: r.textEdited && r.text ? r.text : eventText(r.code, x.fn.name, info.name), cls: ratingWorst(r, ref), profile: isProfileCode(r.code) ? r.profile : null,
                 mtpd: isProfileCode(r.code) ? mtpdIndex(r.profile, th) : null, critical: crit.fn[r.functionId].critical, owner: x.fn.owner || x.proc.owner });
      for (const dk of dreKeysFor(r.infoId, r.code)) edge(dk, key, 'causal', '');
    };
    if (collapseBre) {
      for (const fn of model.functions) {
        const x = fi.get(fn.id);
        if (!x || !x.proc) continue;
        for (const u of fn.uses) {
          const info = model.information.find((i) => i.id === u.infoId);
          if (!info) continue;
          // C
          const kC = ratingKey(fn.id, info.id, 'C');
          const rC = model.ratings[kC];
          if (rC && ratingHasImpact(rC)) { pushLeafBre(kC, rC, x, info); emitted.add(kC); }
          // I (Ii + If)
          const kIi = ratingKey(fn.id, info.id, 'Ii'); const kIf = ratingKey(fn.id, info.id, 'If');
          const rIi = model.ratings[kIi]; const rIf = model.ratings[kIf];
          const hIi = ratingHasImpact(rIi); const hIf = ratingHasImpact(rIf);
          if (hIi && hIf && rIi.cls === rIf.cls && !(rIi.textEdited && rIf.textEdited && rIi.text !== rIf.text)) {
            const key = `BRE1|${fn.id}|${info.id}|I`;
            breKeyMap.set(kIi, key); breKeyMap.set(kIf, key);
            const nm = (rIi.textEdited && rIi.text) || (rIf.textEdited && rIf.text) || eventText('I', x.fn.name, info.name);
            bre.push({ key, layer: 'BRE1', ratingKey: kIi, sourceKeys: [kIi, kIf], functionId: fn.id, processId: x.proc.id, productId: x.proc.productId, infoId: info.id, code: 'I',
                       name: nm, cls: rIi.cls, profile: null, mtpd: null, critical: crit.fn[fn.id].critical, owner: x.fn.owner || x.proc.owner });
            for (const dk of dreKeysFor(info.id, 'Ii')) edge(dk, key, 'causal', '');
            emitted.add(kIi); emitted.add(kIf);
          } else {
            if (hIi) { pushLeafBre(kIi, rIi, x, info); emitted.add(kIi); }
            if (hIf) { pushLeafBre(kIf, rIf, x, info); emitted.add(kIf); }
          }
          // A (Av + Ac)
          const kAv = ratingKey(fn.id, info.id, 'Av'); const kAc = ratingKey(fn.id, info.id, 'Ac');
          const rAv = model.ratings[kAv]; const rAc = model.ratings[kAc];
          const hAv = ratingHasImpact(rAv); const hAc = ratingHasImpact(rAc);
          if (hAv && hAc && sameProfile(rAv.profile, rAc.profile) && !(rAv.textEdited && rAc.textEdited && rAv.text !== rAc.text)) {
            const key = `BRE1|${fn.id}|${info.id}|A`;
            breKeyMap.set(kAv, key); breKeyMap.set(kAc, key);
            const nm = (rAv.textEdited && rAv.text) || (rAc.textEdited && rAc.text) || eventText('A', x.fn.name, info.name);
            bre.push({ key, layer: 'BRE1', ratingKey: kAv, sourceKeys: [kAv, kAc], functionId: fn.id, processId: x.proc.id, productId: x.proc.productId, infoId: info.id, code: 'A',
                       name: nm, cls: ratingWorst(rAv, ref), profile: rAv.profile, mtpd: mtpdIndex(rAv.profile, th), critical: crit.fn[fn.id].critical, owner: x.fn.owner || x.proc.owner });
            for (const dk of dreKeysFor(info.id, 'Av')) edge(dk, key, 'causal', '');
            emitted.add(kAv); emitted.add(kAc);
          } else {
            if (hAv) { pushLeafBre(kAv, rAv, x, info); emitted.add(kAv); }
            if (hAc) { pushLeafBre(kAc, rAc, x, info); emitted.add(kAc); }
          }
        }
      }
    }
    for (const [rk, r] of Object.entries(model.ratings)) {
      if (emitted.has(rk)) continue;
      const x = fi.get(r.functionId); const info = model.information.find((i) => i.id === r.infoId);
      if (!x || !x.proc || !info || !ratingHasImpact(r)) continue;
      pushLeafBre(rk, r, x, info);
    }
    const breKeys = new Set(bre.map((b) => b.key));
    const into = (key) => edges.filter((e) => e.to === key).map((e) => e.from);

    // duty BREs: each obligation, branching off by a normative edge at its trigger's layer
    const duty = [];
    for (const prod of model.products) for (const o of prod.obligations) {
      const key = 'DUTY|' + o.id;
      const linked = [...new Set(lk.byObligation[o.id].filter((l) => l.linked).map((l) => breKeyMap.get(l.key) || ('BRE1|' + l.key)).filter((k) => breKeys.has(k)))];
      const oScope = o.codes && o.codes.length ? o.codes : null;
      duty.push({ key, layer: 'DUTY', obligationId: o.id, productId: prod.id, product: prod.name, trigger: o.trigger, name: [o.regime, o.ref].filter(Boolean).join(' ') + ': ' + o.duty,
                  cls: o.impact, deadline: o.deadline, owner: o.owner, critical: !!prod.critical, linked: linked.length });
      for (const bk of linked) {
        if (o.trigger === 'BRE1' || o.trigger === 'activity') { edge(bk, key, 'normative', o.trigger === 'activity' ? 'breach of the norm' : '', oScope); continue; }
        const dres = into(bk).filter((k) => k.startsWith('DRE|'));
        if (o.trigger === 'DRE') { for (const dk of dres) edge(dk, key, 'normative', '', oScope); continue; }
        // SRE: the compromises upstream of the linked events (the attack row: compromise only)
        let sres = [];
        for (const dk of dres) sres = sres.concat(into(dk).filter((k) => k.startsWith('SRE|C|')));
        for (const sk of new Set(sres)) edge(sk, key, 'normative', '');
      }
    }

    const all = sre.concat(dre, bre, duty);
    const byKey = Object.fromEntries(all.map((e) => [e.key, e]));
    const bySev = (a, b) => sev(b.cls) - sev(a.cls) || sev(b.regCls) - sev(a.regCls) || (b.critical ? 1 : 0) - (a.critical ? 1 : 0) || String(a.name).localeCompare(String(b.name));
    for (const list of [sre, dre, bre, duty]) list.sort(bySev);
    const tag = (list, prefix) => list.forEach((e, i) => { e.ref = prefix + '-' + String(i + 1).padStart(2, '0'); });
    tag(sre.filter((e) => e.kind === 'compromise'), 'SRE-C'); tag(sre.filter((e) => e.kind === 'failure'), 'SRE-F');
    tag(dre, 'DRE'); tag(bre, 'BRE1'); tag(duty, 'DUTY');
    for (const e of all) { e.from = edges.filter((x) => x.to === e.key).map((x) => x.from); e.to = edges.filter((x) => x.from === e.key).map((x) => x.to); }
    return { sre, dre, bre, duty, edges, byKey };
  }

  // upstream (causes and conditions) and downstream (consequences, duties) of one event,
  // respecting edge code-scopes (so e.g. API / host-failure availability edges never leak C or If)
  function chainOf(reg, key) {
    const startNode = reg.byKey[key];
    if (!startNode) return { up: [], down: [] };
    const outBy = new Map(); const inBy = new Map();
    for (const ed of reg.edges) {
      if (!outBy.has(ed.from)) outBy.set(ed.from, []);
      outBy.get(ed.from).push(ed);
      if (!inBy.has(ed.to)) inBy.set(ed.to, []);
      inBy.get(ed.to).push(ed);
    }
    const walk = (dir) => {
      const seenMask = new Map();
      const queue = [[key, nodeMask(startNode)]];
      while (queue.length) {
        const [k, mask] = queue.shift();
        const adj = (dir === 'to' ? outBy.get(k) : inBy.get(k)) || [];
        for (const ed of adj) {
          const nxt = dir === 'to' ? ed.to : ed.from;
          if (nxt === key) continue;
          const m = mask & scopeMask(ed.scope) & nodeMask(reg.byKey[nxt]);
          if (!m) continue;
          const prev = seenMask.get(nxt) || 0;
          const fresh = m & ~prev;
          if (!fresh) continue;
          seenMask.set(nxt, prev | fresh);
          queue.push([nxt, fresh]);
        }
      }
      return [...seenMask.keys()].map((k) => reg.byKey[k]).filter(Boolean);
    };
    return { up: walk('from'), down: walk('to') };
  }

  // What an event reaches downstream: data events, process events and the functions, processes,
  // products behind them, duties, and the worst class per code over the process events.
  // An access-control SRE-C (or a host whose compromise reaches one) reaches every protected
  // DRE, BRE₁ and duty across all IT services (reported with viaAccessControl: true).
  function eventReach(model, reg, key) {
    const start = reg.byKey[key];
    let down = chainOf(reg, key).down;
    const viaAccessControl = !!(start && start.layer === 'SRE' && start.kind === 'compromise' &&
      (start.accessControl || down.some((e) => e.layer === 'SRE' && e.kind === 'compromise' && e.accessControl)));
    if (viaAccessControl) {
      const seen = new Set(down.map((e) => e.key));
      for (const e of reg.dre.concat(reg.bre)) if (!seen.has(e.key)) { seen.add(e.key); down.push(e); }
      for (const e of reg.duty) if (e.from.length > 0 && !seen.has(e.key)) { seen.add(e.key); down.push(e); }
    }
    const bre = down.filter((e) => e.layer === 'BRE1');
    const uniq = (xs) => [...new Set(xs.filter(Boolean))];
    const worst = {};
    for (const code of CODES.concat(['I', 'A'])) {
      const w = worstOf(bre.filter((e) => e.code === code).map((e) => e.cls));
      if (w) worst[code] = w;
    }
    const duties = down.filter((e) => e.layer === 'DUTY');
    return {
      dre: down.filter((e) => e.layer === 'DRE').length, bre: bre.length,
      functions: uniq(bre.map((e) => e.functionId)), processes: uniq(bre.map((e) => e.processId)), products: uniq(bre.map((e) => e.productId)),
      duties, worst, cls: worstOf(bre.map((e) => e.cls)), regCls: worstOf(duties.map((d) => d.cls)), viaAccessControl,
    };
  }

  function riskRegisterRows(model, reg) {
    const r = reg || riskEventRegister(model);
    const ref = (k) => (r.byKey[k] || {}).ref || k;
    const svc = (id) => (model.itServices.find((x) => x.id === id) || {}).name || '';
    return r.sre.concat(r.dre, r.bre, r.duty).map((e) => ({
      ref: e.ref, layer: e.layer === 'DUTY' ? 'BRE (duty)' : e.layer === 'BRE1' ? 'BRE₁' : e.layer,
      type: e.layer === 'SRE' ? (e.kind === 'compromise' ? 'System Compromise' : 'System Failure') : e.layer === 'DRE' ? e.code : e.layer === 'BRE1' ? e.code : (TRIGGERS.find((t) => t.id === e.trigger) || {}).label,
      event: e.layer === 'DRE' ? e.name + ' — ' + e.code + (e.via && e.via.length ? ' (via ' + e.via.join(' + ') + ')' : '') + (e.mapped ? '' : ' (information, no data object yet)') : e.name,
      cls: e.cls || '', regCls: e.regCls || '', mtpd: e.mtpd != null ? mtpdLabel(e.mtpd) : '', critical: e.critical ? 'yes' : '',
      clusters: e.kind === 'failure' ? (e.causes || []).map((c) => (FAILURE_CAUSES.find((x) => x.id === c) || {}).name).join('; ') : (e.clusters || []).join(' '), itService: svc(e.itServiceId), owner: e.owner || '',
      from: e.from.map(ref).join(' '), to: e.to.map(ref).join(' '), key: e.key,
    }));
  }

  // the Start tab's checklist, grouped by the role that closes each item (adapts to Light vs Advanced)
  function progress(model) {
    const items = [];
    const isLight = model.org.mode === 'light';
    const crit = criticality(model);
    const fnNoInfo = model.functions.filter((f) => !f.uses.length);
    let pairs = 0; let rated = 0; let badProfiles = 0; let mismatches = 0; let critPairs = 0; let critRated = 0;
    if (isLight) {
      for (const f of model.functions) for (const u of f.uses) for (const c of CIA_CODES) {
        pairs++;
        const v = readCiaRating(model, f.id, u.infoId, c);
        if (v.done) rated++;
        if (crit.fn[f.id].critical) { critPairs++; if (v.done) critRated++; }
      }
      for (const f of model.functions) for (const u of f.uses) for (const code of PROFILE_CODES) {
        const r = model.ratings[ratingKey(f.id, u.infoId, code)];
        if (r && r.cls !== 'NR' && Object.keys(r.profile || {}).length && !profileComplete(r.profile)) badProfiles++;
      }
    } else {
      for (const f of model.functions) for (const u of f.uses) for (const code of CODES) {
        pairs++;
        const r = model.ratings[ratingKey(f.id, u.infoId, code)];
        const done = ratingDone(r);
        if (done) rated++;
        if (crit.fn[f.id].critical) { critPairs++; if (done) critRated++; }
        if (r && isProfileCode(code) && r.cls !== 'NR' && Object.keys(r.profile || {}).length && !profileComplete(r.profile)) badProfiles++;
        if (model.org.mature && quantMismatch(r, model.org.scale).length) mismatches++;
      }
    }
    const realised = new Set(model.dataObjects.flatMap((d) => d.realises));
    const infoNoData = model.information.filter((i) => !realised.has(i.id));
    const infoNoOwner = model.information.filter((i) => !i.owner.trim());
    const held = new Set(model.systems.flatMap((s) => s.data.map((l) => l.dataId)));
    const infoOnSystem = new Set(model.dataObjects.filter((d) => held.has(d.id)).flatMap((d) => d.realises));
    const infoNoSystem = model.information.filter((i) => !infoOnSystem.has(i.id));
    const dataNoSystem = model.dataObjects.filter((d) => !held.has(d.id));
    const dataNoService = model.dataObjects.filter((d) => !d.itServiceId);
    const implFns = implementedFunctions(model);
    const sysNoData = model.systems.filter((s) => !s.data.length && !isAccessControlSystem(model, s) && !model.systems.some((o) => o.runsOn.includes(s.id) || (o.calls || []).includes(s.id)) && !implFns.get(s.id).length);
    const procNoOwner = model.processes.filter((p) => !p.owner.trim());
    const critInfoNoData = model.information.filter((i) => crit.info[i.id].critical && !realised.has(i.id));
    const add = (role, it) => items.push({ role, ...it });
    add('business', { id: 'structure', tab: 'business', label: 'Products, processes and functions described', done: model.functions.length > 0, detail: `${model.products.length} products/groups · ${model.processes.length} processes · ${model.functions.length} functions` });
    if (!isLight && model.org.criticalInfra) add('business', { id: 'critical', tab: 'business', label: 'Critical services flagged', done: crit.any, detail: crit.any ? `${crit.services.length} critical service(s)` : 'no service, process or function is flagged critical' });
    add('business', { id: 'fnInfo', tab: 'business', label: 'Every function names the business information it uses', done: model.functions.length > 0 && !fnNoInfo.length, count: fnNoInfo.length, detail: fnNoInfo.length ? `${fnNoInfo.length} function(s) without information` : '' });
    add('business', { id: 'owners', tab: 'business', label: 'Every process has an owner', done: model.processes.length > 0 && !procNoOwner.length, count: procNoOwner.length, detail: procNoOwner.length ? `${procNoOwner.length} process(es) without an owner` : '' });
    if (!isLight && crit.any) add('business', { id: 'ratedCritical', tab: 'bia', label: 'Critical functions rated first', done: critPairs > 0 && critRated === critPairs, detail: `${critRated} / ${critPairs} ratings of critical functions`, ratio: critPairs ? critRated / critPairs : 0 });
    add('business', { id: 'rated', tab: 'bia', label: isLight ? 'Every function × information rated (C · I · A)' : 'Every function × information × code rated', done: pairs > 0 && rated === pairs, detail: `${rated} / ${pairs} ratings`, ratio: pairs ? rated / pairs : 0 });
    add('business', { id: 'profiles', tab: 'bia', label: isLight ? 'Availability time profiles complete and never milder later' : 'Av/Ac time profiles complete and never milder later', done: !badProfiles, count: badProfiles, detail: badProfiles ? `${badProfiles} incomplete or non-monotonic profile(s)` : '' });
    if (isLight) {
      add('it', { id: 'infoSystem', tab: 'it', label: 'Every business information linked to an IT system', done: model.information.length > 0 && !infoNoSystem.length, count: infoNoSystem.length, detail: infoNoSystem.length ? `${infoNoSystem.length} information object(s) not on any system` : '' });
      add('it', { id: 'sysData', tab: 'it', label: 'Every IT system linked to information, hosting or access control', done: model.systems.length > 0 && !sysNoData.length, count: sysNoData.length, detail: !model.systems.length ? 'add your IT systems' : sysNoData.length ? `${sysNoData.length} system(s) linked to nothing` : '' });
      return items;
    }
    if (model.org.mature) add('business', { id: 'quant', tab: 'bia', label: 'Classes agree with the figures entered', done: !mismatches, count: mismatches, detail: mismatches ? `${mismatches} rating(s) where the class and the figure disagree` : '' });
    if (model.itServices.length && model.processes.some((p) => (p.services || []).length || (p.systems || []).length)) {
      const dep = serviceDependencies(model);
      const open = Object.entries(dep.byProcess).flatMap(([pid, x]) => x.enabling.filter((e) => !e.confirmed).map((e) => ({ pid, ...e })));
      const svcName = (id) => (model.itServices.find((s) => s.id === id) || {}).name || '?';
      const procName = (id) => (model.processes.find((p) => p.id === id) || {}).name || '?';
      add('business', { id: 'svcLinks', tab: 'business', label: 'Links to IT services holding none of the function’s information confirmed as enabling services', done: !open.length, count: open.length,
                        detail: (open.length ? open.slice(0, 3).map((x) => svcName(x.serviceId) + ' → ' + procName(x.pid)).join(', ') + (open.length > 3 ? ' … ' : ' · ') : '')
                          + `${dep.totals.derived} dependenc${dep.totals.derived === 1 ? 'y' : 'ies'} derived through information (dashed, no link needed)` });
    }
    add('information', { id: 'infoOwner', tab: 'information', label: 'Every business information has an owner', done: model.information.length > 0 && !infoNoOwner.length, count: infoNoOwner.length, detail: infoNoOwner.length ? `${infoNoOwner.length} without an owner` : '' });
    if (crit.any) add('it', { id: 'critRealised', tab: 'it', label: 'Critical business information realised by data in an IT service', done: !critInfoNoData.length, count: critInfoNoData.length, detail: critInfoNoData.length ? `${critInfoNoData.length} critical information object(s) without data` : '' });
    add('it', { id: 'infoRealised', tab: 'it', label: 'Every business information realised by a data object', done: model.information.length > 0 && !infoNoData.length, count: infoNoData.length, detail: infoNoData.length ? `${infoNoData.length} information object(s) without a data object` : '' });
    add('it', { id: 'dataService', tab: 'it', label: 'Every data object belongs to an IT service', done: !dataNoService.length, count: dataNoService.length, detail: dataNoService.length ? `${dataNoService.length} data object(s) without an IT service` : '' });
    add('it', { id: 'dataSystem', tab: 'it', label: 'Every data object sits on a system', done: !dataNoSystem.length, count: dataNoSystem.length, detail: dataNoSystem.length ? `${dataNoSystem.length} data object(s) on no system` : '' });
    add('it', { id: 'sysData', tab: 'it', label: 'Every system holds data, carries or serves another system, or carries a function', done: !sysNoData.length, count: sysNoData.length, detail: sysNoData.length ? `${sysNoData.length} system(s) linked to nothing` : '' });
    const hasOv = [model.information, model.dataObjects, model.systems, model.itServices].some((l) => l.some((x) => x.override && Object.keys(x.override).length));
    if (hasOv) {
      const ovOpen = overrideRegister(model).filter((r) => r.state === 'review' || r.state === 'needs a reason');
      add('it', { id: 'overrides', tab: 'report', label: 'Every override has a reason and matches the current inherited value', done: !ovOpen.length, count: ovOpen.length,
                  detail: ovOpen.length ? ovOpen.length + ' override(s) to review: ' + ovOpen.slice(0, 4).map((r) => r.name + ' ' + r.code).join(', ') + (ovOpen.length > 4 ? ' …' : '') : '' });
    }
    const prods = model.products.filter((p) => p.kind === 'product');
    if (prods.length) {
      const noRisk = prods.filter((p) => !p.risk.owner.trim() || !p.risk.appetite.trim());
      const noKri = prods.filter((p) => !p.risk.kris.some((k) => k.name.trim() && k.tolerance.trim()));
      const noBm = prods.filter((p) => !p.businessModel.markets.trim() || !p.businessModel.clients.trim());
      const noObl = prods.filter((p) => !p.obligations.length);
      const obls = model.products.flatMap((p) => p.obligations);
      const oblOpen = obls.filter((o) => !o.impact || !o.owner.trim());
      const critNoReport = crit.services.map((id) => model.products.find((p) => p.id === id)).filter((p) => p && !p.obligations.some((o) => o.trigger !== 'activity'));
      add('risk', { id: 'riskOwner', tab: 'risk', label: 'Every product/service has a risk owner and a risk appetite statement', done: !noRisk.length, count: noRisk.length, detail: noRisk.length ? `${noRisk.length} of ${prods.length} without` : '' });
      add('risk', { id: 'kri', tab: 'risk', label: 'KRIs with appetite and tolerance per product/service', done: !noKri.length, count: noKri.length, detail: noKri.length ? `${noKri.length} of ${prods.length} without a KRI and tolerance` : '' });
      add('compliance', { id: 'businessModel', tab: 'risk', label: 'Business model described (markets, clients) — it decides the norm regime', done: !noBm.length, count: noBm.length, detail: noBm.length ? `${noBm.length} of ${prods.length} not described` : '' });
      add('compliance', { id: 'obligations', tab: 'risk', label: 'Obligations recorded per product/service', done: !noObl.length, count: noObl.length, detail: noObl.length ? `${noObl.length} of ${prods.length} without obligations` : `${obls.length} obligation(s)` });
      add('compliance', { id: 'oblRated', tab: 'risk', label: 'Every obligation has a regulatory impact class and an owner', done: obls.length > 0 && !oblOpen.length, count: oblOpen.length, detail: oblOpen.length ? `${oblOpen.length} of ${obls.length} open` : '' });
      const lk = obligationLinks(model);
      const noLink = obls.filter((o) => o.trigger !== 'activity' && !lk.byObligation[o.id].some((l) => l.linked));
      if (obls.length) add('compliance', { id: 'oblLinked', tab: 'risk', label: 'Every incident duty (SRE, DRE, BRE₁) linked to rated BIA events', done: !noLink.length, count: noLink.length, detail: noLink.length ? `${noLink.length} obligation(s) meet no rated event yet` : '' });
      if (model.org.criticalInfra && crit.services.length) add('compliance', { id: 'critReporting', tab: 'risk', label: 'Critical services carry their incident duties (SRE, DRE or BRE₁ trigger)', done: !critNoReport.length, count: critNoReport.length, detail: critNoReport.length ? critNoReport.map((p) => p.name).join(', ') : '' });
    }
    return items;
  }

  // ─── register (Report tab, CSV) ─────────────────────────────────────────────────

  function register(model, links) {
    const lk = links || obligationLinks(model);
    const oblById = new Map(model.products.flatMap((p) => p.obligations.map((o) => [o.id, o])));
    const fi = fnIndex(model);
    const crit = criticality(model);
    const prodById = new Map(model.products.map((p) => [p.id, p]));
    const infoById = new Map(model.information.map((i) => [i.id, i]));
    const rows = [];
    for (const [key, r] of Object.entries(model.ratings)) {
      const x = fi.get(r.functionId); const info = infoById.get(r.infoId);
      if (!x || !info || !ratingDone(r)) continue;
      const obls = (lk.byRating[key] || []).map((l) => oblById.get(l.obligationId)).filter(Boolean);
      const prof = isProfileCode(r.code) && r.cls !== 'NR';
      const m = prof ? mtpdIndex(r.profile, model.org.threshold) : null;
      rows.push({
        product: (prodById.get(x.proc.productId) || {}).name || '', process: x.proc.name, function: x.fn.name, information: info.name,
        critical: crit.fn[x.fn.id].critical ? 'yes' : '',
        code: r.code, event: r.text || eventText(r.code, x.fn.name, info.name), cls: ratingWorst(r, model.org.availabilityRef),
        profile: prof ? WINDOWS.map((w) => r.profile[w] || '').join('·') : '',
        mtpd: prof ? mtpdLabel(m) : '', rto: prof ? rtoLabel(r.rto || defaultRto(r.profile, model.org.threshold)) : '',
        owner: x.fn.owner || x.proc.owner, reviewDate: x.proc.reviewDate, tags: r.tags.join('; '), rationale: r.rationale,
        key, obligations: obls.map((o) => [o.regime, o.ref].filter(Boolean).join(' ')).join('; '), regImpact: worstOf(obls.map((o) => o.impact)) || '',
      });
    }
    rows.sort((a, b) => sev(b.cls) - sev(a.cls) || (b.critical ? 1 : 0) - (a.critical ? 1 : 0) || a.product.localeCompare(b.product) || a.process.localeCompare(b.process));
    return rows;
  }

  function toCsv(rows, columns) {
    const esc = (v) => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [columns.map((c) => esc(c.label)).join(',')].concat(rows.map((r) => columns.map((c) => esc(r[c.key])).join(','))).join('\r\n');
  }

  return {
    CODES, CIA_CODES, PROFILE_CODES, MODES, CLASSES, WINDOWS, WINDOW_LABELS, SEV, STAGES, TAGS, USAGES, SYSTEM_TYPES, SPHERES, INFO_ROLES, INFO_ROLE_LABELS,
    SYSTEM_ROLE_ATTRS, EVENT_TEMPLATES, DEFAULT_SCALE, CLUSTERS, FAILURE_CAUSES, FAILURE_CODES, CIA, TRIGGERS, OBLIGATION_KINDS, OBLIGATION_LIBRARY,
    newId, newProduct, newObligation, obligationMatches, obligationFrom, obligationLinks, toggleObligationLink, obligationInfoImpact, sev, worstOf, atLeast, isProfileCode, ratingKey, emptyModel, normalise, detectStage,
    parseOutline, mergeOutline, mergeIT, mergeObligations, modelToOutline,
    eventText, lintEventText, stageFromMarker, isMonotonic, profileComplete, profileWorst, mtpdIndex, mtpdLabel, defaultRto, rtoLabel, rtoValid, rtoIndex,
    ratingWorst, ratingHasImpact, ratingDone, effectiveCls, suggestClass, quantMismatch,
    ciaParts, sameProfile, isAccessControlSystem, ensureDataForInfo, readCiaRating, writeCiaRating, hasAdvancedFeatures,
    inheritInformation, inheritData, inheritSystems, overrideFrom, overrideRegister, criticality, rollupCIA, itServiceSummary, processSummary, functionSummary, productSummary, systemClusters, systemFailureCauses, implementedFunctions, serviceFunctions, serviceDependencies, riskEventRegister, chainOf, eventReach, riskRegisterRows, progress, register, obligationRegister, toCsv,
  };
}));
