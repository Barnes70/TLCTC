'use strict';
// Recursive-descent parser for grammar/tlctc-attack-path.abnf (v2.9).
// parsePath(text, { replication = true }) -> { ok: true } | { ok: false, error }
// With replication:false it is the v2.7 grammar (no replication groups); the
// backward-compatibility test relies on that switch.

const DRE_LETS = ['Ii', 'If', 'I', 'Av', 'Ac', 'A', 'C'];
const INTRA_TYPES = ['sandbox', 'privilege', 'process', 'hypervisor'];
const isAlnum = (c) => /^[A-Za-z0-9]$/.test(c || '');
const isVchar = (c) => c !== undefined && c.charCodeAt(0) >= 0x21 && c.charCodeAt(0) <= 0x7e;

function parsePath(text, opts = {}) {
  const REPL = opts.replication !== false;
  const s = String(text);
  let i = 0;
  const fail = (msg) => { throw new SyntaxError(`${msg} at ${i}: "${s.slice(i, i + 24)}"`); };
  const sp = () => { while (s[i] === ' ') i++; };
  const peek = (lit) => s.startsWith(lit, i);
  const eat = (lit) => { if (peek(lit)) { i += lit.length; return true; } return false; };
  const need = (lit) => { if (!eat(lit)) fail(`expected "${lit}"`); };
  const attempt = (fn) => {
    const save = i;
    try { return fn(); } catch (e) { if (!(e instanceof SyntaxError)) throw e; i = save; return null; }
  };
  const many = (fn) => { let n = 0; while (attempt(fn) !== null) n++; return n; };
  const word = (pred, what) => { const st = i; while (pred(s[i])) i++; if (i === st) fail(`expected ${what}`); return s.slice(st, i); };

  const arrow = () => { if (!(eat('→') || eat('->'))) fail('expected arrow'); return true; };
  const dtAnn = () => { need('['); need('Δt'); need('='); word((c) => isVchar(c) && c !== ']', 'Δt value'); need(']'); return true; };
  const stepAnn = () => {
    need('[');
    if (eat('inferred]')) return true;
    word((c) => isAlnum(c) || c === '_' || c === '-', 'annotation key');
    need('=');
    word((c) => isVchar(c) && c !== ']', 'annotation value');
    need(']');
    return true;
  };
  const sphere = () => { need('@'); word((c) => isAlnum(c) || '_-()'.includes(c || '#'), 'sphere name'); return true; };
  const boundary = () => {
    need('||['); word((c) => isAlnum(c) || c === '_' || c === '-', 'boundary context'); need('][');
    sphere(); while (eat('⇒')) sphere(); arrow(); sphere();
    need(']||'); return true;
  };
  const intra = () => {
    need('|[');
    if (!INTRA_TYPES.some((t) => eat(t))) fail('expected intra-system type');
    need('][');
    sphere(); arrow(); sphere();
    need(']|'); return true;
  };
  const dreTag = () => {
    need('+'); sp(); need('[DRE:'); sp();
    const let1 = () => { if (!DRE_LETS.some((l) => eat(l))) fail('expected DRE code'); return true; };
    let1();
    many(() => { sp(); need(','); sp(); return let1(); });
    need(']'); return true;
  };
  const breTag = () => {
    need('+'); sp(); need('[BRE:'); sp();
    word((c) => isAlnum(c) || " -_/()&.'".includes(c || '#'), 'BRE label');
    need(']'); return true;
  };
  const trailer = () => {
    many(() => { sp(); return stepAnn(); });
    attempt(() => { sp(); return dreTag(); });
    many(() => { sp(); return breTag(); });
    return true;
  };
  const clusterRef = () => {
    if (eat('TLCTC-')) { word((c) => /[0-9]/.test(c || ''), 'digits'); need('.'); word((c) => /[0-9]/.test(c || ''), 'digits'); return true; }
    need('#');
    if (!(eat('10') || /[1-9]/.test(s[i] || '') && ++i)) fail('expected cluster number');
    if (/[0-9]/.test(s[i] || '')) fail('no such cluster');
    if (s[i] === '.' && /[1-9]/.test(s[i + 1] || '')) { i += 2; if (/[0-9]/.test(s[i] || '')) fail('no such sub-cluster'); } // v2.9: #X.Y
    return true;
  };
  const classifiedStep = () => {
    clusterRef();
    attempt(() => { sp(); return boundary(); });
    many(() => { sp(); return intra(); });
    trailer();
    return 'classified';
  };
  const unresolvedStep = () => {
    if (!(eat('?') || eat('…') || eat('...'))) fail('expected step');
    attempt(() => { sp(); return boundary(); });
    many(() => { sp(); return intra(); });
    many(() => { sp(); return stepAnn(); });
    return 'unresolved';
  };
  const step = () => attempt(classifiedStep) || unresolvedStep();

  const multiplier = () => {
    if (!(eat('×') || eat('x'))) fail('expected multiplier');
    const recursive = eat('*');
    if (!recursive && !eat('?')) {
      eat('~');
      const n = word((c) => /[0-9]/.test(c || ''), 'replication count');
      if (/^0/.test(n) || Number(n) < 2) fail('replication count must be 2 or more');
    }
    // per-generation tempo and generation count annotate ×* only, directly after it (core §7.8);
    // GEN_ANN = DT_ANN / "[gen=" ["~"] (1*DIGIT / "?") "]"
    const genAnn = () => {
      need('[gen='); eat('~');
      if (!eat('?')) word((c) => /[0-9]/.test(c || ''), 'generation count');
      need(']'); return true;
    };
    if (recursive) many(() => attempt(dtAnn) || attempt(genAnn));
    return true;
  };

  // "(" STEP 1*("+" STEP) ")" — returns the kinds of its steps; no trailer.
  const parBody = () => {
    need('('); sp();
    const kinds = [step()];
    sp(); need('+'); if (peek(' [DRE:') || peek('[DRE:')) fail('DRE tag'); sp(); kinds.push(step());
    many(() => { sp(); need('+'); if (peek(' [DRE:') || peek('[DRE:')) fail('DRE tag'); sp(); kinds.push(step()); return true; });
    sp(); need(')');
    return kinds;
  };
  // A PAR_GROUP inside a replication body: its own trailer, never a multiplier (no nesting).
  const innerParGroup = () => {
    if (parBody().includes('unresolved')) fail('unresolved step inside a replication group');
    trailer();
    if (peek('×') || peek('x')) fail('nested replication group');
    return true;
  };
  const seqBody = () => {
    need('('); sp();
    const item = () => attempt(classifiedStep) || innerParGroup();
    const single = attempt(classifiedStep);
    if (!single) innerParGroup();
    const link = () => { sp(); arrow(); attempt(() => { sp(); return dtAnn(); }); sp(); return item(); };
    if (!single) link(); // a body opening with a parallel group needs an edge: ((#1 + #7))×2 is no group
    many(link);
    sp(); need(')');
    return true;
  };
  const group = () => {
    const par = attempt(parBody);
    if (par) {
      if (REPL && (peek('×') || peek('x'))) {
        if (par.includes('unresolved')) fail('unresolved step inside a replication group');
        multiplier();
      }
      trailer();
      return true;
    }
    if (!REPL) fail('sequential group needs the replication extension');
    seqBody(); multiplier(); trailer();
    return true;
  };
  const phase = () => (peek('(') ? group() : step());
  const edge = () => { arrow(); attempt(() => { sp(); return dtAnn(); }); return true; };

  try {
    sp();
    phase();
    many(() => { sp(); edge(); sp(); return phase(); });
    sp();
    if (i !== s.length) fail('unexpected text');
    return { ok: true };
  } catch (e) {
    if (e instanceof SyntaxError) return { ok: false, error: e.message };
    throw e;
  }
}

module.exports = { parsePath };
