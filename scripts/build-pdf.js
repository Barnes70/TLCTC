// Render a TLCTC markdown paper to a machine-readable, Google-Scholar-friendly PDF.
// Deps: marked and puppeteer (see package.json).
// Usage: node scripts/build-pdf.js <input.md> <output.pdf> [--footer "<text>"] [--write-toc]
//
// Contents page: a paper that holds the marker pair <!-- toc --> … <!-- /toc -->
// gets a contents page with page numbers and PDF bookmarks. The list between the
// markers is what GitHub shows; the build stops when it does not match the
// headings, and --write-toc rewrites it. Papers without the marker are unchanged.
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { marked } = require("marked");
const puppeteer = require("puppeteer");

const args = process.argv.slice(2);
let footerText = "TLCTC — A Cause-Oriented Cyber Threat Taxonomy";
const fi = args.indexOf("--footer");
if (fi !== -1) {
  footerText = args[fi + 1];
  args.splice(fi, 2);
}
const wi = args.indexOf("--write-toc");
const writeToc = wi !== -1;
if (writeToc) args.splice(wi, 1);
const [inPath, outPath] = args;
if (!inPath || !outPath || !footerText) {
  console.error('Usage: node scripts/build-pdf.js <input.md> <output.pdf> [--footer "<text>"]');
  process.exit(1);
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

let md = fs.readFileSync(inPath, "utf8");
const docTitle = ((md.match(/^# (.+)$/m) || [])[1] || "TLCTC").trim();

const TOC = /<!-- toc -->([\s\S]*?)<!-- \/toc -->/;
const hasToc = TOC.test(md);
const plain = (s) => s.replace(/[*`]/g, "").replace(/\\([|*_])/g, "$1").trim();
// GitHub's anchor rule: lower case, punctuation removed, each space becomes a hyphen.
const slug = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
let headings = [];
if (hasToc) {
  const after = md.slice(md.search(TOC)).replace(TOC, "");
  headings = marked.lexer(after)
    .filter((t) => t.type === "heading" && t.depth <= 3)
    .map((t, i) => ({ depth: t.depth, text: plain(t.text), id: `toc-${i}` }));
  const eol = md.includes("\r\n") ? "\r\n" : "\n";
  const list = headings.map((h) => `${"  ".repeat(h.depth - 1)}- [${h.text}](#${slug(h.text)})`).join(eol);
  if (md.match(TOC)[1].trim() !== list) {
    if (!writeToc) {
      console.error(`${inPath}: the contents list does not match the headings. Run again with --write-toc.`);
      process.exit(1);
    }
    md = md.replace(TOC, () => `<!-- toc -->${eol}${eol}${list}${eol}${eol}<!-- /toc -->`);
    fs.writeFileSync(inPath, md);
  }
}

function render(pages) {
  if (!hasToc) return marked.parse(md, { mangle: false, headerIds: true });
  const nav =
    '<nav class="toc"><p class="toc-title">Contents</p>' +
    headings.map((h) =>
      `<a class="d${h.depth}" href="#${h.id}"><span>${esc(h.text)}</span><i></i><b>${pages ? pages[h.id] : "00"}</b></a>`
    ).join("") + "</nav>";
  let i = 0;
  const [before, rest] = md.split(TOC).filter((_, k) => k !== 1);
  const body = marked.parse(rest).replace(/<h([123])>/g, (m, d) => `<h${d} id="toc-${i++}">`);
  if (i !== headings.length) throw new Error(`contents: ${headings.length} headings listed, ${i} rendered`);
  return marked.parse(before) + nav + body;
}

// Chrome writes the link targets as "/toc-3 [12 0 R /XYZ …]" and the page tree as plain objects.
function pageNumbers(pdf) {
  const s = Buffer.from(pdf).toString("latin1");
  const obj = (n) => (s.match(new RegExp(`(?:^|\\n)${n} 0 obj\\n([\\s\\S]*?)\\nendobj`)) || [])[1] || "";
  const order = [];
  const walk = (n) => {
    const kids = obj(n).match(/\/Kids \[([^\]]*)\]/);
    if (!kids) return void order.push(n);
    for (const k of kids[1].matchAll(/(\d+) 0 R/g)) walk(k[1]);
  };
  walk(s.match(/\/Type \/Catalog\s*\/Pages (\d+) 0 R/)[1]);
  const out = {};
  for (const m of s.matchAll(/\/(toc-\d+) \[(\d+) 0 R/g)) out[m[1]] = order.indexOf(m[2]) + 1;
  for (const h of headings) if (!out[h.id]) throw new Error(`contents: no page found for "${h.text}"`);
  return out;
}

const css = `
  @page { size: A4; margin: 22mm 20mm 20mm 20mm; }
  html { -webkit-print-color-adjust: exact; }
  body {
    font-family: Georgia, "Cambria Math", "Segoe UI Symbol", "Times New Roman", serif;
    font-size: 10.5pt; line-height: 1.5; color: #111; max-width: 100%;
  }
  h1 { font-size: 20pt; line-height: 1.25; margin: 0 0 4pt; }
  h2 { font-size: 14pt; margin: 20pt 0 6pt; border-bottom: 1px solid #ccc; padding-bottom: 3pt; page-break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 14pt 0 4pt; page-break-after: avoid; }
  h4 { font-size: 10.5pt; margin: 12pt 0 4pt; page-break-after: avoid; }
  p { margin: 0 0 8pt; text-align: justify; }
  ul, ol { margin: 0 0 8pt; padding-left: 20pt; }
  li { margin: 0 0 3pt; }
  strong { font-weight: 700; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 9pt; background: #f4f4f4; padding: 0 2px; border-radius: 2px; }
  pre { font-family: Consolas, "Courier New", monospace; font-size: 8.7pt; line-height: 1.35;
        background: #f6f8fa; border: 1px solid #e1e4e8; border-radius: 4px; padding: 8px 10px;
        white-space: pre-wrap; word-wrap: break-word; page-break-inside: avoid; margin: 0 0 10pt; }
  pre code { background: none; padding: 0; font-size: inherit; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 10pt; font-size: 9.5pt; page-break-inside: avoid; }
  th, td { border: 1px solid #ccc; padding: 4px 7px; text-align: left; vertical-align: top; }
  th { background: #f0f0f0; }
  h1 + p { color: #333; }
  img { max-width: 100%; height: auto; display: block; margin: 10pt auto; page-break-inside: avoid; }
` + (hasToc ? `
  .toc { page-break-before: always; page-break-after: always; }
  .toc-title { font-size: 14pt; font-weight: 700; margin: 0 0 8pt; border-bottom: 1px solid #ccc; padding-bottom: 3pt; }
  .toc a { display: flex; align-items: baseline; color: #111; text-decoration: none; line-height: 1.27; font-size: 9.3pt; }
  .toc a i { flex: 1; border-bottom: 1px dotted #999; margin: 0 5pt; }
  .toc a b { font-weight: 400; min-width: 14pt; text-align: right; }
  .toc a.d1 { font-size: 10.5pt; font-weight: 700; margin-top: 8pt; color: #1e3a5f; }
  .toc a.d1 b { font-weight: 700; }
  .toc a.d2 { margin-top: 2pt; }
  .toc a.d3 { padding-left: 14pt; color: #444; }
  p:has(> img), p:has(+ pre) { page-break-after: avoid; }
  h1[id] { page-break-before: always; margin-bottom: 8pt; font-size: 17pt; }
  h1[id] + p { color: #111; }
  h1, h2, h3 { page-break-inside: avoid; white-space: pre-wrap; } /* pre-wrap keeps the space at a line break in the bookmark */
  tr { page-break-inside: avoid; }
` : "");

const wrapHtml = (bodyHtml) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(docTitle)}</title><style>${css}</style></head>
<body>${bodyHtml}</body></html>`;

// Serve the HTML from a temp file in the markdown's own directory so that
// relative image paths (e.g. images/foo.svg) resolve; page.setContent()
// renders at about:blank, which cannot load file:// subresources.
const tmpHtmlPath = path.join(
  path.dirname(path.resolve(inPath)),
  `.${path.basename(inPath)}.build-pdf.tmp.html`
);

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  const print = async (pages) => {
    fs.writeFileSync(tmpHtmlPath, wrapHtml(render(pages)));
    await page.goto(pathToFileURL(tmpHtmlPath).href, { waitUntil: "networkidle0" });
    return page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="font-size:8px; width:100%; text-align:center; color:#888;">' +
        esc(footerText) + " &nbsp;·&nbsp; " +
        '<span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margin: { top: "22mm", bottom: "16mm", left: "20mm", right: "20mm" },
      ...(hasToc ? { outline: true } : {}),
    });
  };
  let pdf = await print(null);
  if (hasToc) {
    const pages = pageNumbers(pdf);
    pdf = await print(pages);
    if (JSON.stringify(pageNumbers(pdf)) !== JSON.stringify(pages)) throw new Error("contents: page numbers moved in the second pass");
  }
  fs.writeFileSync(outPath, pdf);
  await browser.close();
  fs.unlinkSync(tmpHtmlPath);
  const kb = (fs.statSync(outPath).size / 1024).toFixed(0);
  console.log(`PDF written: ${path.resolve(outPath)} (${kb} KB)`);
})().catch((e) => {
  try { fs.unlinkSync(tmpHtmlPath); } catch {}
  console.error(e);
  process.exit(1);
});
