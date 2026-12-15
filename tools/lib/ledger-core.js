/* TLCTC Incident Ledger: core logic (no DOM).
 * Import normalisation, quarter mapping, cluster mapping, limits, aggregation,
 * fraud and EU statistics. Runs in the browser (window.LedgerCore) and in Node (require).
 * CC BY 4.0, TLCTC project. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LedgerCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- canon (v2.8)
  // Names and generic vulnerabilities verbatim from tlctc-framework.v2.8.json.
  const CLUSTERS = [
    { code: '#1', n: 1, name: 'Abuse of Functions', gv: 'The inherent trust, scope, and complexity designed into software functionality and configuration.' },
    { code: '#2', n: 2, name: 'Exploiting Server', gv: 'Server-side implementation flaws enable unintended behavior.' },
    { code: '#3', n: 3, name: 'Exploiting Client', gv: 'Client-side implementation flaws enable unintended behavior.' },
    { code: '#4', n: 4, name: 'Identity Theft', gv: 'Insufficient binding, at the point of authentication, between a presented credential and the authentic holder of the identity it claims.' },
    { code: '#5', n: 5, name: 'Man in the Middle', gv: 'The lack of sufficient control over the communication path.' },
    { code: '#6', n: 6, name: 'Flooding Attack', gv: 'Finite capacity limitations inherent in any system component.' },
    { code: '#7', n: 7, name: 'Malware', gv: "The software environment's designed capability to execute potentially untrusted foreign code." },
    { code: '#8', n: 8, name: 'Physical Attack', gv: 'Physical accessibility of infrastructure and the exploitability of physical-layer properties.' },
    { code: '#9', n: 9, name: 'Social Engineering', gv: 'Humans can be influenced into unsafe actions or decisions.' },
    { code: '#10', n: 10, name: 'Supply Chain Attack', gv: 'Trust in third-party components and update channels can be subverted.' },
  ];
  const CLUSTER_BY_CODE = Object.fromEntries(CLUSTERS.map(c => [c.code, c]));

  // Values that are not a cluster. They never enter the cluster statistics.
  const NON_CLUSTER = {
    FP: { code: 'FP', name: 'False positive', note: 'No event happened. Excluded from every statistic.' },
    AOR: { code: 'AOR', name: 'Abuse of Rights', note: 'In-grant action by an entitled person (R-SCOPE): operational risk, no cluster, enters at the DRE.' },
    SF: { code: 'SF', name: 'System Failure', note: 'No attacker: operational risk, no cluster.' },
    UNK: { code: 'UNK', name: 'Not yet classified', note: 'An event happened but no cluster can be defended yet (the "?" of the notation).' },
  };

  // Scopes: whose incident it is. The first is always your own organisation; its id stays 'Bank' so that
  // stored and imported records keep their scope. The list is configurable (applyScopeSettings): the other
  // scopes can be renamed, switched off, added and deleted. SCOPES holds the scopes that are on, ALL_SCOPES
  // every configured one (imports still map to a switched-off scope), SCOPE_LABEL the names of all of them.
  // A scope can be excluded from the statistics (stats: false): its incidents stay in the Incidents list but
  // are never counted (risk levels, threat statistics, radar, national comparison). STAT_SCOPES = on and counted.
  const ORG_SCOPE = 'Bank';
  const NOSTATS_SCOPE = 'NoStats';
  const ORG_DEFAULT_LABEL = 'Your company';
  const BUILTIN_SCOPES = {
    Bank: { label: ORG_DEFAULT_LABEL, aliases: ['bank', 'intern', 'internal', 'org', '@org'] },
    Customer: { label: 'Customer', aliases: ['kunde', 'kunden', 'customer', 'customers', 'client', 'clients'] },
    ThirdParty: { label: 'Third party', aliases: ['partner', 'partners', '3rd parties', '3rd party', 'third party', 'third parties', 'vendor', 'supplier', 'drittpartei', 'dritte'] },
    NoStats: { label: 'Excluded from stats', aliases: ['excluded from stats', 'not counted', 'no stats'] },
  };
  const SCOPES = [], ALL_SCOPES = [], STAT_SCOPES = [], SCOPE_LABEL = {};
  const NO_STATS = new Set();   // ids of the scopes excluded from the statistics
  const noStatsScope = () => ({ id: NOSTATS_SCOPE, label: 'Excluded from stats', aliases: '', on: true, stats: false });
  function defaultScopeSettings() {
    return { orgName: '', noStatsSeeded: true, scopes: [{ id: 'Bank', on: true }, { id: 'Customer', label: 'Customer', aliases: '', on: true }, { id: 'ThirdParty', label: 'Third party', aliases: '', on: true }, noStatsScope()] };
  }
  // Settings saved before the scope existed get it once; deleted afterwards, it stays deleted.
  function seedNoStatsScope(st) {
    if (!st || !Array.isArray(st.scopes) || st.noStatsSeeded) return false;
    st.noStatsSeeded = true;
    if (st.scopes.some(x => x && (x.id === NOSTATS_SCOPE || x.stats === false))) return true;
    st.scopes.push(noStatsScope());
    return true;
  }
  const inStats = inc => !NO_STATS.has(inc && inc.scope);
  const aliasList = t => String(t || '').split(/[,;]/).map(a => a.trim().toLowerCase()).filter(Boolean);
  // Rebuilds SCOPES, ALL_SCOPES and SCOPE_LABEL in place (the page holds references to them).
  function applyScopeSettings(st) {
    st = st && Array.isArray(st.scopes) ? st : defaultScopeSettings();
    const list = st.scopes.filter(x => x && x.id && x.id !== ORG_SCOPE);
    const org = st.scopes.find(x => x && x.id === ORG_SCOPE) || { id: ORG_SCOPE };
    const all = [Object.assign({}, org, { label: String(st.orgName || '').trim() || ORG_DEFAULT_LABEL, on: true })].concat(list);
    ALL_SCOPES.length = 0; SCOPES.length = 0; STAT_SCOPES.length = 0; NO_STATS.clear();
    for (const k of Object.keys(SCOPE_LABEL)) delete SCOPE_LABEL[k];
    all.forEach(x => {
      const b = BUILTIN_SCOPES[x.id];
      const label = String(x.label || '').trim() || (b ? b.label : x.id);
      const aliases = [...new Set((b ? b.aliases : []).concat(aliasList(x.aliases), [label.toLowerCase()]))];
      const sc = { id: x.id, label, aliases, on: x.on !== false, org: x.id === ORG_SCOPE, builtin: !!b, stats: x.id === ORG_SCOPE || x.stats !== false };
      ALL_SCOPES.push(sc); SCOPE_LABEL[sc.id] = label;
      if (!sc.stats) NO_STATS.add(sc.id);
      if (sc.on) SCOPES.push(sc);
      if (sc.on && sc.stats) STAT_SCOPES.push(sc);
    });
    return SCOPES;
  }
  // Checks a scope list before it is applied: names present, not too long, unique.
  function validateScopeSettings(st) {
    const errors = [], seen = new Set();
    const org = String(st.orgName || '').trim();
    if (org.length > 60) errors.push('The company name is longer than 60 characters.');
    const names = [{ id: ORG_SCOPE, label: org || ORG_DEFAULT_LABEL }].concat(st.scopes.filter(x => x.id !== ORG_SCOPE));
    names.forEach(x => {
      const l = String(x.label || '').trim();
      if (!l) { errors.push('Every scope needs a name.'); return; }
      if (x.id !== ORG_SCOPE && l.length > 40) errors.push(`"${l.slice(0, 40)}…" is longer than 40 characters.`);
      const k = l.toLowerCase();
      if (seen.has(k)) errors.push(`Two scopes are called "${l}".`); else seen.add(k);
    });
    return [...new Set(errors)];
  }
  applyScopeSettings(defaultScopeSettings());

  const LEVELS = ['latent', 'low', 'medium', 'high'];
  const LEVEL_LABEL = { latent: 'Latent', low: 'Low', medium: 'Medium', high: 'High', none: 'No limit set' };

  const DRE_CODES = ['C', 'I', 'Ii', 'If', 'A', 'Av', 'Ac'];
  const OUTCOMES = {
    compromise: 'Compromise (SRE)',
    nearMiss: 'Near miss (event, no business impact)',
    blocked: 'Blocked attempt (no event: KCI)',
    unassessed: 'Not assessed',
  };

  // ---------------------------------------------------------------- helpers
  const str = v => (v === null || v === undefined) ? '' : String(v).trim();
  const low = v => str(v).toLowerCase();
  const num = v => {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = str(v).replace(/['’\s]/g, '').replace(/CHF/i, '');
    if (!s) return null;
    // 1'234.50 / 1,234.50 / 1234,50
    let t = s;
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
    else if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
    const n = Number(t.replace(/%$/, ''));
    return isFinite(n) ? n : null;
  };
  const pad2 = n => String(n).padStart(2, '0');

  // ---------------------------------------------------------------- quarters
  // "23/01" => 2023-Q1 ; "2023-Q1", "Q1 2023", "2023 Q1", "1/2023", Date, Excel serial.
  function parseQuarter(raw, quarterMap) {
    if (raw === null || raw === undefined || raw === '') return null;
    if (quarterMap && quarterMap[str(raw)]) return quarterMap[str(raw)];
    if (raw instanceof Date && !isNaN(raw)) return quarterOfDate(raw);
    if (typeof raw === 'number' && raw > 20000 && raw < 80000) return quarterOfDate(excelDate(raw));
    const s = str(raw).toUpperCase().replace(/\s+/g, ' ');
    let m;
    if ((m = s.match(/^(\d{2})\s*\/\s*0?([1-4])$/))) return `20${m[1]}-Q${m[2]}`;
    if ((m = s.match(/^(\d{4})\s*[-\/ ]?\s*Q([1-4])$/))) return `${m[1]}-Q${m[2]}`;
    if ((m = s.match(/^Q([1-4])\s*[-\/ ]?\s*(\d{4})$/))) return `${m[2]}-Q${m[1]}`;
    if ((m = s.match(/^Q([1-4])\s*[-\/ ]?\s*(\d{2})$/))) return `20${m[2]}-Q${m[1]}`;
    if ((m = s.match(/^0?([1-4])\s*\/\s*(\d{4})$/))) return `${m[2]}-Q${m[1]}`;
    const d = parseDate(raw);
    return d ? quarterOfDate(d) : null;
  }
  function quarterOfDate(d) { return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`; }
  function excelDate(serial) { return new Date(Math.round((serial - 25569) * 86400 * 1000)); }
  function quarterRange(from, to) {
    const out = [];
    if (!from || !to) return out;
    let [y, q] = from.split('-Q').map(Number);
    const [ty, tq] = to.split('-Q').map(Number);
    let guard = 0;
    while ((y < ty || (y === ty && q <= tq)) && guard++ < 200) {
      out.push(`${y}-Q${q}`);
      q++; if (q > 4) { q = 1; y++; }
    }
    return out;
  }
  const quarterSort = (a, b) => a < b ? -1 : a > b ? 1 : 0;

  // Dates: Date, Excel serial, ISO, dd.mm.yyyy (Swiss), mm/dd/yyyy (US export) or dd/mm/yyyy.
  // A slash date with both parts <= 12 is read month-first (SOAR / Excel US exports), as the spec's
  // "01/01/2026", "12/01/2025" examples are month periods.
  function parseDate(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    if (raw instanceof Date) return isNaN(raw) ? null : raw;
    if (typeof raw === 'number') return (raw > 20000 && raw < 80000) ? excelDate(raw) : null;
    const s = str(raw);
    let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(+m[1], +m[2] - 1, +m[3]);
    if ((m = s.match(/^(\d{4})-(\d{1,2})$/))) return new Date(+m[1], +m[2] - 1, 1);   // 2026-03, a month
    if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/))) return new Date(y4(m[3]), +m[2] - 1, +m[1]);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) {
      const a = +m[1], b = +m[2];
      if (a > 12) return new Date(y4(m[3]), b - 1, a);       // dd/mm
      return new Date(y4(m[3]), a - 1, b);                    // mm/dd
    }
    if ((m = s.match(/^(\d{1,2})\/(\d{4})$/))) return new Date(+m[2], +m[1] - 1, 1);
    const t = Date.parse(s);
    return isNaN(t) ? null : new Date(t);
  }
  function y4(y) { y = +y; return y < 100 ? 2000 + y : y; }
  const isoDate = d => d ? `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` : '';

  // ---------------------------------------------------------------- clusters
  // Alias table: lower-case text -> code. Users extend it in the app (Data tab).
  const BASE_ALIASES = {
    'abuse of functions': '#1', 'abuse of function': '#1', 'function abuse': '#1',
    'exploiting server': '#2', 'server exploit': '#2', 'exploit server': '#2',
    'exploiting client': '#3', 'client exploit': '#3', 'exploit client': '#3',
    'identity theft': '#4', 'account takeover': '#4', 'ato': '#4',
    'man in the middle': '#5', 'man-in-the-middle': '#5', 'mitm': '#5',
    'flooding attack': '#6', 'flooding': '#6', 'ddos': '#6', 'dos': '#6',
    'malware': '#7',
    'physical attack': '#8', 'physical': '#8',
    'social engineering': '#9', 'phishing': '#9',
    'supply chain attack': '#10', 'supply chain (attack)': '#10', 'supply chain': '#10',
    'false positive': 'FP', 'fp': 'FP', 'kein incident': 'FP',
    'abuse of rights': 'AOR', 'insider (in grant)': 'AOR',
    'system failure': 'SF', 'error in use': 'SF',
    '?': 'UNK', 'unknown': 'UNK', 'unclassified': 'UNK', 'tbd': 'UNK', 'offen': 'UNK',
  };

  // "#4 Identity Theft", "4", "4 Identity Theft", "TLCTC-04.00", "Identity theft" -> "#4"
  function normalizeThreat(raw, aliases) {
    const s = str(raw);
    if (!s) return 'UNK';
    const l = s.toLowerCase();
    const table = Object.assign({}, BASE_ALIASES, aliases || {});
    if (table[l]) return table[l];
    let m;
    if ((m = l.match(/^#?\s*(10|[1-9])(\b|\s|$)/))) return '#' + m[1];
    if ((m = l.match(/tlctc-(\d{2})\./))) { const n = +m[1]; if (n >= 1 && n <= 10) return '#' + n; }
    const stripped = l.replace(/^#?\s*\d+\s*/, '').trim();
    if (table[stripped]) return table[stripped];
    return 'UNMAPPED';
  }

  function normalizeScope(raw) {
    const l = low(raw);
    if (!l) return null;
    for (const s of ALL_SCOPES) if (s.id.toLowerCase() === l || s.aliases.includes(l)) return s.id;
    for (const s of ALL_SCOPES) if (s.aliases.some(a => a.length > 2 && l.includes(a))) return s.id;
    return null;
  }

  // ---------------------------------------------------------------- cluster counts
  // An incident can activate any of the ten clusters, each with its own count: a whole number, 1 or more.
  //   inc.clusters = { '#9': 1, '#4': 2 }
  // With no cluster active, inc.cluster holds the value that is not a cluster (UNK, AOR, SF, FP, UNMAPPED)
  // and inc.count its count. With clusters active, inc.cluster is '' and inc.count is their sum.
  // inc.count is therefore always the incident's total count.
  function parseCount(v) {
    if (typeof v === 'number') return Number.isInteger(v) && v >= 1 ? v : null;
    const s = str(v);
    if (!/^\d+$/.test(s)) return null;
    const n = Number(s);
    return n >= 1 && Number.isSafeInteger(n) ? n : null;
  }
  function activeClusters(inc) {
    const out = {};
    const src = inc && inc.clusters;
    if (src && typeof src === 'object') for (const c of CLUSTERS) { const n = parseCount(src[c.code]); if (n) out[c.code] = n; }
    return out;
  }
  // code -> count for statistics: the active clusters, or the one value that is not a cluster
  function clusterCounts(inc) {
    const out = activeClusters(inc);
    if (Object.keys(out).length) return out;
    const code = inc.cluster && !CLUSTER_BY_CODE[inc.cluster] ? inc.cluster : 'UNK';
    return { [code]: Number(inc.count) || 0 };
  }
  // Brings any record (older single-cluster ones included) to the model above. Idempotent.
  function normalizeIncident(inc) {
    const act = activeClusters(inc);
    if (CLUSTER_BY_CODE[inc.cluster] && !act[inc.cluster]) {
      const n = Math.round(Number(inc.count));
      if (n >= 1) act[inc.cluster] = n;
      else inc.cluster = 'UNK';   // a zero row counted nothing: it stays at nothing
    }
    inc.clusters = act;
    const codes = Object.keys(act);
    if (codes.length) {
      inc.cluster = '';
      inc.count = codes.reduce((s, c) => s + act[c], 0);
    } else {
      if (!inc.cluster || CLUSTER_BY_CODE[inc.cluster]) inc.cluster = 'UNK';
      const n = Number(inc.count);
      inc.count = isFinite(n) && n >= 0 ? n : 1;
    }
    return inc;
  }
  // n >= 1 activates the cluster with that count; 0 or null deactivates it.
  function setClusterCount(inc, code, n) {
    if (!CLUSTER_BY_CODE[code]) return inc;
    const act = activeClusters(inc);
    const had = Object.keys(act).length;
    if (n) act[code] = n; else delete act[code];
    inc.clusters = act;
    if (!Object.keys(act).length && had) inc.cluster = 'UNK';
    return normalizeIncident(inc);
  }

  // ---------------------------------------------------------------- flags
  function deriveFlags(inc, rawThreat) {
    const text = `${inc.name || ''} ${inc.description || ''}`.toLowerCase();
    const f = {
      isFalsePositive: inc.cluster === 'FP' || /false\s*positive/.test(text) || /false\s*positive/i.test(str(rawThreat)),
      isTesting: /\bred\s*team|redteam|\btesting\b|\btest\b|pentest|tests nicht als incident/.test(text),
      isNearMiss: /near[\s-]*miss|beinahe/.test(text),
      isBlocked: /\bblocked\b|blockiert|abgewehrt|prevented/.test(text),
    };
    if (f.isFalsePositive && inc.cluster !== 'FP') inc.clusterBeforeFP = inc.cluster;
    return f;
  }

  // ---------------------------------------------------------------- sheet helpers
  // rows: array of arrays (SheetJS sheet_to_json with header:1, raw:true)
  function findHeaderRow(rows, required, maxScan) {
    const lim = Math.min(rows.length, maxScan || 40);
    let best = { idx: -1, score: 0 };
    for (let i = 0; i < lim; i++) {
      const cells = (rows[i] || []).map(low);
      let score = 0;
      for (const group of required) if (cells.some(c => group.some(a => c === a || c.startsWith(a)))) score++;
      if (score > best.score) best = { idx: i, score };
    }
    return best.score >= Math.min(2, required.length) ? best.idx : -1;
  }
  function colIndex(header, aliases) {
    const cells = header.map(low);
    for (const a of aliases) { const i = cells.indexOf(a); if (i >= 0) return i; }
    for (const a of aliases) { const i = cells.findIndex(c => c.startsWith(a)); if (i >= 0) return i; }
    for (const a of aliases) { const i = cells.findIndex(c => a.length > 3 && c.includes(a)); if (i >= 0) return i; }
    return -1;
  }

  const INCIDENT_COLS = {
    quarter: ['quartal', 'quarter', 'qtr'],
    id: ['id', 'incident id', 'ticket', 'case id'],
    created: ['created', 'erstellt', 'date', 'datum', 'opened'],
    name: ['name', 'title', 'titel', 'subject', 'summary'],
    currentStatus: ['current status', 'status'],
    runStatus: ['runstatus', 'run status'],
    threat: ['threat', 'cluster', 'tlctc', 'threat cluster', 'bedrohung'],
    party: ['party', 'scope', 'partei', 'bereich'],
    count: ['count', 'anzahl', 'qty', 'number'],
    notes: ['bemerkungen', 'bemerkung', 'comment', 'comments', 'notes', 'description', 'beschreibung'],
    outcome: ['outcome', 'ergebnis'],
    dre: ['dre', 'dre tags', 'data risk events'],
    path: ['path', 'attack path', 'pathnotes', 'path notes'],
  };

  // DataSources -> Incident[]
  function parseIncidents(rows, opts) {
    opts = opts || {};
    const report = { sheet: opts.sheetName || 'DataSources', rows: 0, imported: 0, notesAttached: 0, skipped: 0, unmapped: {}, noQuarter: 0, noScope: 0 };
    const h = findHeaderRow(rows, [INCIDENT_COLS.quarter, INCIDENT_COLS.threat, INCIDENT_COLS.party, INCIDENT_COLS.name]);
    if (h < 0) { report.error = 'No header row with Quartal / Threat / Party / name found.'; return { incidents: [], report }; }
    const header = rows[h];
    const ix = {};
    for (const [k, a] of Object.entries(INCIDENT_COLS)) ix[k] = colIndex(header, a);
    const get = (r, k) => ix[k] >= 0 ? r[ix[k]] : undefined;
    const incidents = [];
    let prev = null;
    const sammel = {};
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      if (!r.some(c => str(c) !== '')) continue;
      report.rows++;
      const rawQ = get(r, 'quarter'), rawThreat = get(r, 'threat'), rawParty = get(r, 'party');
      const hasCore = str(rawQ) || str(rawThreat) || str(rawParty);
      if (!hasCore) {
        // A free-text row below an incident: its notes.
        const text = r.map(str).filter(Boolean).join(' ');
        if (prev && text) { prev.description = (prev.description ? prev.description + '\n' : '') + text; report.notesAttached++; }
        else report.skipped++;
        continue;
      }
      // a repeated header row inside the sheet
      if (low(rawQ) === 'quartal' || low(rawThreat) === 'threat') { report.skipped++; continue; }
      const quarter = parseQuarter(rawQ, opts.quarterMap);
      if (!quarter) report.noQuarter++;
      const cluster = normalizeThreat(rawThreat, opts.aliases);
      if (cluster === 'UNMAPPED') report.unmapped[str(rawThreat)] = (report.unmapped[str(rawThreat)] || 0) + 1;
      const scope = normalizeScope(rawParty);
      if (!scope) report.noScope++;
      let id = str(get(r, 'id'));
      const cnt = num(get(r, 'count'));
      if (!id || /^\d{1,2}$/.test(id)) {
        const key = (quarter || 'Q?').replace(/^20(\d\d)-Q(\d)$/, 'Q$1-0$2');
        sammel[key] = (sammel[key] || 0) + 1;
        id = `${key}-Sammel-${sammel[key]}`;
      }
      const createdDate = parseDate(get(r, 'created'));
      const inc = {
        id,
        rawQuarter: str(rawQ),
        quarter,
        created: createdDate ? isoDate(createdDate) : str(get(r, 'created')),
        name: str(get(r, 'name')),
        currentStatus: str(get(r, 'currentStatus')),
        runStatus: str(get(r, 'runStatus')),
        rawThreat: str(rawThreat),
        cluster,
        rawParty: str(rawParty),
        scope,
        count: cnt === null ? 1 : cnt,
        description: str(get(r, 'notes')),
        outcome: parseOutcome(get(r, 'outcome')),
        dreTags: parseDre(get(r, 'dre')),
        pathNotes: str(get(r, 'path')),
        tags: [],
        source: report.sheet,
        edited: false,
      };
      incidents.push(inc);
      prev = inc;
      report.imported++;
    }
    for (const inc of incidents) { Object.assign(inc, deriveFlags(inc, inc.rawThreat)); normalizeIncident(inc); }
    for (const inc of incidents) if (inc.outcome === 'unassessed') {
      if (inc.isBlocked) inc.outcome = 'blocked';
      else if (inc.isNearMiss) inc.outcome = 'nearMiss';
    }
    report.columns = Object.fromEntries(Object.entries(ix).map(([k, v]) => [k, v >= 0 ? str(header[v]) : null]));
    return { incidents, report };
  }
  function parseOutcome(v) {
    const l = low(v);
    if (!l) return 'unassessed';
    if (/near|beinahe/.test(l)) return 'nearMiss';
    if (/block|abgewehrt|attempt|versuch/.test(l)) return 'blocked';
    if (/compromise|kompromitt|sre|effective|erfolgreich/.test(l)) return 'compromise';
    return 'unassessed';
  }
  function parseDre(v) {
    const s = str(v);
    if (!s) return [];
    return s.replace(/[\[\]]|DRE:?/gi, ' ').split(/[\s,;+]+/).map(t => t.trim()).filter(t => DRE_CODES.includes(t));
  }

  // ---------------------------------------------------------------- counting rule
  // Counted (KRI): realised events = compromises and near misses. Excluded: false positives,
  // tests / red team, blocked attempts (no event: a control figure, KCI) and non-cluster values.
  function isCountable(inc, f) {
    f = f || {};
    if (f.excludeFP !== false && inc.isFalsePositive) return false;
    if (f.excludeTests !== false && inc.isTesting) return false;
    if (f.excludeBlocked !== false && inc.outcome === 'blocked') return false;
    if (f.excludeNoStats !== false && !inStats(inc)) return false;
    return true;
  }

  function filterIncidents(incidents, f) {
    f = f || {};
    const q = f.quarters && f.quarters.length ? new Set(f.quarters) : null;
    const sc = f.scopes && f.scopes.length ? new Set(f.scopes) : null;
    const cl = f.clusters && f.clusters.length ? new Set(f.clusters) : null;
    const st = f.statuses && f.statuses.length ? new Set(f.statuses) : null;
    const oc = f.outcomes && f.outcomes.length ? new Set(f.outcomes) : null;
    const needle = low(f.search);
    return incidents.filter(inc => {
      if (!isCountable(inc, f)) return false;
      if (f.nearMissOnly && inc.outcome !== 'nearMiss') return false;
      if (oc && !oc.has(inc.outcome || 'unassessed')) return false;
      if (f.flagOnly === 'fp' && !inc.isFalsePositive) return false;
      if (f.flagOnly === 'test' && !inc.isTesting) return false;
      if (q && !q.has(inc.quarter)) return false;
      if (sc && !sc.has(inc.scope)) return false;
      if (cl && !Object.keys(clusterCounts(inc)).some(code => cl.has(code))) return false;
      if (st && !st.has(statusBucket(inc.currentStatus))) return false;
      if (needle) {
        const hay = `${inc.id} ${inc.name} ${inc.description} ${(inc.tags || []).join(' ')} ${inc.pathNotes}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }
  function statusBucket(s) {
    const l = low(s);
    if (!l) return 'unknown';
    if (/complet|closed|done|resolved|erledigt|abgeschlossen/.test(l)) return 'completed';
    if (/wait|open|pending|progress|offen|in bearbeitung|active/.test(l)) return 'waiting';
    return 'unknown';
  }

  // scope -> quarter -> code -> count: every active cluster of an incident adds its own count
  function aggregate(incidents) {
    const out = {};
    for (const inc of incidents) {
      if (!inc.scope || !inc.quarter) continue;
      const s = out[inc.scope] || (out[inc.scope] = {});
      const q = s[inc.quarter] || (s[inc.quarter] = {});
      for (const [code, n] of Object.entries(clusterCounts(inc))) q[code] = (q[code] || 0) + n;
    }
    return out;
  }

  // ---------------------------------------------------------------- limits
  // "0" -> 0 ; "1–5" / "1-5" / "1 bis 5" -> 5 ; ">20" -> Infinity (open) ; "" -> null
  function parseRangeMax(v) {
    if (typeof v === 'number') return v;
    const s = str(v).replace(/[–—]/g, '-');
    if (!s) return null;
    if (/^>|^über|^ueber|^more|\+$/i.test(s)) return Infinity;
    const nums = s.match(/\d+(\.\d+)?/g);
    if (!nums) return null;
    return Number(nums[nums.length - 1]);
  }

  function defaultLimits() {
    const t = (a, b, c) => ({ latentMax: a, lowMax: b, mediumMax: c });
    const bank = {}, cust = {}, third = {};
    for (const c of CLUSTERS) {
      bank[c.code] = c.code === '#6' ? t(0, 10, 20) : t(0, 5, 20);
      third[c.code] = t(0, 5, 10);
    }
    // Customer scope: thresholds only where customers are attacked directly.
    cust['#4'] = t(0, 10, 30); cust['#9'] = t(0, 10, 30); cust['#7'] = t(0, 5, 15);
    return { Bank: bank, Customer: cust, ThirdParty: third, source: 'Defaults (from the specification example)' };
  }

  function riskLevel(limits, scope, code, count) {
    const t = limits && limits[scope] && limits[scope][code];
    if (!t) return 'none';
    if (count <= t.latentMax) return 'latent';
    if (count <= t.lowMax) return 'low';
    if (count <= t.mediumMax) return 'medium';
    return 'high';
  }

  // Limits sheet: blocks headed BANK / Kunde / 3rd Parties, columns LATENT, TIEF, MITTEL, HOCH,
  // rows "1 Abuse of functions" ... The block header may sit in the row above or in the same row.
  function parseLimits(rows) {
    const limits = { Bank: {}, Customer: {}, ThirdParty: {} };
    const report = { sheet: 'Limits', found: { Bank: 0, Customer: 0, ThirdParty: 0 } };
    const levelCol = l => /latent/.test(l) ? 'latent' : /tief|low|niedrig/.test(l) ? 'low' : /mittel|medium/.test(l) ? 'medium' : /hoch|high/.test(l) ? 'high' : null;
    let blocks = []; // {scope, row, cols:{latent,low,medium,high}}
    for (let i = 0; i < rows.length; i++) {
      const r = (rows[i] || []).map(low);
      const lv = {};
      r.forEach((c, j) => { const k = levelCol(c); if (k && lv[k] === undefined) lv[k] = j; });
      // several scope blocks can sit side by side: find each LATENT column
      const latentCols = r.map((c, j) => /latent/.test(c) ? j : -1).filter(j => j >= 0);
      if (!latentCols.length) continue;
      for (const lc of latentCols) {
        const cols = { latent: lc };
        for (let j = lc + 1; j < Math.min(r.length, lc + 6); j++) { const k = levelCol(r[j]); if (k && k !== 'latent' && cols[k] === undefined) cols[k] = j; }
        // scope: same cell, left of it, or the row above
        const near = [r[lc], r[lc - 1], r[lc - 2], (rows[i - 1] || [])[lc], (rows[i - 1] || [])[lc - 1], (rows[i - 1] || [])[lc + 1]].map(low).join(' ');
        const scope = /bank/.test(near) ? 'Bank' : /kunde|customer/.test(near) ? 'Customer' : /3rd|third|partner|dritt/.test(near) ? 'ThirdParty' : null;
        blocks.push({ scope, row: i, cols });
      }
    }
    // unnamed blocks take the scopes in order Bank, Customer, ThirdParty
    const order = ['Bank', 'Customer', 'ThirdParty'];
    blocks.forEach((b, k) => { if (!b.scope) b.scope = order.filter(o => !blocks.some(x => x.scope === o))[0] || order[k % 3]; });
    for (const b of blocks) {
      for (let i = b.row + 1; i < Math.min(rows.length, b.row + 16); i++) {
        const r = rows[i] || [];
        const label = r.slice(0, Math.max(1, b.cols.latent)).map(str).filter(Boolean).join(' ');
        const code = normalizeThreat(label);
        if (!CLUSTER_BY_CODE[code]) { if (/latent/i.test(r.map(str).join(' '))) break; continue; }
        const latent = parseRangeMax(r[b.cols.latent]);
        const lowV = b.cols.low !== undefined ? parseRangeMax(r[b.cols.low]) : null;
        const med = b.cols.medium !== undefined ? parseRangeMax(r[b.cols.medium]) : null;
        if (latent === null && lowV === null && med === null) continue;
        limits[b.scope][code] = {
          latentMax: latent === null ? 0 : latent,
          lowMax: lowV === null || lowV === Infinity ? (latent || 0) : lowV,
          mediumMax: med === null || med === Infinity ? (lowV === null || lowV === Infinity ? (latent || 0) : lowV) : med,
        };
        report.found[b.scope]++;
      }
    }
    limits.source = 'Imported from the Limits sheet';
    report.ok = Object.values(report.found).some(n => n > 0);
    return { limits, report };
  }

  // ---------------------------------------------------------------- fraud (Kunde-Social / CyberCrime)
  // Jo's FraudStats model (spec 2026-12-14): one record per month and fraud type; the month's Total
  // row is computed from them, never stored (the export writes it with is_total_row = true).
  const FRAUD_TYPES = ['Other', 'Support Scam', 'Investment Scam', 'Romance Scam', 'Merchant Scam', 'Advance-Fee Scam', 'Supplier Fraud', 'Phishing/Identity Theft', 'None'];
  const isTotalLabel = v => /^(total|summe|gesamt|grand total)\b/i.test(str(v));
  // "Num. Caught %" / "num_caught_pct" -> "num caught %" / "num caught pct"
  const headNorm = v => low(v).replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim();
  const FRAUD_COLS = {
    period: ['period', 'periode', 'monat', 'month', 'date', 'datum'],
    type: ['fraud type', 'fraudtype', 'betrugsart', 'type', 'typ'],
    numTotal: ['# total', 'num total', 'number total', 'anzahl total', 'total', 'count total', 'anzahl'],
    numCaught: ['# caught', 'num caught', 'caught', 'erkannt', 'detected', 'verhindert'],
    numMissed: ['# missed', 'num missed', 'missed', 'nicht erkannt', 'undetected'],
    chfTotal: ['chf total', 'amount total', 'betrag total', 'schaden total'],
    chfCaught: ['chf caught', 'amount caught', 'chf saved', 'betrag verhindert', 'saved'],
    chfMissed: ['chf missed', 'amount missed', 'chf lost', 'betrag verloren', 'lost', 'schaden'],
    // shares: read only to check the numbers, the stored record computes them
    numCaughtPct: ['num caught pct', 'num caught %', '# caught %', 'caught %', 'caught pct'],
    numMissedPct: ['num missed pct', 'num missed %', '# missed %', 'missed %', 'missed pct'],
    chfCaughtPct: ['chf caught pct', 'chf caught %'],
    chfMissedPct: ['chf missed pct', 'chf missed %'],
  };
  const FRAUD_PCT = { numCaughtPct: ['numCaught', 'numTotal', 'Num. Caught %'], numMissedPct: ['numMissed', 'numTotal', 'Num. Missed %'],
    chfCaughtPct: ['chfCaught', 'chfTotal', 'CHF Caught %'], chfMissedPct: ['chfMissed', 'chfTotal', 'CHF Missed %'] };
  function fraudColumns(header) {
    const h = header.map(headNorm), ix = {};
    for (const [k, a] of Object.entries(FRAUD_COLS)) ix[k] = colIndex(h, a);
    // chfTotal may have matched "total" first: make the CHF columns win their own names
    if (ix.numTotal === ix.chfTotal) ix.numTotal = h.findIndex((c, j) => j !== ix.chfTotal && /total/.test(c) && !/chf/.test(c));
    // a share column must not stand in for its count ("caught %" starts with "caught")
    for (const k of ['numCaught', 'numMissed', 'chfCaught', 'chfMissed']) if (ix[k] >= 0 && /%|pct/.test(h[ix[k]])) ix[k] = -1;
    for (const k of Object.keys(FRAUD_PCT)) if (ix[k] >= 0 && !/%|pct/.test(h[ix[k]])) ix[k] = -1;
    return ix;
  }
  // 47% -> 0.47 ; 0.47 -> 0.47 ; 47 -> 0.47
  function pctVal(v) {
    const s = str(v);
    if (!s) return null;
    const n = num(s.replace(/%/g, '').replace(/^(-?\d+),(\d+)$/, '$1.$2'));
    if (n === null) return null;
    return /%/.test(s) || n > 1 ? n / 100 : n;
  }
  const fmtN = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
  const fmtP = x => `${Math.round(x * 1000) / 10}%`;
  // One row's numbers. get(k) returns the raw cell for a FRAUD_COLS key. Missing counts are derived;
  // numbers that do not add up become issues ('error' = the row cannot be right, 'warn' = a share is off).
  function fraudValues(get) {
    const n = k => { const r = get(k); return /^[-–—]$/.test(str(r)) ? 0 : num(r); };
    let numTotal = n('numTotal'), numCaught = n('numCaught'), numMissed = n('numMissed');
    let chfTotal = n('chfTotal'), chfCaught = n('chfCaught'), chfMissed = n('chfMissed');
    const issues = [];
    const err = msg => issues.push({ level: 'error', msg }), warn = msg => issues.push({ level: 'warn', msg });
    if ([numTotal, numCaught, numMissed, chfTotal, chfCaught, chfMissed].some(x => x !== null && x < 0)) err('A number is negative.');
    if ([numTotal, numCaught, numMissed].some(x => x !== null && !Number.isInteger(x))) err('Case counts must be whole numbers.');
    if (numTotal !== null && numCaught !== null && numMissed !== null && numCaught + numMissed !== numTotal)
      err(`Cases: caught ${fmtN(numCaught)} + missed ${fmtN(numMissed)} = ${fmtN(numCaught + numMissed)}, not ${fmtN(numTotal)}.`);
    if (chfTotal !== null && chfCaught !== null && chfMissed !== null && Math.abs(chfCaught + chfMissed - chfTotal) > 1)
      err(`CHF: caught ${fmtN(chfCaught)} + missed ${fmtN(chfMissed)} = ${fmtN(chfCaught + chfMissed)}, not ${fmtN(chfTotal)}.`);
    if (numTotal === null && (numCaught !== null || numMissed !== null)) numTotal = (numCaught || 0) + (numMissed || 0);
    if (numMissed === null && numTotal !== null && numCaught !== null) numMissed = numTotal - numCaught;
    if (numCaught === null && numTotal !== null && numMissed !== null) numCaught = numTotal - numMissed;
    if (chfTotal === null && (chfCaught !== null || chfMissed !== null)) chfTotal = (chfCaught || 0) + (chfMissed || 0);
    if (chfMissed === null && chfTotal !== null && chfCaught !== null) chfMissed = chfTotal - chfCaught;
    if (chfCaught === null && chfTotal !== null && chfMissed !== null) chfCaught = chfTotal - chfMissed;
    if (numTotal === null && chfTotal === null) err('No numbers found.');
    if (numTotal !== null && numCaught !== null && numCaught > numTotal) err(`Cases: caught ${fmtN(numCaught)} is more than the total ${fmtN(numTotal)}.`);
    if (chfTotal !== null && chfCaught !== null && chfCaught > chfTotal + 1) err(`CHF: caught ${fmtN(chfCaught)} is more than the total ${fmtN(chfTotal)}.`);
    const v = { numTotal, numCaught, numMissed, chfTotal, chfCaught, chfMissed };
    for (const [k, [part, whole, label]] of Object.entries(FRAUD_PCT)) {
      const p = pctVal(get(k));
      if (p === null || !(v[whole] > 0) || v[part] === null) continue;
      const actual = v[part] / v[whole];
      if (Math.abs(actual - p) > 0.006) warn(`${label} says ${fmtP(p)}, the numbers give ${fmtP(actual)}.`);
    }
    return { numTotal: numTotal || 0, numCaught: numCaught || 0, numMissed: numMissed || 0,
      chfTotal: chfTotal || 0, chfCaught: chfCaught || 0, chfMissed: chfMissed || 0, issues };
  }
  function parseFraud(rows, opts) {
    opts = opts || {};
    const report = { sheet: opts.sheetName || 'Kunde-Social', imported: 0, skipped: 0, issues: [] };
    const scan = rows.slice(0, 40).map(r => (r || []).map(c => c instanceof Date ? '' : headNorm(c)));
    const h = findHeaderRow(scan, [FRAUD_COLS.type, ['chf total', 'chf'], ['caught', 'missed', 'total', 'num']]);
    if (h < 0) { report.error = 'No header row with Fraud Type / CHF columns found.'; return { events: [], report }; }
    const ix = fraudColumns(rows[h]);
    if (ix.period < 0 && !opts.month) ix.period = 0;
    const get = (r, k) => ix[k] >= 0 ? r[ix[k]] : undefined;
    const events = [];
    let lastPeriod = null;
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const type = str(get(r, 'type'));
      if (!type) { report.skipped++; continue; }
      if (isTotalLabel(type)) { report.skipped++; continue; }
      let pRaw = ix.period >= 0 ? get(r, 'period') : opts.month;
      if (str(pRaw) === '' && lastPeriod) pRaw = lastPeriod; else lastPeriod = pRaw;
      const d = parseDate(pRaw);
      const periodDate = d ? new Date(d.getFullYear(), d.getMonth(), 1) : null;
      const v = fraudValues(k => get(r, k));
      for (const x of v.issues) report.issues.push({ row: i + 1, fraudType: type, level: x.level, msg: x.msg });
      events.push({
        periodLabel: str(pRaw) || (pRaw instanceof Date ? isoDate(pRaw) : ''),
        periodDate: periodDate ? isoDate(periodDate) : null,
        quarter: periodDate ? quarterOfDate(periodDate) : null,
        fraudType: type,
        numTotal: v.numTotal, numCaught: v.numCaught, numMissed: v.numMissed,
        chfTotal: v.chfTotal, chfCaught: v.chfCaught, chfMissed: v.chfMissed,
      });
      report.imported++;
    }
    return { events, report };
  }

  // Rows copied from the monthly table and pasted as text (Excel copies tab-separated cells).
  // With a header row the columns are found by name; without one, the order of the FraudStats
  // spec is assumed: type, then 10 numbers (with the % columns), 6 (counts and CHF) or 4 (totals and caught).
  const FRAUD_POS = {
    10: ['numTotal', 'numCaught', 'numCaughtPct', 'numMissed', 'numMissedPct', 'chfTotal', 'chfCaught', 'chfCaughtPct', 'chfMissed', 'chfMissedPct'],
    6: ['numTotal', 'numCaught', 'numMissed', 'chfTotal', 'chfCaught', 'chfMissed'],
    4: ['numTotal', 'numCaught', 'chfTotal', 'chfCaught'],
  };
  const isNumCell = t => /^-?[\d'’.,\s]*\d[\d'’.,]*\s*%?$|^[-–—]$/.test(str(t));
  function splitPasteLine(line, delim) {
    if (delim) return line.split(delim).map(str);
    const toks = line.trim().split(/\s+/);
    let k = toks.length;
    while (k > 0 && isNumCell(toks[k - 1])) k--;
    return [toks.slice(0, k).join(' ')].concat(toks.slice(k));
  }
  function parseFraudPaste(text, month, knownTypes) {
    const out = { month: null, records: [], total: null, ignored: [], errors: [], warnings: [], ok: false };
    const d = /^\d{4}-\d{2}$/.test(str(month)) ? parseDate(month) : null;
    if (d) out.month = isoDate(d).slice(0, 7); else out.errors.push('Choose the month.');
    const lines = str(text).split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return out;
    const delim = lines.some(l => l.includes('\t')) ? '\t' : lines.some(l => l.includes(';')) ? ';' : null;
    let rows = lines.map(l => splitPasteLine(l, delim));
    while (rows.every(r => r.length > 1 && r[0] === '')) rows = rows.map(r => r.slice(1));   // copied from one column too far left
    const canon = {};
    for (const t of (knownTypes || []).concat(FRAUD_TYPES)) canon[low(t)] = canon[low(t)] || t;
    let ix = null;
    const seen = {};
    rows.forEach((r, i) => {
      const cells = r.map(str);
      const hasNum = cells.some(c => c && isNumCell(c));
      if (!hasNum) {
        if (!ix && cells.some(c => /caught|missed|chf|fraud|type|betrugsart/i.test(c))) { ix = fraudColumns(cells); if (ix.type < 0) ix.type = 0; }
        else if (cells.some(Boolean)) out.ignored.push(lines[i].trim());
        return;
      }
      let type, get;
      if (ix) {
        type = cells[ix.type];
        get = k => ix[k] >= 0 ? cells[ix[k]] : undefined;
      } else {
        let c = cells.slice();
        if (/^\d/.test(c[0]) && parseDate(c[0]) && c[1] && !isNumCell(c[1])) c = c.slice(1);   // a leading month column
        type = c[0];
        let vals = c.slice(1);
        while (vals.length && vals[vals.length - 1] === '') vals.pop();
        let pos = FRAUD_POS[vals.length];
        if (!pos && vals.some(v => /%/.test(v))) { vals = vals.filter(v => !/%/.test(v)); pos = FRAUD_POS[vals.length]; }
        if (!pos) {
          const rec = { fraudType: type || '(no type)', line: i + 1, issues: [{ level: 'error', msg: `Expected 10, 6 or 4 numbers after the fraud type, found ${vals.length}.` }] };
          out.records.push(rec);
          return;
        }
        const at = {}; pos.forEach((k, j) => { at[k] = vals[j]; });
        get = k => at[k];
      }
      if (!str(type)) { out.records.push({ fraudType: '(no type)', line: i + 1, issues: [{ level: 'error', msg: 'The fraud type is missing.' }] }); return; }
      const v = fraudValues(get);
      if (isTotalLabel(type)) { out.total = Object.assign(v, { fraudType: 'Total', line: i + 1 }); return; }
      const name = canon[low(type)] || str(type);
      const rec = Object.assign(fraudRecord(out.month || '', name, v.numTotal, v.numCaught, v.chfTotal, v.chfCaught),
        { line: i + 1, issues: v.issues, isNew: !canon[low(type)] });
      if (seen[low(name)]) rec.issues = rec.issues.concat({ level: 'error', msg: `${name} appears twice.` });
      seen[low(name)] = true;
      out.records.push(rec);
    });
    if (!out.records.length && !out.total) out.errors.push('No rows with numbers found.');
    if (out.total) {
      const good = out.records.filter(e => e.numTotal !== undefined);
      const sum = k => good.reduce((s, e) => s + e[k], 0);
      for (const [k, label, tol] of [['numTotal', 'Num. Total', 0], ['numCaught', 'Num. Caught', 0], ['numMissed', 'Num. Missed', 0], ['chfTotal', 'CHF Total', 1], ['chfCaught', 'CHF Caught', 1], ['chfMissed', 'CHF Missed', 1]])
        if (Math.abs(out.total[k] - sum(k)) > tol) out.warnings.push(`Total row: ${label} is ${fmtN(out.total[k])}, the rows add up to ${fmtN(sum(k))}.`);
      for (const x of out.total.issues) out.warnings.push(`Total row: ${x.msg}`);
    }
    out.ok = !out.errors.length && out.records.length > 0 && out.records.every(e => !e.issues.some(x => x.level === 'error'));
    return out;
  }
  // a pasted month replaces every stored record of that month
  function replaceFraudMonth(existing, month, records) {
    const kept = existing.filter(e => !(e.periodDate && e.periodDate.slice(0, 7) === month));
    const clean = records.map(e => fraudRecord(month, e.fraudType, e.numTotal, e.numCaught, e.chfTotal, e.chfCaught));
    const events = kept.concat(clean).sort((a, b) => fraudKey(a) < fraudKey(b) ? -1 : fraudKey(a) > fraudKey(b) ? 1 : 0);
    return { events, replaced: existing.length - kept.length, added: clean.length };
  }
  const rate = (a, b) => b > 0 ? a / b : null;
  function fraudSummary(events, quarters) {
    const qs = quarters && quarters.length ? new Set(quarters) : null;
    const by = {}; // type -> totals
    for (const e of events) {
      if (qs && !qs.has(e.quarter)) continue;
      const t = by[e.fraudType] || (by[e.fraudType] = { fraudType: e.fraudType, numTotal: 0, numCaught: 0, numMissed: 0, chfTotal: 0, chfCaught: 0, chfMissed: 0 });
      for (const k of ['numTotal', 'numCaught', 'numMissed', 'chfTotal', 'chfCaught', 'chfMissed']) t[k] += e[k];
    }
    const rows = Object.values(by).map(t => Object.assign(t, { rateNum: rate(t.numCaught, t.numTotal), rateChf: rate(t.chfCaught, t.chfTotal) }));
    rows.sort((a, b) => b.chfTotal - a.chfTotal);
    const tot = rows.reduce((s, t) => { for (const k of ['numTotal', 'numCaught', 'numMissed', 'chfTotal', 'chfCaught', 'chfMissed']) s[k] += t[k]; return s; },
      { fraudType: 'All types', numTotal: 0, numCaught: 0, numMissed: 0, chfTotal: 0, chfCaught: 0, chfMissed: 0 });
    tot.rateNum = rate(tot.numCaught, tot.numTotal); tot.rateChf = rate(tot.chfCaught, tot.chfTotal);
    return { rows, total: tot };
  }
  function fraudSeries(events, type) {
    const by = {};
    for (const e of events) {
      if (type && type !== '*' && e.fraudType !== type) continue;
      const k = e.periodDate || e.periodLabel;
      const t = by[k] || (by[k] = { period: k, numTotal: 0, numCaught: 0, chfTotal: 0, chfCaught: 0 });
      t.numTotal += e.numTotal; t.numCaught += e.numCaught; t.chfTotal += e.chfTotal; t.chfCaught += e.chfCaught;
    }
    return Object.values(by).sort((a, b) => a.period < b.period ? -1 : 1)
      .map(t => Object.assign(t, { rateNum: rate(t.numCaught, t.numTotal), rateChf: rate(t.chfCaught, t.chfTotal) }));
  }

  // ---------------------------------------------------------------- EU weekly
  const EU_TYPES = [
    ['ddos', /ddos|dos\b|flood/], ['dataBreach', /data\s*breach|leak|datenabfluss/], ['malware', /malware/],
    ['ransomware', /ransom/], ['phishing', /phish/], ['other', /other|andere|sonstige/],
  ];
  function parseEuComment(comment, countFinance) {
    const s = low(comment);
    const out = {};
    if (!s) return out;
    if (/^all\s+(\w[\w\s]*?)\s+in\s+finance/.test(s)) {
      const word = s.match(/^all\s+(\w[\w\s]*?)\s+in\s+finance/)[1];
      for (const [k, re] of EU_TYPES) if (re.test(word)) { out[k] = countFinance || 0; return out; }
    }
    const re = /(\d+)\s*x?\s*([a-z][a-z\s]*?)(?=\s*\d|,|;|$)/g;
    let m;
    while ((m = re.exec(s))) {
      const n = +m[1], w = m[2].trim();
      const hit = EU_TYPES.find(([, r]) => r.test(w));
      const k = hit ? hit[0] : 'other';
      out[k] = (out[k] || 0) + n;
    }
    return out;
  }
  function parseEU(rows, opts) {
    opts = opts || {};
    const report = { sheet: opts.sheetName || 'EU', imported: 0, skipped: 0 };
    const h = findHeaderRow(rows, [['year', 'jahr'], ['count all', 'all sectors', 'all eu'], ['finance', 'sector finance']]);
    if (h < 0) { report.error = 'No header row with Year / Count all EU Sectors / Sector Finance found.'; return { weeks: [], report }; }
    const header = rows[h];
    const ix = {
      year: colIndex(header, ['year', 'jahr']),
      week: colIndex(header, ['week', 'woche', 'kw', 'calendar week']),
      all: colIndex(header, ['count all eu sectors', 'count all', 'all sectors', 'all eu']),
      fin: colIndex(header, ['sector finance', 'finance']),
      comment: colIndex(header, ['comment', 'kommentar', 'bemerkung', 'notes']),
    };
    const weeks = [];
    let lastYear = null;
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      let year = num(r[ix.year]);
      if (!year && lastYear) year = lastYear;
      if (!year || year < 2000 || year > 2100) { report.skipped++; continue; }
      lastYear = year;
      let wRaw = ix.week >= 0 ? r[ix.week] : r.find(c => /week|woche|kw/i.test(str(c)));
      let week = num(wRaw);
      if (week === null) { const m = str(wRaw).match(/(\d{1,2})/); week = m ? +m[1] : null; }
      if (week === null) { const m = r.map(str).join(' ').match(/(?:week|woche|kw)\s*(\d{1,2})/i); week = m ? +m[1] : null; }
      if (week === null) { report.skipped++; continue; }
      const all = num(r[ix.all]), fin = num(r[ix.fin]);
      if (all === null && fin === null) { report.skipped++; continue; }
      const comment = ix.comment >= 0 ? str(r[ix.comment]) : '';
      weeks.push({ year, week, key: `${year}-W${pad2(week)}`, countAllSectors: all || 0, countFinance: fin || 0, comment, financeTypes: parseEuComment(comment, fin) });
      report.imported++;
    }
    weeks.sort((a, b) => a.key < b.key ? -1 : 1);
    return { weeks, report };
  }

  // ---------------------------------------------------------------- workbook
  // sheets: { name: rows[][] }. Picks sheets by name, falls back to content sniffing.
  function importWorkbook(sheets, opts) {
    opts = opts || {};
    const names = Object.keys(sheets);
    const pick = (res, sniff) => names.find(n => res.some(r => r.test(n))) || (sniff ? names.find(n => sniff(sheets[n])) : null);
    const out = { incidents: null, fraud: null, eu: null, limits: null, reports: [], sheets: names };
    const ds = pick([/^datasources?$/i, /data\s*sources?/i, /incidents?/i, /soar/i],
      rows => findHeaderRow(rows, [INCIDENT_COLS.quarter, INCIDENT_COLS.threat, INCIDENT_COLS.party, INCIDENT_COLS.name]) >= 0);
    if (ds) { const r = parseIncidents(sheets[ds], Object.assign({}, opts, { sheetName: ds })); out.incidents = r.incidents; out.reports.push(r.report); }
    const fr = names.filter(n => /kunde|social|cyber\s*crime|fraud|scam|betrug/i.test(n));
    if (fr.length) {
      let events = [];
      for (const n of fr) { const r = parseFraud(sheets[n], { sheetName: n }); if (r.events.length) { events = events.concat(r.events); out.reports.push(r.report); } }
      if (events.length) out.fraud = dedupeFraud(events);
    }
    const eu = pick([/^eu$/i, /\beu\b/i, /europ/i]);
    if (eu) { const r = parseEU(sheets[eu], { sheetName: eu }); out.eu = r.weeks; out.reports.push(r.report); }
    const lim = pick([/^limits?$/i, /limit/i, /schwell/i, /threshold/i]);
    if (lim) { const r = parseLimits(sheets[lim]); if (r.report.ok) out.limits = r.limits; out.reports.push(r.report); }
    return out;
  }
  function dedupeFraud(events) {
    const seen = new Set();
    return events.filter(e => { const k = `${e.periodDate || e.periodLabel}|${e.fraudType}|${e.numTotal}|${e.chfTotal}`; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  // Monthly fraud files: a record is one month of one fraud type. Incoming records replace stored ones
  // with the same month and type; type names match case-insensitively to the stored spelling.
  const fraudKey = e => `${e.periodDate || e.periodLabel}|${low(e.fraudType)}`;
  function mergeFraud(existing, incoming) {
    const spelling = {};
    for (const e of existing) spelling[low(e.fraudType)] = spelling[low(e.fraudType)] || e.fraudType;
    const inc = incoming.map(e => Object.assign({}, e, { fraudType: spelling[low(e.fraudType)] || e.fraudType }));
    const keys = new Set(inc.map(fraudKey));
    const kept = existing.filter(e => !keys.has(fraudKey(e)));
    const replaced = existing.length - kept.length;
    const months = Array.from(new Set(inc.map(e => e.periodDate ? e.periodDate.slice(0, 7) : e.periodLabel))).sort();
    const newTypes = Array.from(new Set(inc.map(e => e.fraudType))).filter(t => !spelling[low(t)]);
    const events = kept.concat(inc).sort((a, b) => fraudKey(a) < fraudKey(b) ? -1 : fraudKey(a) > fraudKey(b) ? 1 : 0);
    return { events, added: inc.length - replaced, replaced, months, newTypes };
  }
  // Export in Jo's FraudStats model: per month one row per fraud type (fixed list order first), then the
  // month's Total row (is_total_row = true). Shares are decimals 0-1, null when the total is 0.
  // id numbers the rows of this export. parseFraud reads the export back (Total rows are skipped).
  const FRAUD_HEADER = ['id', 'month', 'fraud_type', 'num_total', 'num_caught', 'num_caught_pct', 'num_missed', 'num_missed_pct',
    'chf_total', 'chf_caught', 'chf_caught_pct', 'chf_missed', 'chf_missed_pct', 'is_total_row'];
  function fraudStats(events) {
    const r2 = x => Math.round(x * 100) / 100, r4 = x => x === null ? null : Math.round(x * 10000) / 10000;
    const typeRank = t => { const i = FRAUD_TYPES.findIndex(x => low(x) === low(t)); return i < 0 ? FRAUD_TYPES.length : i; };
    const byMonth = {};
    for (const e of events) { const m = e.periodDate ? e.periodDate.slice(0, 7) : e.periodLabel; (byMonth[m] = byMonth[m] || []).push(e); }
    const out = [];
    const row = (month, type, s, isTotal) => out.push({
      id: out.length + 1, month, fraud_type: type,
      num_total: s.numTotal, num_caught: s.numCaught, num_caught_pct: r4(rate(s.numCaught, s.numTotal)),
      num_missed: s.numMissed, num_missed_pct: r4(rate(s.numMissed, s.numTotal)),
      chf_total: r2(s.chfTotal), chf_caught: r2(s.chfCaught), chf_caught_pct: r4(rate(s.chfCaught, s.chfTotal)),
      chf_missed: r2(s.chfMissed), chf_missed_pct: r4(rate(s.chfMissed, s.chfTotal)), is_total_row: isTotal,
    });
    for (const m of Object.keys(byMonth).sort()) {
      const list = byMonth[m].slice().sort((a, b) => typeRank(a.fraudType) - typeRank(b.fraudType) || (low(a.fraudType) < low(b.fraudType) ? -1 : 1));
      for (const e of list) row(m, e.fraudType, e, false);
      row(m, 'Total', fraudSummary(list).total, true);
    }
    return out;
  }
  function fraudToRows(events) {
    return [FRAUD_HEADER].concat(fraudStats(events).map(o => FRAUD_HEADER.map(k => o[k] === null ? '' : o[k])));
  }
  function fraudRecord(month, type, numTotal, numCaught, chfTotal, chfCaught) {
    const d = parseDate(month);
    const pd = d ? new Date(d.getFullYear(), d.getMonth(), 1) : null;
    return {
      periodLabel: pd ? isoDate(pd).slice(0, 7) : str(month), periodDate: pd ? isoDate(pd) : null, quarter: pd ? quarterOfDate(pd) : null,
      fraudType: str(type), numTotal, numCaught, numMissed: numTotal - numCaught, chfTotal, chfCaught, chfMissed: chfTotal - chfCaught,
    };
  }
  // all sheets of a file that read as fraud records (a monthly file may name its sheet anything)
  function importFraudFile(sheets) {
    let events = [];
    const reports = [];
    for (const [n, rows] of Object.entries(sheets)) {
      const r = parseFraud(rows, { sheetName: n });
      if (r.events.length) { events = events.concat(r.events); reports.push(r.report); }
    }
    return { events, reports };
  }

  // ---------------------------------------------------------------- national context
  // Outside figures by month or quarter: the ten clusters nationally (translated into TLCTC by the user)
  // and the mandatorily reported incidents per critical sector. One catalogue of sectors per source.
  const sec = (id, name, aliases) => ({ id, name, aliases: (aliases || []).concat(name.toLowerCase()) });
  const OTHER_SECTOR = sec('other', 'Other / not stated', ['other', 'others', 'andere', 'übrige', 'not stated', 'unknown', 'unbekannt']);
  const NATIONAL_SOURCES = {
    CH: {
      id: 'CH', label: 'Switzerland', authority: 'BACS',
      note: 'Reporting duty for cyberattacks on critical infrastructure since 1 April 2025 (to BACS within 24 h). Sectors of the national critical-infrastructure framework.',
      sectors: [
        sec('authorities', 'Public authorities', ['behörden', 'authorities', 'öffentliche verwaltung', 'public administration']),
        sec('energy', 'Energy', ['energie']),
        sec('waste', 'Waste disposal', ['entsorgung']),
        sec('finance', 'Finance', ['finanzen', 'finanz', 'finance and insurance', 'finanzen und versicherungen']),
        sec('health', 'Health', ['gesundheit', 'public health']),
        sec('ict', 'Information and communication', ['information und kommunikation', 'ikt', 'ict', 'it und telekommunikation']),
        sec('food', 'Food', ['nahrung']),
        sec('safety', 'Public safety', ['öffentliche sicherheit']),
        sec('transport', 'Transport', ['verkehr']),
        OTHER_SECTOR,
      ],
      ownDefault: 'finance',
    },
    EU: {
      id: 'EU', label: 'European Union', authority: 'ENISA / NIS2',
      note: 'NIS2 Directive (EU) 2022/2555: Annex I sectors of high criticality, Annex II other critical sectors.',
      sectors: [
        sec('energy', 'Energy'), sec('transport', 'Transport'), sec('banking', 'Banking'),
        sec('fmi', 'Financial market infrastructures', ['financial market infrastructure', 'fmi']),
        sec('health', 'Health'), sec('drinkingwater', 'Drinking water'), sec('wastewater', 'Waste water'),
        sec('digitalinfra', 'Digital infrastructure'), sec('ictsm', 'ICT service management (B2B)', ['ict service management']),
        sec('publicadmin', 'Public administration'), sec('space', 'Space'),
        sec('postal', 'Postal and courier services', ['postal']), sec('waste', 'Waste management'),
        sec('chemicals', 'Chemicals', ['manufacture, production and distribution of chemicals']),
        sec('food', 'Food', ['production, processing and distribution of food']),
        sec('manufacturing', 'Manufacturing'), sec('digitalproviders', 'Digital providers'), sec('research', 'Research'),
        OTHER_SECTOR,
      ],
      ownDefault: 'banking',
    },
    US: {
      id: 'US', label: 'United States', authority: 'CISA',
      note: 'The 16 critical infrastructure sectors. Mandatory reporting under CIRCIA is not in force yet: enter what is published.',
      sectors: [
        sec('chemical', 'Chemical'), sec('commercial', 'Commercial Facilities'), sec('communications', 'Communications'),
        sec('manufacturing', 'Critical Manufacturing'), sec('dams', 'Dams'), sec('defense', 'Defense Industrial Base', ['dib']),
        sec('emergency', 'Emergency Services'), sec('energy', 'Energy'), sec('financial', 'Financial Services', ['financial']),
        sec('food', 'Food and Agriculture'), sec('government', 'Government Services and Facilities', ['government facilities']),
        sec('health', 'Healthcare and Public Health'), sec('it', 'Information Technology'),
        sec('nuclear', 'Nuclear Reactors, Materials, and Waste', ['nuclear']), sec('transport', 'Transportation Systems'),
        sec('water', 'Water and Wastewater Systems', ['water']),
        OTHER_SECTOR,
      ],
      ownDefault: 'financial',
    },
  };

  // "2026-03", "03.2026", "3/2026", "März 2026"-free: months; "2026-Q1", "Q1 2026", "26/01": quarters.
  function parseNationalPeriod(raw) {
    if (raw instanceof Date && !isNaN(raw)) return monthPeriod(raw.getFullYear(), raw.getMonth() + 1);
    if (typeof raw === 'number' && raw > 20000 && raw < 80000) { const d = excelDate(raw); return monthPeriod(d.getFullYear(), d.getMonth() + 1); }
    const s = str(raw).toUpperCase();
    if (!s) return null;
    let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})$/))) return monthPeriod(+m[1], +m[2]);
    if ((m = s.match(/^(\d{1,2})\s*[.\/]\s*(\d{4})$/))) return monthPeriod(+m[2], +m[1]);
    if (/Q/.test(s) || /^\d{2}\s*\/\s*0?[1-4]$/.test(s)) {
      const q = parseQuarter(s);
      return q ? { period: q, kind: 'quarter', quarter: q } : null;
    }
    const d = parseDate(raw);
    return d ? monthPeriod(d.getFullYear(), d.getMonth() + 1) : null;
  }
  function monthPeriod(y, mo) {
    if (!(y >= 1990 && y <= 2100 && mo >= 1 && mo <= 12)) return null;
    return { period: `${y}-${pad2(mo)}`, kind: 'month', quarter: `${y}-Q${Math.floor((mo - 1) / 3) + 1}` };
  }
  // A national figure: a whole number, 0 or more. '' -> null (not stated). Anything else -> NaN (invalid).
  function parseNationalCount(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return Number.isInteger(v) && v >= 0 ? v : NaN;
    const s = str(v).replace(/['’\s]/g, '');
    if (!s) return null;
    return /^\d+$/.test(s) ? Number(s) : NaN;
  }
  function findSector(source, raw) {
    const l = low(raw);
    if (!l) return null;
    const list = (NATIONAL_SOURCES[source] || {}).sectors || [];
    return (list.find(s => s.id === l || s.aliases.includes(l)) || {}).id || null;
  }
  // Checks one entry against the others of its source. Returns { errors: [], entry } with counts cleaned.
  function validateNational(entries, e, editingId) {
    const errors = [];
    const src = NATIONAL_SOURCES[e.source];
    if (!src) errors.push('Choose a source.');
    const p = parseNationalPeriod(e.period);
    if (!p) errors.push('Enter a month (2026-03) or a quarter (2026-Q1).');
    const label = k => CLUSTER_BY_CODE[k] ? k : ((src && src.sectors.find(x => x.id === k)) || {}).name || k;
    const clean = obj => {
      const out = {};
      for (const [k, v] of Object.entries(obj || {})) {
        const n = parseNationalCount(v);
        if (n === null) continue;
        if (isNaN(n)) errors.push(`${label(k)}: enter a whole number, 0 or more.`);
        else out[k] = n;
      }
      return out;
    };
    const clusters = clean(e.clusters), sectors = clean(e.sectors);
    for (const k of Object.keys(clusters)) if (!CLUSTER_BY_CODE[k]) delete clusters[k];
    if (src) for (const k of Object.keys(sectors)) if (!src.sectors.some(s => s.id === k)) delete sectors[k];
    if (!errors.length && !Object.keys(clusters).length && !Object.keys(sectors).length) errors.push('Enter at least one count.');
    if (p && src) {
      const others = (entries || []).filter(x => x.source === e.source && x.id !== editingId);
      if (others.some(x => x.period === p.period)) errors.push(`${p.period} is already entered for ${src.label}. Edit that entry instead.`);
      else if (p.kind === 'quarter' && others.some(x => x.kind === 'month' && x.quarter === p.quarter)) errors.push(`${p.quarter} already has monthly figures for ${src.label}. A quarter holds either months or one quarterly figure.`);
      else if (p.kind === 'month' && others.some(x => x.kind === 'quarter' && x.period === p.quarter)) errors.push(`${p.quarter} already has a quarterly figure for ${src.label}. A quarter holds either months or one quarterly figure.`);
    }
    const entry = p ? { id: e.id || `${e.source}-${p.period}`, source: e.source, period: p.period, kind: p.kind, quarter: p.quarter, clusters, sectors, note: str(e.note) } : null;
    return { errors, entry };
  }
  // source -> quarter -> { clusters, sectors, months, kind, partial }
  function nationalByQuarter(entries, source) {
    const out = {};
    for (const e of entries || []) {
      if (e.source !== source) continue;
      const q = out[e.quarter] || (out[e.quarter] = { clusters: {}, sectors: {}, months: 0, kind: e.kind, partial: false });
      if (e.kind === 'month') q.months++;
      for (const [k, n] of Object.entries(e.clusters || {})) q.clusters[k] = (q.clusters[k] || 0) + n;
      for (const [k, n] of Object.entries(e.sectors || {})) q.sectors[k] = (q.sectors[k] || 0) + n;
    }
    for (const q of Object.values(out)) q.partial = q.kind === 'month' && q.months < 3;
    return out;
  }
  const sumValues = o => Object.values(o || {}).reduce((s, n) => s + (Number(n) || 0), 0);
  // Cluster mix: each side's share of its own total, and the gap in percentage points.
  function mixCompare(own, nat) {
    const ot = sumValues(own), nt = sumValues(nat);
    return CLUSTERS.map(c => {
      const o = own[c.code] || 0, n = nat[c.code] || 0;
      const os = ot ? o / ot : null, ns = nt ? n / nt : null;
      return { code: c.code, name: c.name, own: o, nat: n, ownShare: os, natShare: ns, gap: os === null || ns === null ? null : os - ns };
    });
  }
  // Change of the cluster mix between two periods: share now minus share then, per side (null when a
  // side has no figures in either period).
  function mixChange(cur, prev) {
    const d = (a, b) => a === null || b === null ? null : a - b;
    return cur.map((r, i) => Object.assign({}, r, { prevNatShare: prev[i].natShare, prevOwnShare: prev[i].ownShare,
      dNat: d(r.natShare, prev[i].natShare), dOwn: d(r.ownShare, prev[i].ownShare) }));
  }
  function nationalHeader(source) {
    return ['Period'].concat(CLUSTERS.map(c => `${c.code} ${c.name}`), NATIONAL_SOURCES[source].sectors.map(s => s.name), ['Note']);
  }
  function nationalToRows(entries, source) {
    const src = NATIONAL_SOURCES[source];
    const list = (entries || []).filter(e => e.source === source).sort((a, b) => a.quarter !== b.quarter ? (a.quarter < b.quarter ? -1 : 1) : (a.period < b.period ? -1 : 1));
    return [nationalHeader(source)].concat(list.map(e => [e.period]
      .concat(CLUSTERS.map(c => e.clusters[c.code] === undefined ? '' : e.clusters[c.code]))
      .concat(src.sectors.map(s => e.sectors[s.id] === undefined ? '' : e.sectors[s.id]))
      .concat([e.note || ''])));
  }
  // Rows (Excel sheet or pasted table, header row first) -> entries. Columns found by name.
  function parseNationalRows(rows, source) {
    const src = NATIONAL_SOURCES[source];
    const res = { entries: [], errors: [], warnings: [], ignored: [] };
    rows = (rows || []).filter(r => r && r.some(c => str(c) !== ''));
    if (!rows.length) { res.errors.push('No rows.'); return res; }
    const head = rows[0].map(str);
    const map = head.map(h => {
      const l = h.toLowerCase();
      if (/^(period|periode|zeitraum|month|monat|quarter|quartal)$/.test(l)) return { t: 'period' };
      if (/^(note|notes|bemerkung|comment|quelle|source)$/.test(l)) return { t: 'note' };
      const code = normalizeThreat(h);
      if (CLUSTER_BY_CODE[code]) return { t: 'cluster', k: code };
      const sid = findSector(source, h);
      if (sid) return { t: 'sector', k: sid };
      return null;
    });
    if (!map.some(x => x && x.t === 'period')) { res.errors.push('No Period column in the first row.'); return res; }
    head.forEach((h, i) => { if (!map[i] && h) res.ignored.push(h); });
    for (let r = 1; r < rows.length; r++) {
      const e = { source, clusters: {}, sectors: {}, note: '' };
      rows[r].forEach((v, i) => {
        const m = map[i]; if (!m) return;
        if (m.t === 'period') e.period = v;
        else if (m.t === 'note') e.note = str(v);
        else if (m.t === 'cluster') e.clusters[m.k] = v;
        else e.sectors[m.k] = v;
      });
      const v = validateNational(res.entries, e);
      if (v.errors.length) res.errors.push(`Row ${r + 1}: ${v.errors.join(' ')}`);
      else res.entries.push(v.entry);
    }
    if (!src) res.errors.push('Unknown source.');
    return res;
  }
  // Merges imported entries into the stored ones: same source and period replaced; conflicts between
  // a quarter and its months resolved in favour of the import.
  function mergeNational(stored, incoming) {
    const keep = (stored || []).filter(s => !incoming.some(e => e.source === s.source &&
      (e.period === s.period || (e.kind === 'quarter' && s.kind === 'month' && s.quarter === e.period) || (e.kind === 'month' && s.kind === 'quarter' && s.period === e.quarter))));
    return keep.concat(incoming);
  }

  // Synthetic Swiss figures for the demo: quarterly up to 2026-Q2, monthly in 2026-Q3. Sector counts only
  // from 2025-Q2, when the reporting duty began.
  function demoNational(seed) {
    let s = seed || 20261214;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const base = { '#1': 14, '#2': 9, '#3': 4, '#4': 22, '#5': 2, '#6': 18, '#7': 16, '#8': 1, '#9': 30, '#10': 3 };
    const secBase = { authorities: 9, energy: 4, waste: 1, finance: 8, health: 6, ict: 8, food: 1, safety: 2, transport: 3, other: 2 };
    const out = [];
    const add = (period, f) => {
      const p = parseNationalPeriod(period);
      const clusters = {}, sectors = {};
      for (const [k, b] of Object.entries(base)) clusters[k] = Math.max(0, Math.round(b * f * (0.7 + rnd() * 0.6)));
      if (p.quarter >= '2025-Q2') for (const [k, b] of Object.entries(secBase)) sectors[k] = Math.max(0, Math.round(b * f * (0.6 + rnd() * 0.8)));
      out.push({ id: 'CH-' + p.period, source: 'CH', period: p.period, kind: p.kind, quarter: p.quarter, clusters, sectors, note: 'Demo: synthetic figures' });
    };
    quarterRange('2023-Q1', '2026-Q2').forEach((q, i) => add(q, 1 + i * 0.05));
    ['2026-07', '2026-08', '2026-09'].forEach(m => add(m, 0.6));
    return out;
  }

  // ---------------------------------------------------------------- Threat Radar export
  // A file the TLCTC Threat Radar (tools/radar-tlctc-app.html) imports as it is: one radar sector per
  // scope, bubble value = counted incidents of the quarter, old value = the quarter before (trend),
  // zone limits = the ledger's limits. The radar's "centre" is the value drawn at its centre (the end of
  // the scale, not a threshold): twice the medium limit, or more when a count needs room.
  function prevQuarter(q) {
    const [y, n] = q.split('-Q').map(Number);
    return n > 1 ? `${y}-Q${n - 1}` : `${y - 1}-Q4`;
  }
  // The radar's geometry, as tools/radar-tlctc-app.html draws it: zone rings by area share (high at the
  // centre), and a value placed linearly inside its zone's value range; the centre value sits at the centre.
  const RADAR_AREA = { high: 0.30, medium: 0.32, low: 0.19, latent: 0.19 };
  function radarZoneBounds(R) {
    const h = R * Math.sqrt(RADAR_AREA.high), m = R * Math.sqrt(RADAR_AREA.high + RADAR_AREA.medium),
      l = R * Math.sqrt(RADAR_AREA.high + RADAR_AREA.medium + RADAR_AREA.low);
    return { high: { inner: 0, outer: h }, medium: { inner: h, outer: m }, low: { inner: m, outer: l }, latent: { inner: l, outer: R } };
  }
  function radarZone(v, z) { return v <= z.latent ? 'latent' : v <= z.low ? 'low' : v <= z.medium ? 'medium' : 'high'; }
  function radarRadius(v, z, bounds) {
    const zone = radarZone(v, z), b = bounds[zone];
    const centre = z.centre > 0 ? z.centre : 100;
    const [lo, hi] = zone === 'latent' ? [0, z.latent] : zone === 'low' ? [z.latent, z.low] : zone === 'medium' ? [z.low, z.medium] : [z.medium, Math.max(centre, z.medium)];
    if (hi <= lo) return (b.inner + b.outer) / 2;
    const f = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    return b.outer - f * (b.outer - b.inner);
  }
  const RADAR_COLORS = { Bank: '#257de0', Customer: '#f47230', ThirdParty: '#00b894' };
  const SCOPE_PALETTE = ['#f2a600', '#ee7fac', '#008a17', '#8e6bd8', '#c0392b', '#2c7a7b'];
  function scopeColor(id) {
    if (RADAR_COLORS[id]) return RADAR_COLORS[id];
    const custom = ALL_SCOPES.filter(s => !RADAR_COLORS[s.id]).map(s => s.id);
    return SCOPE_PALETTE[Math.max(0, custom.indexOf(id)) % SCOPE_PALETTE.length];
  }
  function radarExport(incidents, limits, o) {
    o = o || {};
    const q = o.quarter, pq = prevQuarter(q);
    const agg = aggregate(filterIncidents(incidents, Object.assign({}, o.filter, { quarters: [q, pq] })));
    const noLimit = [];
    const sectors = STAT_SCOPES.map(s => {
      const cur = (agg[s.id] || {})[q] || {}, old = (agg[s.id] || {})[pq] || {};
      const sec = { id: 'ledger-' + s.id.toLowerCase(), name: s.label, color: scopeColor(s.id), backgroundColor: 'rgba(52, 73, 94, 0.2)',
        activeThreats: {}, values: {}, oldValues: {}, zoneLimits: {}, toBeReported: {}, riskToleranceCrashed: {}, visible: true, collapsed: false };
      for (const c of CLUSTERS) {
        const v = cur[c.code] || 0, ov = old[c.code] || 0;
        const t = limits && limits[s.id] && limits[s.id][c.code];
        sec.values[c.n] = v; sec.oldValues[c.n] = ov; sec.toBeReported[c.n] = false;
        if (t) {
          const top = Math.max(v, ov);
          const centre = Math.max(t.mediumMax * 2, Math.ceil(top * 1.2), t.mediumMax + 1, 1);
          sec.zoneLimits[c.n] = { latent: t.latentMax, low: t.lowMax, medium: t.mediumMax, high: centre, centre };
          sec.activeThreats[c.n] = true;
          sec.riskToleranceCrashed[c.n] = riskLevel(limits, s.id, c.code, v) === 'high';
        } else {
          // no limit in the ledger: shown only with counts, on the radar's default bands
          sec.zoneLimits[c.n] = { latent: 0, low: 5, medium: 35, high: 100, centre: Math.max(100, Math.ceil(Math.max(v, ov) * 1.2)) };
          sec.activeThreats[c.n] = v > 0 || ov > 0;
          sec.riskToleranceCrashed[c.n] = false;
          if (v > 0 || ov > 0) noLimit.push(`${s.label} ${c.code}`);
        }
      }
      return sec;
    });
    return {
      file: {
        sectors,
        radarTitle: o.title || 'TLCTC Incident Ledger',
        radarSubtitle: `${q}: counted incidents per cluster, trend from ${pq}`,
        source: { tool: 'TLCTC Incident Ledger', quarter: q, previousQuarter: pq, exportedAt: o.now || new Date().toISOString(), countingRule: o.rule || '' },
      },
      noLimit, quarter: q, previousQuarter: pq,
    };
  }

  // ---------------------------------------------------------------- export
  function toCSV(rows, cols) {
    const esc = v => { const s = Array.isArray(v) ? v.join(' ') : str(v); return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return [cols.map(c => esc(c.label)).join(';')].concat(rows.map(r => cols.map(c => esc(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(';'))).join('\r\n');
  }
  function clusterLabel(code) {
    if (CLUSTER_BY_CODE[code]) return `${code} ${CLUSTER_BY_CODE[code].name}`;
    if (NON_CLUSTER[code]) return NON_CLUSTER[code].name;
    if (code === 'UNMAPPED') return 'Unmapped value';
    return str(code);
  }

  // ---------------------------------------------------------------- demo data
  // Synthetic numbers for a mid-sized bank. Seeded, so every visitor sees the same demo.
  function demo(seed) {
    let s = seed || 20261211;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const pickW = (pairs) => { const t = pairs.reduce((a, p) => a + p[1], 0); let r = rnd() * t; for (const p of pairs) { if ((r -= p[1]) <= 0) return p[0]; } return pairs[0][0]; };
    const quarters = quarterRange('2023-Q1', '2026-Q3');
    const rows = [['Quartal', 'id', 'created', 'name', 'Current Status', 'runStatus', 'Threat', 'Party', 'Count', 'Bemerkungen']];
    const NAMES = {
      Bank: {
        '#1': ['Mail rule forwarding to external address', 'OAuth app consent abused', 'Admin tool used to disable logging'],
        '#2': ['VPN gateway exploited (KEV)', 'Web portal SQL injection', 'File transfer appliance exploited'],
        '#3': ['Browser exploit via malvertising', 'PDF reader exploit on workstation'],
        '#4': ['MFA fatigue: session established', 'Service account key reused from leak', 'Employee login with phished password'],
        '#5': ['Rogue Wi-Fi at branch event', 'DNS hijack of marketing domain'],
        '#6': ['DDoS on e-banking frontend', 'API rate exhaustion on payment endpoint', 'Volumetric DDoS on DNS'],
        '#7': ['Infostealer ran on laptop', 'Macro dropper ran on workstation'],
        '#8': ['Laptop stolen from vehicle', 'Card skimmer at ATM'],
        '#9': ['CEO fraud call to treasury', 'Phishing mail clicked, form submitted', 'Fake supplier invoice approved'],
        '#10': ['Compromised library update accepted'],
      },
      Customer: {
        '#4': ['E-banking login with phished credentials', 'SIM swap: e-banking session taken over', 'Card data used for online purchases'],
        '#7': ['Remote access trojan on customer device', 'Banking trojan on customer phone'],
        '#9': ['Customer tricked by fake support call', 'Investment scam contact', 'Phishing mail clicked, e-banking form submitted', 'Romance scam'],
      },
      ThirdParty: {
        '#1': ['Excessive API export through partner portal'],
        '#2': ['File transfer appliance at provider exploited', 'Payment processor portal exploited'],
        '#4': ['Partner VPN login with stolen password', 'Vendor support account used with leaked key'],
        '#7': ['Ransomware payload ran at service provider'],
        '#9': ['Provider helpdesk talked into password reset'],
        '#10': ['Vendor update channel subverted', 'Compromised library update accepted'],
      },
    };
    const weights = {
      Bank: [['#9', 9], ['#4', 6], ['#1', 4], ['#7', 4], ['#6', 3], ['#2', 2], ['#3', 1], ['#8', 1], ['#5', 0.5], ['#10', 0.6], ['FP', 3]],
      Customer: [['#9', 12], ['#4', 8], ['#7', 3], ['FP', 1]],
      ThirdParty: [['#4', 3], ['#2', 2], ['#10', 1.5], ['#1', 1], ['#9', 1.5], ['#7', 1]],
    };
    const perQ = { Bank: 30, Customer: 16, ThirdParty: 4 };
    let n = 4100;
    quarters.forEach((q, qi) => {
      const [y, qq] = q.split('-Q').map(Number);
      const trend = 1 + qi * 0.035;
      for (const scope of Object.keys(perQ)) {
        const k = Math.round(perQ[scope] * trend * (0.75 + rnd() * 0.5));
        for (let i = 0; i < k; i++) {
          const code = pickW(weights[scope]);
          const isFP = code === 'FP';
          const real = isFP ? pickW([['#9', 3], ['#7', 2], ['#6', 1]]) : code;
          const list = NAMES[scope][real] || NAMES.Bank[real];
          let name = list[Math.floor(rnd() * list.length)];
          let note = '';
          const roll = rnd();
          if (isFP) note = 'False Positive: benign tool flagged by EDR';
          else if (roll < 0.05) note = 'Redteam exercise. Tests nicht als Incident erfassen';
          else if (roll < 0.14) note = 'Near miss: detected before any payment left the bank';
          else if (roll < 0.22 && (real === '#4' || real === '#9' || real === '#6')) { note = 'Blocked: no session established, nothing left the bank'; name = 'Attempt: ' + name.charAt(0).toLowerCase() + name.slice(1); }
          const month = (qq - 1) * 3 + Math.floor(rnd() * 3);
          const day = 1 + Math.floor(rnd() * 27);
          const sammel = scope === 'Customer' && real === '#9' && rnd() < 0.25;
          const yy = String(y).slice(2);
          const last = qi === quarters.length - 1;
          rows.push([`${yy}/0${qq}`, sammel ? '' : String(n++), `${y}-${pad2(month + 1)}-${pad2(day)}`,
            sammel ? `Collected position: ${name.toLowerCase()}` : name,
            last && rnd() < 0.5 ? 'waiting' : 'completed', last ? 'running' : 'done',
            isFP ? 'False Positive' : clusterLabel(real), scope === 'Customer' ? 'Kunde' : scope === 'ThirdParty' ? 'Partner' : 'Bank',
            sammel ? 2 + Math.floor(rnd() * 6) : 1, note]);
        }
      }
    });
    // Two waves, so the demo shows medium and high levels
    const wave = (q, scope, code, k, name) => { const [y, qq] = q.split('-Q').map(Number); for (let i = 0; i < k; i++) rows.push([`${String(y).slice(2)}/0${qq}`, String(n++), `${y}-${pad2((qq - 1) * 3 + 2)}-${pad2(1 + i % 27)}`, name, 'completed', 'done', clusterLabel(code), scope, 1, '']); };
    wave('2025-Q4', 'Bank', '#6', 17, 'DDoS wave on e-banking frontend');
    wave('2026-Q2', 'Partner', '#4', 9, 'Partner portal logins with leaked credentials');
    wave('2026-Q3', 'Bank', '#9', 9, 'Fake supplier invoice approved');
    // Fraud sheet
    const fraudRows = [['Period', 'Fraud Type', '# Total', '# Caught', '# Missed', 'CHF Total', 'CHF Caught', 'CHF Missed']];
    const ftypes = [['Investment Scam', 6, 42000], ['Support Scam', 9, 9000], ['Romance Scam', 2, 31000], ['Phishing/Identity Theft', 14, 6500], ['Supplier Fraud', 1, 85000]];
    for (let y = 2025; y <= 2026; y++) for (let mo = 0; mo < 12; mo++) {
      if (y === 2026 && mo > 9) break;
      for (const [t, base, avg] of ftypes) {
        const total = Math.max(0, Math.round(base * (0.6 + rnd() * 0.9)));
        const caught = Math.round(total * (0.45 + rnd() * 0.4) * (y === 2026 ? 1.1 : 1));
        const c = Math.min(total, caught);
        const chfT = Math.round(total * avg * (0.5 + rnd()));
        const chfC = Math.round(chfT * (total ? c / total : 0) * (0.8 + rnd() * 0.3));
        fraudRows.push([`${pad2(mo + 1)}/01/${y}`, t, total, c, total - c, chfT, Math.min(chfT, chfC), chfT - Math.min(chfT, chfC)]);
      }
    }
    // EU weekly
    const euRows = [['Year', 'Week', 'Count all EU Sectors', 'Sector Finance', 'Comment']];
    for (let w = 1; w <= 49; w++) {
      const all = 18 + Math.round(rnd() * 22 + (w % 13 === 0 ? 25 : 0));
      const fin = Math.round(all * (0.08 + rnd() * 0.2));
      const dd = Math.round(fin * (0.4 + rnd() * 0.4)), br = Math.round((fin - dd) * rnd()), mw = Math.max(0, fin - dd - br);
      const comment = dd === fin ? 'All DDOS in Finance' : `${dd} DDOS ${br} Data Breach ${mw} Malware`;
      euRows.push([2026, `Week ${w}`, all, fin, fin ? comment : '']);
    }
    // Limits sheet in the spec's layout
    const lim = defaultLimits();
    const rng = (a, b) => a === b ? `${a}` : `${a}–${b}`;
    const limitRows = [['', 'BANK', '', '', '', '', 'Kunde', '', '', '', '', '3rd Parties [1]', '', '', ''],
      ['Threat', 'LATENT', 'TIEF', 'MITTEL', 'HOCH', '', 'LATENT', 'TIEF', 'MITTEL', 'HOCH', '', 'LATENT', 'TIEF', 'MITTEL', 'HOCH']];
    for (const c of CLUSTERS) {
      const cell = t => t ? [String(t.latentMax), rng(t.latentMax + 1, t.lowMax), rng(t.lowMax + 1, t.mediumMax), `>${t.mediumMax}`] : ['', '', '', ''];
      limitRows.push([`${c.n} ${c.name}`].concat(cell(lim.Bank[c.code]), [''], cell(lim.Customer[c.code]), [''], cell(lim.ThirdParty[c.code])));
    }
    const taxo = [['Code', 'Name']].concat(CLUSTERS.map(c => [c.code, c.name]));
    return { DataSources: rows, 'Kunde-Social': fraudRows, EU: euRows, Limits: limitRows, ReferenceTaxo: taxo };
  }

  return {
    CLUSTERS, CLUSTER_BY_CODE, NON_CLUSTER, SCOPES, ALL_SCOPES, STAT_SCOPES, SCOPE_LABEL, ORG_SCOPE, ORG_DEFAULT_LABEL, NOSTATS_SCOPE, seedNoStatsScope, inStats,
    BUILTIN_SCOPES, defaultScopeSettings, applyScopeSettings, validateScopeSettings, scopeColor, LEVELS, LEVEL_LABEL, DRE_CODES, OUTCOMES, BASE_ALIASES,
    parseQuarter, quarterOfDate, quarterRange, quarterSort, parseDate, isoDate, normalizeThreat, normalizeScope, deriveFlags,
    parseIncidents, parseFraud, parseEU, parseEuComment, parseLimits, parseRangeMax, importWorkbook,
    isCountable, filterIncidents, statusBucket, aggregate, defaultLimits, riskLevel,
    fraudSummary, fraudSeries, mergeFraud, fraudToRows, fraudRecord, importFraudFile, FRAUD_HEADER, FRAUD_TYPES, fraudStats, fraudValues, parseFraudPaste, replaceFraudMonth, toCSV, clusterLabel, demo, num,
    parseCount, activeClusters, clusterCounts, normalizeIncident, setClusterCount,
    NATIONAL_SOURCES, parseNationalPeriod, parseNationalCount, findSector, validateNational, nationalByQuarter,
    prevQuarter, radarExport, radarZoneBounds, radarZone, radarRadius, mixCompare, mixChange, nationalHeader, nationalToRows, parseNationalRows, mergeNational, demoNational, sumValues,
  };
}));
