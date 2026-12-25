'use strict';
// Small ABNF recogniser for the repository's own grammars (grammar/*.abnf).
// loadGrammar(text) -> { rules, undefinedRules, match(ruleName, input) -> boolean }
// Accepts the two deviations from RFC 5234 those files use: "_" (and 2DIG) in rule
// names, and quoted UTF-8 literals. Recursion through a rule at the same position
// (left recursion) is not supported; the grammars have none.

function parseRules(text) {
  const rules = {};
  let name = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    let quoted = false, line = '';
    for (const c of raw) {
      if (c === '"') quoted = !quoted;
      if (c === ';' && !quoted) break;
      line += c;
    }
    if (!line.trim()) continue;
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) {
      name = m[1];
      if (name in rules) throw new Error(`duplicate rule ${name}`);
      rules[name] = m[2];
    } else rules[name] += ` ${line.trim()}`;
  }
  return rules;
}

function parseExpr(s) {
  let i = 0;
  const ws = () => { while (/\s/.test(s[i] || '')) i++; };
  const close = (c) => { ws(); if (s[i++] !== c) throw new Error(`expected ${c} in: ${s}`); };
  function alternation() {
    const items = [concatenation()];
    ws();
    while (s[i] === '/') { i++; items.push(concatenation()); ws(); }
    return items.length > 1 ? { t: 'alt', items } : items[0];
  }
  function concatenation() {
    const items = [];
    ws();
    while (i < s.length && !')]/'.includes(s[i])) { items.push(repetition()); ws(); }
    return { t: 'cat', items };
  }
  function repetition() {
    if (/^2DIG(?![A-Z0-9_])/.test(s.slice(i))) { i += 4; return { t: 'ref', name: '2DIG' }; }
    const [all, lo, star, hi] = s.slice(i).match(/^(\d*)(\*?)(\d*)/);
    i += all.length;
    const item = element();
    if (!all) return item;
    return star ? { t: 'rep', lo: Number(lo || 0), hi: hi ? Number(hi) : Infinity, item } : { t: 'rep', lo: Number(lo), hi: Number(lo), item };
  }
  function element() {
    if (s[i] === '(') { i++; const e = alternation(); close(')'); return e; }
    if (s[i] === '[') { i++; const e = alternation(); close(']'); return { t: 'rep', lo: 0, hi: 1, item: e }; }
    if (s[i] === '"') { const j = s.indexOf('"', i + 1); const v = s.slice(i + 1, j); i = j + 1; return { t: 'lit', v }; }
    let m = s.slice(i).match(/^%x([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?/);
    if (m) { i += m[0].length; return { t: 'range', lo: parseInt(m[1], 16), hi: parseInt(m[2] || m[1], 16) }; }
    m = s.slice(i).match(/^[A-Za-z][A-Za-z0-9_]*/);
    if (!m) throw new Error(`cannot read: ${s.slice(i)}`);
    i += m[0].length;
    return { t: 'ref', name: m[0] };
  }
  const e = alternation();
  if (i < s.length) throw new Error(`unread rest: ${s.slice(i)}`);
  return e;
}

function loadGrammar(text) {
  const raw = parseRules(text);
  const rules = {};
  for (const k of Object.keys(raw)) rules[k] = parseExpr(raw[k]);
  const used = new Set();
  const walk = (n) => { if (n.t === 'ref') used.add(n.name); (n.items || []).forEach(walk); if (n.item) walk(n.item); };
  Object.values(rules).forEach(walk);

  // Every end position is kept, so ambiguity and greedy repetition cannot hide a valid parse.
  function match(ruleName, input) {
    const memo = new Map();
    const ends = (n, p) => {
      if (n.t === 'lit') return input.slice(p, p + n.v.length) === n.v ? [p + n.v.length] : [];
      if (n.t === 'range') { const c = input.charCodeAt(p); return c >= n.lo && c <= n.hi ? [p + 1] : []; }
      if (n.t === 'ref') {
        const key = `${n.name}@${p}`;
        if (!memo.has(key)) { memo.set(key, []); memo.set(key, ends(rules[n.name], p)); }
        return memo.get(key);
      }
      if (n.t === 'alt') return [...new Set(n.items.flatMap((x) => ends(x, p)))];
      if (n.t === 'cat') return n.items.reduce((ps, x) => [...new Set(ps.flatMap((q) => ends(x, q)))], [p]);
      const out = new Set(n.lo === 0 ? [p] : []);
      let front = [p];
      for (let c = 1; c <= n.hi && front.length; c++) {
        front = [...new Set(front.flatMap((q) => ends(n.item, q)))].filter((q) => c <= n.lo || !out.has(q));
        if (c >= n.lo) front.forEach((q) => out.add(q));
      }
      return [...out];
    };
    return ends({ t: 'ref', name: ruleName }, 0).includes(input.length);
  }
  return { rules, undefinedRules: [...used].filter((u) => !(u in rules)), match };
}

module.exports = { loadGrammar };
