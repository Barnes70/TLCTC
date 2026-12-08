'use strict';
// Layer-3 schema: the v2.8 replication_group sequence item (core §7; R-REPL-1..8).
// Run: node --test scripts/test-replication-schema.js
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ROOT = path.resolve(__dirname, '..');
const schema = require(path.join(ROOT, 'json-schemas/layer-3/tlctc-attack-path.schema.json'));
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

const record = (group) => ({
  metadata: { incident_id: 'TEST-REPL', analyst_confidence: 'high', tlctc_version: '2.8' },
  path_sequence: [{ step_id: 's1', cluster: '#1' }, group],
});
const group = (multiplier, steps, extra = {}) => ({
  mode: 'replicated', multiplier, notes: 'test', ...extra,
  steps: steps || [{ step_id: 'g1', cluster: '#1' }, { step_id: 'g2', cluster: '#7', fec_executed: true }],
});

test('accepts exact, approximate, unknown and recursive groups', () => {
  for (const m of [{ kind: 'exact', count: 2000 }, { kind: 'approximate', count: 2000 }, { kind: 'unknown' },
    { kind: 'recursive', generation_delta_t: '~12h', generations: '~5' }]) {
    assert.ok(validate(record(group(m))), JSON.stringify(validate.errors));
  }
});

test('rejects a count that does not fit the kind', () => {
  assert.ok(!validate(record(group({ kind: 'exact' }))));
  assert.ok(!validate(record(group({ kind: 'exact', count: 1 }))));
  assert.ok(!validate(record(group({ kind: 'recursive', count: 5 }))));
  assert.ok(!validate(record(group({ kind: 'exact', count: 5, generation_delta_t: '1h' }))));
});

test('rejects unresolved and nested items, and a group without notes', () => {
  assert.ok(!validate(record(group({ kind: 'unknown' }, [{ step_id: 'u1', status: 'unresolved', unresolved_type: 'single', notes: 'x' }]))));
  assert.ok(!validate(record(group({ kind: 'unknown' }, [group({ kind: 'recursive' })]))));
  const g = group({ kind: 'unknown' }); delete g.notes;
  assert.ok(!validate(record(g)));
});

test('rejects an unresolved member inside an inner parallel group (R-REPL-2; final review I-1)', () => {
  const inner = { mode: 'parallel', steps: [{ step_id: 'g1', cluster: '#1' }, { step_id: 'u1', status: 'unresolved', unresolved_type: 'single', notes: 'x' }] };
  assert.ok(!validate(record(group({ kind: 'unknown' }, [inner, { step_id: 'g2', cluster: '#7', fec_executed: true }]))));
});

test('a body of one parallel group is the JSON form of (#1 + #7)×N and stays legal', () => {
  const inner = { mode: 'parallel', steps: [{ step_id: 'g1', cluster: '#1' }, { step_id: 'g2', cluster: '#7', fec_executed: true }] };
  assert.ok(validate(record(group({ kind: 'exact', count: 3 }, [inner]))), JSON.stringify(validate.errors));
});
