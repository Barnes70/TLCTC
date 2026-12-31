'use strict';
// Tests for scripts/build-pdf.js: --footer flag and PDF title metadata.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const has = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' }).status === 0;
const HAVE_PYPDF = spawnSync('python', ['-c', 'import pypdf']).status === 0;
const HAVE_PDFTOTEXT = has('pdftotext', ['-v']) || spawnSync('pdftotext', ['-v']).error === undefined;

function build(md, extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-pdf-'));
  const inP = path.join(dir, 'in.md');
  const outP = path.join(dir, 'out.pdf');
  fs.writeFileSync(inP, md);
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-pdf.js'), inP, outP, ...extra], { stdio: 'pipe' });
  return outP;
}
const text = (pdf) => execFileSync('pdftotext', ['-enc', 'UTF-8', pdf, '-'], { encoding: 'utf8' });
const title = (pdf) => execFileSync('python', ['-c', 'import sys,pypdf;print(pypdf.PdfReader(sys.argv[1]).metadata.title)', pdf], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }).trim();

test('custom footer replaces the default', { skip: !HAVE_PDFTOTEXT }, () => {
  const pdf = build('# Footer Probe\n\nBody text.\n', ['--footer', 'Layered Event Modelling probe']);
  const t = text(pdf);
  assert.match(t, /Layered Event Modelling probe/);
  assert.doesNotMatch(t, /Cause-Oriented Cyber Threat Taxonomy/);
});

test('default footer is unchanged', { skip: !HAVE_PDFTOTEXT }, () => {
  assert.match(text(build('# Default Probe\n\nBody.\n', [])), /A Cause-Oriented Cyber Threat Taxonomy/);
});

test('PDF title metadata is the first heading', { skip: !HAVE_PYPDF }, () => {
  assert.strictEqual(title(build('# A Title With Δt\n\nBody.\n', ['--footer', 'x'])), 'A Title With Δt');
});

const TOC_MD = '# Probe\n\nIntro.\n\n<!-- toc -->\n<!-- /toc -->\n\n# Part A\n\n## 1. First × one\n\nText.\n\n' + 'Filler paragraph.\n\n'.repeat(80) + '### 1.1 Second\n\n```\n# not a heading\n```\n';
const pyPages = 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nd=r.outline\nf=lambda o:[x for y in o for x in (f(y) if isinstance(y,list) else [(y.title,r.get_destination_page_number(y)+1)])]\nprint(";".join(f"{t}={n}" for t,n in f(d)))';

test('contents: list is written, page numbers match the bookmarks', { skip: !(HAVE_PDFTOTEXT && HAVE_PYPDF) }, () => {
  const pdf = build(TOC_MD, ['--write-toc']);
  const md = fs.readFileSync(path.join(path.dirname(pdf), 'in.md'), 'utf8');
  assert.match(md, /- \[Part A\]\(#part-a\)\n  - \[1\. First × one\]\(#1-first--one\)\n    - \[1\.1 Second\]\(#11-second\)/);
  assert.doesNotMatch(md, /\[not a heading\]/);
  const marks = execFileSync('python', ['-c', pyPages, pdf], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  const page = marks.match(/1\.1 Second=(\d+)/)[1];
  assert.ok(Number(page) > 3);
  const toc = execFileSync('pdftotext', ['-layout', '-f', '2', '-l', '2', '-enc', 'UTF-8', pdf, '-'], { encoding: 'utf8' });
  assert.match(toc, new RegExp(`1\\.1 Second\\s+${page}\\b`));
});

test('contents: a stale list stops the build', () => {
  assert.throws(() => build(TOC_MD, []), /does not match the headings/);
});
