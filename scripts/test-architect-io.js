'use strict';
// Import, export and notation of tools/attack-path-architect.html. The tool is one
// HTML file, so its script is run here with a stub DOM. The judge for the notation is
// scripts/lib/path-grammar.js. Run: node --test scripts/test-architect-io.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { parsePath } = require('./lib/path-grammar');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'tools/attack-path-architect.html'), 'utf8');
const script = html.match(/<script>\s*\/\/ =+\s*\/\/ TLCTC ARCHITECT[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g, '');
const ctx = vm.createContext({ window: {}, document: { getElementById: () => null, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console });
vm.runInContext(script, ctx);
const app = (expr) => vm.runInContext(expr, ctx);
const plain = (o) => JSON.parse(JSON.stringify(o));
const importData = (d) => plain(ctx.convertImport(d));
const notation = (c) => ctx.generateNotationString(c);
const legal = (n, what) => assert.ok(parsePath(n).ok, `${what}: ${n} — ${parsePath(n).error}`);

const read = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json'))
  .map((f) => [f, JSON.parse(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'))]).filter(([, d]) => d.path_sequence);
const records = [...read('attack-paths'), ...read('json-schemas/layer-3/examples')];

test('every Layer-3 record imports with all steps and a legal notation', () => {
  assert.ok(records.length >= 60);
  for (const [f, d] of records) {
    const c = importData(d);
    const n = d.path_sequence.reduce((a, i) => a + (i.mode === 'replicated' ? i.steps.length : 1), 0);
    assert.equal(c.path.length, n, f);
    legal(notation(c), f);
    const times = d.path_sequence.flatMap((i) => (i.mode === 'replicated' ? [...i.steps.slice(0, -1), i] : [i])).slice(0, -1)
      .map((i) => i.delta_t_to_next).filter(Boolean);
    assert.deepEqual([...notation(c).matchAll(/→ ?\[Δt=([^\]]+)\]/g)].map((m) => m[1]), times, `${f}: Δt unchanged`);
  }
});

test('replication groups keep their multiplier', () => {
  const by = (f) => notation(importData(records.find((r) => r[0] === f)[1]));
  assert.match(by('ad-domain-admin-cascade-2025.json'), /\(#1 →\[Δt=~minutes\] #7 \+ \[DRE: Ac\]\)×\?$/);
  assert.match(by('shai-hulud-worm-2025.json'), /\(#10 \|\|\[update\]\[@Maintainer⇒@npm→@Consumer\]\|\| →\[Δt=instant\] #1 .*\)×\*\[Δt=~12h\]/);
});

const step = (o) => ({ id: 1, cluster: 1, cluster2: null, sphere: 'Org', dtVal: '5', dtUnit: 'm', velocityClass: 'VC-3', description: 'x', ...o });
const full = {
  title: 'Case', metadata: { sequence_id: 'INC-1', analyst: 'A', organization: 'Org X', description: 'd', created: '2026-01-01T00:00:00.000Z', threat_actor: { name: 'T', motivation: 'Financial', sophistication: 'Expert' } },
  path: [
    step({ cluster: 9, boundary: { context: 'human', source: 'External', target: 'Org' }, ioc: '1.2.3.4', timestamp: '2026-01-01T10:00:00Z', confidence: 'high', evidence: 'IR-42', dre: { types: ['C'], title: 't', desc: 'd' } }),
    step({ status: 'unresolved', unresolved_type: 'gap', cluster: null, candidates: ['#2', '#7'], estimated_count: '2-4', dtVal: '~minutes', stage: 'final' }),
    step({ cluster: 1, cluster2: 6, mitre: 'T1059, T1078', cve: 'CVE-2026-12345', inferred: true, bizRisk: { title: 'B', desc: 'bd' }, dtVal: '?', velocityClass: '' }),
    step({ cluster: 5, boundary: { context: 'signaling', source: 'Attacker', target: 'Victim', transit: ['CarrierB', 'CarrierA'] }, dtVal: '<=6', dtUnit: 'd', velocityClass: 'VC-1' }),
    step({ cluster: 1, replication: { id: 'g1', kind: 'approximate', count: 2000, notes: 'fan-out' }, dtVal: '~3', dtUnit: 'mo', velocityClass: 'VC-1' }),
    step({ cluster: 7, replication: { id: 'g1', kind: 'approximate', count: 2000, notes: 'fan-out' }, dre: { types: ['Ac', 'Ii'], title: 't2', desc: 'd2' } }),
    step({ cluster: 3, intraBoundaries: [{ type: 'sandbox', from: 'renderer', to: 'os' }], dtVal: '', velocityClass: '' }),
  ],
};
// ids are new after an import; empty fields are the same as missing ones, and so is a stage
// that only repeats the automatic one (first = initial, last = final, others = intermediate)
const autoStage = (s, i, all) => s.stage === ctx.stageAt(i, all.length);
const norm = (c) => plain({ ...c, metadata: { ...c.metadata, framework_version: undefined, modified: undefined }, path: c.path.map((s, i, all) => Object.fromEntries(Object.entries({ ...s, id: undefined, replication: s.replication && { ...s.replication, id: 'g' } }).filter(([k, v]) => v !== null && v !== undefined && v !== '' && v !== false && !(k === 'stage' && autoStage(s, i, all)) && !(k === 'dtUnit' && !/\d$/.test(s.dtVal || ''))).sort())) });

test('export and import lose nothing', () => {
  assert.deepEqual(norm(importData(plain(ctx.buildExport(full)))), norm(full));
});

test('every built-in template survives export and import, with a legal notation', () => {
  for (const [k, t] of Object.entries(app('TEMPLATES'))) {
    legal(notation(t), k);
    const back = importData(plain(ctx.buildExport(t)));
    assert.equal(notation(back), notation(t), k);
    assert.deepEqual(norm(back).path, norm(t).path, k);
  }
});

test('the boundary operator follows its cluster', () => {
  assert.match(notation(full), /^#9 \|\|\[human\]\[@External→@Org\]\|\| \+ \[DRE: C\] →\[Δt=5m\] … →\[Δt=~minutes\] \(#1 \+ #6\) →\[Δt=\?\]/);
  legal(notation(full), 'full');
});

test('V3.0 files: data risks kept, Δt moved from "since last step" to "to next step"', () => {
  const v3 = { title: 'old', created: '2025-11-24T20:00:00.000Z', version: '3.0', type: 'TLCTC-Case', path: [
    { id: 1, cluster: 9, sphere: '3rd Party', dtVal: '0', dtUnit: 'm', date: '2025-11-17', time: '08:00', software: 'Mail', ioc: 'x', cve: '', cwe: 'CWE-200', mitre: 'T1566', dataRisk: { type: 'CIA', title: 't', desc: 'd' }, bizRisk: { title: 'b', desc: 'e' } },
    { id: 2, cluster: 4, sphere: 'Org', dtVal: '15', dtUnit: 'm', dataRisk: null, bizRisk: null }] };
  const c = importData(v3);
  assert.equal(notation(c), '#9 + [DRE: C, I, A] →[Δt=15m] #4');
  assert.equal(c.path[1].dtVal, '');
  assert.equal(c.path[0].sphere, 'Vendor');
  assert.equal(c.path[0].timestamp, '2025-11-17T08:00:00Z');
  assert.equal(c.path[0].cve, 'CWE-200');
  assert.equal(c.path[0].ioc, 'Mail; x');
  assert.equal(c.path[0].bizRisk.title, 'b');
  assert.equal(c.path[0].velocityClass, 'VC-3');
});

test('files written by the faulty V6.0 export are repaired', () => {
  const d = plain(ctx.buildExport(full));
  d.attack_sequence[1].delta_t_to_next = '~minutesm';
  d.attack_sequence[2].delta_t_to_next = '?m';
  assert.deepEqual(importData(d).path.slice(1, 3).map((s) => s.dtVal), ['~minutes', '?']);
});

test('velocity classes', () => {
  const vc = (v, u) => ctx.calculateVelocityClass(v, u);
  assert.deepEqual([vc('instant'), vc('~seconds'), vc('~minutes'), vc('~hours'), vc('~days'), vc('~months'), vc('?', 'm'), vc('<=6', 'd'), vc('5', 'ms'), vc('~3', 'mo'), vc('1', 'y'), vc('59', 'm'), vc('23', 'h')],
    ['VC-4', 'VC-4', 'VC-3', 'VC-2', 'VC-1', 'VC-1', '', 'VC-1', 'VC-4', 'VC-1', 'VC-1', 'VC-3', 'VC-2']);
});

test('what cannot be shown is reported, never dropped silently', () => {
  const d = { metadata: { incident_id: 'x' }, path_sequence: [
    { mode: 'parallel', steps: [{ step_id: 'a', status: 'unresolved', unresolved_type: 'single', notes: 'n' }, { step_id: 'b', cluster: '#2' }, { step_id: 'c', cluster: '#6' }, { step_id: 'd', cluster: '#4' }] },
    { step_id: 'e', cluster: 'TLCTC-02.10' }] };
  const w = []; const c = plain(ctx.convertImport(d, w));
  assert.equal(notation(c), '(#2 + #6) → #2');
  assert.equal(w.length, 2);
  assert.match(w.join('\n'), /TLCTC-02\.10/);
});

test('exports carry the current framework version and canonical cluster names', () => {
  const newest = fs.readdirSync(path.join(ROOT, 'json-schemas/layer-1')).map((f) => /^tlctc-framework\.v(\d+)\.(\d+)\.json$/.exec(f)).filter(Boolean)
    .sort((a, b) => a[1] - b[1] || a[2] - b[2]).pop();
  assert.equal(ctx.buildExport(full).metadata.framework_version, `${newest[1]}.${newest[2]}`);
  const dict = require(path.join(ROOT, 'json-schemas/layer-1', newest[0]));
  const names = Object.values(dict.clusters).map((c) => c.name).sort();
  assert.deepEqual(Object.values(app('CLUSTERS')).map((c) => c.name).sort(), names);
});

test('templates follow the rules the editor enforces', () => {
  const dict = fs.readFileSync(path.join(ROOT, 'json-schemas/layer-1/tlctc-framework.v2.8.json'), 'utf8');
  const labels = Object.fromEntries([...script.matchAll(/value: 'template:(\w+)', text: '[^']*\((\d+) steps/g)].map((m) => [m[1], +m[2]]));
  for (const [k, t] of Object.entries(app('TEMPLATES'))) {
    assert.equal(labels[k], t.path.filter((s) => s.status !== 'unresolved').length, `${k}: step count in the menu`);
    for (const s of t.path) {
      assert.ok(!(s.cluster === 4 && s.dre), `${k}: DRE on #4 (R-CRED)`);
      assert.ok(!(s.cluster2 && [s.cluster, s.cluster2].sort().join() === '1,7'), `${k}: deployment is #1 → #7`);
      for (const r of (s.description || '').match(/R-[A-Z]+(?:-\d+)?/g) || []) assert.ok(dict.includes(`"${r}"`), `${k}: ${r} is not a current rule`);
    }
  }
});

test('the bundled example files import with all steps and survive a round trip', () => {
  const dir = path.join(ROOT, 'tools/examples');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => [f, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))])
    .filter(([, d]) => Array.isArray(d.path) && d.path[0].cluster);
  assert.ok(files.length >= 4);
  for (const [f, d] of files) {
    const c = importData(d);
    legal(notation(c), f);
    assert.equal(notation(importData(plain(ctx.buildExport(c)))), notation(c), f);
    assert.ok(c.path.some((s) => s.dre), `${f}: data risks kept`);
  }
});
