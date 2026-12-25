'use strict';
// TLCTC+ grammar, record schema and validator. Run: node --test scripts/test-tlctc-plus.js
const test = require('node:test');
const assert = require('node:assert');
const { checkRecord, pathClusters, specExamples, specText, grammar } = require('./validate-tlctc-plus');

const copy = (o) => JSON.parse(JSON.stringify(o));
const example = (type) => copy(specExamples().find((r) => r.record_type === type));
const accept = (r) => assert.deepStrictEqual(checkRecord(r), []);
const reject = (r, why) => { const e = checkRecord(r); assert.ok(e.length, 'should be rejected'); if (why) assert.match(e.join('\n'), why); };
const ok = (s) => assert.ok(grammar.match('TLCTC_PLUS_RECORD', s), `should parse: ${s}`);
const bad = (s) => assert.ok(!grammar.match('TLCTC_PLUS_RECORD', s), `should not parse: ${s}`);

test('grammar: every rule is defined', () => assert.deepStrictEqual(grammar.undefinedRules, []));

test('grammar: every notation example of §19 parses', () => {
  const text = specText();
  const s19 = text.slice(text.search(/^# 19\./m), text.search(/^# 20\./m));
  const blocks = [...s19.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1].replace(/\s*\n\s*/g, ' ').trim());
  assert.ok(blocks.length >= 14, `found ${blocks.length} blocks`);
  blocks.forEach(ok);
});

test('grammar: groups', () => {
  ok('#4 + [SRE] → (#1 → #7 + [DRE: Ac])×?');
  ok('#4 + [SRE] → (#1 → #7)×~300 + [DRE: Ac]');
  ok('(#2 → #7)×*[Δt=~12h/gen][gen=?] + [SRE]');
  ok('(#4 + [DRE: C] + #7) + [SRE]');
  ok('((#1 + #4) → #7 + [DRE: Ac])×2 + [SRE]');
  bad('(#1 → #7)');
  bad('(#1 → #7)×1');
  bad('((#1 → #7)×3 → #4)×4');
  bad('(? → #7)×5');
  bad('(#1 + [SRE] → #7)×40'); // the marker sits on the group (V-2)
});

test('grammar: boundaries, codes and attempts', () => {
  ok('#4 + [SRE] + [BRE: BRE-3P.11 Supplier Outage]');
  ok('#4 + [SRE] + [Impact: IMPACT-OPS.11 Outage = 4 hours + IMPACT-FIN.11 Loss = EUR 180,000]');
  bad('#10 → #7 + [SRE]');
  bad('? + [DRE: C]');
  bad('[Attempt: ?]');
  bad('[Attempt: #2] + [DRE: C]');
});

test('path clusters: annotations and multipliers are not steps', () => {
  assert.deepStrictEqual(pathClusters('#9 ||[human][@External→@Org]|| →[Δt=?] … → (#1 → #7)×? → #10 ||[update][@V→@Org]||'), ['#9', '…', '#1', '#7', '#10']);
});

test('the specification examples are valid', () => {
  assert.strictEqual(specExamples().length, 3);
  specExamples().forEach(accept);
});

test('compromise record: path syntax, V-1, V-2, V-6', () => {
  let r = example('compromise_record'); r.tlctc_path = 'banana'; reject(r, /not a TLCTC path/);
  r = example('compromise_record'); delete r.tlctc_steps; r.tlctc_path = '#9 ||[email][@External→@Org]||'; reject(r, /V-1/);
  r = example('compromise_record'); r.tlctc_path += ' + [SRE]'; reject(r, /pure cause path/);
  r = example('compromise_record'); r.tlctc_path += ' → #1'; reject(r, /differ from the path/);
  r = example('compromise_record'); r.sre.linked_to_step = 'step-1'; reject(r, /V-2/);
  r = example('compromise_record'); r.sre.reporting_pivot_step = 'step-99'; reject(r, /V-6/);
  r = example('compromise_record'); r.dre = [{ type: 'C', linked_to_step: 'nope' }]; reject(r, /not in tlctc_steps/);
  r = example('compromise_record'); r.tlctc_steps = [r.tlctc_steps[0]]; reject(r);
});

test('BRE edges: no Δt on a normative edge', () => {
  const r = example('compromise_record');
  Object.assign(r.bre_chain.nodes[0], { edge: 'normative', delta_t: '24h' });
  reject(r);
});

test('pure #9 and attempt records carry no longer path', () => {
  let r = example('pure_9_record'); r.tlctc_path = '#9 ||[a][@b→@c]|| → #4'; reject(r);
  r = example('attempt_record'); r.tlctc_steps = [{ step_id: 's1', cluster: '#2' }]; reject(r);
  r = example('attempt_record'); r.attempted_step = '#2 → #7'; reject(r, /attempted_step/);
  r = example('attempt_record'); r.attempted_step = '#2'; accept(r);
});

test('complete v0.9 records stay valid; the two versions do not mix', () => {
  const v09 = (r) => Object.assign(r, { framework_version: '2.7', tlctc_plus_version: '0.9' });
  const nearMiss = v09(example('attempt_record')); nearMiss.record_type = 'near_miss_record'; accept(nearMiss);
  const withParent = v09(example('compromise_record'));
  for (const n of withParent.bre_chain.nodes) if (n.parents) { n.parent = n.parents[0]; delete n.parents; }
  assert.ok(withParent.bre_chain.nodes.some((n) => n.parent));
  withParent.tlctc_path = '#9 ||[email][@External→@Org]|| + [DRE: C] → #4 + [SRE]';
  accept(withParent);

  let r = copy(withParent); Object.assign(r, { framework_version: '2.8', tlctc_plus_version: '0.10' }); reject(r);
  r = example('attempt_record'); r.record_type = 'near_miss_record'; reject(r);
  r = v09(example('attempt_record')); reject(r);
  r = example('compromise_record'); r.framework_version = '2.7'; reject(r);
});
