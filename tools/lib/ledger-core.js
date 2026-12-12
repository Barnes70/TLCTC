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

  const SCOPES = [
    { id: 'Bank', label: 'Bank', aliases: ['bank', 'intern', 'internal', 'org', '@org'] },
    { id: 'Customer', label: 'Customer', aliases: ['kunde', 'kunden', 'customer', 'customers', 'client', 'clients'] },
    { id: 'ThirdParty', label: 'Third party', aliases: ['partner', 'partners', '3rd parties', '3rd party', 'third party', 'third parties', 'vendor', 'supplier', 'drittpartei', 'dritte'] },
  ];
  const SCOPE_LABEL = Object.fromEntries(SCOPES.map(s => [s.id, s.label]));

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
    for (const s of SCOPES) if (s.id.toLowerCase() === l || s.aliases.includes(l)) return s.id;
    for (const s of SCOPES) if (s.aliases.some(a => l.includes(a))) return s.id;
    return null;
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
    for (const inc of incidents) Object.assign(inc, deriveFlags(inc, inc.rawThreat));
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
    return true;
  }

  function filterIncidents(incidents, f) {
    f = f || {};
    const q = f.quarters && f.quarters.length ? new Set(f.quarters) : null;
    const sc = f.scopes && f.scopes.length ? new Set(f.scopes) : null;
    const cl = f.clusters && f.clusters.length ? new Set(f.clusters) : null;
    const st = f.statuses && f.statuses.length ? new Set(f.statuses) : null;
    const needle = low(f.search);
    return incidents.filter(inc => {
      if (!isCountable(inc, f)) return false;
      if (f.nearMissOnly && inc.outcome !== 'nearMiss') return false;
      if (q && !q.has(inc.quarter)) return false;
      if (sc && !sc.has(inc.scope)) return false;
      if (cl && !cl.has(inc.cluster)) return false;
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

  // scope -> quarter -> code -> count (sum of `count`)
  function aggregate(incidents) {
    const out = {};
    for (const inc of incidents) {
      if (!inc.scope || !inc.quarter) continue;
      const s = out[inc.scope] || (out[inc.scope] = {});
      const q = s[inc.quarter] || (s[inc.quarter] = {});
      q[inc.cluster] = (q[inc.cluster] || 0) + (Number(inc.count) || 0);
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
  const FRAUD_COLS = {
    period: ['period', 'periode', 'monat', 'month', 'date', 'datum'],
    type: ['fraud type', 'fraudtype', 'betrugsart', 'type', 'typ'],
    numTotal: ['# total', 'num total', 'number total', 'anzahl total', 'total', 'count total', 'anzahl'],
    numCaught: ['# caught', 'num caught', 'caught', 'erkannt', 'detected', 'verhindert'],
    numMissed: ['# missed', 'num missed', 'missed', 'nicht erkannt', 'undetected'],
    chfTotal: ['chf total', 'amount total', 'betrag total', 'schaden total'],
    chfCaught: ['chf caught', 'amount caught', 'chf saved', 'betrag verhindert', 'saved'],
    chfMissed: ['chf missed', 'amount missed', 'chf lost', 'betrag verloren', 'lost', 'schaden'],
  };
  function parseFraud(rows, opts) {
    opts = opts || {};
    const report = { sheet: opts.sheetName || 'Kunde-Social', imported: 0, skipped: 0 };
    const h = findHeaderRow(rows, [FRAUD_COLS.type, ['chf total', 'chf'], ['caught', 'missed', 'total']]);
    if (h < 0) { report.error = 'No header row with Fraud Type / CHF columns found.'; return { events: [], report }; }
    const header = rows[h];
    const ix = {};
    for (const [k, a] of Object.entries(FRAUD_COLS)) ix[k] = colIndex(header, a);
    // chfTotal may have matched "total" first: make the CHF columns win their own names
    if (ix.numTotal === ix.chfTotal) ix.numTotal = header.map(low).findIndex((c, j) => j !== ix.chfTotal && /total/.test(c) && !/chf/.test(c));
    if (ix.period < 0) ix.period = 0;
    const get = (r, k) => ix[k] >= 0 ? r[ix[k]] : undefined;
    const events = [];
    let lastPeriod = null;
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const type = str(get(r, 'type'));
      if (!type) { report.skipped++; continue; }
      if (/^total|^summe/i.test(type)) { report.skipped++; continue; }
      let pRaw = get(r, 'period');
      if (str(pRaw) === '' && lastPeriod) pRaw = lastPeriod; else lastPeriod = pRaw;
      const d = parseDate(pRaw);
      const periodDate = d ? new Date(d.getFullYear(), d.getMonth(), 1) : null;
      const n = k => num(get(r, k));
      let numCaught = n('numCaught'), numMissed = n('numMissed'), numTotal = n('numTotal');
      let chfCaught = n('chfCaught'), chfMissed = n('chfMissed'), chfTotal = n('chfTotal');
      if (numTotal === null && (numCaught !== null || numMissed !== null)) numTotal = (numCaught || 0) + (numMissed || 0);
      if (numMissed === null && numTotal !== null && numCaught !== null) numMissed = numTotal - numCaught;
      if (numCaught === null && numTotal !== null && numMissed !== null) numCaught = numTotal - numMissed;
      if (chfTotal === null && (chfCaught !== null || chfMissed !== null)) chfTotal = (chfCaught || 0) + (chfMissed || 0);
      if (chfMissed === null && chfTotal !== null && chfCaught !== null) chfMissed = chfTotal - chfCaught;
      if (chfCaught === null && chfTotal !== null && chfMissed !== null) chfCaught = chfTotal - chfMissed;
      events.push({
        periodLabel: str(pRaw) || (pRaw instanceof Date ? isoDate(pRaw) : ''),
        periodDate: periodDate ? isoDate(periodDate) : null,
        quarter: periodDate ? quarterOfDate(periodDate) : null,
        fraudType: type,
        numTotal: numTotal || 0, numCaught: numCaught || 0, numMissed: numMissed || 0,
        chfTotal: chfTotal || 0, chfCaught: chfCaught || 0, chfMissed: chfMissed || 0,
      });
      report.imported++;
    }
    return { events, report };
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
  // the inverse of parseFraud: the rows of a Kunde-Social sheet
  const FRAUD_HEADER = ['Period', 'Fraud Type', '# Total', '# Caught', '# Missed', 'CHF Total', 'CHF Caught', 'CHF Missed'];
  function fraudToRows(events) {
    const sorted = events.slice().sort((a, b) => fraudKey(a) < fraudKey(b) ? -1 : fraudKey(a) > fraudKey(b) ? 1 : 0);
    return [FRAUD_HEADER].concat(sorted.map(e => [e.periodDate ? e.periodDate.slice(0, 7) : e.periodLabel, e.fraudType,
      e.numTotal, e.numCaught, e.numMissed, Math.round(e.chfTotal * 100) / 100, Math.round(e.chfCaught * 100) / 100, Math.round(e.chfMissed * 100) / 100]));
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
    const ftypes = [['Investment Scam', 6, 42000], ['Support Scam', 9, 9000], ['Romance Scam', 2, 31000], ['Phishing (e-banking)', 14, 6500], ['CEO / BEC Fraud', 1, 85000]];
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
    CLUSTERS, CLUSTER_BY_CODE, NON_CLUSTER, SCOPES, SCOPE_LABEL, LEVELS, LEVEL_LABEL, DRE_CODES, OUTCOMES, BASE_ALIASES,
    parseQuarter, quarterOfDate, quarterRange, quarterSort, parseDate, isoDate, normalizeThreat, normalizeScope, deriveFlags,
    parseIncidents, parseFraud, parseEU, parseEuComment, parseLimits, parseRangeMax, importWorkbook,
    isCountable, filterIncidents, statusBucket, aggregate, defaultLimits, riskLevel,
    fraudSummary, fraudSeries, mergeFraud, fraudToRows, fraudRecord, importFraudFile, FRAUD_HEADER, toCSV, clusterLabel, demo, num,
  };
}));
