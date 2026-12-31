#!/usr/bin/env node
/*
 * validate-misp.js — Validate the MISP integration artefacts. Part of `npm run validate`.
 *
 *  1. taxonomies/tlctc/machinetag.json validates against the pinned misp-taxonomies schema
 *     and is byte-identical to the generator output (build-misp-taxonomy.js).
 *  2. Exactly two predicates (cluster, entry-cluster), entry-cluster exclusive, 10 entries each.
 *  3. Entry descriptions / expanded / numerical_value equal the dictionary byte for byte.
 *  4. Every predicate and entry carries a uuid.
 *  5. Both object templates validate against the pinned misp-objects schema, are in
 *     `jq -S -j .` format, their values_lists match the dictionary and Layer 3 enums, and
 *     their texts name the dictionary's version and its ten cluster names.
 *  6. examples/solarwinds-2020.misp.json parses, its template_uuid/version match the
 *     templates, its relations exist, and its tags exist in the galaxy.
 *
 * Exit: 0 = valid, 1 = at least one failure (all failures printed).
 * Deps: ajv (already in package.json), Node builtins.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const tax = require('./build-misp-taxonomy.js');

const ROOT = path.resolve(__dirname, '..');
const MISP = path.join(ROOT, 'integrations/misp');
const TAX_SCHEMA = path.join(MISP, 'taxonomies/schema.misp-taxonomy.json');
const OBJ_SCHEMA = path.join(MISP, 'objects/schema_objects.misp.json');
const TEMPLATES = ['tlctc-attack-path', 'tlctc-attack-step'].map((n) => path.join(MISP, 'objects', n, 'definition.json'));
const DICT_VERSION = path.basename(tax.DICT).match(/v([0-9.]+)\.json$/)[1];
const LAYER3_SCHEMA = path.join(ROOT, 'json-schemas/layer-3/tlctc-attack-path.schema.json');

const failures = [];
const fail = (m) => failures.push(m);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
// Byte checks are line-ending agnostic: a Windows checkout with core.autocrlf may
// hand us CRLF; the files are committed with LF (what upstream jq emits).
const readLF = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

// MISP schemas are draft-04 flavoured (`id`, `$schema: .../schema#`); ajv v8 rejects `id`.
function compileMispSchema(p) {
  const s = readJSON(p);
  delete s.$schema;
  delete s.id;
  return new Ajv({ allErrors: true, strict: false }).compile(s);
}
const fmtErrors = (errs) => errs.slice(0, 5).map((e) => `${e.instancePath || '/'} ${e.message}`).join('; ');

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

function checkTaxonomy(dict) {
  const raw = readLF(tax.OUT);
  const t = JSON.parse(raw);
  const validate = compileMispSchema(TAX_SCHEMA);
  if (!validate(t)) fail(`${rel(tax.OUT)}: schema — ${fmtErrors(validate.errors)}`);

  // 1. byte-identical to the generator
  const regenerated = tax.serialize(tax.buildTaxonomy(dict));
  if (regenerated !== raw) fail(`${rel(tax.OUT)}: differs from generator output — run node scripts/build-misp-taxonomy.js`);

  // 2. predicates
  const preds = (t.predicates || []).map((p) => p.value);
  if (preds.join(',') !== 'cluster,entry-cluster,bridge') fail(`${rel(tax.OUT)}: predicates are [${preds}], expected [cluster, entry-cluster, bridge]`);
  const entry = (t.predicates || []).find((p) => p.value === 'entry-cluster');
  if (!entry || entry.exclusive !== true) fail(`${rel(tax.OUT)}: entry-cluster must be exclusive: true`);
  const clusterPred = (t.predicates || []).find((p) => p.value === 'cluster');
  if (clusterPred && clusterPred.exclusive) fail(`${rel(tax.OUT)}: cluster predicate must not be exclusive`);

  // 3 + 4. entries vs dictionary, uuids present
  for (const p of t.predicates || []) if (!p.uuid) fail(`${rel(tax.OUT)}: predicate ${p.value} has no uuid`);
  for (const v of t.values || []) {
    if (v.predicate === 'bridge') { // the two bridges of #9 (v2.9)
      const want = dict.clusters['#9'].operational_sub_threats.map((b) => [tax.BRIDGE_VALUES[b.id], b.definition]);
      const got = (v.entry || []).map((e) => [e.value, e.description]);
      if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${rel(tax.OUT)}: bridge values differ from the dictionary's #9 sub-clusters`);
      continue;
    }
    if (!Array.isArray(v.entry) || v.entry.length !== 10) fail(`${rel(tax.OUT)}: predicate ${v.predicate} has ${(v.entry || []).length} entries, expected 10`);
    for (const e of v.entry || []) {
      const id = Object.keys(tax.CLUSTER_VALUES).find((k) => tax.CLUSTER_VALUES[k] === e.value);
      if (!id) { fail(`${rel(tax.OUT)}: ${v.predicate}="${e.value}" is not a known cluster value`); continue; }
      const c = dict.clusters[id];
      if (!e.uuid) fail(`${rel(tax.OUT)}: ${v.predicate}="${e.value}" has no uuid`);
      if (e.description !== tax.entryDescription(c)) fail(`${rel(tax.OUT)}: ${v.predicate}="${e.value}" description drifted from dictionary`);
      if (e.expanded !== `${id} ${c.name}`) fail(`${rel(tax.OUT)}: ${v.predicate}="${e.value}" expanded "${e.expanded}" != "${id} ${c.name}"`);
      if (e.numerical_value !== Number(id.slice(1))) fail(`${rel(tax.OUT)}: ${v.predicate}="${e.value}" numerical_value ${e.numerical_value}`);
    }
  }
}

function checkTemplates(dict) {
  const validate = compileMispSchema(OBJ_SCHEMA);
  const clusterIds = Object.keys(dict.clusters).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const dreEnum = readJSON(LAYER3_SCHEMA).definitions.attack_step.properties.outcomes.items.enum;
  for (const p of TEMPLATES) {
    if (!fs.existsSync(p)) { fail(`${rel(p)}: missing`); continue; }
    const raw = readLF(p);
    const o = JSON.parse(raw);
    if (!validate(o)) fail(`${rel(p)}: schema — ${fmtErrors(validate.errors)}`);
    if (raw !== JSON.stringify(sortKeys(o), null, 2)) fail(`${rel(p)}: not in jq -S -j format (sorted keys, 2-space indent, no trailing newline)`);
    if (o.name !== path.basename(path.dirname(p))) fail(`${rel(p)}: name "${o.name}" != directory name`);
    for (const relName of ['cluster', 'entry-cluster']) {
      const a = o.attributes[relName];
      if (a && JSON.stringify(a.values_list) !== JSON.stringify(clusterIds)) fail(`${rel(p)}: ${relName}.values_list != dictionary cluster IDs`);
    }
    const names = clusterIds.map((id) => `${id} ${dict.clusters[id].name}`).join(', ');
    for (const relName of ['cluster', 'entry-cluster']) {
      const a = o.attributes[relName];
      if (a && !a.description.includes(names)) fail(`${rel(p)}: ${relName}.description does not list the dictionary cluster names`);
    }
    if (!o.description.includes(`TLCTC v${DICT_VERSION},`)) fail(`${rel(p)}: description does not name TLCTC v${DICT_VERSION}`);
    const dre = o.attributes['data-risk-event'];
    if (!dre) fail(`${rel(p)}: data-risk-event attribute missing`);
    else if (JSON.stringify(dre.values_list) !== JSON.stringify(dreEnum)) fail(`${rel(p)}: data-risk-event.values_list != Layer 3 outcomes enum ${JSON.stringify(dreEnum)}`);
  }
  const uuids = TEMPLATES.filter(fs.existsSync).map((p) => readJSON(p).uuid);
  if (new Set(uuids).size !== uuids.length) fail('object templates share a uuid');
}

function checkExample() {
  const p = path.join(MISP, 'examples/solarwinds-2020.misp.json');
  if (!fs.existsSync(p)) { fail(`${rel(p)}: missing`); return; }
  let ev;
  try { ev = readJSON(p).Event; } catch (e) { fail(`${rel(p)}: unparseable — ${e.message}`); return; }
  if (!ev || !Array.isArray(ev.Object)) { fail(`${rel(p)}: no Event.Object array`); return; }
  const byName = Object.fromEntries(TEMPLATES.filter(fs.existsSync).map((t) => { const o = readJSON(t); return [o.name, o]; }));
  for (const o of ev.Object) {
    const t = byName[o.name];
    if (!t) { fail(`${rel(p)}: object ${o.name} has no template`); continue; }
    if (o.template_uuid !== t.uuid) fail(`${rel(p)}: object ${o.name} template_uuid ${o.template_uuid} != ${t.uuid}`);
    if (String(o.template_version) !== String(t.version)) fail(`${rel(p)}: object ${o.name} template_version ${o.template_version} != ${t.version}`);
    for (const a of o.Attribute || []) if (!t.attributes[a.object_relation]) fail(`${rel(p)}: ${o.name} has unknown relation ${a.object_relation}`);
  }
  const galaxy = readJSON(path.join(MISP, 'galaxy/clusters/tlctc.json'));
  const known = new Set(galaxy.values.map((v) => `misp-galaxy:${galaxy.type}="${v.value}"`));
  const tags = [...(ev.Tag || []), ...ev.Object.flatMap((o) => (o.Attribute || []).flatMap((a) => a.Tag || []))];
  if (!tags.length) fail(`${rel(p)}: no galaxy tags`);
  for (const t of tags) if (!known.has(t.name)) fail(`${rel(p)}: tag ${t.name} is not in the galaxy`);
  if (ev.Object.filter((o) => o.name === 'tlctc-attack-path').length !== 1) fail(`${rel(p)}: expected exactly one tlctc-attack-path object`);
}

function main() {
  const dict = readJSON(tax.DICT);
  checkTaxonomy(dict);
  checkTemplates(dict);
  checkExample();
  if (failures.length) {
    console.log(`INVALID — ${failures.length} problem(s):`);
    for (const f of failures) console.log('  ' + f);
    process.exit(1);
  }
  console.log('VALID — MISP taxonomy, object templates and example conform.');
}

module.exports = { compileMispSchema, sortKeys, failures, checkTaxonomy, checkTemplates, checkExample };
if (require.main === module) main();
