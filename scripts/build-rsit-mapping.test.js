'use strict';
// Tests for scripts/build-rsit-mapping.js (node:test). Run: node --test scripts/build-rsit-mapping.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { buildMachinetag, tlctcElement } = require('./build-rsit-mapping.js');
const { checkGenerated, checkTags } = require('./validate-rsit.js');

const ROOT = path.resolve(__dirname, '..');
const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const load = () => ({
  mapping: readJSON('mappings/rsit/tlctc-rsit.json'),
  machinev1: readJSON('mappings/rsit/pinned/machinev1'),
  misp: readJSON('integrations/misp/galaxy/clusters/tlctc.json'),
});
const allEntries = (mt) => mt.values.flatMap((g) => g.entry.map((e) => ({ id: `${g.predicate}/${e.value}`, e })));

test('tag rule: exactly 7 tagged values', () => {
  const { mapping, machinev1, misp } = load();
  const out = JSON.parse(buildMachinetag(mapping, machinev1, misp));
  const tagged = allEntries(out).filter(({ e }) => e.tlctc.some((x) => x.machinetag)).map(({ id }) => id).sort();
  assert.deepStrictEqual(tagged, [
    'availability/ddos', 'fraud/phishing', 'information-gathering/scanner', 'information-gathering/social-engineering',
    'intrusions/burglary', 'intrusions/unprivileged-account-compromise', 'malicious-code/infected-system',
  ]);
});

test('tag and uuid are those of the TLCTC MISP galaxy cluster', () => {
  const { mapping, misp } = load();
  const el = tlctcElement(mapping.entries.find((e) => e.rsit_id === 'malicious-code/infected-system'), misp);
  assert.strictEqual(el.machinetag, 'misp-galaxy:tlctc="Malware - #7"');
  assert.strictEqual(el.uuid, '449eec0a-3329-5016-b69d-3e5b0042f37c'); // as merged in MISP/misp-galaxy#1355
});

test('missing galaxy cluster throws, naming it', () => {
  const { mapping, misp } = load();
  misp.values = misp.values.filter((x) => x.meta.external_id !== '#7');
  assert.throws(() => tlctcElement(mapping.entries.find((e) => e.rsit_id === 'malicious-code/infected-system'), misp), /galaxy has no cluster #7/);
});

test('tag check rejects another cluster, a wrong uuid and the old taxonomy tag', () => {
  const { mapping, machinev1, misp } = load();
  const text = buildMachinetag(mapping, machinev1, misp);
  assert.deepStrictEqual(checkTags(JSON.parse(text), mapping, misp), []);
  const change = (fn) => {
    const out = JSON.parse(text);
    fn(allEntries(out).find(({ id }) => id === 'malicious-code/infected-system').e.tlctc[0]);
    return checkTags(out, mapping, misp);
  };
  const other = misp.values.find((x) => x.meta.external_id === '#1');
  assert.strictEqual(change((x) => { x.machinetag = `misp-galaxy:tlctc="${other.value}"`; x.uuid = other.uuid; }).length, 1);
  assert.strictEqual(change((x) => { x.uuid = other.uuid; }).length, 1);
  assert.strictEqual(change((x) => { x.machinetag = 'tlctc:cluster="07-malware"'; }).length, 1);
});

test('untagged element carries candidates and no machinetag', () => {
  const { mapping, misp } = load();
  const el = tlctcElement(mapping.entries.find((e) => e.rsit_id === 'availability/dos'), misp);
  assert.deepStrictEqual(el.candidates, ['#6', '#2', '#3']);
  assert.strictEqual(el.machinetag, undefined);
  assert.strictEqual(el.uuid, undefined);
  assert.strictEqual(el.mapping_type, 'conditional');
});

test('entry keys sorted', () => {
  const { mapping, machinev1, misp } = load();
  const out = JSON.parse(buildMachinetag(mapping, machinev1, misp));
  for (const { e } of allEntries(out)) assert.deepStrictEqual(Object.keys(e), ['description', 'expanded', 'tlctc', 'value']);
});

test('generated text = machinev1 + tlctc only', () => {
  const { mapping, machinev1, misp } = load();
  const text = buildMachinetag(mapping, machinev1, misp);
  assert.ok(text.endsWith('}\n') && !text.includes('\r'));
  const out = JSON.parse(text);
  for (const g of out.values) for (const e of g.entry) delete e.tlctc;
  assert.deepStrictEqual(out, machinev1);
});

test('CRLF copy of generated files passes the byte check', () => {
  const { mapping, machinev1, misp } = load();
  const text = buildMachinetag(mapping, machinev1, misp);
  const failures = checkGenerated({ machinetagOnDisk: text.replace(/\n/g, '\r\n'), expectedMachinetag: text,
    mdOnDisk: 'a\r\nb\r\n', expectedMd: 'a\nb\n' });
  assert.deepStrictEqual(failures, []);
});

test('changed generated file fails the byte check', () => {
  const failures = checkGenerated({ machinetagOnDisk: '{}\n', expectedMachinetag: '{"a":1}\n', mdOnDisk: 'a\n', expectedMd: 'a\n' });
  assert.strictEqual(failures.length, 1);
});

test('chain note: phishing DRE is potential and sits on the #9 step', () => {
  const { mapping, misp } = load();
  const el = tlctcElement(mapping.entries.find((e) => e.rsit_id === 'fraud/phishing'), misp);
  assert.ok(el.note.startsWith('#9 (potential DRE C) → #4'), el.note);
});

test('attempt note says no successful step, not "not an incident"', () => {
  const { mapping, misp } = load();
  const el = tlctcElement(mapping.entries.find((e) => e.rsit_id === 'intrusion-attempts/brute-force'), misp);
  assert.ok(el.note.includes('control evidence, not a successful step'), el.note);
  assert.ok(!el.note.includes('not an incident'));
});
