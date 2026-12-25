#!/usr/bin/env node
/*
 * validate-consistency.js — Cross-artifact drift checks against the canonical
 * dictionary (json-schemas/layer-1/tlctc-framework.v2.8.json). Part of `npm run validate`.
 *
 * The dictionary is the single source of truth; several derived artifacts repeat
 * its facts (rule count, DRE code list, cluster strings). This script fails when
 * any of them drifts, so a canon change cannot land half-propagated.
 *
 * Checks
 *   1. Layer-3 schema: every `outcomes` enum == dictionary DRE codes.
 *   2. ABNF grammars: DRE_LET alternatives == dictionary DRE codes.
 *   3. Rule registry: counts quoted in README / glossary / core paper match; every
 *      rule id appears in the glossary quick reference and the core paper.
 *   4. Integration enums (Cortex XSOAR DRE fields, tools/README example) == DRE codes.
 *   5. Cluster canon: each cluster's definition, attackers_view and
 *      generic_vulnerability string appears verbatim in the core paper.
 *   6. Dictionary shape: 10 clusters, 10 axioms.
 *
 * Exit: 0 = consistent, 1 = drift found (each finding printed).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJSON = (rel) => JSON.parse(read(rel));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const fw = readJSON('json-schemas/layer-1/tlctc-framework.v2.8.json');
const findings = [];
const note = (s) => findings.push(s);
const sameSet = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

// ───────────────────────── 6. shape ──────────────────────────────────────────
const clusterIds = Object.keys(fw.clusters);
if (clusterIds.length !== 10) note(`dictionary: expected 10 clusters, found ${clusterIds.length}`);
if (fw.axioms.length !== 10) note(`dictionary: expected 10 axioms, found ${fw.axioms.length}`);

// ───────────────────────── 1. DRE codes vs Layer-3 schema ────────────────────
const dre = fw.data_risk_events ? fw.data_risk_events.codes.map((c) => c.code) : null;
if (!dre) note('dictionary: data_risk_events section missing');
else {
  const schema = readJSON('json-schemas/layer-3/tlctc-attack-path.schema.json');
  const enums = [];
  (function walk(o, p) {
    if (!o || typeof o !== 'object') return;
    if (p.endsWith('/outcomes') && o.items && Array.isArray(o.items.enum)) enums.push({ p, e: o.items.enum });
    for (const [k, v] of Object.entries(o)) walk(v, `${p}/${k}`);
  })(schema, '');
  if (!enums.length) note('layer-3 schema: no outcomes enum found');
  for (const { p, e } of enums) if (!sameSet(e, dre)) note(`layer-3 schema ${p}: enum [${e}] != dictionary DRE codes [${dre}]`);

  // ─────────────────────── 2. grammars ───────────────────────────────────────
  for (const g of ['grammar/tlctc-attack-path.abnf', 'grammar/tlctc-plus-attack-path.abnf']) {
    if (!exists(g)) { note(`${g}: missing`); continue; }
    const m = /^DRE_LET\s*=\s*([^\n;]+)/m.exec(read(g));
    if (!m) { note(`${g}: DRE_LET rule not found`); continue; }
    const toks = [...m[1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]);
    if (!sameSet(toks, dre)) note(`${g}: DRE_LET [${toks}] != dictionary DRE codes [${dre}]`);
  }

  // ─────────────────────── 4. integration enums ──────────────────────────────
  const enumFiles = [
    ['integrations/cortex-xsoar/incident-fields/tlctc-fields.json', /"selectValues":\s*\[([^\]]*)\]/g],
    ['integrations/cortex-xsoar-8/IncidentFields/incidentfield-tlctcdre.json', /"selectValues":\s*\[([^\]]*)\]/g],
    ['tools/README.md', /"types":\s*\[([^\]]*)\]/g],
  ];
  for (const [rel, re] of enumFiles) {
    if (!exists(rel)) continue;
    const txt = read(rel);
    let m, found = false;
    while ((m = re.exec(txt))) {
      const vals = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
      // only lists that look like DRE lists (subset of letters)
      if (!vals.every((v) => /^[A-Z][a-z]?$/.test(v))) continue;
      found = true;
      if (!sameSet(vals, dre)) note(`${rel}: DRE list [${vals}] != dictionary [${dre}]`);
    }
    if (!found) note(`${rel}: no DRE list found to check`);
  }
}

// ───────────────────────── 3. rules ──────────────────────────────────────────
const ruleIds = fw.rules.map((r) => r.rule_id);
const extIds = ruleIds.filter((id) => /^R-(TRANSIT|INTRA|UNRES|REPL)-/.test(id));
const coreIds = ruleIds.filter((id) => !extIds.includes(id));
const N = ruleIds.length, K = coreIds.length, X = extIds.length;

const readme = read('README.md');
for (const m of readme.matchAll(/\b(\d+)\s+(classification\s+)?rules\b/g)) {
  if (Number(m[1]) !== N) note(`README.md: says "${m[0]}", registry has ${N}`);
}
const glossary = read('documentation/tlctc-glossary.md');
const gm = /exactly \*\*(\d+) rules\*\*/.exec(glossary);
if (!gm) note('glossary: "exactly **N rules**" sentence not found');
else if (Number(gm[1]) !== N) note(`glossary: says exactly ${gm[1]} rules, registry has ${N}`);
const cm = /\*\*Core rules \((\d+)\):\*\*/.exec(glossary);
if (cm && Number(cm[1]) !== K) note(`glossary: "Core rules (${cm[1]})", registry has ${K} core rules`);
const em = /extension rules \((\d+)\):\*\*/.exec(glossary);
if (em && Number(em[1]) !== X) note(`glossary: "extension rules (${em[1]})", registry has ${X}`);
for (const id of ruleIds) if (!new RegExp(`\\*\\*${id}\\*\\*`).test(glossary)) note(`glossary quick reference: ${id} missing`);

const core = read('documentation/tlctc-v2.8-core.md');
for (const id of ruleIds) if (!new RegExp(`\\*\\*${id}\\*\\*`).test(core)) note(`core paper: rule ${id} not defined in bold`);
for (const r of fw.rules) if (!core.includes(r.statement)) note(`core paper: rule ${r.rule_id} statement not reproduced verbatim`);
const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const wm = /the (\w+) core rules \(([^)]+)\)/.exec(core);
if (!wm) note('core paper: "the N core rules (...)" sentence not found');
else {
  if (wm[1] !== words[K] && Number(wm[1]) !== K) note(`core paper: says "the ${wm[1]} core rules", registry has ${K}`);
  const listed = wm[2].split(',').map((s) => s.trim());
  for (const id of coreIds) if (!listed.includes(id)) note(`core paper: core rule list lacks ${id}`);
}

// ───────────────────────── 5. cluster canon verbatim ─────────────────────────
for (const [id, c] of Object.entries(fw.clusters)) {
  for (const field of ['definition', 'attackers_view', 'generic_vulnerability']) {
    if (!core.includes(c[field])) note(`core paper: ${id} ${field} not reproduced verbatim`);
  }
}

// ───────────────────────── 7. consequence chain (v2.7 C1–C3) ─────────────────
// A Δt exists only on causal transitions; a BRE is reached by a causal or a
// normative edge. These phrases said otherwise and must not come back.
const CHAIN_DOCS = [
  'documentation/tlctc-v2.8-core.md',
  'documentation/tlctc-v2.8-application.md',
  'documentation/tlctc-glossary.md',
  'documentation/tlctc-v2.0-whitepaper.md',
  'documentation/tlctc-layered-event-modelling.md',
  'documentation/images/tlctc-consequence-chain.svg',
];
const RETIRED_CHAIN_PHRASES = [
  /every transition carries its own Δt/i,
  /every Δt (is )?a detection/i,
  /Δt detection windows at every transition/i,
  /triggered by a (DRE|Data Risk Event)/i,
  /each (BRE→BRE )?transition (has|carries|having) its own Δt/i,
  /has its own \*\*Δt\*\* — a detection and intervention window/i,
  /Δt (representing|is) a detection/i,
  /notification obligation triggered/i,
  /Every transition \(SRE→DRE/i,
  /distinguishable by inspecting the record itself/i, // v2.7 C4: the stopping rule reads the record's present standing
  /Every node is a risk event/i, // Figure 3 draws the clusters, which are causes, not events
];
for (const rel of CHAIN_DOCS) {
  if (!exists(rel)) { note(`${rel}: missing`); continue; }
  const txt = read(rel);
  for (const p of RETIRED_CHAIN_PHRASES) if (p.test(txt)) note(`${rel}: retired consequence-chain phrase "${p.source}" (v2.7 C1/C2)`);
}
const cc = fw.consequence_chain;
if (!cc) note('dictionary: consequence_chain section missing (v2.7 C3)');
else if (!core.includes(cc.business_risk_event.definition)) note('core paper: BRE definition not reproduced verbatim from consequence_chain');

// ───────────────────────── 8. Layered Event Modelling paper ──────────────────
// The LEM paper is the method; TLCTC is its instance. It quotes the canon
// verbatim and carries no draft residue. Tasks append to both lists.
const LEM_PATH = 'documentation/tlctc-layered-event-modelling.md';
const LEM_FORBIDDEN = [
  'Changes in v0.',
  'Draft v0.',
  'Earlier drafts',
  'An earlier version of this framework',
  'P4 replaces a weaker earlier test',
  'because v0.5 named it',
  '## 11. A conjecture',
  'Generality beyond it ',
  'unauthorised actor',
  'unauthorised agent',
  'authorised agent',
  'authorised control envelope',
  'Fraud / integrity',
  'facility risk event',
  'Facility risk event',
  'A future revision should',
  '$$',
  '\\mathbb',
  '(Figure in the web edition.)',
];
const LEM_REQUIRED = [
  '**Version:** 1.0',
  '**License:** CC BY 4.0',
  'orcid.org/0009-0005-2148-9903',
  '### N6 — A conjecture beyond risk modelling',
  '## Development history',
  '## Declarations',
  '### 9.4 A worked case: possession',
  'DCS_d = TTD_P90 / Δt',
  'Δt is the duration of a transition, carried by the causal edge along which one event brings about the next; it is not the time between any two timestamps.',
  '**E0 — Structure routing.**',
  'A rack loses power',
  '11. Further S2 levels',
];
if (!exists(LEM_PATH)) note(`${LEM_PATH}: missing`);
else {
  const lem = read(LEM_PATH);
  for (const p of LEM_FORBIDDEN) if (lem.includes(p)) note(`LEM paper: forbidden text "${p}"`);
  for (const p of LEM_REQUIRED) if (!lem.includes(p)) note(`LEM paper: required text missing "${p}"`);
  // LEM v1.0 is a frozen deposit citing core v2.7: it quotes the v2.7 dictionary, not the current one.
  const lemFw = readJSON('json-schemas/layer-1/tlctc-framework.v2.7.json');
  const sre = lemFw.system_risk_event.types[0].definition;
  if (!lem.includes(sre)) note('LEM paper: System Compromise definition not quoted verbatim from the v2.7 dictionary');
  if (lemFw.consequence_chain && !lem.includes(lemFw.consequence_chain.business_risk_event.definition)) note('LEM paper: BRE definition not quoted verbatim from the v2.7 consequence_chain');
  for (const c of fw.data_risk_events.codes.filter((x) => !x.refinements || x.refinements.length === 0)) {
    if (!lem.includes(c.name)) note(`LEM paper: DRE code ${c.code} name "${c.name}" missing`);
    if (!lem.includes(c.property)) note(`LEM paper: DRE code ${c.code} property "${c.property}" missing`);
  }
}

// ───────────────────────── 9. version pins (v2.7 final review) ───────────────
// Documents that claim to be the current version must name the dictionary's
// version; provenance tags (*(v2.6)*, "since v2.6") are not matched here.
const ver = fw.metadata.tlctc_version;
const appTxt = exists('documentation/tlctc-v2.8-application.md') ? read('documentation/tlctc-v2.8-application.md') : '';
for (const [label, txt] of [['core paper', core], ['application paper', appTxt], ['glossary', glossary]]) {
  for (const m of txt.matchAll(/(?:v(\d+\.\d+) normative registry|normative rule registry of v(\d+\.\d+)|TLCTC v(\d+\.\d+) core paper)/g)) {
    const v = m[1] || m[2] || m[3];
    if (v !== ver) note(`${label}: registry version pin "${m[0]}" != dictionary v${ver}`);
  }
}
// v2.8 Task 5: the papers name the dictionary they reproduce by file name; every such name must be
// the current one (history names the older dictionaries by version, never by file name).
for (const [label, txt] of [['core paper', core], ['application paper', appTxt]]) {
  for (const m of txt.matchAll(/tlctc-framework\.v(\d+\.\d+)\.json/g)) {
    if (m[1] !== ver) note(`${label}: names ${m[0]}, dictionary is v${ver}`);
  }
}
const pin = glossary.match(/mirrors the canonical dictionary \(`tlctc-framework\.v(\d+\.\d+)\.json`\)/);
if (!pin || pin[1] !== ver) note(`glossary: canonical-dictionary filename pin ${pin ? 'v' + pin[1] : 'missing'} != v${ver}`);
if (exists(LEM_PATH)) {
  const lemTxt = read(LEM_PATH);
  // LEM v1.0 is a frozen deposit that cites core v2.7; it is pinned to the version it cites, not the current dictionary.
  const LEM_CITES = '2.7';
  if (!lemTxt.includes(`TLCTC framework specification v${LEM_CITES}`)) note(`LEM paper: missing "TLCTC framework specification v${LEM_CITES}"`);
  if (!lemTxt.includes(`version ${LEM_CITES}. Zenodo`)) note(`LEM paper: missing "version ${LEM_CITES}. Zenodo"`);
}

// ───────────────────────── 10. certificate validation = identity binding (v2.8 S1) ──
// Owner ruling 2026-12-08: certificate validation is primarily #4; it acts in #5 only as the
// compensating control for a path that cannot be controlled. The #5 channel clause must not
// list it, and a #4 boundary test must carry it.
{
  const spec = fw.rules.find((r) => r.rule_id === 'R-SPECIFIC');
  const chan = spec && /\(channel\)([^;]*?)#5;/.exec(spec.statement);
  if (!chan) note('dictionary: R-SPECIFIC channel clause not found');
  else if (/certificate/i.test(chan[1])) note('dictionary: R-SPECIFIC channel clause still lists certificate validation under #5 (v2.8 S1)');
  const coreChan = /\(channel\)([^;]*?)#5;/.exec(core);
  if (!coreChan) note('core paper: R-SPECIFIC channel clause not found');
  else if (/certificate/i.test(coreChan[1])) note('core paper: R-SPECIFIC channel clause still lists certificate validation under #5 (v2.8 S1)');
  const sec = (id) => { const m = new RegExp('### ' + id + ' [\\s\\S]*?(?=\\n### #)').exec(core); return m ? m[0] : ''; };
  const s5 = sec('#5');
  for (const line of s5.split('\n').filter((l) => /→ #5/.test(l))) {
    if (/certificate/i.test(line.split('→ #5')[0])) note('core paper: a #5 boundary test still sends certificate validation to #5 (v2.8 S1)');
  }
  if (!/^- .*certificate validation[^\n]*→ #4/m.test(sec('#4'))) note('core paper: no #4 boundary test carries certificate validation (v2.8 S1)');
}

// v2.8 Task 8: the mappings follow the ruling. The certificate-validation CWE family maps to
// #4 | #2 → #4 | #3 → #4 in the mapping and the explorer, and no decision-tree guard sends
// certificate validation to #5.
{
  const CERT = ['CWE-295', 'CWE-296', 'CWE-297', 'CWE-298', 'CWE-299', 'CWE-370', 'CWE-593', 'CWE-599'];
  const TRIAD = '#4 | #2 → #4 | #3 → #4';
  const cwe = JSON.parse(read('mappings/mitre-cwe/tlctc-cwe.json')).mappings;
  const explorer = read('tools/cwe-explorer.html');
  for (const id of CERT) {
    const e = cwe.find((x) => x.cweId === id);
    if (!e || e.tlctcMapping !== TRIAD) note(`mappings/mitre-cwe: ${id} maps to ${e ? e.tlctcMapping : '(missing)'}, expected ${TRIAD} (v2.8 S1)`);
    const x = new RegExp(`"cwe_id": "${id}",[\\s\\S]*?"tlctc_mapping": "([^"]*)"`).exec(explorer);
    if (!x || x[1] !== TRIAD) note(`tools/cwe-explorer.html: ${id} maps to ${x ? x[1] : '(missing)'}, expected ${TRIAD} (v2.8 S1)`);
  }
  for (const f of ['mappings/mitre-cwe/decision-tree.md', 'mappings/mitre-attack-enterprise/decision-tree.md']) {
    const guard = /GUARD \(R-SPECIFIC[\s\S]*?→ #5/.exec(read(f));
    if (guard && /cert/i.test(guard[0])) note(`${f}: the R-SPECIFIC channel guard still sends certificate validation to #5 (v2.8 S1)`);
  }
}

// ───────────────────────── 11. replication groups (v2.8 S3) ─────────────────
// Owner decisions 2026-12-08: four multiplier states, count once, replication groups only.
// The rule family, both grammar copies, the core section and the glossary travel together.
{
  const repl = ruleIds.filter((id) => /^R-REPL-\d+$/.test(id));
  if (repl.join(',') !== 'R-REPL-1,R-REPL-2,R-REPL-3,R-REPL-4,R-REPL-5,R-REPL-6,R-REPL-7,R-REPL-8') note(`dictionary: R-REPL family is [${repl.join(', ')}], expected R-REPL-1..8 (v2.8 S3)`);
  const abnf = read('grammar/tlctc-attack-path.abnf');
  const hb = read('documentation/tlctc-v2.0-whitepaper.md');
  for (const [name, text] of [['grammar/tlctc-attack-path.abnf', abnf], ['handbook §11.7', hb]]) {
    if (!/PHASE\s*= STEP \/ PAR_GROUP \/ REPL_GROUP/.test(text)) note(`${name}: PHASE has no REPL_GROUP alternative (v2.8 S3)`);
    if (!/MULTIPLIER\s*= /.test(text)) note(`${name}: MULTIPLIER production missing (v2.8 S3)`);
  }
  if (!/^### 7\.\d+ Replication Groups/m.test(core)) note('core paper: §7 has no Replication Groups section (v2.8 S3)');
  if (!/^### R-REPL /m.test(glossary)) note('glossary: no R-REPL entry (v2.8 S3)');
}

// ───────────────────────── 12. record versions (v2.8 S7) ─────────────────────
// Owner decision 2026-12-08: records, mappings and integrations move to v2.8. Every Layer-3
// record declares the dictionary's version, that dictionary exists, and a framework_ref
// names the same file.
{
  for (const dir of ['attack-paths', 'agentic-ai/attack-paths', 'json-schemas/layer-3/examples']) {
    for (const name of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json')).sort()) {
      const md = readJSON(`${dir}/${name}`).metadata || {};
      const v = md.tlctc_version;
      if (!exists(`json-schemas/layer-1/tlctc-framework.v${v}.json`)) note(`${dir}/${name}: tlctc_version "${v}" has no dictionary`);
      else if (v !== ver) note(`${dir}/${name}: declares v${v}, the current dictionary is v${ver} (v2.8 S7)`);
      if (md.framework_ref && !md.framework_ref.endsWith(`tlctc-framework.v${v}.json`)) note(`${dir}/${name}: framework_ref "${md.framework_ref}" does not match tlctc_version ${v}`);
    }
  }
}

// ───────────────────────── 13. gate findings (v2.8 Gemini 4 Neon gate) ───────────
// The core §6 introduction states which rules are should / may and which are machine-enforceable;
// both lists must equal the dictionary's. The current papers name the current paper files only.
{
  const intro = (/^## 6\.[^\n]*\n([\s\S]*?)\n### 6\.1/m.exec(core) || [])[1] || '';
  const idsIn = (re) => { const m = re.exec(intro); return m ? (m[1].match(/R-[A-Z]+(?:-\d+)?/g) || []) : null; };
  const me = fw.rules.filter((r) => r.machine_enforceable).map((r) => r.rule_id);
  const soft = fw.rules.filter((r) => r.enforcement_level !== 'must').map((r) => r.rule_id);
  const meIn = idsIn(/machine-enforceable \(([^)]*)\)/);
  if (!meIn || !sameSet(meIn, me)) note(`core paper §6 intro: machine-enforceable rules [${meIn}] != dictionary [${me}]`);
  const softIn = idsIn(/enforcement level \*\*must\*\*;([^.]*)\./);
  if (!softIn || !sameSet(softIn, soft)) note(`core paper §6 intro: should/may rules [${softIn}] != dictionary [${soft}]`);
  for (const [label, txt] of [['core paper', core], ['application paper', appTxt], ['glossary', glossary], ['handbook', read('documentation/tlctc-v2.0-whitepaper.md')]]) {
    for (const m of txt.matchAll(/tlctc-v(\d+\.\d+)-(core|application)\.md/g)) {
      if (m[1] !== ver) note(`${label}: names ${m[0]}, the current paper is tlctc-v${ver}-${m[2]}.md`);
    }
  }
}

// Both grammar copies are RFC 5234: repetition is a prefix (*SP, never SP*), a parallel group
// has at least one "+", and annotation values cannot contain the closing bracket.
{
  const hbText = read('documentation/tlctc-v2.0-whitepaper.md');
  const hbGrammar = ((/### 11\.7 Formal Grammar[\s\S]*?```\r?\n([\s\S]*?)```/.exec(hbText) || [])[1] || '').replace(/\r/g, '');
  for (const [name, text] of [['grammar/tlctc-attack-path.abnf', read('grammar/tlctc-attack-path.abnf').replace(/\r/g, '')], ['handbook §11.7', hbGrammar]]) {
    const rules = text.split('\n').map((l) => l.replace(/;.*$/, '').replace(/"[^"]*"/g, '""')).join('\n');
    if (!rules.trim()) { note(`${name}: grammar block not found`); continue; }
    const post = rules.match(/[A-Za-z_)\]]\*/g);
    if (post) note(`${name}: postfix repetition (${post.length}×, e.g. "${post[0]}"), RFC 5234 repetition is a prefix (*SP)`);
    for (const p of ['PAR_GROUP', 'CLASSIFIED_PAR']) {
      const line = (new RegExp(`^${p}\\s*=(.*)$`, 'm').exec(rules) || [])[1] || '';
      if (!/1\*\(\*SP ""/.test(line)) note(`${name}: ${p} must require at least one "+" (1*)`);
    }
    if (/=\s*1\*\(?VCHAR\)?/.test(rules)) note(`${name}: an annotation value is 1*VCHAR, which admits "]"`);
  }
}

// Decision trees that test #1 at Q1 must first route the specific causes (R-SPECIFIC: #1, #2
// and #3 are residual), or a designed-by-design certificate gap stops at #1 (v2.8 gate).
for (const [name, rel] of [['application paper', 'documentation/tlctc-v2.8-application.md'], ['ATT&CK decision tree', 'mappings/mitre-attack-enterprise/decision-tree.md']]) {
  const t = read(rel).replace(/\r/g, '');
  const q1 = t.search(/^Q1[: ]/m);
  const fence = t.lastIndexOf('```', q1);
  if (q1 < 0 || !/residual/i.test(t.slice(fence, q1))) note(`${name}: no residual-cluster guard (R-SPECIFIC) before Q1 of the decision tree`);
}

// ───────────────────────── 14. final review (v2.8) ──────────────────────────────
// build-pdfs renders each paper onto its own PDF and never onto a frozen deposit; the skill,
// its command and edition READMEs speak v2.8 (BRE definition as C2); the threat-modeling tool
// follows C1; blocked attempts are KCI evidence, never near misses (owner 2026-12-08).
{
  const pdfs = (JSON.parse(read('package.json')).scripts || {})['build-pdfs'] || '';
  for (const m of pdfs.matchAll(/build-pdf\.js (\S+)\.md (\S+)\.pdf/g)) {
    if (m[1] !== m[2]) note(`package.json build-pdfs: ${m[1]}.md renders onto ${m[2]}.pdf`);
    if (/tlctc-v2\.[0-7]-|tlctc-layered-event-modelling/.test(m[2])) note(`package.json build-pdfs: writes the frozen deposit ${m[2]}.pdf`);
  }
  const skillFiles = ['plugins/tlctc/skills/tlctc-classify/SKILL.md', 'integrations/clawhub/tlctc-classify/SKILL.md', 'integrations/well-known/skills/tlctc-classify/SKILL.md'];
  for (const f of skillFiles) {
    if (!fs.existsSync(path.join(ROOT, f))) { note(`${f}: missing`); continue; }
    const t = read(f);
    if (/reached from a Data Risk Event or a preceding Business Risk Event by a causal edge/.test(t)) note(`${f}: BRE definition is the v2.7 sentence (C2)`);
    if (/"framework_version": "2\.[0-7]"/.test(t)) note(`${f}: export template declares an older framework_version`);
    if (!new RegExp(`\\b${fw.rules.length} R-\\*`).test(t.split('\n').slice(0, 6).join('\n'))) note(`${f}: description does not state ${fw.rules.length} R-* rules`);
  }
  for (const f of ['plugins/tlctc/commands/tlctc-analyze.md', 'integrations/clawhub/README.md', 'integrations/well-known/README.md']) {
    const t = read(f);
    if (/TLCTC v2\.[0-7] (taxonomy|analysis system|framework)|\*\*TLCTC v2\.[0-7]\*\*/.test(t)) note(`${f}: names an older TLCTC version as current`);
  }
  const tm = read('tools/threat-modeling.html');
  for (const bad of ['proper certificate/path validation', 'missing certificate validation', 'no hostname verification', 'TLCTC v2.6 attack path notation']) {
    if (tm.includes(bad)) note(`tools/threat-modeling.html: "${bad}" (C1 / version)`);
  }
  for (const [label, t] of [['application paper', appTxt], ['glossary', glossary], ['OKF generator', read('scripts/build-okf.js')], ['OKF indicators', read('okf/controls/indicators.md')], ['RSIT mapping', read('mappings/rsit/tlctc-rsit.json')]]) {
    if (/blocked[^.]{0,40}near.?miss/i.test(t)) note(`${label}: a blocked attempt is labelled a near miss; it is KCI evidence (owner 2026-12-08)`);
  }
}

// ───────────────────────── 15. glossary on v2.8 (owner 2026-12-08) ──────────────────
// KRI = events/incidents incl. near misses; exposure and blocked attempts are KCIs; a Near Miss
// entry exists; the Normative Edge entry carries C2 (the edge may start at the SRE).
{
  const entry = (h) => (new RegExp(`^### ${h}[^\\n]*\\n([\\s\\S]*?)(?=^### |^## )`, 'm').exec(glossary.replace(/\r/g, '')) || [])[1] || '';
  const kri = entry('KRI \\(Key Risk Indicator\\)');
  if (!/near miss/i.test(kri) || /unpatched critical vulnerabilities[^.]*indicates/i.test(kri)) note('glossary: KRI entry must count realised events incl. near misses, not exposure (owner 2026-12-08)');
  if (!/blocked/i.test(entry('KCI \\(Key Control Indicator\\)'))) note('glossary: KCI entry must place blocked attempts and exposure figures (owner 2026-12-08)');
  if (!/incident without real impact/i.test(entry('Near Miss'))) note('glossary: no Near Miss entry ("incident without real impact")');
  if (!/System Risk Event/.test(entry('Normative Edge'))) note('glossary: Normative Edge entry lacks C2 (a normative edge may start at the SRE)');
}

// Glossary soundness on v2.8: C1 in the #4/#5 entries and the registry row, C2 spine with duty
// branches (BRE₁ is a process event), C4 Δt modifiers inside the value, CSF functions per core §3.1.
{
  const g = glossary.replace(/\r/g, '');
  const entry = (h) => (new RegExp(`^### ${h}[^\\n]*\\n([\\s\\S]*?)(?=^### |^## )`, 'm').exec(g) || [])[1] || '';
  if (!/peer authenticity/i.test(entry('Identity Theft \\(#4\\)'))) note('glossary: Identity Theft (#4) entry lacks C1 (peer authenticity is identity binding)');
  if (!/compensating control/i.test(entry('Man in the Middle \\(#5\\)'))) note('glossary: Man in the Middle (#5) entry lacks C1 (certificate validation only as compensating control)');
  const specRow = (/^\| \*\*R-SPECIFIC\*\*[^\n]*$/m.exec(g) || [''])[0];
  if (!/peer authenticity[^|]*#4/.test(specRow)) note('glossary: rule registry R-SPECIFIC row lacks peer authenticity → #4 (C1)');
  const dtOut = g.match(/Δt[~<>≈]/g);
  if (dtOut) note(`glossary: Δt modifier outside the value (${dtOut.length}×), write Δt=~15m, Δt=<15m, Δt=>15m (handbook §12.2.3)`);
  if (/Under v2\.7 the duty/.test(g)) note('glossary: Event Chain Length speaks of v2.7 as the current version');
  if (/\(BRE₁, normative\)/.test(g)) note('glossary: a duty is drawn as BRE₁; BRE₁ is a process/function event and duties branch off by normative edges');
  if (/end-to-end communication protection/i.test(g)) note('glossary: #5 generic vulnerability paraphrased as end-to-end protection; canon: lack of sufficient control over the communication path');
  if (!/R-SPECIFIC/.test(entry('Tie-Breaker Rules'))) note('glossary: Tie-Breaker Rules entry does not name R-SPECIFIC, the governing precedence since v2.6');
  if (!/DETECT/.test(entry('Mitigating Controls'))) note('glossary: Mitigating Controls must name DETECT, RESPOND and RECOVER (core §3.1)');
  if (!/Govern/i.test((/controls are organized using[^(]*NIST CSF[^(]*\(([^)]*)\)/i.exec(g) || ['', ''])[1])) note('glossary: Control entry lists the CSF functions without GOVERN');
}

// ───────────────────────── report ────────────────────────────────────────────
console.log(`Consistency: ${clusterIds.length} clusters, ${fw.axioms.length} axioms, ${N} rules (${K} core + ${X} extension), DRE codes [${dre || '-'}]`);
if (findings.length) {
  console.log(`DRIFT — ${findings.length} finding(s):`);
  for (const f of findings) console.log('  ' + f);
  process.exit(1);
}
console.log('VALID — derived artifacts agree with the dictionary.');
