'use strict';
// Validates TLCTC+ reporting records. Part of `npm run validate`.
//   node scripts/validate-tlctc-plus.js                 the JSON examples of the specification (§18)
//   node scripts/validate-tlctc-plus.js record.json …   your own records
// Beyond json-schemas/layer-3/tlctc-plus-record.schema.json it checks what a schema cannot:
// path syntax (grammar/tlctc-plus-attack-path.abnf), V-1, V-2, V-6, agreement of tlctc_steps[]
// with the path, and references to steps.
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

const isNine = (c) => c === '#9' || /^TLCTC-09\./.test(c);
const isUnresolved = (c) => ['?', '…', '...'].includes(c);

// Cluster tokens of a path in order. Bracketed annotations, boundaries and multipliers are
// removed first, so the "?" of [Δt=?] or ×? is not read as an unresolved step.
function pathClusters(p) {
  const bare = p.replace(/\|\|\[[^\]]*\]\[[^\]]*\]\|\|/g, ' ').replace(/\|\[[^\]]*\]\[[^\]]*\]\|/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ').replace(/\)[×x](~?\d+|\?|\*)/g, ')');
  return bare.match(/#\d+|TLCTC-\d\d\.\d\d|\?|…|\.\.\./g) || [];
}

function checkRecord(r) {
  const errors = [];
  if (!validate(r)) {
    for (const e of validate.errors) errors.push(`${e.instancePath || '/'} ${e.message}${e.params && e.params.additionalProperty ? ` (${e.params.additionalProperty})` : ''}`);
    return errors;
  }
  const legacy = r.tlctc_plus_version === '0.9'; // v0.9 allowed step annotations inside tlctc_path
  const steps = r.tlctc_steps || [];
  const ids = new Set(steps.map((s) => s.step_id));
  if (ids.size !== steps.length) errors.push('tlctc_steps: step_id is not unique');

  let clusters = [];
  if (r.record_type === 'compromise_record') {
    if (!grammar.match('ANNOTATED_PATH', r.tlctc_path)) errors.push(`tlctc_path is not a TLCTC path: ${r.tlctc_path}`);
    else {
      if (!legacy && /\[(SRE|DRE:|Pattern:)/.test(r.tlctc_path)) errors.push('tlctc_path must be the pure cause path, without SRE, DRE or Pattern annotations (§17.3)');
      clusters = pathClusters(r.tlctc_path);
      if (!clusters.some((c) => !isNine(c) && !isUnresolved(c))) errors.push('V-1: the path has no cluster step other than #9');
    }
  } else if (r.record_type === 'pure_9_record') {
    if (!grammar.match('ANNOTATED_9_STEP', r.tlctc_anchor)) errors.push(`tlctc_anchor is not a single #9 step: ${r.tlctc_anchor}`);
    else clusters = pathClusters(r.tlctc_anchor);
  } else if (!grammar.match('CLASSIFIED_STEP', r.attempted_step)) {
    errors.push(`attempted_step is not one classified cluster step: ${r.attempted_step}`);
  }

  if (steps.length && clusters.length) {
    const norm = (c) => (c === '...' ? '…' : c);
    const inSteps = steps.map((s) => norm(s.cluster));
    if (inSteps.join(' ') !== clusters.map(norm).join(' ')) errors.push(`tlctc_steps [${inSteps.join(' ')}] differ from the path [${clusters.join(' ')}]`);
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
      if (marked && ids.has(r.sre.linked_to_step) && r.sre.linked_to_step !== marked.step_id) errors.push(`V-2: sre.linked_to_step must be ${marked.step_id}`);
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

module.exports = { checkRecord, pathClusters, specExamples, specText, grammar };
