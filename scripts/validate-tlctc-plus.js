'use strict';
// Validates TLCTC+ reporting records. Part of `npm run validate`.
//   node scripts/validate-tlctc-plus.js                 the JSON examples of the specification (§18)
//   node scripts/validate-tlctc-plus.js record.json …   your own records
// Beyond json-schemas/layer-3/tlctc-plus-record.schema.json it checks what a schema cannot:
// path syntax (grammar/tlctc-plus-attack-path.abnf), V-1, V-2, V-6, the two bridges of #9 (V-9,
// V-10), V-11, the DRE behind a BRE-DATA code (D-1), agreement of tlctc_steps[] with the path, and
// references to steps. It does not compare bre_chain.expression with the nodes.
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const { loadGrammar } = require('./lib/abnf');

const ROOT = path.resolve(__dirname, '..');
const SPEC = path.join(ROOT, 'documentation/tlctc-plus-specification.md');
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(fs.readFileSync(path.join(ROOT, 'json-schemas/layer-3/tlctc-plus-record.schema.json'), 'utf8')));
const grammar = loadGrammar(fs.readFileSync(path.join(ROOT, 'grammar/tlctc-plus-attack-path.abnf'), 'utf8'));

const isNine = (c) => /^(#9(\.[12])?|TLCTC-09\.\d\d)$/.test(c);
// Bridge of a #9 step (R-BRIDGE-9): '1' into cyber, '2' into fraud or extortion, '0' not determined,
// undefined for other clusters. TLCTC-09.1x belongs to #9.1, TLCTC-09.2x to #9.2.
const bridge = (c) => (c === '#9' ? '0' : ((/^#9\.(\d)$/.exec(c) || /^TLCTC-09\.(\d)\d$/.exec(c) || [])[1]));
// One spelling per step, so that #9.1 and TLCTC-09.10, or #4 and TLCTC-04.00, agree.
const norm = (c) => (c === '...' ? '…' : c.replace(/^#9\.(\d)$/, 'TLCTC-09.$10')
  .replace(/^#(\d+)$/, (_, n) => `TLCTC-${n.padStart(2, '0')}.00`));
const isUnresolved = (c) => ['?', '…', '...'].includes(c);

// Cluster tokens of a path in order. Bracketed annotations, boundaries and multipliers are
// removed first, so the "?" of [Δt=?] or ×? is not read as an unresolved step.
function pathClusters(p) {
  const bare = p.replace(/\|\|\[[^\]]*\]\[[^\]]*\]\|\|/g, ' ').replace(/\|\[[^\]]*\]\[[^\]]*\]\|/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ').replace(/\)[×x](~?\d+|\?|\*)/g, ')');
  return bare.match(/#9\.[12]|#\d+|TLCTC-\d\d\.\d\d|\?|…|\.\.\./g) || [];
}

// D-1 (§13.10): the DRE types a BRE-DATA code can be reached from.
function dreTypesFor(code) {
  const m = /^BRE-DATA\.(\d)(\d)$/.exec(code);
  if (!m) return null;
  if (m[1] === '1') return ['C'];
  if (m[1] === '2') return { 1: ['Ii', 'I'], 2: ['Ii', 'I'], 3: ['Ii', 'I'], 4: ['If', 'I'], 5: ['If', 'I'] }[m[2]] || ['I', 'Ii', 'If'];
  if (m[1] === '3') return { 2: ['Av', 'A'], 4: ['Ac', 'A'] }[m[2]] || ['A', 'Av', 'Ac'];
  return null;
}

function checkRecord(r) {
  const errors = [];
  if (!validate(r)) {
    for (const e of validate.errors) errors.push(`${e.instancePath || '/'} ${e.message}${e.params && e.params.additionalProperty ? ` (${e.params.additionalProperty})` : ''}`);
    return errors;
  }
  const v12 = r.tlctc_plus_version === '0.12';
  const bridges = v12 || r.tlctc_plus_version === '0.11'; // versions that know #9.1 and #9.2
  const legacy = r.tlctc_plus_version === '0.9'; // v0.9 allowed step annotations inside tlctc_path
  const steps = r.tlctc_steps || [];
  const ids = new Set(steps.map((s) => s.step_id));
  if (ids.size !== steps.length) errors.push('tlctc_steps: step_id is not unique');

  let clusters = [];
  if (r.record_type === 'compromise_record') {
    if (!grammar.match('ANNOTATED_PATH', r.tlctc_path)) errors.push(`tlctc_path is not a TLCTC path: ${r.tlctc_path}`);
    else {
      if (!legacy && /\[(SRE\]|DRE:|Pattern:)/.test(r.tlctc_path)) errors.push('tlctc_path must be the pure cause path, without SRE, DRE or Pattern annotations (§17.3)');
      clusters = pathClusters(r.tlctc_path);
      if (!clusters.some((c) => !isNine(c) && !isUnresolved(c))) errors.push('V-1: the path has no cluster step other than #9');
    }
  } else if (r.record_type === 'pure_9_record') {
    if (!grammar.match('ANNOTATED_9_PATH', r.tlctc_anchor)) errors.push(`tlctc_anchor is not a path of #9 steps: ${r.tlctc_anchor}`);
    else if (/\[(DRE:|Pattern:)/.test(r.tlctc_anchor) && bridges) errors.push('tlctc_anchor must be the pure anchor, without DRE or Pattern annotations (§17.3)');
    else clusters = pathClusters(r.tlctc_anchor);
  } else if (!grammar.match('CLASSIFIED_STEP', r.attempted_step)) {
    errors.push(`attempted_step is not one classified cluster step: ${r.attempted_step}`);
  }

  if (steps.length && clusters.length) {
    const inSteps = steps.map((s) => norm(s.cluster));
    if (inSteps.join(' ') !== clusters.map(norm).join(' ')) errors.push(`tlctc_steps [${steps.map((s) => s.cluster).join(' ')}] differ from the path [${clusters.join(' ')}]`);
  }

  const attempted = r.attempted_step ? pathClusters(r.attempted_step) : [];
  const named = [...clusters, ...steps.map((s) => s.cluster), ...attempted, ...(r.averted_next ? [r.averted_next] : [])];
  const isPayment = (c) => /^BRE-FIN\./.test(c || '');
  if (!v12 && (isPayment(r.averted_next) || steps.some((s) => s.averted_next))) errors.push('V-8: a stopped payment in averted_next needs tlctc_plus_version 0.12 (§4.3)');
  if (!bridges) {
    if (named.some((c) => /^#9\./.test(c))) errors.push('#9.1 and #9.2 need tlctc_plus_version 0.11 or later (§4.5)');
    if (r.record_type === 'pure_9_record' && Math.max(clusters.length, steps.length) > 1) errors.push('several #9 steps in a pure_9_record need tlctc_plus_version 0.11 or later (§4.2)');
  } else {
    const alien = named.find((c) => bridge(c) > '2' || (/^TLCTC-09\.0[1-9]$/.test(c)));
    if (alien) errors.push(`${alien} is not a defined bridge of #9 (§4.5)`);
    // The schema requires tlctc_steps on incident records since v0.11, so every rule can look at the steps.
    const nodes = (r.bre_chain || {}).nodes || [];
    const dres = r.dre || [];
    const step = (id) => steps.find((s) => s.step_id === id);
    const described = (s) => Boolean(s.description && s.description.trim());
    const isDuty = (n) => /^BRE-REG\.1[17]$/.test(n.code); // a reporting duty (§4.4)
    if (r.record_type === 'pure_9_record' && !dres.length && !nodes.length && !r.averted_next && !steps.some(described)) errors.push('V-5: a pure_9_record needs a DRE, a BRE, averted_next or a step description');
    for (const [i, x] of dres.entries()) {
      const at = step(x.linked_to_step);
      if (at && isUnresolved(at.cluster)) errors.push(`V-11: dre[${i}] sits on an unresolved step`);
      if (at && bridge(at.cluster) === '2') errors.push(`V-9: dre[${i}] sits on a #9.2 step`);
    }
    // Since v0.12 a #9.2 step is complete with the order; a stopped payment stands in averted_next,
    // on the record for the end of the path, on the step where further steps followed.
    const last = steps[steps.length - 1];
    if (isPayment(r.averted_next) && !(last && bridge(last.cluster) === '2')) errors.push('V-8: averted_next names a payment, but the path does not end with a #9.2 step');
    const stopped = (s) => isPayment(s.averted_next) || (s === last && isPayment(r.averted_next));
    for (const s of steps) {
      if (s.averted_next && bridge(s.cluster) !== '2') errors.push(`V-8: step ${s.step_id} carries averted_next but is not a #9.2 step`);
      if (bridge(s.cluster) === '2' && stopped(s) && nodes.some((n) => n.linked_to_step === s.step_id && isPayment(n.code))) errors.push(`V-9: the payment of step ${s.step_id} is both stopped and recorded as a BRE`);
      if (isUnresolved(s.cluster) && !described(s)) errors.push(`R-UNRES-8: the unresolved step ${s.step_id} needs a description`);
      if (bridge(s.cluster) === '2' && !stopped(s) && !nodes.some((n) => n.edge === 'causal' && n.linked_to_step === s.step_id && !isDuty(n))) errors.push(`V-9: the #9.2 step ${s.step_id} needs its own BRE, not only a duty (edge causal, linked_to_step ${s.step_id})${v12 ? ", or the stopped payment in averted_next" : ""}`);
      if (r.record_type === 'pure_9_record' && bridge(s.cluster) === '1' && !described(s) && !r.averted_next && !dres.some((x) => x.linked_to_step === s.step_id)) errors.push(`V-10: step ${s.step_id} has no DRE and no averted_next, so its description must say what the person opened`);
    }
    for (const [i, n] of nodes.entries()) {
      if (n.delta_t && n.edge !== 'causal') errors.push(`bre_chain.nodes[${i}]: delta_t needs edge causal (R-BRE-EDGE)`);
      const allowed = dreTypesFor(n.code);
      if (allowed && !dres.some((x) => allowed.includes(x.type))) errors.push(`D-1: ${n.code} needs a DRE of type ${allowed.join(' or ')}`);
      if (n.linked_to_dre) {
        const at = step(n.linked_to_step);
        if (at && bridge(at.cluster) === '2') errors.push(`V-9: bre_chain.nodes[${i}] follows a #9.2 step and has no linked_to_dre`);
        if (!dres.some((x) => x.type === n.linked_to_dre)) errors.push(`bre_chain.nodes[${i}].linked_to_dre names a DRE that is not in the record: ${n.linked_to_dre}`);
        else if (allowed && !allowed.includes(n.linked_to_dre)) errors.push(`D-1: bre_chain.nodes[${i}].linked_to_dre ${n.linked_to_dre} does not fit ${n.code}`);
      }
    }
  }

  // References can only be resolved when the steps are listed.
  if (steps.length) {
    const ref = (id, where) => { if (id !== undefined && !ids.has(id)) errors.push(`${where} names a step that is not in tlctc_steps: ${id}`); };
    for (const [i, x] of (r.patterns || []).entries()) ref(x.linked_to_step, `patterns[${i}].linked_to_step`);
    for (const [i, x] of (r.dre || []).entries()) ref(x.linked_to_step, `dre[${i}].linked_to_step`);
    for (const [i, x] of ((r.bre_chain || {}).nodes || []).entries()) ref(x.linked_to_step, `bre_chain.nodes[${i}].linked_to_step`);
    if (r.sre) {
      ref(r.sre.linked_to_step, 'sre.linked_to_step');
      const marked = r.record_type === 'compromise_record' ? steps.find((s) => !isNine(s.cluster) && !isUnresolved(s.cluster)) : steps[0];
      if (marked && ids.has(r.sre.linked_to_step) && r.sre.linked_to_step !== marked.step_id) errors.push(`${r.record_type === 'compromise_record' ? 'V-2' : '§17.4'}: sre.linked_to_step must be ${marked.step_id}`);
      const pivot = steps.find((s) => s.step_id === r.sre.reporting_pivot_step);
      if (r.sre.reporting_pivot_step !== undefined && (!pivot || isUnresolved(pivot.cluster))) errors.push(`V-6: reporting_pivot_step is not a cluster step of the path: ${r.sre.reporting_pivot_step}`);
    }
  }
  return errors;
}

const specText = () => fs.readFileSync(SPEC, 'utf8').replace(/\r/g, '');
const specExamples = () => [...specText().matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));

if (require.main === module) {
  const args = process.argv.slice(2);
  const records = args.length ? args.map((f) => [f, JSON.parse(fs.readFileSync(f, 'utf8'))]) : specExamples().map((r) => [`specification §18: ${r.case_id}`, r]);
  let bad = 0;
  if (!records.length) { console.log('no records found'); bad = 1; }
  for (const [name, r] of records) {
    const errors = checkRecord(r);
    if (errors.length) { bad++; console.log(`✗ ${name}`); errors.forEach((e) => console.log(`    ${e}`)); }
  }
  if (bad) process.exit(1);
  console.log(`validate-tlctc-plus: OK (${records.length} records)`);
}

module.exports = { checkRecord, pathClusters, bridge, specExamples, specText, grammar };
