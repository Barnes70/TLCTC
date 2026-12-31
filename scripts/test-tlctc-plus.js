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
  assert.ok(blocks.length >= 17, `found ${blocks.length} blocks`);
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

test('grammar: the two bridges of #9', () => {
  ok('#9.1 ||[email][@External→@Org]|| + [DRE: C]');
  ok('TLCTC-09.20 ||[email][@External→@Org]|| + [BRE: BRE-FIN.11]');
  ok('#9.1 ||[messaging][@External→@Citizen]|| + [DRE: C] → #9.2 ||[messaging][@External→@Citizen]|| + [BRE: BRE-FIN.12]');
  ok('#9.1 ||[email][@External→@Org]|| → #4 + [SRE] → #9.2 ||[email][@External→@Org]||');
  ok('[Attempt: #9.2 ||[phone][@External→@Citizen]||]');
  assert.ok(grammar.match('ANNOTATED_9_PATH', '(#9.1 ||[web][@A→@B]|| + #9.2 ||[web][@A→@B]||) → #9.2 ||[phone][@A→@B]||'));
  assert.ok(!grammar.match('ANNOTATED_9_PATH', '(#9.1 ||[web][@A→@B]||)'));
  assert.ok(!grammar.match('ANNOTATED_9_PATH', '(#9.1 ||[web][@A→@B]|| + #4)'));
  bad('#9.1');
  bad('#9.3 ||[email][@External→@Org]||');
  bad('#9.1 ||[email][@External→@Org]|| + [DRE: C] → ? + [BRE: BRE-FIN.11]' + ' + [SRE]');
  assert.deepStrictEqual(pathClusters('#9.1 ||[a][@b→@c]|| → #4 → #9.2 ||[a][@b→@c]|| → #10 ||[a][@b→@c]||'), ['#9.1', '#4', '#9.2', '#10']);
});

test('path clusters: annotations and multipliers are not steps', () => {
  assert.deepStrictEqual(pathClusters('#9 ||[human][@External→@Org]|| →[Δt=?] … → (#1 → #7)×? → #10 ||[update][@V→@Org]||'), ['#9', '…', '#1', '#7', '#10']);
});

// A v0.12 example written back as v0.11: older framework version and SRE terms.
const v011 = (r) => { r.framework_version = '2.8'; r.tlctc_plus_version = '0.11'; if (r.sre) r.sre.kind = r.sre.kind === 'it_system' ? 'direct' : 'induced'; return r; };
const older = (r, v) => Object.assign(v011(r), { tlctc_plus_version: v });

test('the specification examples are valid', () => {
  assert.strictEqual(specExamples().length, 3);
  specExamples().forEach(accept);
});

test('compromise record: path syntax, V-1, V-2, V-6', () => {
  let r = example('compromise_record'); r.tlctc_path = 'banana'; reject(r, /not a TLCTC path/);
  r = example('compromise_record'); delete r.tlctc_steps; older(r, '0.10'); r.tlctc_path = '#9 ||[email][@External→@Org]||'; reject(r, /V-1/);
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

test('V-9: each #9.2 step has its own causal BRE and no DRE', () => {
  let r = example('pure_9_record'); assert.match(r.tlctc_anchor, /^#9\.2 /); accept(r);
  r.dre = [{ type: 'C', linked_to_step: 'step-1' }]; reject(r, /V-9/);
  r = example('pure_9_record'); delete r.bre_chain; r.averted_next = '#4'; reject(r, /V-9/);
  r = example('pure_9_record'); delete r.bre_chain.nodes[0].edge; reject(r, /V-9/);
  r = example('pure_9_record'); Object.assign(r.bre_chain.nodes[0], { code: 'BRE-REG.11', edge: 'normative' }); reject(r, /V-9/); // a duty is no payment
  r = example('compromise_record'); assert.match(r.tlctc_path, /#9\.2/); r.dre[0].linked_to_step = 'step-4'; reject(r, /V-9/);
  r = example('compromise_record'); r.bre_chain.nodes[1].linked_to_step = 'step-2'; reject(r, /V-9/);
  r = example('compromise_record'); delete r.bre_chain; reject(r, /V-9/);
  r = example('pure_9_record'); r.tlctc_anchor += ' → #9.2 ||[phone][@External→@Citizen]||'; r.tlctc_steps.push({ step_id: 'step-2', cluster: '#9.2' }); reject(r, /V-9.*step-2/);
  r.bre_chain.nodes.push({ code: 'BRE-FIN.17', label: 'Authorized Card Payment Made', edge: 'causal', linked_to_step: 'step-2' }); accept(r);
});

test('V-10: a #9.1 step says what it opened', () => {
  const nine1 = () => { const r = example('pure_9_record'); r.tlctc_anchor = r.tlctc_anchor.replace('#9.2', '#9.1'); r.tlctc_steps[0].cluster = '#9.1'; return r; };
  reject(nine1(), /V-10/); // a BRE alone does not say what was opened
  let r = nine1(); delete r.bre_chain; r.dre = [{ type: 'C', linked_to_step: 'step-1' }]; accept(r);
  r = nine1(); delete r.bre_chain; r.averted_next = '#7'; accept(r);
  r = nine1(); r.dre = [{ type: 'Ii', linked_to_step: 'step-1' }]; accept(r); // supplier bank details changed, payment follows
  r = nine1(); delete r.bre_chain; reject(r, /V-10/);
  r.tlctc_steps[0].description = 'Remote access granted; no use observed'; accept(r);
  older(r, '0.10'); r.tlctc_anchor = r.tlctc_anchor.replace('#9.1', '#9'); r.tlctc_steps[0].cluster = '#9'; reject(r); // V-5 of v0.10
});

test('V-11: steps are listed, every DRE names a classified step', () => {
  let r = example('pure_9_record'); delete r.tlctc_steps; reject(r, /tlctc_steps/);
  r = example('compromise_record'); delete r.tlctc_steps; reject(r, /tlctc_steps/);
  r = example('compromise_record'); delete r.dre[0].linked_to_step; reject(r, /linked_to_step/);
  const gap = () => { const x = example('compromise_record'); x.tlctc_path = x.tlctc_path.replace('→ #1 →', '→ ? →'); Object.assign(x.tlctc_steps[2], { cluster: '?', epistemic: 'unresolved' }); return x; };
  reject(gap(), /V-11/);
  r = gap(); r.dre.pop(); r.bre_chain.nodes.forEach((n) => delete n.linked_to_dre); accept(r);
  delete r.tlctc_steps[2].description; reject(r, /R-UNRES-8/);
  r = example('compromise_record'); delete r.tlctc_steps; r.dre.forEach((d) => delete d.linked_to_step);
  r = older(JSON.parse(JSON.stringify(r).replace(/#9\.[12]/g, '#9')), '0.10'); accept(r);
});

test('D-1, Δt and the .00 spelling', () => {
  let r = example('compromise_record'); r.bre_chain.nodes.push({ code: 'BRE-DATA.34', label: 'Recovery Dependent on Attacker', edge: 'causal' }); reject(r, /D-1/);
  r.dre.push({ type: 'Ac', linked_to_step: 'step-3' }); accept(r);
  r = example('compromise_record'); delete r.bre_chain.nodes[0].edge; r.bre_chain.nodes[0].delta_t = '1h'; reject(r, /delta_t/);
  r = example('compromise_record'); r.tlctc_steps[1].cluster = 'TLCTC-04.00'; accept(r);
  r.tlctc_steps[1].cluster = 'TLCTC-05.00'; reject(r, /differ from the path/);
});

test('V-5 and V-10: an undivided #9 needs a DRE, a BRE, averted_next or a description', () => {
  const nine = () => JSON.parse(JSON.stringify(example('pure_9_record')).replace(/#9\.2/g, '#9'));
  let r = nine(); accept(r);
  delete r.bre_chain.nodes[0].linked_to_step; accept(r); // the link is optional outside #9.2
  delete r.bre_chain; delete r.tlctc_steps[0].description; reject(r, /V-5/);
  r.tlctc_steps[0].description = '   '; reject(r, /V-5/);
  r.tlctc_steps[0].description = 'Acted on the message; what was opened is not known yet'; accept(r);
});

test('D-1: a BRE-DATA code needs its own refinement or the parent', () => {
  const rec = (code, dre, link) => { const r = example('compromise_record'); r.dre = [{ type: dre, linked_to_step: 'step-3' }]; r.bre_chain.nodes = r.bre_chain.nodes.filter((n) => n.linked_to_step === 'step-4'); r.bre_chain.nodes.push({ code, label: 'x', edge: 'causal', ...(link ? { linked_to_dre: link } : {}) }); return r; };
  accept(rec('BRE-DATA.34', 'Ac')); accept(rec('BRE-DATA.34', 'A')); reject(rec('BRE-DATA.34', 'Av'), /D-1/);
  accept(rec('BRE-DATA.21', 'Ii')); reject(rec('BRE-DATA.21', 'If'), /D-1/); reject(rec('BRE-DATA.24', 'Ii'), /D-1/);
  accept(rec('BRE-DATA.31', 'Av')); reject(rec('BRE-DATA.32', 'Ac'), /D-1/); accept(rec('BRE-DATA.11', 'C', 'C'));
  reject(rec('BRE-DATA.11', 'C', 'Ac'), /linked_to_dre/);
  reject(rec('BRE-SVC.11', 'Ac', 'C'), /linked_to_dre/); // names a DRE the record does not have
});

test('V-9: a duty does not count, a payment by #9.2 has no DRE behind it', () => {
  let r = example('pure_9_record'); r.bre_chain.nodes[0].code = 'BRE-REG.11'; reject(r, /V-9/);
  r = example('compromise_record'); r.bre_chain.nodes.find((n) => n.linked_to_step === 'step-4').linked_to_dre = 'If'; reject(r, /V-9/);
});

test('grammar: a Pattern on a parallel group of #9 steps', () => {
  const g = '(#9.2 ||[web][@A→@B]|| + #9.1 ||[web][@A→@B]|| + [DRE: C])';
  ok(g + ' [Pattern: PATTERN-FIN.16] + [BRE: BRE-FIN.17]');
  assert.ok(grammar.match('ANNOTATED_9_PATH', g + ' [Pattern: PATTERN-FIN.16]'));
  assert.ok(!grammar.match('ANNOTATED_9_PATH', g + ' + [DRE: C]')); // a DRE belongs to one step
});

test('one act, both bridges: a parallel pure #9 record', () => {
  const r = example('pure_9_record');
  r.tlctc_anchor = '(#9.1 ||[web][@External→@Citizen]|| + #9.2 ||[web][@External→@Citizen]||)';
  r.tlctc_steps = [{ step_id: 'step-1', cluster: '#9.1' }, { step_id: 'step-2', cluster: '#9.2' }];
  r.dre = [{ type: 'C', linked_to_step: 'step-1' }];
  r.bre_chain.nodes[0].linked_to_step = 'step-2';
  accept(r);
});

test('both bridges in one pure #9 record; both spellings agree', () => {
  const r = example('pure_9_record');
  r.tlctc_anchor = '#9.1 ||[messaging][@External→@Citizen]|| → #9.2 ||[messaging][@External→@Citizen]||';
  r.tlctc_steps = [{ step_id: 'step-1', cluster: 'TLCTC-09.10' }, { step_id: 'step-2', cluster: '#9.2' }];
  r.dre = [{ type: 'C', linked_to_step: 'step-1' }];
  r.bre_chain.nodes[0].linked_to_step = 'step-2';
  accept(r);
  const old = older(copy(r), '0.10'); reject(old, /0\.11/);
  r.tlctc_steps.reverse(); reject(r, /differ from the path/);
});

test('an undivided #9 stays valid; undefined bridges do not', () => {
  let r = example('pure_9_record'); r.tlctc_anchor = r.tlctc_anchor.replace('#9.2', '#9'); r.tlctc_steps[0].cluster = '#9'; accept(r);
  older(r, '0.10'); accept(r);
  r = example('pure_9_record'); r.tlctc_anchor = r.tlctc_anchor.replace('#9.2', 'TLCTC-09.30'); r.tlctc_steps[0].cluster = 'TLCTC-09.30'; reject(r, /not a defined bridge/);
});

test('complete v0.9 records stay valid; the two versions do not mix', () => {
  const v09 = (r) => Object.assign(v011(r), { framework_version: '2.7', tlctc_plus_version: '0.9' });
  const plain9 = (r) => JSON.parse(JSON.stringify(r).replace(/#9\.[12]/g, '#9'));
  const nearMiss = v09(plain9(example('attempt_record'))); nearMiss.record_type = 'near_miss_record'; accept(nearMiss);
  const withParent = v09(plain9(example('compromise_record')));
  withParent.bre_chain.nodes[1].parent = 'BRE-ENT.13';
  withParent.tlctc_path = '#9 ||[email][@External→@Org]|| + [DRE: C] → #4 + [SRE] → #1 → #9 ||[email][@External→@Org]||';
  accept(withParent);
  const v010 = older(plain9(example('compromise_record')), '0.10'); accept(v010);

  let r = copy(withParent); Object.assign(r, { framework_version: '2.8', tlctc_plus_version: '0.10' }); reject(r);
  r = example('attempt_record'); r.record_type = 'near_miss_record'; reject(r);
  r = v09(example('attempt_record')); reject(r);
  r = example('compromise_record'); r.framework_version = '2.7'; reject(r);
});

test('v0.12: a stopped payment is a #9.2 step with averted_next (§4.3)', () => {
  const stopped = () => { const r = example('pure_9_record'); delete r.bre_chain; delete r.impact; r.averted_next = 'BRE-FIN.11'; return r; };
  let r = stopped(); accept(r);
  r.bre_chain = { expression: 'BRE-REG.11', nodes: [{ code: 'BRE-REG.11', label: 'Mandatory Notification Obligation Arisen', edge: 'normative' }] }; accept(r); // still a near miss
  r = stopped(); r.averted_next = '#4'; reject(r, /V-9/); // an averted sign-in says nothing about the payment
  r = stopped(); r.averted_next = 'BRE-FIN.21'; reject(r); // a payment the attacker makes is no #9.2
  r = stopped(); r.averted_next = 'BRE-SVC.11'; reject(r);
  r = example('pure_9_record'); r.averted_next = 'BRE-FIN.11'; reject(r, /both stopped and recorded/);
  r = example('pure_9_record'); r.tlctc_anchor = r.tlctc_anchor.replace('#9.2', '#9.1'); r.tlctc_steps[0].cluster = '#9.1'; delete r.bre_chain; r.averted_next = 'BRE-FIN.11'; reject(r, /V-8/);
  r = example('attempt_record'); r.averted_next = 'BRE-FIN.11'; reject(r);
});

test('v0.12: a payment stopped in the middle of a path stands on its step', () => {
  const r = example('pure_9_record');
  r.tlctc_anchor = '#9.2 ||[messaging][@External→@Citizen]|| → #9.1 ||[messaging][@External→@Citizen]||';
  r.tlctc_steps = [{ step_id: 'step-1', cluster: '#9.2' }, { step_id: 'step-2', cluster: '#9.1' }];
  r.dre = [{ type: 'C', linked_to_step: 'step-2' }]; delete r.bre_chain; delete r.impact;
  r.averted_next = '#4'; reject(r, /V-9/);
  r.tlctc_steps[0].averted_next = 'BRE-FIN.11'; accept(r);
  r.tlctc_steps[1].averted_next = 'BRE-FIN.11'; reject(r, /V-8/);
});

test('v0.12: a payment with an unknown outcome has a BRE with status open', () => {
  const r = example('pure_9_record'); delete r.impact; r.bre_chain.nodes[0].status = 'open'; accept(r);
});

test('v0.12: an approved prompt carries If, a #9.2 step never does', () => {
  const r = example('pure_9_record');
  r.tlctc_anchor = r.tlctc_anchor.replace('#9.2', '#9.1'); r.tlctc_steps[0].cluster = '#9.1'; delete r.bre_chain; delete r.impact;
  r.dre = [{ type: 'If', linked_to_step: 'step-1' }]; accept(r);
  const p = example('pure_9_record'); p.dre = [{ type: 'If', linked_to_step: 'step-1' }]; reject(p, /V-9/);
});

test('v0.11 records stay valid under their own rules; the versions do not mix', () => {
  specExamples().map(copy).map(v011).forEach(accept);
  let r = v011(example('pure_9_record')); delete r.bre_chain; r.averted_next = 'BRE-FIN.11'; reject(r, /V-8/);
  r = example('pure_9_record'); r.sre.kind = 'induced'; reject(r);
  r = v011(example('pure_9_record')); r.sre.kind = 'human_system'; reject(r);
  r = example('compromise_record'); r.sre.kind = 'human_system'; reject(r);
  r = example('pure_9_record'); r.framework_version = '2.8'; reject(r);
  r = v011(example('pure_9_record')); r.framework_version = '2.9'; reject(r);
  r = v011(example('pure_9_record')); r.framework_version = '2.7'; reject(r);
});

test('grammar: a stopped payment needs no BRE in the notation', () => {
  ok('#9.2 ||[email][@External→@Org]|| [Pattern: PATTERN-FIN.25 CEO / Executive Impersonation]');
  ok('#9.1 ||[email][@External→@Org]|| + [DRE: If] → #1 + [SRE] + [DRE: C]');
});
