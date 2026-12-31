'use strict';
// Tests for scripts/lib/path-grammar.js, the parser of grammar/tlctc-attack-path.abnf
// (v2.8: replication groups, core §7). Run: node --test scripts/test-path-grammar.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parsePath } = require('./lib/path-grammar');

const ROOT = path.resolve(__dirname, '..');
const ok = (t) => assert.ok(parsePath(t).ok, `should accept: ${t} — ${parsePath(t).error}`);
const bad = (t) => assert.ok(!parsePath(t).ok, `should reject: ${t}`);

test('v2.7 notation stays legal', () => {
  ok('#9 ||[human][@External→@Org]|| →[Δt=24h] #7 →[Δt=5m] #4 →[Δt=15m] #1 → #7 + [DRE: Ac]');
  ok('#3 |[sandbox][@renderer→@os]|');
  ok('#3 →[Δt=0s] #7 →[Δt=4h] ? →[Δt=<10m] #4 → #1');
  ok('(#1 + #7) + [DRE: Ac]');
  ok('#9 ||[human][@Attacker⇒@SMSProvider→@Victim]|| -> #4 [conf=low] + [DRE: C, Ii]');
  ok('TLCTC-02.10 → #4 [inferred] → … → #1 + [DRE: C] + [BRE: Account Takeover Fraud]');
});

test('v2.7 notation errors stay errors', () => {
  bad('#11 → #1');
  bad('#1 →');
  bad('? + [DRE: C]');
  bad('#1 + [DRE: X]');
  bad('#1 → #7 trailing prose');
});

test('v2.9 draft: sub-cluster short forms #X.Y and BRE tags', () => {
  ok('#9.1 ||[email][@External→@Org]|| → #4');
  ok('#9.2 ||[email][@External→@Org]|| + [DRE: If] + [BRE: Payment to the attacker]');
  ok('#10.3 → #2.1 → #7');
  bad('#9.0 → #4');
  bad('#9.12 → #4');
  bad('#11.1');
  bad('#9. → #4');
  bad('? + [BRE: Payment to the attacker]');
});

test('replication: fan-out, approximate, unknown-many, recursion, ASCII alias', () => {
  ok('#1 → (#1 → #7)×~2000 + [DRE: Ac]');
  ok('#2 →[Δt=0s] #7 → (#2 → #7)×*[Δt=~12h/gen] + [DRE: Ac]');
  ok('(#2 → #7)×*[gen=~5]');
  ok('(#1 → #7)×?');
  ok('(#1 → #7)x2000');
  ok('(#1 + #7)×3');
  ok('#4 → (#7)×~40');
  ok('(#10 ||[update][@Registry→@Org]|| → #7 → #1)×* + [DRE: C]');
});

test('replication: rejected forms', () => {
  bad('(#1 → #7)');          // sequential group without a multiplier
  bad('(#4 → #1) + [DRE: C]');
  bad('(#1 → #7)×');         // multiplier without a count
  bad('(#1 → #7)×0');        // no replication
  bad('(#1 → #7)×1');        // no replication
  bad('((#2 → #7)×*)×3');    // nested groups (owner 2026-12-08)
  bad('(? → #7)×5');         // no unresolved step inside a group
  bad('(… → #7)×5');
  bad('((? + #1) → #7)×5');   // not inside an inner parallel group either
  ok('((#1 + #4) → #7)×~40');
  bad('#1×5');               // a multiplier needs a group
  bad('(#1 → #7)×5 → ');     // dangling edge
});

test('replication can be switched off (v2.7 grammar) and then rejects groups', () => {
  assert.ok(!parsePath('(#1 → #7)×5', { replication: false }).ok);
  assert.ok(parsePath('(#1 + #7)', { replication: false }).ok);
});

test('backward compatibility: every corpus notation the v2.7 grammar accepts is still accepted', () => {
  const texts = [];
  for (const dir of ['attack-paths', 'json-schemas/layer-3/examples', 'agentic-ai/attack-paths'].filter((d) => fs.existsSync(path.join(ROOT, d)))) {
    for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((x) => x.endsWith('.json'))) {
      const rec = JSON.parse(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'));
      const notes = (rec.metadata && rec.metadata.notes) || '';
      for (const m of notes.matchAll(/(?:attack path|notation|path)(?:\s*\([^)]*\))?\s*:\s*([^\n]+)/gi)) texts.push(m[1].trim());
    }
  }
  for (const doc of ['documentation/tlctc-v2.9-core.md', 'documentation/tlctc-v2.0-whitepaper.md']) {
    for (const line of fs.readFileSync(path.join(ROOT, doc), 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      if (/^(#\d|\(|TLCTC-)/.test(t)) texts.push(t);
    }
  }
  assert.ok(texts.length > 50, `corpus too small: ${texts.length}`);
  const regressions = texts.filter((t) => parsePath(t, { replication: false }).ok && !parsePath(t).ok);
  assert.deepStrictEqual(regressions, []);
});

test('documentation notation blocks conform to the grammar (core, handbook, application); "Invalid:" blocks are rejected', () => {
  const { notationBlocks } = require('./lib/notation-blocks');
  const failures = [];
  for (const doc of ['documentation/tlctc-v2.8-core.md', 'documentation/tlctc-v2.9-core.md', 'documentation/tlctc-v2.0-whitepaper.md', 'documentation/tlctc-v2.8-application.md', 'documentation/tlctc-v2.9-application.md']) {
    const blocks = notationBlocks(fs.readFileSync(path.join(ROOT, doc), 'utf8'));
    assert.ok(blocks.length > 2, `${doc}: too few notation blocks`);
    for (const b of blocks) {
      const r = parsePath(b.text);
      if (b.invalid ? r.ok : !r.ok) failures.push(`${doc}:${b.line} ${b.invalid ? '(Invalid: block parses) ' : ''}${b.text.slice(0, 90)}`);
    }
  }
  assert.deepStrictEqual(failures, []);
});

test('gate fixes: groups need an operator, annotations attach to ×* only (ABNF 1*, Gemini v2.8 gate)', () => {
  bad('(#1) → #7');                 // a parenthesised single step is no group
  bad('((#1 + #7))×2');             // a replication body needs an edge
  bad('(#1 → #7)×5[Δt=~1h]');       // per-generation tempo belongs to ×* only
  ok('(#1 → #7)×5 [conf=low]');     // a step annotation stays legal in the trailer
  ok('(#2 → #7)×*[Δt=~1h/gen][gen=~5]');
  bad('(#2 → #7)×* [Δt=~1h/gen]');   // generation annotations attach directly to ×*
  ok('(#1 + #7)×3');
});

test('several intra-system annotations may follow one step (handbook R-INTRA-8 compressed form)', () => {
  ok('#3 |[sandbox][@A→@B]| |[privilege][@user→@root]| → #7');
  ok('#3 ||[messaging][@Attacker⇒@Apple(iMessage)→@Target]|| |[sandbox][@iMessage→@BlastDoor]| |[process][@BlastDoor→@WebKit]|');
  bad('#3 |[memory][@A→@B]|');
});

test('glossary inline notations conform to the grammar (v2.8)', () => {
  const fs = require('fs');
  const g = fs.readFileSync(require('path').join(__dirname, '..', 'documentation', 'tlctc-glossary.md'), 'utf8');
  const spans = [...g.matchAll(/`([^`\n]+)`/g)].map((m) => m[1])
    .filter((t) => /^(#\d|\(#|TLCTC-\d|\?|…)/.test(t) && /→|->/.test(t));
  assert.ok(spans.length > 40, 'glossary notations found');
  for (const t of spans) ok(t);
});
