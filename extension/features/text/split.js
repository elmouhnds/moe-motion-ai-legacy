'use strict';
/**
 * v1.15 Split Text (docs/features/TEXT_TOOLS.md) — the pieces a text becomes, the same way host/ops/text.jsx
 * `tokensOf` cuts them (tested together): words and letters skip spaces and tabs; a line is the whole line, trimmed.
 * After Effects measures and places every piece (text.split → sourceRectAtTime); this only counts and names them.
 */
const BY = ['words', 'lines', 'letters'];
const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

function lineTokens(line, by) {
  const out = [];
  if (by === 'lines') {
    const s = line.search(/[^ \t]/);
    if (s < 0) return out;
    let e = line.length;
    while (e > s && /[ \t]/.test(line.charAt(e - 1))) e--;
    out.push({ s, e });
    return out;
  }
  let i = 0;
  while (i < line.length) {
    const ch = line.charAt(i);
    if (ch === ' ' || ch === '\t') { i++; continue; }
    if (by === 'letters') { out.push({ s: i, e: i + 1 }); i++; continue; }
    const s0 = i;
    while (i < line.length && line.charAt(i) !== ' ' && line.charAt(i) !== '\t') i++;
    out.push({ s: s0, e: i });
  }
  return out;
}

/** [{ text, line }] — every piece the text becomes. */
function pieces(text, by) {
  const lines = String(text || '').split(/\r\n|\r|\n/);
  const out = [];
  lines.forEach((ln, li) => lineTokens(ln, by).forEach((t) => out.push({ text: ln.substring(t.s, t.e), line: li })));
  return out;
}

/** What the split really does for this text: Arabic is never cut into letters (they would come apart). */
function plan(text, by) {
  const arabic = ARABIC.test(String(text || ''));
  const use = by === 'letters' && arabic ? 'words' : (BY.includes(by) ? by : 'words');
  const list = pieces(text, use);
  return { by: use, switched: use !== by, arabic, count: list.length, pieces: list };
}

const PREFIX = { words: 'MOE Word', lines: 'MOE Line', letters: 'MOE Letter' };

module.exports = { BY, ARABIC, lineTokens, pieces, plan, PREFIX };
