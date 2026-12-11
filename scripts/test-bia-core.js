#!/usr/bin/env node
// Unit tests for tools/lib/bia-core.js — the Business Impact Analysis tool: "in my words" outline,
// CIIAA ratings with Av/Ac time profiles, MTPD/RTO, and maximum-rule inheritance to the data
// and system layers.
// Run: node --test scripts/test-bia-core.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../tools/lib/bia-core.js');

const OUTLINE = [
  'Payments',
  '  Order execution',
  '    Execute payment: customer payment instruction, account balance',
  '  Reporting',
  '    Customer statement: account balance',
  '// a comment',
  'Generic: Core processes',
  '  HR',
  '    Payroll: employee master data',
].join('\n');

function built(text = OUTLINE) {
  const { tree, errors } = B.parseOutline(text);
  assert.deepEqual(errors, []);
  return B.mergeOutline(B.emptyModel(), tree).model;
}
const fnId = (m, name) => m.functions.find((f) => f.name === name).id;
const infoId = (m, name) => m.information.find((i) => i.name === name).id;
function rate(m, fn, info, code, extra) {
  const f = fnId(m, fn); const i = infoId(m, info);
  m.ratings[B.ratingKey(f, i, code)] = { functionId: f, infoId: i, code, text: '', textEdited: false, cls: null, profile: {}, rto: null, rationale: '', tags: [], quant: {}, ...extra };
}

// ─── outline ─────────────────────────────────────────────────────────────────────

test('parseOutline: three levels, generic group, comments, information lists', () => {
  const { tree, errors } = B.parseOutline(OUTLINE);
  assert.deepEqual(errors, []);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].kind, 'product');
  assert.equal(tree[1].kind, 'generic');
  assert.equal(tree[1].name, 'Core processes');
  assert.deepEqual(tree[0].processes[0].functions[0].info, ['customer payment instruction', 'account balance']);
});

test('parseOutline: tabs, 4-space indent and bullets parse alike', () => {
  const a = B.parseOutline('P\n\tQ\n\t\tF: x').tree;
  const b = B.parseOutline('- P\n    - Q\n        - F: x').tree;
  assert.equal(a[0].processes[0].functions[0].name, 'F');
  assert.equal(b[0].processes[0].functions[0].name, 'F');
  assert.deepEqual(b[0].processes[0].functions[0].info, ['x']);
});

test('parseOutline: errors carry line numbers', () => {
  const { errors } = B.parseOutline('P\n  Q\n    F\n      too deep');
  assert.equal(errors[0].line, 4);
  assert.match(errors[0].msg, /too deep/);
  assert.equal(B.parseOutline('P\n  Q: info here').errors[0].line, 2);
  assert.equal(B.parseOutline('P: x').errors[0].line, 1);
  assert.equal(B.parseOutline('P\n    Q\n  R').errors[0].line, 3); // dedent to a column no line above used
});

test('parseOutline: stage marker sets the stage; unknown marker is an error', () => {
  const { tree } = B.parseOutline('P\n  Daily close [pos]\n  Order execution');
  assert.equal(tree[0].processes[0].name, 'Daily close');
  assert.equal(tree[0].processes[0].stage, 'pos');
  assert.match(B.parseOutline('P\n  X [nope]').errors[0].msg, /unknown marker/);
});

test('mergeOutline: stage from marker or keywords; information shared by name', () => {
  const m = built(OUTLINE + '\n  Onboarding\n    Open account: customer payment instruction');
  assert.equal(m.processes.find((p) => p.name === 'Order execution').stage, 'ord');
  assert.equal(m.processes.find((p) => p.name === 'Reporting').stage, 'rep');
  assert.equal(m.processes.find((p) => p.name === 'HR').stage, null); // generic: no lifecycle stage
  assert.equal(m.information.filter((i) => i.name === 'customer payment instruction').length, 1);
});

test('mergeOutline: idempotent, never deletes', () => {
  const m1 = built();
  const { tree } = B.parseOutline(OUTLINE);
  const { model: m2, added } = B.mergeOutline(m1, tree);
  assert.deepEqual(added, { products: 0, processes: 0, functions: 0, information: 0, uses: 0 });
  assert.equal(m2.functions.length, m1.functions.length);
  const { model: m3 } = B.mergeOutline(m1, B.parseOutline('Payments').tree);
  assert.equal(m3.functions.length, m1.functions.length);
});

test('modelToOutline round-trips, keeping a stage the keywords would not find', () => {
  const m = built('P\n  Daily close [pos]\n    Close books: ledger');
  const text = B.modelToOutline(m);
  assert.match(text, /Daily close \[pos\]/);
  const again = B.mergeOutline(B.emptyModel(), B.parseOutline(text).tree).model;
  assert.equal(again.processes[0].stage, 'pos');
  assert.equal(B.modelToOutline(again), text);
});

// ─── event text ──────────────────────────────────────────────────────────────────

test('eventText fills the template; lint flags causes and actors, not business terms', () => {
  assert.equal(B.eventText('Av', 'Execute payment', 'account balance'), 'Account balance unavailable to Execute payment');
  assert.match(B.eventText('If', 'Execute payment', 'customer payment instruction'), /whose claimed origin is false/);
  for (const code of B.CODES) assert.deepEqual(B.lintEventText(B.eventText(code, 'f', 'i')), []);
  assert.deepEqual(B.lintEventText('Hacker deploys ransomware'), ['hacker', 'ransomware']);
  assert.deepEqual(B.lintEventText('Fraudulent payment instruction executed as the customer\'s'), []);
});

// ─── profiles, MTPD, RTO ─────────────────────────────────────────────────────────

const P = (s) => Object.fromEntries(B.WINDOWS.map((w, i) => [w, s[i]]));

test('profile: monotonic and complete', () => {
  assert.ok(B.isMonotonic(P('EDCBA')));
  assert.ok(!B.isMonotonic(P('EDBCA')));
  assert.ok(B.profileComplete(P('DDCBA')));
  assert.ok(!B.profileComplete({ '1h': 'E' }));
  assert.ok(!B.profileComplete(P('EDBCA')));
  assert.equal(B.profileWorst(P('EDCBB')), 'B');
});

test('MTPD: first window reaching the threshold; "> 1 w" when none does', () => {
  assert.equal(B.mtpdIndex(P('EDCBA'), 'B'), 3);
  assert.equal(B.mtpdLabel(3), '< 3 d');
  assert.equal(B.mtpdIndex(P('EDCBA'), 'A'), 4);
  assert.equal(B.mtpdIndex(P('EDCBA'), 'C'), 2);
  assert.equal(B.mtpdIndex(P('EEDDC'), 'B'), 5);
  assert.equal(B.mtpdLabel(5), '> 1 w');
  assert.equal(B.mtpdIndex({}, 'B'), null);
});

test('RTO: defaults to the window before the MTPD, must stay below it', () => {
  assert.equal(B.defaultRto(P('EDCBA'), 'B'), '1d');
  assert.equal(B.defaultRto(P('BBAAA'), 'B'), '<1h');
  assert.equal(B.defaultRto(P('EEEEE'), 'B'), null);
  assert.ok(B.rtoValid('4h', P('EDCBA'), 'B'));
  assert.ok(!B.rtoValid('3d', P('EDCBA'), 'B'));
});

test('ratingDone: NR counts as rated; profile needs all five windows', () => {
  assert.ok(B.ratingDone({ code: 'C', cls: 'B' }));
  assert.ok(B.ratingDone({ code: 'Av', cls: 'NR', profile: {} }));
  assert.ok(!B.ratingDone({ code: 'Av', cls: null, profile: { '1h': 'E' } }));
  assert.ok(!B.ratingDone({ code: 'Ii', cls: null }));
});

test('suggestClass and quantMismatch (mature mode)', () => {
  const scale = B.DEFAULT_SCALE.map((s, i) => ({ ...s, amount: [10e6, 1e6, 100e3, 10e3, 0][i] }));
  assert.equal(B.suggestClass(2e6, scale), 'B');
  assert.equal(B.suggestClass(500, scale), 'E');
  assert.equal(B.suggestClass(2e6, B.DEFAULT_SCALE), null);
  assert.deepEqual(B.quantMismatch({ code: 'C', cls: 'D', quant: { loss: 2e6 } }, scale), [{ window: null, set: 'D', suggested: 'B' }]);
  assert.equal(B.quantMismatch({ code: 'Av', cls: null, profile: P('EDCBA'), quant: { lossByWindow: { '1d': 150e3 } } }, scale).length, 0);
});

// ─── inheritance ─────────────────────────────────────────────────────────────────

test('information inherits the maximum per code, with "set by"', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Ii', { cls: 'B' });
  rate(m, 'Customer statement', 'account balance', 'Ii', { cls: 'D' });
  rate(m, 'Customer statement', 'account balance', 'C', { cls: 'NR' });
  const inh = B.inheritInformation(m)[infoId(m, 'account balance')];
  assert.equal(inh.codes.Ii.cls, 'B');
  assert.deepEqual(inh.codes.Ii.setBy, [fnId(m, 'Execute payment')]);
  assert.equal(inh.codes.C.cls, 'NR');
  assert.deepEqual(inh.codes.C.setBy, []);
  assert.equal(inh.codes.If.cls, null);
  assert.equal(inh.usedBy.length, 2);
});

test('information inherits Av/Ac per window', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EEDCB') });
  rate(m, 'Customer statement', 'account balance', 'Av', { profile: P('DDDDD') });
  const av = B.inheritInformation(m)[infoId(m, 'account balance')].codes.Av;
  assert.deepEqual(av.profile, P('DDDCB'));
  assert.equal(av.cls, 'B');
  assert.equal(B.mtpdIndex(av.profile, 'B'), 4);
});

test('override raises; it lowers only with a reason and against the current inherited value', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'C' });
  rate(m, 'Execute payment', 'account balance', 'Ii', { cls: 'B' });
  const id = infoId(m, 'account balance');
  const info = m.information.find((i) => i.id === id);
  // raise (cumulation): kept, with or without a stamp
  info.override = { C: { cls: 'A', reason: 'bank secrecy' }, Ii: { cls: 'E', reason: 'holds only the balance date' } };
  let codes = B.inheritInformation(m)[id].codes;
  assert.equal(codes.C.cls, 'A');
  assert.equal(codes.C.inheritedCls, 'C');
  assert.ok(codes.C.overridden && codes.C.raised && !codes.C.stale);
  assert.equal(codes.C.reason, 'bank secrecy');
  // lower without a stamp (an old file): held until confirmed, the maximum holds
  assert.equal(codes.Ii.cls, 'B');
  assert.equal(codes.Ii.lowerHeld, 'stale');
  assert.ok(codes.Ii.stale && !codes.Ii.overridden && !codes.Ii.overrideNoEffect);
  // confirmed against the inherited value (distribution): applied
  info.override.Ii.from = B.overrideFrom('Ii', codes.Ii);
  assert.deepEqual(info.override.Ii.from, { cls: 'B' });
  codes = B.inheritInformation(m)[id].codes;
  assert.equal(codes.Ii.cls, 'E');
  assert.ok(codes.Ii.lowered && codes.Ii.overridden && !codes.Ii.raised && codes.Ii.lowerHeld === null);
  assert.equal(codes.Ii.inheritedCls, 'B');
  // no reason: held
  info.override.Ii.reason = '  ';
  assert.equal(B.inheritInformation(m)[id].codes.Ii.lowerHeld, 'reason');
  assert.equal(B.inheritInformation(m)[id].codes.Ii.cls, 'B');
  info.override.Ii.reason = 'holds only the balance date';
  // the inherited value rises: the lowering is suspended for review, the new maximum holds
  rate(m, 'Customer statement', 'account balance', 'Ii', { cls: 'A' });
  codes = B.inheritInformation(m)[id].codes;
  assert.equal(codes.Ii.cls, 'A');
  assert.ok(codes.Ii.stale && codes.Ii.lowerHeld === 'stale');
  // the same class as inherited: no effect
  info.override.Ii = { cls: 'A', reason: 'x', from: { cls: 'A' } };
  assert.ok(B.inheritInformation(m)[id].codes.Ii.overrideNoEffect);
  // a lowered data object passes the lower value on: the system inherits it
  info.override.Ii = { cls: 'D', reason: 'scope', from: { cls: 'A' } };
  m.dataObjects.push({ id: 'BAL', name: 'BAL', desc: '', itServiceId: null, realises: [id], override: {} });
  m.systems.push({ id: 'core', name: 'core', desc: '', type: 'application', owner: '', sphere: '@Org', itServiceId: null, data: [{ dataId: 'BAL', role: 'stores' }], runsOn: [], roles: {}, override: {} });
  assert.equal(B.inheritSystems(m).core.codes.Ii.cls, 'D');
  // normalise keeps the stamp; the register lists every override with its state
  const n = B.normalise(m);
  assert.deepEqual(n.information.find((i) => i.id === id).override.Ii, { cls: 'D', reason: 'scope', from: { cls: 'A' } });
  const rows = B.overrideRegister(n);
  assert.deepEqual(rows.map((r) => [r.layer, r.code, r.direction, r.state]), [['information', 'C', 'raise', 'applied'], ['information', 'Ii', 'lower', 'applied']]);
  assert.equal(rows[1].inheritedCls, 'A');
  assert.equal(rows[1].cls, 'D');
});

test('profile override lowers windows only when confirmed, and stays monotonic', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EEDCB') });
  const id = infoId(m, 'account balance');
  const info = m.information.find((i) => i.id === id);
  info.override = { Av: { profile: { '1d': 'E', '3d': 'D', '1w': 'C' }, reason: 'a copy is kept in the branch system' } };
  let av = B.inheritInformation(m)[id].codes.Av;
  assert.deepEqual(av.profile, P('EEDCB'));                // unstamped: held
  assert.equal(av.lowerHeld, 'stale');
  info.override.Av.from = B.overrideFrom('Av', av);
  assert.deepEqual(info.override.Av.from, { profile: P('EEDCB') });
  av = B.inheritInformation(m)[id].codes.Av;
  assert.deepEqual(av.profile, P('EEEDC'));
  assert.equal(av.cls, 'C');
  assert.ok(av.lowered && !av.raised);
  assert.deepEqual(av.inheritedProfile, P('EEDCB'));
  // a mixed override: lowering one window below an earlier one is lifted back to monotonic
  info.override.Av = { profile: { '4h': 'C', '1d': 'E' }, reason: 'x', from: { profile: P('EEDCB') } };
  av = B.inheritInformation(m)[id].codes.Av;
  assert.deepEqual(av.profile, P('ECCCB'));
  assert.ok(av.raised && !av.lowered);
});

test('profile override raises windows and stays monotonic', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EEEDD') });
  const id = infoId(m, 'account balance');
  m.information.find((i) => i.id === id).override = { Av: { profile: { '4h': 'B' }, reason: 'regulatory' } };
  const av = B.inheritInformation(m)[id].codes.Av;
  assert.deepEqual(av.profile, P('EBBBB'));
});

// IT layer: data objects realise business information; systems hold data objects
const dataObj = (m, id, infos, itServiceId = null) => ({ id, name: id, desc: '', itServiceId, realises: infos.map((n) => infoId(m, n)), override: {} });
const sysObj = (id, data, runsOn = [], itServiceId = null) => ({ id, name: id, desc: '', type: 'application', owner: '', sphere: '@Org', itServiceId, data: data.map((d) => ({ dataId: d, role: 'stores' })), runsOn, roles: {}, override: {} });

test('data objects inherit the maximum of the business information they realise', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'If', { cls: 'C' });
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EDCBA') });
  m.dataObjects = [dataObj(m, 'payments-db', ['customer payment instruction', 'account balance'])];
  const d = B.inheritData(m)['payments-db'];
  assert.equal(d.codes.If.cls, 'A');
  assert.deepEqual(d.codes.If.setBy, ['info:' + infoId(m, 'customer payment instruction')]);
  assert.deepEqual(d.codes.Av.profile, P('EDCBA'));
});

test('systems inherit from data and, transitively, from systems running on them', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Payroll', 'employee master data', 'C', { cls: 'B' });
  m.dataObjects = [dataObj(m, 'pay', ['customer payment instruction']), dataObj(m, 'emp', ['employee master data'])];
  m.systems = [sysObj('core', ['pay'], ['db']), sysObj('hr', ['emp'], ['vm']), sysObj('db', [], ['vm']), sysObj('vm', [])];
  const s = B.inheritSystems(m);
  assert.equal(s.core.codes.If.cls, 'A');
  assert.equal(s.db.codes.If.cls, 'A');
  assert.equal(s.vm.codes.If.cls, 'A');
  assert.equal(s.vm.codes.C.cls, 'B');
  assert.deepEqual(s.vm.codes.C.setBy, ['sys:hr']);
  assert.deepEqual(s.vm.supports.sort(), ['db', 'hr']);
  assert.ok(!s.vm.cycle);
});

test('itServiceSummary: worst over the service\'s data and systems; unassigned under ""', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Payroll', 'employee master data', 'C', { cls: 'B' });
  m.itServices = [{ id: 'svc-pay', name: 'Payment processing', desc: '', owner: '' }];
  m.dataObjects = [dataObj(m, 'pay', ['customer payment instruction'], 'svc-pay'), dataObj(m, 'emp', ['employee master data'])];
  m.systems = [sysObj('core', ['pay'], [], 'svc-pay')];
  const dataInh = B.inheritData(m);
  const sum = B.itServiceSummary(m, dataInh, B.inheritSystems(m, dataInh));
  assert.equal(sum['svc-pay'].codes.If.cls, 'A');
  assert.deepEqual(sum['svc-pay'].systems, ['core']);
  assert.deepEqual(sum[''].data, ['emp']);
  assert.equal(sum[''].codes.C.cls, 'B');
});

test('criticality flows service → process → function → information → data → systems → IT service', () => {
  const m = built();
  m.products.find((p) => p.name === 'Payments').critical = true;
  m.processes.find((p) => p.name === 'HR').critical = true;
  m.itServices = [{ id: 'svc', name: 's', desc: '', owner: '' }, { id: 'other', name: 'o', desc: '', owner: '' }];
  m.dataObjects = [dataObj(m, 'pay', ['customer payment instruction'], 'svc'), dataObj(m, 'x', [], 'other')];
  m.systems = [sysObj('core', ['pay'], ['vm']), sysObj('vm', []), sysObj('idle', [], [], 'other')];
  const c = B.criticality(m);
  assert.ok(c.process[m.processes.find((p) => p.name === 'Reporting').id].viaService);
  assert.ok(c.fn[fnId(m, 'Payroll')].critical);                       // own process flag
  assert.ok(c.info[infoId(m, 'employee master data')].critical);
  assert.ok(c.data.pay.critical);
  assert.ok(c.system.core.critical);
  assert.ok(c.system.vm.critical);                                     // a critical system runs on it
  assert.ok(!c.system.idle.critical);
  assert.ok(c.itService.svc.critical);
  assert.ok(!c.itService.other.critical);
  assert.deepEqual(c.services, [m.products.find((p) => p.name === 'Payments').id]);
});

test('outline: [critical] marker on every level; combined with a stage; round trip', () => {
  const text = 'Payments [critical]\n  Daily close [pos, critical]\n    Close books [critical]: ledger\nGeneric: Core processes [critical]\n  HR';
  const { tree, errors } = B.parseOutline(text);
  assert.deepEqual(errors, []);
  assert.ok(tree[0].critical);
  assert.equal(tree[0].processes[0].stage, 'pos');
  assert.ok(tree[0].processes[0].critical);
  assert.ok(tree[0].processes[0].functions[0].critical);
  assert.deepEqual(tree[0].processes[0].functions[0].info, ['ledger']);
  assert.equal(tree[1].name, 'Core processes');
  assert.ok(tree[1].critical);
  const m = B.mergeOutline(B.emptyModel(), tree).model;
  assert.equal(B.modelToOutline(m), text);
  assert.match(B.parseOutline('P [important]').errors[0].msg, /unknown marker/);
  assert.match(B.parseOutline('P\n  Q\n    F [pos]: x').errors[0].msg, /unknown marker/); // stage only on processes
});

test('systems: a runs-on cycle is reported, not looped', () => {
  const m = built();
  const sys = (id, runsOn) => ({ id, name: id, desc: '', type: 'platform', owner: '', sphere: '@Org', data: [], runsOn, roles: {}, override: {} });
  m.systems = [sys('a', ['b']), sys('b', ['a']), sys('c', [])];
  const s = B.inheritSystems(m);
  assert.ok(s.a.cycle);
  assert.ok(s.b.cycle);
  assert.ok(!s.c.cycle);
});

test('processSummary: worst per code and the shortest MTPD', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EDCBA') });
  rate(m, 'Execute payment', 'customer payment instruction', 'Ac', { profile: P('DCBAA') });
  rate(m, 'Execute payment', 'customer payment instruction', 'C', { cls: 'C' });
  const proc = m.processes.find((p) => p.name === 'Order execution');
  const s = B.processSummary(m)[proc.id];
  assert.equal(s.codes.C.cls, 'C');
  assert.equal(s.mtpd, 2);
  assert.equal(s.total, 10);
  assert.equal(s.rated, 3);
});

test('progress and register', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('EDCBA') });
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'C' });
  rate(m, 'Execute payment', 'account balance', 'Ac', { profile: { '1h': 'E' } });
  const items = Object.fromEntries(B.progress(m).map((i) => [i.id, i]));
  assert.ok(items.structure.done);
  assert.equal(items.owners.count, 3);
  assert.equal(items.profiles.count, 1);
  assert.equal(items.infoRealised.count, 3);
  assert.equal(items.infoOwner.count, 3);
  assert.equal(items.critical, undefined);              // only for critical-infrastructure organizations
  m.org.criticalInfra = true;
  assert.equal(B.progress(m).find((i) => i.id === 'critical').done, false);
  m.products[0].critical = true;
  const p2 = Object.fromEntries(B.progress(m).map((i) => [i.id, i]));
  assert.ok(p2.critical.done);
  assert.equal(p2.ratedCritical.detail, '2 / 15 ratings of critical functions');
  assert.equal(p2.critRealised.count, 2);
  const reg = B.register(m);
  assert.equal(reg[0].critical, 'yes');
  assert.equal(reg.length, 2);
  assert.equal(reg[0].cls, 'A');
  assert.equal(reg[0].mtpd, '< 3 d');
  assert.equal(reg[0].rto, '1 d');
  const csv = B.toCsv(reg, [{ key: 'event', label: 'Event' }, { key: 'cls', label: 'Class' }]);
  assert.equal(csv.split('\r\n').length, 3);
});

test('normalise: drops dangling references, keeps v2 chains untouched', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'B' });
  const raw = JSON.parse(JSON.stringify(m));
  raw.functions.push({ id: 'ghost', processId: 'nope', name: 'x', uses: [] });
  raw.ratings['ghost|x|C'] = { functionId: 'ghost', infoId: 'x', code: 'C', cls: 'A' };
  raw.chains = [{ systemId: 's', cluster: '#2' }];
  const n = B.normalise(raw);
  assert.equal(n.functions.length, m.functions.length);
  assert.equal(Object.keys(n.ratings).length, 1);
  assert.deepEqual(n.chains, raw.chains);
  assert.throws(() => B.normalise({}), /not a BIA file/);
});

// ─── per product/service: risk management and compliance ─────────────────────────

test('products carry business model, risk and obligations; normalise cleans them', () => {
  const m = built();
  const pay = m.products.find((p) => p.name === 'Payments');
  assert.deepEqual(pay.obligations, []);
  assert.equal(pay.risk.owner, '');
  assert.equal(pay.businessModel.markets, '');
  const lib = B.OBLIGATION_LIBRARY.find((o) => o.regime === 'GDPR' && o.ref === 'Art. 33');
  const o = B.newObligation(lib);
  assert.equal(o.trigger, 'DRE');
  assert.equal(o.impact, null);
  const orderExec = m.processes.find((p) => p.name === 'Order execution').id;
  const hr = m.processes.find((p) => p.name === 'HR').id;
  pay.obligations.push({ ...o, impact: 'Z', processIds: [orderExec, hr, 'gone'], trigger: 'nonsense' });
  pay.risk.kris.push({ name: 'Class A/B events incl. near misses', appetite: '0', tolerance: '1 per year' });
  const n = B.normalise(JSON.parse(JSON.stringify(m)));
  const ob = n.products.find((p) => p.name === 'Payments').obligations[0];
  assert.equal(ob.impact, null, 'invalid impact dropped');
  assert.equal(ob.trigger, 'activity', 'unknown trigger falls back');
  assert.deepEqual(ob.processIds, [orderExec], 'only processes of the same product');
  assert.ok(n.products[0].risk.kris[0].id, 'KRI gets an id');
  // an old product without the new blocks still loads
  delete m.products[1].risk; delete m.products[1].obligations; delete m.products[1].businessModel;
  const n2 = B.normalise(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(n2.products[1].obligations, []);
});

test('productSummary rolls the BIA up per product; obligationRegister sorts by impact', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A', tags: ['compliance'] });
  rate(m, 'Customer statement', 'account balance', 'C', { cls: 'D' });
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: { '1h': 'D', '4h': 'C', '1d': 'B', '3d': 'A', '1w': 'A' } });
  const pay = m.products.find((p) => p.name === 'Payments');
  pay.obligations.push({ ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'PSD2')), impact: 'B', owner: 'Compliance' });
  pay.obligations.push({ ...B.newObligation({ regime: 'Client contract / SLA', trigger: 'BRE1' }), impact: 'D' });
  const s = B.productSummary(m)[pay.id];
  assert.equal(s.codes.If.cls, 'A');
  assert.equal(s.codes.C.cls, 'D');
  assert.equal(B.mtpdLabel(s.mtpd), '< 1 d');
  assert.equal(s.intolerable, 2, 'If A and Av profile reaching B');
  assert.equal(s.complianceTagged, 1);
  assert.equal(s.worstImpact, 'B');
  assert.equal(s.intolerableObligations, 1);
  assert.equal(s.byTrigger.activity, 1);
  assert.equal(s.byTrigger.BRE1, 1);
  const reg = B.obligationRegister(m);
  assert.equal(reg[0].regime, 'PSD2');
  assert.equal(reg[0].scope, 'all processes');
  assert.equal(reg[1].trigger, 'Process event (BRE₁)');
});

test('progress: risk and compliance items per product/service', () => {
  const m = built();
  m.org.criticalInfra = true;
  const pay = m.products.find((p) => p.name === 'Payments');
  pay.critical = true;
  const item = (id) => B.progress(m).find((i) => i.id === id);
  assert.equal(item('riskOwner').role, 'risk');
  assert.equal(item('riskOwner').done, false);
  assert.equal(item('obligations').role, 'compliance');
  assert.equal(item('critReporting').done, false);
  pay.risk.owner = 'Head of Payments'; pay.risk.appetite = 'No client funds lost';
  pay.businessModel.markets = 'CH, EU'; pay.businessModel.clients = 'retail';
  pay.obligations.push({ ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'DORA')), impact: 'B', owner: 'Compliance' });
  assert.equal(item('riskOwner').done, true);
  assert.equal(item('businessModel').done, true);
  assert.equal(item('obligations').done, true, 'generic groups are not asked');
  assert.equal(item('oblRated').done, true);
  assert.equal(item('critReporting').done, true);
});

test('obligations link to rated BIA events: rule, exclusion, manual inclusion, Av/Ac from-window', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'D' });
  rate(m, 'Execute payment', 'account balance', 'Ii', { cls: 'NR' });
  rate(m, 'Customer statement', 'account balance', 'Av', { profile: { '1h': 'E', '4h': 'D', '1d': 'C', '3d': 'B', '1w': 'A' } });
  rate(m, 'Payroll', 'employee master data', 'C', { cls: 'B' });
  const pay = m.products.find((p) => p.name === 'Payments');
  const dora = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'DORA')), impact: 'B', minClass: 'B' };
  const gdpr = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.ref === 'Art. 33' && o.regime === 'GDPR')), impact: 'C', infoIds: [infoId(m, 'account balance')] };
  pay.obligations.push(dora, gdpr);
  const keyOf = (fn, info, code) => B.ratingKey(fnId(m, fn), infoId(m, info), code);
  let lk = B.obligationLinks(m);
  const linked = (o) => lk.byObligation[o.id].filter((l) => l.linked).map((l) => l.key).sort();
  // DORA from class B: If A and the Av profile (reaches B at 3 d); not C=D; not the NR; not payroll (other product)
  assert.deepEqual(linked(dora), [keyOf('Customer statement', 'account balance', 'Av'), keyOf('Execute payment', 'customer payment instruction', 'If')].sort());
  assert.equal(lk.byObligation[dora.id].find((l) => l.key === keyOf('Customer statement', 'account balance', 'Av')).from, '3d');
  // GDPR on account balance only, any class
  assert.deepEqual(linked(gdpr), [keyOf('Customer statement', 'account balance', 'Av'), keyOf('Execute payment', 'account balance', 'C')].sort());
  // exclude a rule match, include one by hand
  B.toggleObligationLink(gdpr, keyOf('Customer statement', 'account balance', 'Av'), true);
  B.toggleObligationLink(dora, keyOf('Execute payment', 'account balance', 'C'), false);
  lk = B.obligationLinks(m);
  assert.deepEqual(linked(gdpr), [keyOf('Execute payment', 'account balance', 'C')]);
  assert.equal(lk.byObligation[gdpr.id].length, 2, 'the excluded match stays listed, unlinked');
  assert.ok(linked(dora).includes(keyOf('Execute payment', 'account balance', 'C')));
  assert.equal(lk.byRating[keyOf('Execute payment', 'account balance', 'C')].length, 2);
  // register and obligation register carry the links
  const reg = B.register(m, lk);
  const row = reg.find((r) => r.key === keyOf('Execute payment', 'account balance', 'C'));
  assert.equal(row.obligations, 'DORA Art. 19; GDPR Art. 33');
  assert.equal(row.regImpact, 'B');
  const oreg = B.obligationRegister(m, lk);
  assert.equal(oreg.find((r) => r.regime === 'DORA').events, 3);
  assert.equal(oreg.find((r) => r.regime === 'DORA').worstEvent, 'A');
  assert.equal(oreg.find((r) => r.regime === 'DORA').condition, 'from class B');
  // normalise keeps links to existing ratings only
  const n = B.normalise(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(n.products.find((p) => p.name === 'Payments').obligations[1].excluded, [keyOf('Customer statement', 'account balance', 'Av')]);
  delete m.ratings[keyOf('Execute payment', 'account balance', 'C')];
  const n2 = B.normalise(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(n2.products.find((p) => p.name === 'Payments').obligations[0].included, []);
  // summary and checklist
  const s = B.productSummary(m)[pay.id];
  assert.equal(s.unlinkedObligations, 1, 'GDPR lost its only linked event with the deleted rating');
  const item = B.progress(m).find((i) => i.id === 'oblLinked');
  assert.equal(item.done, false);
  assert.match(item.detail, /1 obligation/);
});

test('functionSummary: maximum per code over the function\'s information, Av/Ac per window', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'C', { cls: 'D' });
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'B' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: { '1h': 'E', '4h': 'D', '1d': 'C', '3d': 'C', '1w': 'B' } });
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: { '1h': 'D', '4h': 'C', '1d': 'B', '3d': 'A', '1w': 'A' } });
  const s = B.functionSummary(m)[fnId(m, 'Execute payment')];
  assert.equal(s.codes.C.cls, 'B');
  assert.deepEqual(s.codes.C.setBy, [infoId(m, 'account balance')]);
  assert.deepEqual(s.codes.Av.profile, { '1h': 'D', '4h': 'C', '1d': 'B', '3d': 'A', '1w': 'A' });
  assert.equal(B.mtpdLabel(s.mtpd), '< 1 d');
  assert.equal(s.rated, 4);
  assert.equal(s.total, 10);
  // the process summary still agrees
  const p = B.processSummary(m)[m.processes.find((x) => x.name === 'Order execution').id];
  assert.equal(p.codes.C.cls, 'B');
  assert.deepEqual(p.codes.C.setBy, [fnId(m, 'Execute payment')]);
});

// ─── risk event register: SRE → DRE → BRE₁ → duty BREs ───────────────────────────

test('systemClusters: rule from the attributes, every row switchable', () => {
  const s = { ...sysObj('app', []), roles: { server: true, credentials: true } };
  const on = (x) => B.systemClusters(x).filter((c) => c.on).map((c) => c.id);
  assert.deepEqual(on(s), ['#1', '#2', '#4', '#5', '#6', '#7']);
  s.clusters = { '#9': true, '#6': false };
  assert.deepEqual(on(s), ['#1', '#2', '#4', '#5', '#7', '#9']);
  assert.equal(B.systemClusters(s).find((c) => c.id === '#9').overridden, true);
  const n = B.normalise({ products: [], systems: [{ ...s, clusters: { '#9': true, '#99': true, '#2': 'yes' } }] });
  assert.deepEqual(n.systems[0].clusters, { '#9': true });
});

test('riskEventRegister (drill-down): SRE → DRE → BRE₁ causal, duties normative at their trigger layer', () => {
  const m = built();
  m.org.itView = 'CIIAA';
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'B' });
  rate(m, 'Customer statement', 'account balance', 'Av', { profile: { '1h': 'D', '4h': 'C', '1d': 'B', '3d': 'A', '1w': 'A' } });
  rate(m, 'Execute payment', 'account balance', 'Ii', { cls: 'NR' });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction', 'account balance']));
  m.systems.push(sysObj('core', ['PAY'], ['db']), sysObj('db', []));
  const pay = m.products.find((p) => p.name === 'Payments');
  const gdpr = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'GDPR' && o.ref === 'Art. 33')), impact: 'C', infoIds: [infoId(m, 'account balance')] };
  const nis2 = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'NIS2')), impact: 'B', minClass: 'A' };
  const dora = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'DORA')), impact: 'B', minClass: 'B' };
  pay.obligations.push(gdpr, nis2, dora);
  const reg = B.riskEventRegister(m);
  // SRE: compromise + failure per system
  assert.equal(reg.sre.length, 4);
  const core = reg.byKey['SRE|C|core'];
  assert.equal(core.cls, 'A');
  assert.deepEqual(core.clusters, ['#1', '#6', '#7']);
  assert.ok(reg.byKey['SRE|C|db'].to.includes('SRE|C|core'), 'chained SRE: what it runs on');
  assert.ok(reg.byKey['SRE|F|db'].to.includes('SRE|F|core'));
  // DRE per data object × classified code; the NR code makes none
  const dreKeys = reg.dre.map((d) => d.key).sort();
  assert.deepEqual(dreKeys, ['DRE|d:PAY|Av', 'DRE|d:PAY|C', 'DRE|d:PAY|If']);
  assert.ok(reg.byKey['DRE|d:PAY|If'].from.includes('SRE|C|core'));
  assert.ok(!reg.byKey['DRE|d:PAY|If'].from.includes('SRE|F|core'), 'system failure does not forge provenance (If)');
  assert.ok(reg.byKey['DRE|d:PAY|Av'].from.includes('SRE|F|core'), 'system failure reaches availability (Av)');
  assert.ok(reg.byKey['DRE|d:PAY|C'].from.includes('SRE|F|core'), 'system failure can disclose (C): a defect serves data to the wrong party');
  // information without a data object stands in at the DRE layer
  rate(m, 'Payroll', 'employee master data', 'C', { cls: 'C' });
  const reg2 = B.riskEventRegister(m);
  assert.equal(reg2.byKey['DRE|i:' + infoId(m, 'employee master data') + '|C'].mapped, false);
  // BRE₁ from its DRE, causal; NR excluded
  const kIf = 'BRE1|' + B.ratingKey(fnId(m, 'Execute payment'), infoId(m, 'customer payment instruction'), 'If');
  assert.deepEqual(reg.byKey[kIf].from, ['DRE|d:PAY|If']);
  assert.equal(reg.bre.length, 3);
  // duties: DORA (BRE₁) off the events; GDPR (DRE) off the DRE; NIS2 (SRE) off the compromise only
  const e = (from, to) => reg.edges.find((x) => x.from === from && x.to === to);
  assert.equal(e(kIf, 'DUTY|' + dora.id).kind, 'normative');
  assert.ok(e('DRE|d:PAY|C', 'DUTY|' + gdpr.id));
  assert.ok(!reg.edges.some((x) => x.to === 'DUTY|' + gdpr.id && x.from.startsWith('BRE1|')));
  assert.ok(e('SRE|C|core', 'DUTY|' + nis2.id), 'NIS2 from the compromise behind the class-A event');
  assert.ok(!e('SRE|F|core', 'DUTY|' + nis2.id), 'a failure is no compromise');
  assert.equal(e('DRE|d:PAY|If', kIf).kind, 'causal');
  // chain and rows
  const ch = B.chainOf(reg, 'DRE|d:PAY|C');
  assert.ok(ch.up.some((x) => x.key === 'SRE|C|db'), 'transitively up to what core runs on');
  assert.ok(ch.down.some((x) => x.key === 'DUTY|' + gdpr.id));
  const rows = B.riskRegisterRows(m, reg);
  assert.equal(rows.length, reg.sre.length + reg.dre.length + reg.bre.length + reg.duty.length);
  assert.equal(rows[0].ref, 'SRE-C-01');
  assert.match(rows.find((r) => r.key === 'DRE|d:PAY|If').from, /SRE-C-\d\d/);
});

test('rollupCIA: I = worse of Ii/If, A = per-window worse of Av/Ac, with the refinement that sets it', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'Ii', { cls: 'C' });
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('EDDCB') });
  rate(m, 'Execute payment', 'customer payment instruction', 'Ac', { profile: P('DDCCC') });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  const dataInh = B.inheritData(m, B.inheritInformation(m));
  const r = B.rollupCIA(dataInh.PAY.codes);
  assert.equal(r.I.cls, 'A');
  assert.deepEqual(r.I.via, ['If']);
  assert.deepEqual(r.A.profile, P('DDCCB'));
  assert.equal(r.A.cls, 'B');
  assert.deepEqual(r.A.via, ['Av']);   // the class B comes from Av (Ac stays C)
  assert.deepEqual(r.I.setBy, ['info:' + infoId(m, 'customer payment instruction')]);
  assert.equal(r.C.cls, null);
  // MTPD of the roll-up = the stricter of the two refinements
  const mi = (p) => B.mtpdIndex(p, 'C');
  assert.equal(mi(r.A.profile), Math.min(mi(dataInh.PAY.codes.Av.profile), mi(dataInh.PAY.codes.Ac.profile)));
  assert.equal(B.normalise({ org: { itView: 'CIIAA' }, products: [] }).org.itView, 'CIIAA');
  assert.equal(B.normalise({ products: [] }).org.itView, 'CIA');
});

test('riskEventRegister (default C · I · A): one DRE per parent code, BRE₁ on Ii/If/Av/Ac reached from it', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'Ii', { cls: 'C' });
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('EDDCB') });
  rate(m, 'Execute payment', 'customer payment instruction', 'Ac', { profile: P('DDCCC') });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  m.systems.push(sysObj('core', ['PAY']));
  const pay = m.products.find((p) => p.name === 'Payments');
  const gdpr = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'GDPR' && o.ref === 'Art. 33')), impact: 'C' };
  pay.obligations.push(gdpr);
  assert.equal(m.org.itView, 'CIA');
  const reg = B.riskEventRegister(m);
  assert.deepEqual(reg.dre.map((d) => d.key).sort(), ['DRE|d:PAY|A', 'DRE|d:PAY|I']);
  const I = reg.byKey['DRE|d:PAY|I']; const A = reg.byKey['DRE|d:PAY|A'];
  assert.equal(I.cls, 'A'); assert.deepEqual(I.via, ['If']);
  assert.equal(A.cls, 'B'); assert.deepEqual(A.profile, P('DDCCB')); assert.equal(A.mtpd, B.mtpdIndex(P('DDCCB'), m.org.threshold));
  const k = (code) => 'BRE1|' + B.ratingKey(fnId(m, 'Execute payment'), infoId(m, 'customer payment instruction'), code);
  assert.deepEqual(reg.byKey[k('Ii')].from, ['DRE|d:PAY|I']);
  assert.deepEqual(reg.byKey[k('If')].from, ['DRE|d:PAY|I']);
  assert.deepEqual(reg.byKey[k('Ac')].from, ['DRE|d:PAY|A']);
  assert.ok(reg.byKey['DRE|d:PAY|I'].from.includes('SRE|C|core'));
  // a DRE-triggered duty branches off the rolled DREs of its linked events
  assert.ok(reg.edges.some((e) => e.to === 'DUTY|' + gdpr.id && e.from.startsWith('DRE|d:PAY|')) || !B.obligationLinks(m).byObligation[gdpr.id].some((l) => l.linked));
  assert.match(B.riskRegisterRows(m, reg).find((r) => r.key === 'DRE|d:PAY|I').event, /— I \(via If\)/);
  // the explicit view wins over the org setting
  assert.equal(B.riskEventRegister(m, { view: 'CIIAA' }).dre.length, 4);
});

test('service dependencies: linked vs derived through information; enabling links confirmed; the check', () => {
  const m = built();
  const ex = fnId(m, 'Execute payment');
  m.itServices.push(...['svcPay', 'svcCore', 'svcGw', 'svcIam'].map((id) => ({ id, name: id, desc: '', owner: '' })));
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction'], 'svcPay'), dataObj(m, 'BAL', ['account balance'], 'svcCore'), dataObj(m, 'EMP', ['employee master data'], 'svcCore'));
  // a gateway in another service transmits the balance: it is derived too
  const gw = sysObj('gw', [], [], 'svcGw'); gw.data = [{ dataId: 'BAL', role: 'transmits' }];
  m.systems.push(sysObj('payEngine', ['PAY'], [], 'svcPay'), sysObj('core', ['BAL', 'EMP'], [], 'svcCore'), gw, sysObj('iam', [], [], 'svcIam'));
  const proc = m.processes.find((p) => p.id === m.functions.find((f) => f.id === ex).processId);
  proc.services = [{ serviceId: 'svcPay', functionIds: [] }, { serviceId: 'svcIam', functionIds: [] }];
  let n = B.normalise(m);
  let d = B.serviceDependencies(n);
  const f = d.byFunction[ex];
  assert.deepEqual(f.holding, ['svcPay']);
  assert.deepEqual(f.enabling, [{ serviceId: 'svcIam', confirmed: false }]);
  assert.deepEqual(f.derived.map((x) => x.serviceId).sort(), ['svcCore', 'svcGw']);
  assert.deepEqual(f.derived.find((x) => x.serviceId === 'svcGw').infoIds, [infoId(m, 'account balance')]);
  assert.equal(f.pending, false);
  assert.deepEqual(d.byProcess[proc.id].derived.map((x) => x.serviceId).sort(), ['svcCore', 'svcGw']);
  assert.deepEqual(d.byProcess[proc.id].enabling, [{ serviceId: 'svcIam', functionIds: [ex], confirmed: false }]);
  // payroll: nothing linked, the core service derived
  assert.deepEqual(d.byFunction[fnId(m, 'Payroll')].derived.map((x) => x.serviceId), ['svcCore']);
  let check = B.progress(n).find((i) => i.id === 'svcLinks');
  assert.equal(check.done, false);
  assert.equal(check.count, 1);
  // confirming the enabling service closes the check; the flag survives normalise
  m.processes.find((p) => p.id === proc.id).services[1].enabling = true;
  n = B.normalise(m);
  d = B.serviceDependencies(n);
  assert.deepEqual(d.byFunction[ex].enabling, [{ serviceId: 'svcIam', confirmed: true }]);
  assert.equal(B.progress(n).find((i) => i.id === 'svcLinks').done, true);
  // a link through a system counts as a link to the system's service
  m.processes.find((p) => p.id === proc.id).systems = [{ systemId: 'core', functionIds: [] }];
  d = B.serviceDependencies(B.normalise(m));
  assert.ok(d.byFunction[ex].holding.includes('svcCore'));
  assert.deepEqual(d.byFunction[ex].derived.map((x) => x.serviceId), ['svcGw']);
  // not judged while some of the function's information is realised by no data
  m.dataObjects = m.dataObjects.filter((x) => x.id !== 'PAY');
  d = B.serviceDependencies(B.normalise(m));
  assert.equal(d.byFunction[ex].pending, true);
  assert.deepEqual(d.byFunction[ex].enabling, []);
});

test('mergeIT: supportsAll links an enabling service to every process of the template products only; as access control the IT service takes the worst of every IT service', () => {
  const m = built();
  const spec = { services: [
    { name: 'Pay', data: [['PAY', ['customer payment instruction']]], systems: [{ name: 'engine', stores: ['PAY'] }], supports: [['Payments', 'Order execution']] },
    { name: 'IAM', supportsAll: true, enabling: true, accessControl: true, systems: [{ name: 'iam', type: 'platform', roles: ['credentials'] }] },
  ] };
  const r = B.mergeIT(m, spec);
  assert.deepEqual(r.missing, []);
  const n = B.normalise(r.model);
  const iam = n.itServices.find((x) => x.name === 'IAM');
  const pay = n.products.find((p) => p.name === 'Payments');
  for (const p of n.processes) assert.equal(p.services.some((l) => l.serviceId === iam.id && l.enabling), p.productId === pay.id, p.name);
  assert.equal(B.mergeIT(r.model, spec).added.links, 0);                 // idempotent
  rate(n, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('DCBAA') });
  rate(n, 'Execute payment', 'customer payment instruction', 'C', { cls: 'A' });
  const s = n.systems.find((x) => x.name === 'iam');
  const sys = B.inheritSystems(n);
  assert.equal(sys[s.id].codes.Av.cls, 'A');
  // access control is consistent across IT service, system and SRE-C
  assert.equal(sys[s.id].codes.C.cls, 'A');
  assert.equal(sys[s.id].accessControl, true);
  assert.ok(B.progress(n).find((i) => i.id === 'sysData').done);       // it carries functions: not "linked to nothing"
  // the access-control IT service takes the worst of every IT service, all codes
  assert.equal(iam.accessControl, true);
  const pay2 = n.itServices.find((x) => x.name === 'Pay');
  const sum = B.itServiceSummary(n, B.inheritData(n), sys);
  assert.equal(sum[pay2.id].codes.C.cls, 'A');
  assert.equal(sum[iam.id].codes.C.cls, 'A');
  assert.deepEqual(sum[iam.id].codes.C.setBy, ['svc:' + pay2.id]);
  assert.equal(sum[iam.id].codes.Av.cls, 'A');
  // and both the IAM service and its system are critical as soon as any IT service is
  n.products.find((p) => p.name === 'Payments').critical = true;
  const cr = B.criticality(n);
  assert.equal(cr.itService[iam.id].critical, true);
  assert.equal(cr.system[s.id].critical, true);
});

const rpSphere = (model, name) => (model.systems.find((x) => x.name === name) || {}).sphere;

test('shipped templates parse, and every example names a function × information the outline has', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'business-impact-analysis.html'), 'utf8').replace(/\r\n/g, '\n'); // the working copy may be LF or CRLF
  const start = html.indexOf('const TEMPLATES = [');
  const blocks = html.slice(start, html.indexOf('const OUTLINE_PLACEHOLDER', start)).split(/\n    \{\n        id: '/).slice(1);
  assert.ok(blocks.length >= 2);
  for (const b of blocks) {
    const id = b.slice(0, b.indexOf("'"));
    const text = b.slice(b.indexOf('outline: `') + 10, b.indexOf('`,', b.indexOf('outline: `')));
    const { tree, errors } = B.parseOutline(text);
    assert.deepEqual(errors, [], id);
    const m = B.mergeOutline(B.emptyModel(), tree).model;
    for (const [, fn, info] of b.matchAll(/\['([^']+)', '([^']+)', '(?:C|Ii|If|Av|Ac)'/g)) {
      const f = m.functions.find((x) => x.name === fn); const i = m.information.find((x) => x.name === info);
      assert.ok(f && i && f.uses.some((u) => u.infoId === i.id), `${id}: ${fn} / ${info}`);
    }
    if (id === 'bank') {
      const names = m.products.map((p) => p.name);
      for (const re of [/^FX trading/, /^Securities trading \(shares/, /^Trade finance/]) assert.ok(names.some((n) => re.test(n)), String(re));
      assert.equal(m.products.filter((p) => p.kind === 'product').length, 25);
      assert.ok(m.products.some((p) => p.kind === 'generic' && /ALM/.test(p.name)));
      for (const re of [/^Mortgages/, /^Cards/, /^Leasing/, /SLB, incl. agency lending/, /^Repo/]) assert.ok(names.some((n) => re.test(n)), String(re));
      for (const re of [/^Custody/, /^Asset management/, /^Private banking/, /^Wealth management/, /^Investment banking/, /^Corporate finance/]) assert.ok(names.some((n) => re.test(n)), String(re));
      // corporate actions: seven asset-servicing products of their own, carved out of custody
      for (const re of [/^Corporate actions — income/, /^Corporate actions — mandatory/, /^Corporate actions — elective/, /^General meetings and proxy voting/, /^Withholding tax/, /^Issuer agency/, /^Class actions/, /^Fund depositary/]) assert.ok(names.some((n) => re.test(n)), String(re));
      const custody = m.products.find((p) => /^Custody/.test(p.name));
      const custodyFns = m.functions.filter((f) => m.processes.find((x) => x.id === f.processId).productId === custody.id).map((f) => f.name);
      assert.ok(!custodyFns.some((n) => /corporate action|withholding|proxy/i.test(n)), custodyFns.join(' | '));
      // the IT layer: every name resolves, every information object is realised, every system is reached
      const src = html.slice(html.indexOf('const PC = '), html.indexOf('const TEMPLATES = ['));
      const spec = new Function(src + '; return BANK_IT;')();
      const r = B.mergeIT(m, spec);
      assert.deepEqual(r.missing, []);
      assert.ok(r.added.itServices >= 15 && r.added.systems >= 35, JSON.stringify(r.added));
      const n = B.normalise(r.model);
      const realised = new Set(n.dataObjects.flatMap((d) => d.realises));
      // every link to an IT service either holds the function's information or is a confirmed enabling service
      assert.equal(B.serviceDependencies(n).totals.unconfirmed, 0);
      // identity and access management: an enabling service linked to every process, holding no information
      const iam = n.itServices.find((x) => x.name === 'Identity and access management');
      assert.ok(iam && iam.accessControl && n.processes.every((p) => p.services.some((l) => l.serviceId === iam.id && l.enabling && !l.functionIds.length)), id);
      assert.ok(B.progress(n).find((i) => i.id === 'sysData').done, id);
      assert.deepEqual(n.information.filter((i) => !realised.has(i.id)).map((i) => i.name), []);
      // every process of a product is supported by some IT service
      const linked = n.processes.filter((p) => !(p.services || []).length).map((p) => p.name);
      assert.deepEqual(linked, []);
      // idempotent
      const again = B.mergeIT(r.model, spec);
      assert.deepEqual(again.added, { itServices: 0, dataObjects: 0, systems: 0, links: 0 });
      // inheritance, register and criticality run on it
      const reg = B.riskEventRegister(n);
      assert.equal(reg.sre.length, 2 * n.systems.length);
      // obligations: every one resolves to a library duty, its processes and information; idempotent
      const osrc = html.slice(html.indexOf('const BANK_OBLIGATIONS = '), html.indexOf('const TEMPLATES = ['));
      const obls = new Function(osrc + '; return BANK_OBLIGATIONS;')();
      const ro = B.mergeObligations(r.model, obls);
      assert.deepEqual(ro.missing, []);
      assert.equal(ro.added, obls.length);
      const slb = ro.model.products.find((p) => /^Securities lending/.test(p.name));
      assert.ok(slb.obligations.some((o) => o.regime === 'SFTR' && o.ref === 'Art. 4' && o.processIds.length === 1 && o.infoIds.length === 1));
      assert.equal(B.mergeObligations(ro.model, obls).added, 0);
      const gm = ro.model.products.find((p) => /^General meetings/.test(p.name));
      assert.deepEqual(gm.obligations.map((o) => o.regime + ' ' + o.ref), ['SRD II Art. 3a', 'SRD II Art. 3b', 'SRD II Art. 3c']);
      // product families: every stage key names exactly one product; the securities lifecycle has five stages
      const fsrc = html.slice(html.indexOf('const BANK_FAMILIES = '), html.indexOf('const TEMPLATES = ['));
      const fams = new Function(fsrc + '; return BANK_FAMILIES;')();
      for (const f of fams) for (const [stage, keys] of f.stages) for (const k of keys) {
        assert.equal(m.products.filter((p) => p.name.toLowerCase().startsWith(k.toLowerCase())).length, 1, `${f.name} › ${stage} › ${k}`);
      }
      assert.deepEqual(fams[0].stages.map(([s]) => s), ['Issuance', 'Trading', 'Clearing, settlement and safekeeping', 'Financing the holdings', 'Asset servicing, through to redemption']);
      // a rated SFT report reaches the SFTR duty in the register
      const no = B.normalise(ro.model);
      const fx = no.functions.find((f) => f.name === 'Report securities financing transactions (SFTR)' && no.processes.find((p) => p.id === f.processId).productId === slb.id);
      const sft = no.information.find((i) => i.name === 'SFT report');
      no.ratings[B.ratingKey(fx.id, sft.id, 'Ii')] = { functionId: fx.id, infoId: sft.id, code: 'Ii', text: '', textEdited: false, cls: 'B', profile: {}, rto: null, rationale: '', tags: [], quant: {} };
      const links = B.obligationLinks(no);
      const ob = no.products.find((p) => p.id === slb.id).obligations.find((o) => o.regime === 'SFTR' && o.ref === 'Art. 4');
      assert.equal(links.byObligation[ob.id].filter((x) => x.linked).length, 1);
      // a partial load: leaving out trade finance skips its IT service, reports nothing missing
      const part = B.mergeOutline(B.emptyModel(), tree.filter((p) => !/^Trade finance/.test(p.name))).model;
      const rp = B.mergeIT(part, spec, { onlySupported: true });
      assert.deepEqual(rp.missing, []);
      assert.ok(!rp.model.itServices.some((x) => x.name === 'Trade finance') && !rp.model.systems.some((x) => x.name === 'Trade finance system'));
      assert.ok(!rp.model.dataObjects.some((x) => x.name === 'Trade messages'));
      assert.ok(rp.model.systems.some((x) => x.name === 'SWIFT gateway'));
    }
    if (id === 'fundmanco') {
      const names = m.products.map((p) => p.name);
      for (const re of [/^Investment funds/, /^Portfolio management — in-house/, /^Portfolio management — delegated/]) assert.ok(names.some((n) => re.test(n)), String(re));
      assert.ok(m.products.some((p) => p.kind === 'generic' && /^Fund management company/.test(p.name)));
      const src = html.slice(html.indexOf('const PC = '), html.indexOf('const TEMPLATES = ['));
      const spec = new Function(src + '; return FUND_IT;')();
      const r = B.mergeIT(m, spec);
      assert.deepEqual(r.missing, []);
      const n = B.normalise(r.model);
      const realised = new Set(n.dataObjects.flatMap((d) => d.realises));
      // every link to an IT service either holds the function's information or is a confirmed enabling service
      assert.equal(B.serviceDependencies(n).totals.unconfirmed, 0);
      // identity and access management: an enabling service linked to every process, holding no information
      const iam = n.itServices.find((x) => x.name === 'Identity and access management');
      assert.ok(iam && iam.accessControl && n.processes.every((p) => p.services.some((l) => l.serviceId === iam.id && l.enabling && !l.functionIds.length)), id);
      assert.ok(B.progress(n).find((i) => i.id === 'sysData').done, id);
      assert.deepEqual(n.information.filter((i) => !realised.has(i.id)).map((i) => i.name), []);
      assert.deepEqual(n.processes.filter((p) => !(p.services || []).length).map((p) => p.name), []);
      const obls = new Function(src + '; return FUND_OBLIGATIONS;')();
      const ro = B.mergeObligations(r.model, obls);
      assert.deepEqual(ro.missing, []);
      assert.equal(ro.added, obls.length);
      // the two variants: delegated only brings the @Vendor asset manager, in-house only the own system
      const vendor = 'Asset manager of the delegated funds (e.g. a bank)', own = 'Portfolio and order management system';
      for (const [leave, has, hasNot] of [[/in-house/, vendor, own], [/delegated/, own, vendor]]) {
        const part = B.mergeOutline(B.emptyModel(), tree.filter((p) => !leave.test(p.name))).model;
        const rp = B.mergeIT(part, spec, { onlySupported: true });
        assert.deepEqual(rp.missing, [], String(leave));
        assert.ok(rp.model.systems.some((x) => x.name === has) && !rp.model.systems.some((x) => x.name === hasNot), String(leave));
        const np = B.normalise(rp.model);
        const rz = new Set(np.dataObjects.flatMap((d) => d.realises));
        assert.deepEqual(np.information.filter((i) => !rz.has(i.id)).map((i) => i.name), [], String(leave));
      }
      assert.equal(rpSphere(B.mergeIT(m, spec).model, vendor), '@Vendor');
    }
  }
});

test('availability reference: Av/Ac/A classified at the reference window, MTPD and obligation windows unchanged', () => {
  const m = built();
  assert.equal(m.org.availabilityRef, '1w');
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('EDDCB') });
  rate(m, 'Execute payment', 'customer payment instruction', 'Ac', { profile: P('DCCCC') });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  const at = (ref) => {
    m.org.availabilityRef = ref;
    const d = B.inheritData(m, B.inheritInformation(m)).PAY.codes;
    const A = B.rollupCIA(d, ref).A;
    return { Av: d.Av.cls, Ac: d.Ac.cls, A: A.cls + ' via ' + A.via.join('+'), mtpd: B.mtpdIndex(d.Av.profile, 'C') };
  };
  assert.deepEqual(at('1w'), { Av: 'B', Ac: 'C', A: 'B via Av', mtpd: 3 });   // as before: the whole profile
  assert.deepEqual(at('1d'), { Av: 'D', Ac: 'C', A: 'C via Ac', mtpd: 3 });   // the worse of Av and Ac at 1 d
  assert.deepEqual(at('1h'), { Av: 'E', Ac: 'D', A: 'D via Ac', mtpd: 3 });
  const r = m.ratings[B.ratingKey(fnId(m, 'Execute payment'), infoId(m, 'customer payment instruction'), 'Av')];
  assert.equal(B.ratingWorst(r, '1d'), 'D');
  assert.equal(B.ratingWorst(r), 'B');
  // the register and the BIA register follow the reference
  m.org.availabilityRef = '1d';
  assert.equal(B.riskEventRegister(m).byKey['BRE1|' + B.ratingKey(fnId(m, 'Execute payment'), infoId(m, 'customer payment instruction'), 'Av')].cls, 'D');
  assert.equal(B.register(m).find((x) => x.code === 'Av').cls, 'D');
  // a duty with a class condition still arises when the outage reaches it, whatever the reference
  const pay = m.products.find((p) => p.name === 'Payments');
  const dora = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'DORA')), minClass: 'B' };
  pay.obligations.push(dora);
  const l = B.obligationLinks(m).byObligation[dora.id].find((x) => x.key === r.functionId + '|' + r.infoId + '|Av');
  assert.ok(l && l.linked && l.from === '1w');
  assert.equal(B.normalise({ org: { availabilityRef: '2d' }, products: [] }).org.availabilityRef, '1w');
  assert.equal(B.normalise({ org: { availabilityRef: '4h' }, products: [] }).org.availabilityRef, '4h');
});

test('process → implementing systems: inheritance, criticality, register edges; API calls; failure causes', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('DCBAA') });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  // the payment engine holds no data here: it implements one function of the process; it calls the FX service's API
  m.systems.push(sysObj('engine', []), sysObj('fxsvc', []), sysObj('db', ['PAY']));
  const proc = m.processes.find((p) => m.functions.some((f) => f.processId === p.id && f.name === 'Execute payment'));
  proc.systems = [{ systemId: 'engine', functionIds: [fnId(m, 'Execute payment')] }, { systemId: 'ghost', functionIds: [] }];
  m.systems.find((x) => x.id === 'engine').calls = ['fxsvc', 'engine', 'nope'];
  const n = B.normalise(m);
  assert.deepEqual(n.processes.find((p) => p.id === proc.id).systems, [{ systemId: 'engine', functionIds: [fnId(m, 'Execute payment')] }]);
  assert.deepEqual(n.systems.find((x) => x.id === 'engine').calls, ['fxsvc']);
  const sys = B.inheritSystems(n);
  // implementing a function carries availability only: down = the function stops
  assert.deepEqual(sys.engine.codes.Av.profile, P('DCBAA'));
  assert.deepEqual(sys.engine.codes.Av.setBy, ['fn:' + fnId(m, 'Execute payment')]);
  // integrity and confidentiality only through the data it handles: the engine holds none
  assert.equal(sys.engine.codes.If.cls, null);
  assert.equal(sys.db.codes.If.cls, 'A');
  assert.deepEqual(sys.engine.implements, [{ processId: proc.id, functionId: fnId(m, 'Execute payment') }]);
  // the called system inherits availability only
  assert.deepEqual(sys.fxsvc.codes.Av.profile, P('DCBAA'));
  assert.equal(sys.fxsvc.codes.If.cls, null);
  assert.deepEqual(sys.fxsvc.calledBy, ['engine']);
  // no function ids = every function of the process
  n.processes.find((p) => p.id === proc.id).systems[0].functionIds = [];
  assert.equal(B.implementedFunctions(n).get('engine').length, n.functions.filter((f) => f.processId === proc.id).length);
  // criticality follows the implementation link and the API call
  n.processes.find((p) => p.id === proc.id).critical = true;
  const crit = B.criticality(n);
  assert.ok(crit.system.engine.critical && crit.system.fxsvc.critical);
  // failure causes: Error in Use always proposed; API failure where it calls another system (Abuse of Rights enters at DRE per R-SCOPE, never SRE-F)
  const causes = (x) => B.systemFailureCauses(x).filter((c) => c.on).map((c) => c.id);
  assert.deepEqual(causes(n.systems.find((x) => x.id === 'engine')), ['eiu', 'api']);
  assert.deepEqual(causes(n.systems.find((x) => x.id === 'fxsvc')), ['eiu']);
  n.systems.find((x) => x.id === 'fxsvc').failureCauses = { eiu: false, hw: true };
  assert.deepEqual(causes(n.systems.find((x) => x.id === 'fxsvc')), ['hw']);
  // register: the implementing system reaches the availability DREs of its function's information only; API failure & attack disruption chain availability only
  n.org.itView = 'CIIAA';
  const reg = B.riskEventRegister(n);
  const e = (from, to) => reg.edges.find((x) => x.from === from && x.to === to);
  assert.match(e('SRE|C|engine', 'DRE|d:PAY|Av').note, /^implements Execute payment/);
  assert.ok(e('SRE|F|engine', 'DRE|d:PAY|Av'));
  assert.ok(!e('SRE|C|engine', 'DRE|d:PAY|If'), 'no integrity edge without the data');
  assert.equal(e('SRE|F|fxsvc', 'SRE|F|engine').note, 'API');
  assert.deepEqual(e('SRE|F|fxsvc', 'SRE|F|engine').scope, ['Av', 'Ac']);
  assert.ok(e('SRE|C|fxsvc', 'SRE|F|engine'), 'attack on called API disrupts caller availability');
  assert.deepEqual(e('SRE|C|fxsvc', 'SRE|F|engine').scope, ['Av', 'Ac']);
  assert.ok(!e('SRE|C|fxsvc', 'SRE|C|engine'), 'no compromise passes an API call');
  assert.deepEqual(reg.byKey['SRE|F|engine'].causes, ['eiu', 'api']);
  assert.match(B.riskRegisterRows(n, reg).find((r) => r.key === 'SRE|F|engine').clusters, /Error in Use.*API failure/);
});

test('eventReach: what a system event reaches in the business; generic failure causes are optional', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'C' });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction', 'account balance']));
  m.systems.push(sysObj('core', ['PAY']), sysObj('db', []));
  m.systems.find((x) => x.id === 'core').runsOn = ['db'];
  const reg = B.riskEventRegister(m);
  const r = B.eventReach(m, reg, 'SRE|C|db');          // through what runs on it
  assert.equal(r.bre, 2);
  assert.deepEqual(r.functions, [fnId(m, 'Execute payment')]);
  assert.equal(r.products.length, 1);
  assert.deepEqual(r.worst, { C: 'C', If: 'A' });
  assert.equal(r.cls, 'A');
  const causes = (x) => B.systemFailureCauses(x).filter((c) => c.on).map((c) => c.id);
  const core = m.systems.find((x) => x.id === 'core');
  assert.deepEqual(causes(core), ['eiu']);
  core.failureCauses = { hw: true, ext: true };
  assert.deepEqual(causes(core), ['eiu', 'hw', 'ext']);
  assert.ok(B.systemFailureCauses(core).find((c) => c.id === 'hw').overridden);
});

test('process → IT services: the service and its systems inherit the supported functions (availability); override; criticality; register', () => {
  const m = built();
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('DCBAA') });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  m.itServices.push({ id: 'svcPay', name: 'Payment processing', desc: '', owner: '' }, { id: 'svcEmpty', name: 'Archive', desc: '', owner: '' });
  m.systems.push(sysObj('engine', [], [], 'svcPay'), sysObj('db', ['PAY']), sysObj('lone', []));
  const proc = m.processes.find((p) => m.functions.some((f) => f.processId === p.id && f.name === 'Execute payment'));
  proc.services = [{ serviceId: 'svcPay', functionIds: [fnId(m, 'Execute payment')] }, { serviceId: 'svcEmpty', functionIds: [] }, { serviceId: 'ghost', functionIds: [] }];
  const n = B.normalise(m);
  const np = n.processes.find((p) => p.id === proc.id);
  assert.deepEqual(np.services.map((l) => l.serviceId), ['svcPay', 'svcEmpty']);
  // the system in the service implements the function, through the service
  assert.deepEqual(B.implementedFunctions(n).get('engine'), [{ processId: proc.id, functionId: fnId(m, 'Execute payment'), serviceId: 'svcPay' }]);
  assert.deepEqual(B.implementedFunctions(n).get('lone'), []);
  const sys = B.inheritSystems(n);
  assert.equal(sys.engine.codes.Av.cls, 'A');
  assert.equal(sys.engine.codes.If.cls, null);
  // a service without systems still inherits availability from the functions it supports
  let sum = B.itServiceSummary(n, B.inheritData(n), sys);
  assert.equal(sum.svcEmpty.codes.Av.cls, 'A');      // no function ids = every function of the process
  assert.deepEqual(sum.svcEmpty.codes.Av.setBy, ['fn:' + fnId(m, 'Execute payment')]);
  assert.equal(sum.svcEmpty.codes.If.cls, null);     // but not integrity: it handles no data
  assert.deepEqual(sum.svcEmpty.systems, []);
  assert.equal(sum.svcPay.codes.Av.cls, 'A');
  assert.deepEqual(sum.svcPay.supports, [{ processId: proc.id, functionId: fnId(m, 'Execute payment') }]);
  // an IT service has its own override: raise or (confirmed, with a reason) lower
  assert.deepEqual(n.itServices.find((x) => x.id === 'svcPay').override, {});
  n.itServices.find((x) => x.id === 'svcEmpty').override = { C: { cls: 'B', reason: 'archive of client files' },
    Av: { profile: { '4h': 'E', '1d': 'D', '3d': 'C', '1w': 'C' }, reason: 'archive: outage stops nothing within a week', from: B.overrideFrom('Av', sum.svcEmpty.codes.Av) } };
  sum = B.itServiceSummary(n, B.inheritData(n), sys);
  assert.equal(sum.svcEmpty.codes.C.cls, 'B');
  assert.deepEqual(sum.svcEmpty.codes.Av.profile, P('DDDCC'));
  assert.equal(sum.svcEmpty.codes.Av.cls, 'C');
  assert.ok(sum.svcEmpty.codes.Av.lowered);
  assert.deepEqual(B.overrideRegister(n).map((r) => [r.layer, r.name, r.code, r.direction]), [['IT service', 'Archive', 'C', 'raise'], ['IT service', 'Archive', 'Av', 'lower']]);
  assert.deepEqual(B.normalise(n).itServices.find((x) => x.id === 'svcEmpty').override.Av.from, { profile: P('DCBAA') });
  // a direct system link wins over the service link
  np.systems = [{ systemId: 'engine', functionIds: [] }];
  assert.equal(B.implementedFunctions(n).get('engine').find((e) => e.functionId === fnId(m, 'Execute payment')).serviceId, undefined);
  np.systems = [];
  // criticality: a service supporting a critical process is critical
  np.critical = true;
  const crit = B.criticality(n);
  assert.ok(crit.itService.svcEmpty.critical && crit.itService.svcPay.critical && crit.system.engine.critical);
  assert.ok(!crit.system.lone.critical);
  // register: the implementation edge names the service
  const reg = B.riskEventRegister(n);
  assert.ok(reg.edges.some((e) => e.from === 'SRE|C|engine' && e.to.endsWith('|A') && e.kind === 'causal' && /IT service Payment processing/.test(e.note)));
  assert.ok(!reg.edges.some((e) => e.from === 'SRE|C|engine' && e.to.endsWith('|I')), 'integrity only through data');
});

test('scoped causal edges: API and host failures carry availability only; SRE-F reaches C but never If; SRE-C on called API reaches caller Av', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Ii', { cls: 'B' });
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('DCBAA') });
  m.dataObjects.push(dataObj(m, 'CORE', ['account balance', 'customer payment instruction']));
  const core = sysObj('core', ['CORE'], ['dc']);
  core.calls = ['vendorApi'];
  const dc = sysObj('dc', []);
  const vendorApi = sysObj('vendorApi', []);
  m.systems.push(core, dc, vendorApi);
  const pay = m.products.find((p) => p.name === 'Payments');
  const bankA = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'BankA (BankG)')), impact: 'A', infoIds: [infoId(m, 'account balance')] };
  pay.obligations.push(bankA);

  // Test in BOTH CIIAA and rolled CIA views
  for (const view of ['CIIAA', 'CIA']) {
    const reg = B.riskEventRegister(m, { view });
    // Vendor API failure reaches Av ONLY — never C, If, Ii, or Banking Secrecy!
    const vf = B.eventReach(m, reg, 'SRE|F|vendorApi');
    assert.deepEqual(vf.worst, { Av: 'A' }, view + ': API failure must only reach Av');
    assert.equal(vf.duties.length, 0, view + ': API failure must not trigger BankA Art. 47');
    // Vendor API compromise ALSO reaches caller Av (matching sysInh) and nothing else
    const vc = B.eventReach(m, reg, 'SRE|C|vendorApi');
    assert.deepEqual(vc.worst, { Av: 'A' }, view + ': API compromise must reach caller Av');
    assert.equal(vc.duties.length, 0);
    // Data centre failure reaches Av only — never C or Banking Secrecy
    const dcf = B.eventReach(m, reg, 'SRE|F|dc');
    assert.deepEqual(dcf.worst, { Av: 'A' }, view + ': host failure must only reach Av');
    assert.equal(dcf.duties.length, 0);
    // Data centre compromise reaches everything (C, Ii, If, Av + BankA Art. 47)
    const dcc = B.eventReach(m, reg, 'SRE|C|dc');
    assert.deepEqual(dcc.worst, { C: 'A', Ii: 'B', If: 'A', Av: 'A' });
    assert.equal(dcc.duties.length, 1);
    // Core software failure reaches C, Ii and Av, NEVER If (even through rolled DRE|I!)
    const cf = B.eventReach(m, reg, 'SRE|F|core');
    assert.deepEqual(cf.worst, { C: 'A', Ii: 'B', Av: 'A' }, view + ': direct SRE-F reaches C + Ii + Av, never If');
    assert.equal(cf.duties.length, 1, view + ': a failure that discloses meets the banking-secrecy condition at the DRE');
    // Upstream of DRE C includes SRE-F of the holding system, never of its host or a called API
    const upC = B.chainOf(reg, 'DRE|d:CORE|C').up.map((e) => e.key);
    assert.ok(upC.includes('SRE|C|core') && upC.includes('SRE|C|dc') && upC.includes('SRE|F|core'));
    assert.ok(!upC.includes('SRE|F|dc') && !upC.includes('SRE|F|vendorApi'));
  }
});

test('read-only copy role: inherits C only, avoids live MTPD/integrity/criticality bleed and multi-system service fan-out', () => {
  const m = built([
    'Payments',
    '  Order execution',
    '    Execute payment: customer payment instruction, account balance',
    '  Reporting',
    '    Customer statement: customer statement, account balance',
  ].join('\n'));
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'Ii', { cls: 'A' });
  rate(m, 'Execute payment', 'account balance', 'Av', { profile: P('BBAAA') });
  rate(m, 'Customer statement', 'customer statement', 'Av', { profile: P('EEDDD') });
  m.products.find((p) => p.name === 'Payments').critical = true;
  m.itServices.push({ id: 'svcCore', name: 'Core', desc: '', owner: '' });
  m.dataObjects.push(dataObj(m, 'BAL', ['account balance'], 'svcCore'), dataObj(m, 'STMT', ['customer statement'], 'svcCore'));
  const core = sysObj('core', ['BAL'], [], 'svcCore');
  const stmt = { ...sysObj('stmt', ['STMT'], [], 'svcCore'), data: [{ dataId: 'STMT', role: 'stores' }, { dataId: 'BAL', role: 'copy' }] };
  const analytics = { ...sysObj('analytics', []), data: [{ dataId: 'BAL', role: 'copy' }] };
  m.systems.push(core, stmt, analytics);
  const ordProc = m.processes.find((p) => p.name === 'Order execution');
  ordProc.services = [{ serviceId: 'svcCore', functionIds: [] }];
  const repProc = m.processes.find((p) => p.name === 'Reporting');
  repProc.services = [{ serviceId: 'svcCore', functionIds: [] }];
  const n = B.normalise(m);
  // Multi-system service: core holds BAL authoritatively, stmt only has copy → only core implements Execute payment
  const impl = B.implementedFunctions(n);
  assert.ok(impl.get('core').some((e) => e.functionId === fnId(n, 'Execute payment')));
  assert.ok(!impl.get('stmt').some((e) => e.functionId === fnId(n, 'Execute payment')));
  assert.ok(impl.get('stmt').some((e) => e.functionId === fnId(n, 'Customer statement')));
  const sys = B.inheritSystems(n);
  // stmt inherits C = A (from BAL copy) and Av = D (from its own Customer statement), NOT Av = A or Ii = A from Execute payment
  assert.equal(sys.stmt.codes.C.cls, 'A');
  assert.equal(sys.stmt.codes.Av.cls, 'D');
  assert.equal(sys.stmt.codes.Ii.cls, null);
  // analytics (read-only copy, no implemented functions): C = A, Ii = null, Av = null
  assert.equal(sys.analytics.codes.C.cls, 'A');
  assert.equal(sys.analytics.codes.Ii.cls, null);
  assert.equal(sys.analytics.codes.Av.cls, null);
  // analytics is NOT flagged critical merely for holding a read-only copy
  assert.equal(B.criticality(n).system.analytics.critical, false);
  assert.equal(B.criticality(n).system.core.critical, true);
  // register: analytics SRE-C reaches C disclosure only
  const reg = B.riskEventRegister(n, { view: 'CIIAA' });
  assert.deepEqual(B.eventReach(n, reg, 'SRE|C|analytics').worst, { C: 'A' });
  // its failure can disclose the copy (C) as well, nothing else
  assert.deepEqual(B.eventReach(n, reg, 'SRE|F|analytics').worst, { C: 'A' });
});

test('access control (IAM) propagates consistently to IAM system, its runs-on host, and SRE-C reach (even without IT services)', () => {
  const m = built();
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'A' });
  rate(m, 'Execute payment', 'customer payment instruction', 'If', { cls: 'B' });
  m.dataObjects.push(dataObj(m, 'BAL', ['account balance', 'customer payment instruction']));
  const core = sysObj('core', ['BAL'], ['host']);
  const iam = { ...sysObj('iam', [], ['host']), accessControl: true };
  const host = sysObj('host', []);
  m.systems.push(core, iam, host);
  const n = B.normalise(m);
  const sys = B.inheritSystems(n);
  assert.equal(sys.iam.codes.C.cls, 'A');
  assert.equal(sys.iam.codes.If.cls, 'B');
  assert.equal(sys.host.codes.C.cls, 'A');
  assert.equal(sys.host.codes.If.cls, 'B');
  const reg = B.riskEventRegister(n, { view: 'CIIAA' });
  const rIamC = B.eventReach(n, reg, 'SRE|C|iam');
  assert.equal(rIamC.viaAccessControl, true);
  assert.deepEqual(rIamC.worst, { C: 'A', If: 'B' });
  const rHostC = B.eventReach(n, reg, 'SRE|C|host');
  assert.equal(rHostC.viaAccessControl, true);
  assert.deepEqual(rHostC.worst, { C: 'A', If: 'B' });
  // IAM failure reaches no data event: it holds none (access control acts through compromise only)
  assert.equal(B.eventReach(n, reg, 'SRE|F|iam').bre, 0);
});

test('normative (S5) impact propagates side-by-side without merging into BIA (S2) class', () => {
  const m = built();
  // Operational BIA impact for C is mild (D), while BankA Art. 47 is Existence-threatening (A)
  rate(m, 'Execute payment', 'account balance', 'C', { cls: 'D' });
  const pay = m.products.find((p) => p.name === 'Payments');
  const bankA = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'BankA (BankG)')), impact: 'A', infoIds: [infoId(m, 'account balance')] };
  pay.obligations.push(bankA);
  m.dataObjects.push(dataObj(m, 'BAL', ['account balance']));
  m.systems.push(sysObj('core', ['BAL'], ['host']), sysObj('host', []));
  const infoInh = B.inheritInformation(m);
  const dataInh = B.inheritData(m, infoInh);
  const sysInh = B.inheritSystems(m, dataInh, infoInh);
  // S2 BIA class stays strictly D; S5 regCls is A; effectiveCls is A
  assert.equal(infoInh[infoId(m, 'account balance')].codes.C.cls, 'D');
  assert.equal(infoInh[infoId(m, 'account balance')].codes.C.regCls, 'A');
  assert.equal(B.effectiveCls(infoInh[infoId(m, 'account balance')].codes.C), 'A');
  assert.equal(dataInh.BAL.codes.C.cls, 'D');
  assert.equal(dataInh.BAL.codes.C.regCls, 'A');
  assert.equal(sysInh.core.codes.C.cls, 'D');
  assert.equal(sysInh.core.codes.C.regCls, 'A');
  assert.equal(sysInh.host.codes.C.regCls, 'A');
  const reg = B.riskEventRegister(m, { infoInh, dataInh, sysInh });
  assert.equal(reg.byKey['SRE|C|core'].cls, 'D');
  assert.equal(reg.byKey['SRE|C|core'].regCls, 'A');
  assert.equal(reg.byKey['DRE|d:BAL|C'].regCls, 'A');
});

test('availabilityRef shorter than 1w never drops events that escalate later; mutual API call cycles converge order-independently', () => {
  const m = built();
  m.org.availabilityRef = '1h';
  rate(m, 'Execute payment', 'customer payment instruction', 'Av', { profile: { '1h': 'NR', '4h': 'NR', '1d': 'C', '3d': 'B', '1w': 'A' } });
  m.dataObjects.push(dataObj(m, 'PAY', ['customer payment instruction']));
  const pay = m.products.find((p) => p.name === 'Payments');
  const dora = { ...B.newObligation(B.OBLIGATION_LIBRARY.find((o) => o.regime === 'DORA')), minClass: 'B', impact: 'B' };
  pay.obligations.push(dora);
  const lk = B.obligationLinks(m);
  assert.equal(lk.byObligation[dora.id].filter((l) => l.linked).length, 1, 'obligation link survives 1h NR reference');
  assert.equal(lk.byObligation[dora.id][0].from, '3d');
  const reg = B.riskEventRegister(m, { view: 'CIIAA' });
  const bk = 'BRE1|' + B.ratingKey(fnId(m, 'Execute payment'), infoId(m, 'customer payment instruction'), 'Av');
  assert.ok(reg.byKey[bk], 'BRE1 remains in register when later windows have impact');
  assert.equal(reg.byKey[bk].mtpd, 3);
  assert.ok(reg.byKey['DRE|d:PAY|Av'], 'DRE remains in register when later windows have impact');

  // Mutual API call cycle: A calls B, B calls A — order-independent fixed-point
  const m1 = built();
  rate(m1, 'Execute payment', 'customer payment instruction', 'Av', { profile: P('CBAAA') });
  m1.dataObjects.push(dataObj(m1, 'PAY', ['customer payment instruction']));
  const sA = { ...sysObj('a', ['PAY']), calls: ['b'] };
  const sB = { ...sysObj('b', []), calls: ['a'] };
  m1.systems.push(sA, sB);
  const inh1 = B.inheritSystems(m1);
  assert.equal(inh1.a.codes.Av.cls, 'A');
  assert.equal(inh1.b.codes.Av.cls, 'A');
  assert.equal(inh1.a.callsCycle, true);
  assert.equal(inh1.b.callsCycle, true);
  // Reverse order of systems array gives identical result
  const m2 = JSON.parse(JSON.stringify(m1));
  m2.systems.reverse();
  const inh2 = B.inheritSystems(m2);
  assert.equal(inh2.a.codes.Av.cls, 'A');
  assert.equal(inh2.b.codes.Av.cls, 'A');
});

test('Light ↔ Advanced mode: same data model, C·I·A ratings, split protection, transparent 1:1 data objects, collapsed BRE₁', () => {
  const m = B.mergeOutline(B.emptyModel('light'), B.parseOutline(OUTLINE).tree).model;
  assert.equal(m.org.mode, 'light');
  const fid = fnId(m, 'Execute payment');
  const iid = infoId(m, 'customer payment instruction');
  // Rate C, I, A in Light mode
  B.writeCiaRating(m, fid, iid, 'C', { cls: 'B' });
  B.writeCiaRating(m, fid, iid, 'I', { cls: 'A', rationale: 'wrong payment' });
  B.writeCiaRating(m, fid, iid, 'A', { cls: null, profile: P('DCBAA') });
  assert.equal(B.readCiaRating(m, fid, iid, 'I').cls, 'A');
  assert.equal(B.readCiaRating(m, fid, iid, 'I').split, false);
  assert.equal(B.readCiaRating(m, fid, iid, 'A').cls, 'A');
  assert.equal(B.readCiaRating(m, fid, iid, 'A').split, false);
  // Link information straight to an IT system via ensureDataForInfo (idempotent 1:1 data object)
  const d1 = B.ensureDataForInfo(m, iid);
  const d2 = B.ensureDataForInfo(m, iid);
  assert.equal(d1.id, d2.id);
  m.systems.push({ ...sysObj('app', []), data: [{ dataId: d1.id, role: 'stores' }] });
  // Light register collapses un-split Ii/If → I and Av/Ac → A
  const regL = B.riskEventRegister(m);
  assert.deepEqual(regL.bre.map((b) => b.code).sort(), ['A', 'C', 'I']);
  assert.deepEqual(regL.dre.map((d) => d.code).sort(), ['A', 'C', 'I']);
  assert.equal(regL.byKey['SRE|C|app'].cls, 'A');
  // Light progress checklist has no IT-service/obligation nag items
  const progL = B.progress(m);
  assert.ok(progL.some((i) => i.id === 'infoSystem'));
  assert.ok(!progL.some((i) => i.id === 'obligations' || i.id === 'dataService'));
  // Switch to Advanced and refine Ii vs If → switch back to Light preserves split without loss
  m.org.mode = 'advanced';
  m.ratings[B.ratingKey(fid, iid, 'Ii')].cls = 'C';
  assert.equal(B.hasAdvancedFeatures(m).any, true);
  m.org.mode = 'light';
  const viewI = B.readCiaRating(m, fid, iid, 'I');
  assert.equal(viewI.split, true);
  assert.equal(viewI.cls, 'A');
  // Split Ii/If stays separate in register (never silently merged)
  const regSplit = B.riskEventRegister(m);
  assert.deepEqual(regSplit.bre.map((b) => b.code).sort(), ['A', 'C', 'If', 'Ii']);
  // Legacy exports without org.mode normalise to 'advanced'
  assert.equal(B.normalise({ products: [] }).org.mode, 'advanced');
  assert.equal(B.normalise({ org: { mode: 'light' }, products: [] }).org.mode, 'light');
});
