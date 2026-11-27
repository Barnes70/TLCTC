#!/usr/bin/env node
// Unit tests for scripts/build-cis.js. Run: node --test scripts/test-build-cis.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validate, buildStarter, stats } = require('./build-cis.js');

const sg = (id, extra = {}) => ({ id, control: +id.split('.')[0], asset_class: 'Software', function: 'PR', ig: 1,
  topic: 'unused services off', clusters: ['#1'], side: 'P', kind: 'tech', hardening: true, rationale: 'Narrows the configured surface (#1).', ...extra });
const doc = (safeguards) => ({ meta: { mapping_date: '2026-10-01' }, safeguards });
// 9 Safeguards for Controls 1–9, 8 for 10–18 = 153 (only the totals are checked, not CIS's real per-control counts)
const full = () => doc(Array.from({ length: 18 }, (_, c) => Array.from({ length: c < 9 ? 9 : 8 }, (_, s) => sg(`${c + 1}.${s + 1}`))).flat());

test('a complete 18-control / 153-Safeguard mapping validates', () => {
  assert.equal(full().safeguards.length, 153);
  assert.deepEqual(validate(full()), []);
});

test('counts are enforced', () => {
  const m = full(); m.safeguards.pop();
  assert.match(validate(m).join('\n'), /expected 153 safeguards/);
});

test('draft mode accepts unmapped rows; strict mode rejects them', () => {
  const m = full(); Object.assign(m.safeguards[0], { topic: '', clusters: null, kind: null, hardening: null, rationale: '' });
  assert.deepEqual(validate(m, { draft: true }), []);
  assert.match(validate(m).join('\n'), /1\.1: unmapped/);
});

test('field checks', () => {
  const cases = [
    [{ id: '4.x' }, /bad id/], [{ control: 7 }, /control 7 does not match/], [{ function: 'XX' }, /function/],
    [{ ig: 4 }, /ig/], [{ asset_class: '' }, /asset_class/], [{ clusters: [] }, /empty clusters/], [{ clusters: ['#11'] }, /unknown clusters/],
    [{ clusters: ['#1', '#1'] }, /duplicate clusters/], [{ clusters: 'some' }, /clusters must be/],
    [{ kind: 'people' }, /kind/], [{ hardening: 'yes' }, /hardening must be boolean/], [{ rationale: '' }, /rationale/],
    [{ topic: 'x'.repeat(61) }, /topic/],
    [{ clusters: 'none', hardening: true }, /hardening.*none/],
  ];
  for (const [patch, re] of cases) {
    const m = full(); Object.assign(m.safeguards[40], patch);
    assert.match(validate(m).join('\n'), re, JSON.stringify(patch));
  }
});

test('duplicate ids are reported', () => {
  const m = full(); m.safeguards[1].id = m.safeguards[0].id;
  assert.match(validate(m).join('\n'), /duplicate/);
});

test('starter places Local, shared Umbrella and nothing for "none"', () => {
  const m = full();
  Object.assign(m.safeguards[0], { function: 'PR', clusters: ['#1', '#4'] });
  Object.assign(m.safeguards[1], { function: 'DE', clusters: 'all', side: undefined, hardening: false });
  Object.assign(m.safeguards[2], { function: 'GV', clusters: 'none', side: undefined, hardening: false });
  const st = buildStarter(m);
  const cells = st.environments[0].cells;
  assert.equal(Object.keys(cells).length, 60);
  assert.ok(cells['1-PR'].local.some((c) => c.id === 'cis-1.1-1'));
  assert.ok(cells['4-PR'].local.some((c) => c.id === 'cis-1.1-4'));
  assert.equal(st.sharedControls.filter((c) => c.id === 'cis-1.2').length, 1);
  for (let n = 1; n <= 10; n++) assert.ok(cells[`${n}-DE`].umbrella.some((u) => u.sharedControlId === 'cis-1.2'));
  assert.ok(!JSON.stringify(st).includes('"cis-1.3'));
  assert.equal(cells['1-PR'].local.find((c) => c.id === 'cis-1.1-1').name, 'CIS 1.1 — unused services off');
  assert.equal(st.exportDate, '2026-10-01T00:00:00.000Z');
});

test('stats count hardening per cluster', () => {
  const m = full(); // every row: ['#1'], hardening true
  Object.assign(m.safeguards[0], { clusters: ['#4', '#5'] });
  Object.assign(m.safeguards[1], { clusters: 'all', side: undefined, hardening: false });
  const s = stats(m);
  assert.equal(s.hardening, 152);
  assert.equal(s.hardeningByCluster['#1'], 151);
  assert.equal(s.hardeningByCluster['#4'], 1);
  assert.equal(s.byCluster['#5'], 1);
  assert.equal(s.neutral, 1);
  assert.equal(s.none, 0);
});

const { dreMatrix } = require('./build-cis.js');

test('data-layer entries: dre codes instead of clusters', () => {
  const ok = full(); Object.assign(ok.safeguards[5], { clusters: null, dre: ['C'], function: 'PR', side: undefined });
  assert.deepEqual(validate(ok), []);
  const cases = [
    [{ clusters: ['#8'], dre: ['C'] }, /either clusters or dre/],
    [{ clusters: null, dre: [] }, /empty dre/],
    [{ clusters: null, dre: ['I'] }, /unknown DRE codes I/],
    [{ clusters: null, dre: ['C', 'C'] }, /duplicate DRE codes/],
    [{ clusters: null, dre: 'some' }, /dre must be an array or "all"/],
  ];
  for (const [patch, re] of cases) {
    const m = full(); Object.assign(m.safeguards[5], { side: undefined }, patch);
    assert.match(validate(m).join('\n'), re, JSON.stringify(patch));
  }
});

test('data-layer entries stay out of the cluster starter and fill the DRE matrix', () => {
  const m = full();
  Object.assign(m.safeguards[5], { clusters: null, dre: ['C'], function: 'PR', side: undefined });
  Object.assign(m.safeguards[6], { clusters: null, dre: ['Ii', 'Av', 'Ac'], function: 'RC', side: undefined });
  Object.assign(m.safeguards[7], { clusters: null, dre: 'all', function: 'ID', side: undefined });
  assert.ok(!JSON.stringify(buildStarter(m)).includes('"cis-1.6'));
  const d = dreMatrix(m);
  assert.deepEqual(d.rows, ['C', 'Ii', 'If', 'Av', 'Ac']);
  assert.deepEqual(d.cells['C-PR'], ['1.6']);
  assert.deepEqual(d.cells['Ac-RC'], ['1.7']);
  for (const r of d.rows) assert.ok(d.cells[`${r}-ID`].includes('1.8'));
  assert.equal(Object.keys(d.cells).length, 30);
  const s = stats(m);
  assert.equal(s.dataLayer, 3);
  assert.equal(s.byDre.C, 2);
});

test('Bow-Tie side is judged per cluster-acting Safeguard', () => {
  const withSide = () => { const m = full(); m.safeguards.forEach((s) => { s.side = 'P'; }); return m; };
  assert.deepEqual(validate(withSide()), []);
  const missing = withSide(); delete missing.safeguards[3].side;
  assert.match(validate(missing).join('\n'), /1\.4: side must be P or DR/);
  const stray = withSide(); Object.assign(stray.safeguards[4], { clusters: 'all' });
  assert.match(validate(stray).join('\n'), /1\.5: side only on cluster-acting/);
  const m = withSide(); m.safeguards[0].side = 'DR'; m.safeguards[0].clusters = ['#4', '#7'];
  const s = stats(m);
  assert.deepEqual(s.bySide['#4'], { P: 0, DR: 1 });
  assert.equal(s.bySide['#1'].P, 152);
});

test('DRE starter for the DRE Matrix tool', () => {
  const { buildDreStarter } = require('./build-cis.js');
  const m = full(); m.safeguards.forEach((s) => { s.side = 'P'; });
  Object.assign(m.safeguards[5], { clusters: null, dre: ['C'], function: 'PR', side: undefined });
  Object.assign(m.safeguards[6], { clusters: null, dre: 'all', function: 'ID', side: undefined });
  const st = buildDreStarter(m);
  assert.equal(st.tool, 'TLCTC DRE Matrix');
  assert.equal(Object.keys(st.cells).length, 30);
  assert.equal(st.cells['C-PR'][0].id, 'cis-1.6-C');
  assert.equal(st.cells['C-PR'][0].name, 'CIS 1.6 — unused services off');
  assert.equal(st.cells['Ac-ID'][0].scope, 'umbrella');
  assert.equal(st.cells['C-PR'][0].scope, 'local');
});

test('enablers (log sources, SIEM, inventory feeds, response capability) are placed in no cell and listed in the enabling register', () => {
  const { buildDreStarter } = require('./build-cis.js');
  const m = full();
  Object.assign(m.safeguards[0], { function: 'DE', clusters: 'all', side: undefined, enabler: 'detection', feeds: ['#1', '#7'] });
  Object.assign(m.safeguards[1], { function: 'DE', clusters: null, dre: ['C'], side: undefined, enabler: 'detection' });
  assert.deepEqual(validate(m), []);
  const st = buildStarter(m);
  for (const cell of Object.values(st.environments[0].cells)) {
    assert.ok(!cell.local.concat(cell.umbrella).some((c) => String(c.id || c.sharedControlId).startsWith('cis-1.1')));
  }
  assert.ok(!st.sharedControls.some((c) => c.id === 'cis-1.1'));
  assert.deepEqual(st.enablers.map((c) => c.id), ['cis-1.1']);
  assert.deepEqual(st.enablers[0].feeds, ['#1', '#7']);
  assert.deepEqual(dreMatrix(m).cells['C-DE'], []);
  assert.deepEqual(dreMatrix(m).enablers, ['1.2']);
  assert.deepEqual(buildDreStarter(m).enablers.map((c) => c.id), ['cis-1.2']);
  const s = stats(m);
  assert.equal(s.enablers, 2);
  assert.equal(s.neutral, 0);
  assert.equal(s.dataLayer, 1);
});

test('enabler field checks', () => {
  const cases = [
    [{ enabler: 'detection', clusters: ['#1'] }, /an enabler acts on no cluster step/],
    [{ enabler: 'yes', clusters: 'all', side: undefined }, /enabler must be one of/],
    [{ detection_enabler: true, clusters: 'all', side: undefined }, /renamed to enabler/],
    [{ feeds: ['#1'], clusters: 'all', side: undefined }, /feeds only on a detection enabler/],
    [{ enabler: 'detection', clusters: 'all', side: undefined, feeds: ['#11'] }, /feeds must be/],
    [{ enabler: 'asset', clusters: 'all', side: undefined, feeds: ['#1'] }, /feeds only on a detection enabler/],
  ];
  for (const [patch, re] of cases) {
    const m = full(); Object.assign(m.safeguards[40], patch);
    assert.match(validate(m).join('\n'), re, JSON.stringify(patch));
  }
});

test('umbrella Safeguards on rows: one shared control per row, named with its per_row objective, linked only there', () => {
  const m = full();
  Object.assign(m.safeguards[0], { function: 'ID', clusters: ['#2', '#3'], side: 'P', scope: 'umbrella',
    per_row: { '#2': 'Server role yes/no', '#3': 'Client role yes/no' } });
  assert.deepEqual(validate(m), []);
  const st = buildStarter(m);
  const cells = st.environments[0].cells;
  assert.deepEqual(st.sharedControls.filter((c) => c.id.startsWith('cis-1.1-')).map((c) => c.id), ['cis-1.1-r2', 'cis-1.1-r3']);
  assert.equal(st.sharedControls.find((c) => c.id === 'cis-1.1-r2').name, 'CIS 1.1 — unused services off (#2): Server role yes/no');
  assert.ok(cells['2-ID'].umbrella.some((u) => u.sharedControlId === 'cis-1.1-r2'));
  assert.ok(cells['3-ID'].umbrella.some((u) => u.sharedControlId === 'cis-1.1-r3'));
  assert.ok(!cells['1-ID'].umbrella.some((u) => u.sharedControlId.startsWith('cis-1.1')));
  assert.ok(!cells['2-ID'].local.some((c) => c.id.startsWith('cis-1.1')));
  const s = stats(m);
  assert.equal(s.split, 1);
  assert.equal(s.umbrellaPlacements, 2);
  assert.equal(s.byCluster['#3'], 1);
});

test('local Safeguards carry their per_row objective in the name', () => {
  const m = full();
  Object.assign(m.safeguards[0], { clusters: ['#1', '#4'], per_row: { '#1': 'Function scope', '#4': 'Credential use' } });
  assert.deepEqual(validate(m), []);
  const cells = buildStarter(m).environments[0].cells;
  assert.equal(cells['4-PR'].local.find((c) => c.id === 'cis-1.1-4').name, 'CIS 1.1 — unused services off (#4): Credential use');
});

test('scope and per_row field checks', () => {
  const cases = [
    [{ scope: 'global', per_row: { '#1': 'x' } }, /scope must be "umbrella"/],
    [{ scope: 'umbrella' }, /needs per_row/],
    [{ clusters: 'all', side: undefined, scope: 'umbrella', per_row: { '#1': 'x' } }, /scope only on a Safeguard placed on named rows/],
    [{ per_row: { '#2': 'x' } }, /per_row keys must equal its rows/],
    [{ per_row: { '#1': '' } }, /per_row #1 must be text/],
    [{ per_row: { '#1': 'x'.repeat(121) } }, /per_row #1 must be text/],
  ];
  for (const [patch, re] of cases) {
    const m = full(); Object.assign(m.safeguards[40], patch);
    assert.match(validate(m).join('\n'), re, JSON.stringify(patch));
  }
});

test('data-layer umbrella Safeguards carry a per_row objective per DRE code', () => {
  const { buildDreStarter } = require('./build-cis.js');
  const m = full();
  Object.assign(m.safeguards[5], { clusters: null, dre: ['C', 'If'], function: 'ID', side: undefined, scope: 'umbrella',
    per_row: { C: 'Entitled readers', If: 'Claimed origin' } });
  assert.deepEqual(validate(m), []);
  const st = buildDreStarter(m);
  assert.equal(st.cells['If-ID'][0].name, 'CIS 1.6 — unused services off (If): Claimed origin');
  assert.equal(st.cells['If-ID'][0].scope, 'umbrella');
  assert.deepEqual(st.cells['Av-ID'], []);
  assert.deepEqual(dreMatrix(m).cells['C-ID'], ['1.6']);
  const bad = full();
  Object.assign(bad.safeguards[5], { clusters: null, dre: ['C', 'If'], function: 'ID', side: undefined, scope: 'umbrella', per_row: { C: 'x' } });
  assert.match(validate(bad).join('\n'), /per_row keys must equal its rows/);
});
