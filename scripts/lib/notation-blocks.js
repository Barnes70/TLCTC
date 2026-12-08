'use strict';
// Extract attack-path notation from fenced code blocks of a markdown document.
// A line ending in an edge (→, ->, →[Δt=…]) continues on the next line; any other
// line break separates two paths. Commentary after three or more spaces is cut.
// Returns [{ line, text, invalid }]: line = 1-based line of the path's first line;
// invalid = the block is introduced by a line reading "Invalid:" (a grammar counter-example).
const START = /^(#\d|\(\s*(#\d|TLCTC-)|TLCTC-|\?|…)/;

function notationBlocks(markdown) {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let inFence = false;
  let cur = null;
  let label = '';
  let invalid = false;
  const flush = () => { if (cur) { out.push(cur); cur = null; } };
  lines.forEach((raw, idx) => {
    if (/^\s*```/.test(raw)) {
      flush();
      inFence = !inFence;
      if (inFence) invalid = /^\**Invalid\b/i.test(label);
      return;
    }
    if (!inFence) { if (raw.trim()) label = raw.trim(); return; }
    const t = raw.trim().split(/\s{3,}/)[0];
    if (!t) { flush(); return; }
    if (cur) cur.text += ' ' + t;
    else if (START.test(t)) cur = { line: idx + 1, text: t, invalid };
    else return;
    if (!/(→|->)(\[Δt=[^\]]*\])?$/.test(cur.text)) flush();
  });
  flush();
  return out;
}

module.exports = { notationBlocks };
