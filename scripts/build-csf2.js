#!/usr/bin/env node
// Validate mappings/nist-csf-2.0/csf2-tlctc-mapping.json and generate from it:
//   tools/control-matrix-starter-nist-csf2.json — Control Matrix starter (all 60 cells)
//   tools/data/csf2-tlctc.js                    — window.TLCTC_CSF2 for the site's CSF page
//   tools/dre-matrix-starter-nist-csf2.json     — DRE Matrix starter (data-risk layer outcomes)
//
// Two layers (owner ruling 2026-10-01): outcomes that act on a cluster step carry `clusters`; outcomes
// that act after the System Risk Event, at the Data Risk Event, carry `dre` (C, Ii, If, Av, Ac or "all")
// with `clusters: null` and go to the DRE matrix instead of the cluster matrix.
//
// The mapping file is the single source. A subcategory on named rows gets one control per row, named with
// its `per_row` objective: an outcome that sits in several clusters must say what it means for each of them
// (owner ruling 2026-12-26; required by the validation below). `scope: "umbrella"` = enterprise-wide reach
// (application §9): those become one shared control per (subcategory, row), linked only into that row; the
// others are Local. "all" = the activity is the same for every cause: one shared control, linked into the
// Umbrella list of all ten rows of its function column. An `enabler` (input to detection, or response
// capability) and "none" (outside the threat axis) are placed in no cell; enablers are listed in the
// starter's enabling register. Same rules as scripts/build-cis.js. `npm run validate` rebuilds both outputs, so a mapping change shows up as
// a git diff.
//
// Usage: node scripts/build-csf2.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = 'mappings/nist-csf-2.0/csf2-tlctc-mapping.json';
const OUT_STARTER = 'tools/control-matrix-starter-nist-csf2.json';
const OUT_DATA = 'tools/data/csf2-tlctc.js';
const OUT_DRE = 'tools/dre-matrix-starter-nist-csf2.json';
const DRE = ['C', 'Ii', 'If', 'Av', 'Ac'];
const m = JSON.parse(fs.readFileSync(path.join(ROOT, SRC), 'utf8'));

// ───────── validate ─────────
const errors = [];
const FUNCS = ['GV', 'ID', 'PR', 'DE', 'RS', 'RC'];
const CLUSTERS = Array.from({ length: 10 }, (_, i) => `#${i + 1}`);
const KINDS = ['tech', 'org'];
const ENABLERS = ['detection', 'response'];
const PER_ROW_MAX = 120;
const EXPECT = { functions: 6, categories: 22, subcategories: 106 }; // CSF 2.0 Core, CSWP 29 Appendix A
for (const [k, n] of Object.entries(EXPECT)) if ((m[k] || []).length !== n) errors.push(`${k}: expected ${n}, found ${(m[k] || []).length}`);
if (m.functions.map((f) => f.id).join() !== FUNCS.join()) errors.push(`functions must be ${FUNCS.join(', ')} in order`);
const cats = new Map();
for (const c of m.categories) {
  if (!/^(GV|ID|PR|DE|RS|RC)\.[A-Z]{2}$/.test(c.id)) errors.push(`category id ${c.id}`);
  if (cats.has(c.id)) errors.push(`duplicate category ${c.id}`);
  if (!c.name || !c.text) errors.push(`category ${c.id}: name and text required`);
  cats.set(c.id, c);
}
const seen = new Set();
for (const s of m.subcategories) {
  const where = `subcategory ${s.id}`;
  const mm = /^((GV|ID|PR|DE|RS|RC)\.[A-Z]{2})-\d{2}$/.exec(s.id || '');
  if (!mm) { errors.push(`${where}: bad id`); continue; }
  if (seen.has(s.id)) errors.push(`${where}: duplicate`);
  seen.add(s.id);
  if (!cats.has(mm[1])) errors.push(`${where}: unknown category ${mm[1]}`);
  if (!s.text || /\s{2}|^\s|\s$/.test(s.text)) errors.push(`${where}: text missing or not whitespace-normalised`);
  if (!KINDS.includes(s.kind)) errors.push(`${where}: kind must be ${KINDS.join(' or ')}`);
  if (!s.rationale) errors.push(`${where}: rationale required`);
  if (s.enabler !== undefined) {
    if (!ENABLERS.includes(s.enabler)) errors.push(`${where}: enabler must be one of ${ENABLERS.join(', ')}`);
    if (s.clusters !== 'all') errors.push(`${where}: an enabler acts on no cluster step (clusters "all")`);
  }
  if (s.scope !== undefined && (s.scope !== 'umbrella' || !Array.isArray(s.clusters))) errors.push(`${where}: scope must be "umbrella", on a cluster array, or absent (local)`);
  if (Array.isArray(s.clusters) && s.clusters.length > 1 && s.per_row === undefined) errors.push(`${where}: sits in ${s.clusters.length} rows and needs per_row, one objective for each`);
  if (s.per_row !== undefined) {
    const rows = Array.isArray(s.clusters) ? s.clusters : [];
    const keys = Object.keys(s.per_row || {});
    if (!rows.length || keys.length !== rows.length || rows.some((c) => !keys.includes(c))) errors.push(`${where}: per_row keys must equal its clusters`);
    const texts = Object.values(s.per_row || {});
    for (const v of texts) if (typeof v !== 'string' || !v.trim() || v.length > PER_ROW_MAX) errors.push(`${where}: per_row texts must have 1–${PER_ROW_MAX} characters`);
    if (new Set(texts).size !== texts.length) errors.push(`${where}: per_row repeats a text; if it means the same for every cause, use "all"`);
  }
  if (s.dre !== undefined && s.dre !== null) { // data-risk layer
    if (s.clusters !== null) errors.push(`${where}: either clusters or dre, not both (set clusters to null)`);
    if (Array.isArray(s.dre)) {
      if (!s.dre.length) errors.push(`${where}: empty dre array (use "all")`);
      const bad = s.dre.filter((c) => !DRE.includes(c));
      if (bad.length) errors.push(`${where}: unknown DRE codes ${bad.join(', ')}`);
    } else if (s.dre !== 'all') errors.push(`${where}: dre must be an array or "all"`);
    continue;
  }
  if (Array.isArray(s.clusters)) {
    if (!s.clusters.length) errors.push(`${where}: empty clusters array (use "all" or "none")`);
    const bad = s.clusters.filter((c) => !CLUSTERS.includes(c));
    if (bad.length) errors.push(`${where}: unknown clusters ${bad.join(', ')}`);
    if (new Set(s.clusters).size !== s.clusters.length) errors.push(`${where}: duplicate clusters`);
  } else if (s.clusters !== 'all' && s.clusters !== 'none') errors.push(`${where}: clusters must be an array, "all" or "none"`);
}
if (errors.length) {
  console.error(`build-csf2: ${SRC} failed validation:\n  ` + errors.join('\n  '));
  process.exit(1);
}

// ───────── outputs ─────────
const fnOf = (id) => id.slice(0, 2);
const catOf = (id) => id.slice(0, 5);
const nameOf = (s) => `${s.id} — ${s.text}`;
// The row's own objective comes first, so it stays readable where the tool truncates names.
const rowNameOf = (s, c) => (s.per_row ? `${s.id} (${c}): ${s.per_row[c]}` : nameOf(s));
const rowDescOf = (s) => (s.per_row ? `${s.text}. ${descOf(s)}` : descOf(s));
const descOf = (s) => `${cats.get(catOf(s.id)).name} (${catOf(s.id)}). TLCTC: ${s.rationale}`;
const LINK = m.meta.source.url;
const emptyCde = () => ({ value: null, rationale: '', set_by: '', last_reviewed: '', review_trigger: '' });

const cells = {};
for (const c of CLUSTERS) for (const f of FUNCS) cells[`${c.slice(1)}-${f}`] = { local: [], umbrella: [] };
const sharedControls = [];
const enablers = [];
const ENABLERS_NOTE = 'Enabling register: placed in no cell. detection = log sources, correlation, alert routing and threat intelligence: inputs the detection rules read, not controls. response = response and recovery capability; the cluster-specific actions are RS.MI-01, RS.MI-02 and RC.RP-02.';
for (const s of m.subcategories) {
  if (s.enabler !== undefined) {
    enablers.push({ id: `csf-${s.id}`, name: nameOf(s), description: descOf(s), enabler: s.enabler, linkMore: LINK });
  } else if (Array.isArray(s.clusters) && s.scope === 'umbrella') {
    for (const c of s.clusters) {
      const n = c.slice(1);
      sharedControls.push({
        id: `csf-${s.id}-r${n}`, name: rowNameOf(s, c), description: rowDescOf(s), linkMore: LINK,
        ownerName: '', ownerOrgChart: '', kind: s.kind, scope: c, linkJira: '', cde_max: emptyCde(),
      });
      cells[`${n}-${fnOf(s.id)}`].umbrella.push({ id: `csf-${s.id}-r${n}-link`, sharedControlId: `csf-${s.id}-r${n}`, maturity: 0 });
    }
  } else if (Array.isArray(s.clusters)) {
    for (const c of s.clusters) cells[`${c.slice(1)}-${fnOf(s.id)}`].local.push({
      id: `csf-${s.id}-${c.slice(1)}`, name: rowNameOf(s, c), description: rowDescOf(s), linkMore: LINK,
      ownerName: '', ownerOrgChart: '', kind: s.kind, maturity: 0, linkJira: '', role: '',
      cde_max: emptyCde(),
      cde_fitness: { target_velocity_class: '', fit: null, factor: null, rationale: '' },
      coe: { metrics: [], aggregation_method: 'weighted_mean', weights: {}, composite_coe: null },
      ecr: null,
    });
  } else if (s.clusters === 'all') {
    sharedControls.push({
      id: `csf-${s.id}`, name: nameOf(s), description: descOf(s), linkMore: LINK,
      ownerName: '', ownerOrgChart: '', kind: s.kind, scope: 'all', linkJira: '', cde_max: emptyCde(),
    });
    for (const c of CLUSTERS) cells[`${c.slice(1)}-${fnOf(s.id)}`].umbrella.push({ id: `csf-${s.id}-${c.slice(1)}`, sharedControlId: `csf-${s.id}`, maturity: 0 });
  }
}
// DRE Matrix starter: one control per (DRE row, outcome); "all" = an umbrella control in every row.
const dreCells = {};
for (const r of DRE) for (const fk of FUNCS) dreCells[`${r}-${fk}`] = [];
for (const s of m.subcategories) {
  if (s.dre === undefined || s.dre === null) continue;
  for (const r of s.dre === 'all' ? DRE : s.dre) dreCells[`${r}-${fnOf(s.id)}`].push({
    id: `csf-${s.id}-${r}`, name: nameOf(s), description: descOf(s), kind: s.kind, maturity: 0, owner: '',
    scope: s.dre === 'all' ? 'umbrella' : 'local', linkMore: LINK,
  });
}
const dreStarter = { version: '1.0.0', tool: 'TLCTC DRE Matrix', exportDate: `${m.meta.mapping_date}T00:00:00.000Z`,
  orgName: 'NIST CSF 2.0 Core — data-layer outcomes', targetMaturity: 3, cells: dreCells };

const starter = {
  version: '1.0.0',
  tool: 'TLCTC Control Matrix Manager',
  exportDate: `${m.meta.mapping_date}T00:00:00.000Z`,
  orgName: 'NIST CSF 2.0 Core Starter',
  targetMaturity: 3,
  environments: [{ id: 'env-csf2', name: 'NIST CSF 2.0 Core', cells }],
  sharedControls,
  enablers_note: ENABLERS_NOTE,
  enablers,
};

const data = {
  schema: 'tlctc-csf2-data.v1',
  generated_from: SRC,
  meta: m.meta,
  functions: m.functions,
  categories: m.categories,
  subcategories: m.subcategories,
};

function write(rel, text) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const prev = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (prev !== text) fs.writeFileSync(file, text, 'utf8');
  return prev === text ? 'unchanged' : 'wrote';
}
const r1 = write(OUT_STARTER, JSON.stringify(starter, null, 2) + '\n');
const r3 = write(OUT_DRE, JSON.stringify(dreStarter, null, 2) + '\n');
const r2 = write(OUT_DATA, `// GENERATED by scripts/build-csf2.js from ${SRC} — do not edit.\nwindow.TLCTC_CSF2 = ${JSON.stringify(data, null, 1)};\n`);

const named = m.subcategories.filter((s) => Array.isArray(s.clusters));
const locals = Object.values(cells).reduce((n, c) => n + c.local.length, 0);
const specific = new Set(named.flatMap((s) => s.clusters.map((c) => `${c}-${fnOf(s.id)}`)));
console.log(`build-csf2: ${m.subcategories.length} subcategories — ${named.length} on named rows (${named.filter((s) => s.per_row).length} with per-row objectives; `
  + `${named.reduce((n, s) => n + s.clusters.length, 0)} placements, ${locals} of them Local; ${specific.size} of 60 cells), `
  + `${m.subcategories.filter((s) => s.clusters === 'all' && !s.enabler).length} shared by all rows, ${enablers.length} enablers in no cell, `
  + `${m.subcategories.filter((s) => s.clusters === 'none').length} outside the threat axis, `
  + `${m.subcategories.filter((s) => s.dre != null).length} data-risk layer (DRE matrix)`);
console.log(`  ${r1} ${OUT_STARTER}\n  ${r2} ${OUT_DATA}\n  ${r3} ${OUT_DRE}`);
