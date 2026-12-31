'use strict';
// Tests for the consequence-chain canon (v2.7 change items C1–C5; v2.8 and v2.9 change records).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ROOT = path.resolve(__dirname, '..');
const load = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const schema = load('json-schemas/layer-1/tlctc-framework.schema.json');
const fw = load('json-schemas/layer-1/tlctc-framework.v2.9.json');

function compile() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(schema);
}

test('v2.9 dictionary validates against the schema', () => {
  const v = compile();
  assert.ok(v(fw), JSON.stringify(v.errors, null, 2));
});

test('v2.8 dictionary still validates (frozen record)', () => {
  const v = compile();
  assert.ok(v(load('json-schemas/layer-1/tlctc-framework.v2.8.json')), JSON.stringify(v.errors, null, 2));
});

test('v2.7 dictionary still validates (frozen record)', () => {
  const v = compile();
  assert.ok(v(load('json-schemas/layer-1/tlctc-framework.v2.7.json')), JSON.stringify(v.errors, null, 2));
});

test('v2.6 dictionary still validates (schema change is additive)', () => {
  const v = compile();
  assert.ok(v(load('json-schemas/layer-1/tlctc-framework.v2.6.json')), JSON.stringify(v.errors, null, 2));
});

test('causal edges carry a Δt, normative edges do not', () => {
  const edges = fw.consequence_chain.edges;
  assert.deepStrictEqual(edges.map((e) => [e.kind, e.delta_t]), [['causal', true], ['normative', false]]);
});

test('schema rejects a normative edge that claims a Δt', () => {
  const bad = structuredClone(fw);
  bad.consequence_chain.edges.find((e) => e.kind === 'normative').delta_t = true;
  assert.strictEqual(compile()(bad), false);
});

test('a BRE can be entered directly, without a cluster', () => {
  const bre = fw.consequence_chain.entry_points.filter((p) => p.altitude === 'BRE');
  assert.strictEqual(bre.length, 1);
  assert.strictEqual(bre[0].cluster_applies, false);
});

test('a normative edge reaches a BRE from any event that meets the norm, including the SRE (v2.8 C2)', () => {
  const d = fw.consequence_chain.business_risk_event.definition;
  assert.match(d, /normative edge from any event that meets a norm's condition/);
  assert.match(d, /System Risk Event/);
  assert.doesNotMatch(d, /reached from a Data Risk Event or a preceding Business Risk Event by a causal edge .* or by a normative edge/);
  assert.ok(fw.consequence_chain.business_risk_event.examples.some((e) => /SRE/.test(e)), 'an example of a duty arising at the SRE');
  assert.ok(fw.changes_from_v2_7.some((c) => c.id === 'C2'), 'change record C2');
});

test('BRE definition names both edge kinds', () => {
  const d = fw.consequence_chain.business_risk_event.definition;
  assert.match(d, /causal edge/);
  assert.match(d, /normative edge/);
  assert.doesNotMatch(d, /triggered by/);
});

test('compromise no longer claims the detection window for its type alone (C1)', () => {
  const d = fw.system_risk_event.types[0].definition;
  assert.ok(!d.includes('the detection-and-intervention window between compromise and any Data Risk Event exists only for this type'));
  assert.match(d, /causal Δt/);
});

test('v2.9 change record is changes_from_v2_8; the v2.7 record keeps C1–C5', () => {
  assert.strictEqual(fw.metadata.tlctc_version, '2.9');
  assert.deepStrictEqual(fw.changes_from_v2_8.map((c) => c.id), ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']);
  assert.strictEqual(fw.changes_from_v2_6, undefined);
  assert.ok(Array.isArray(fw.changes_from_v2_7));
  const v27 = load('json-schemas/layer-1/tlctc-framework.v2.7.json');
  assert.deepStrictEqual(v27.changes_from_v2_6.map((c) => c.id), ['C1', 'C2', 'C3', 'C4', 'C5']);
});

test('the DRE stopping rule reads the record\'s present standing, never the story (C4)', () => {
  const r = fw.data_risk_events.stopping_rule;
  assert.match(r, /present standing/);
  assert.match(r, /never by the story of how it came to be in that state/);
  assert.doesNotMatch(r, /inspecting the record itself/);
});

test('#9 has exactly two bridges; #9.2 is fraud or extortion, not cyber (v2.9 C1)', () => {
  const sub = fw.clusters['#9'].operational_sub_threats;
  assert.deepStrictEqual(sub.map((x) => x.id), ['TLCTC-09.10', 'TLCTC-09.20']);
  assert.deepStrictEqual(sub.map((x) => x.register), ['cyber', 'fraud-or-extortion']);
  assert.match(JSON.stringify(fw), /"TLCTC-09\.20":"fraud-or-extortion"/);
});

test('System Compromise has two types; only #9 records a Human System Compromise (v2.9 C2)', () => {
  const sub = fw.system_risk_event.types[0].subtypes;
  assert.deepStrictEqual(sub.map((x) => x.subtype_id), ['it_system_compromise', 'human_system_compromise']);
  assert.deepStrictEqual(sub[1].recorded_by, ['#9']);
  assert.strictEqual(new Set(sub.flatMap((x) => x.recorded_by)).size, 10);
});
