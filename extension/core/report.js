'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md). Pure: what a report holds, what is left out of it, and the
 * email it becomes. MOE has no server for this (the owner, 2026-12-22): Send opens a new email in the person's OWN email,
 * to the owner, with the report written in it. They read it, may change it, and send it themselves.
 *
 * In it: the tool and its settings, the error, the versions and the person's own note.
 * Never: the project, footage, comp / layer / project names, file paths, keys, texts typed into a tool.
 */
const { scrub } = require('./logger');

/* Where reports go. Everyone who presses Send sees it; it is written in parts so that harvesters of public code miss it. */
const TO = ['keyframe', 'moemotion.com'].join('\u0040');
/* Windows opens links of about 2,000 characters at most, and one Arabic letter is six of them in a link */
const MAX_URL = 1900;
const MAX_NOTE = 2000, MAX_ERROR = 1200, MAX_CHECK = 60000;
/* no 0/O, 1/I/L: the number is read aloud and typed by people */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/* Refusals a person can put right themselves (a locked layer, nothing selected…): the message already says what to do,
   so they get the plain message, never "Send the problem". Everything else is a problem worth hearing about. */
const EXPECTED = new Set(('AWAY CANCELLED LICENCE STOPPED NOTHING EMPTY EMPTY_TEXT NOT_TEXT THREE_D LOCKED LAYER_LOCKED ANIMATED ANIMATED_TEXT BOX_TEXT NO_PROJECT NO_LAYERS '
  + 'COMP_NOT_FOUND SELECTION_CHANGED CHANGED TOO_MANY TOO_MANY_LAYERS TOO_FEW TOO_LARGE TOO_BIG REFUSED EXPRESSION_CONFLICT KEYED NOTHING_TO_BAKE '
  + 'NOTHING_TO_DELAY NO_AUDIO NO_BEATS NO_HISTORY NO_MASK NO_REFERENCE NO_SCREEN NO_SOURCE SCREEN_NOT_KEYED FILE_MISSING FONT_MISSING AE_VERSION '
  + 'UNSUPPORTED ASK BAD_URL NOT_HTTPS REDIRECTS NOT_ALLOWED ETIMEDOUT ENOTFOUND ECONNREFUSED ECONNRESET EAI_AGAIN').split(' '));
const EXPECTED_TEXT = /^(Nothing |No |Select |Pick |Choose |Open |Add )/;

/** Is this run result something to offer "Send the problem" for? */
function isProblem(r) {
  if (!r || r.status !== 'failed') return false;
  if (r.code) return !EXPECTED.has(r.code);
  return !EXPECTED_TEXT.test(String((r.errors || [])[0] || ''));
}

/** One line on what went wrong: the error, or the first check of the read-back that did not hold. */
function reasonOf(r) {
  if (r && r.errors && r.errors.length) return r.errors.join(' · ');
  const bad = ((r && r.verification && r.verification.checks) || []).filter((c) => !c.ok);
  if (bad.length) return bad.slice(0, 3).map((c) => [c.label, c.detail].filter(Boolean).join(': ')).join(' · ');
  return (r && r.summary) || 'After Effects did not confirm the result';
}

/* ---------- what never leaves ---------- */
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A matcher for every name, longest first, whole words only ("Logo" never eats into "Logotype"). null = no names. */
function nameMatcher(names) {
  const list = [...new Set([...(names || [])].map((n) => String(n == null ? '' : n).trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  return list.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${list.map(escRe).join('|')})(?![\\p{L}\\p{N}_])`, 'giu') : null;
}
const PATHS = [
  /file:\/{2,3}[^"'“”<>|\n\r]*/gi,
  /(?<![A-Za-z])[A-Za-z]:[\\/][^"'“”<>|\n\r]*/g,            // C:\Users\… and C:/Users/…
  /\\\\[^\s\\"'“”<>|]+\\[^"'“”<>|\n\r]*/g,                  // \\server\share\…
  /(?<![\w/:.])(?:~|\/[a-z])\/[^"'“”<>|\n\r]*/g,           // ~/… and After Effects' own /c/Users/…
  /(?<![\w/:.])\/(?:Users|Volumes|home|private|var|tmp|Applications|Library)\/[^"'“”<>|\n\r]*/g
];
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;

/** A machine's text (an error, a check's detail) without names, paths, addresses or keys. */
function redact(text, names) {
  let s = scrub(String(text == null ? '' : text));
  for (const re of PATHS) s = s.replace(re, '[path]');
  s = s.replace(EMAIL, '[email]');
  const m = names instanceof RegExp ? names : nameMatcher(names);
  return m ? s.replace(m, '[name]') : s;
}
/** The same for every string inside a value. */
function redactDeep(v, names) {
  const m = names instanceof RegExp ? names : nameMatcher(names);
  const walk = (x) => (typeof x === 'string' ? redact(x, m) : Array.isArray(x) ? x.map(walk)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)])) : x);
  return walk(v);
}

/** The tool's settings as they were used: numbers, switches, menus and colours as they are; a text is only its length. */
function settingsOf(params, args) {
  const out = {};
  for (const [k, v] of Object.entries(args || {})) {
    const p = (params || {})[k];
    if (v === undefined || v === null || v === '') continue;
    if (p && p.type === 'layer') out[k] = '(a layer)';
    else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && ((p && p.type === 'enum') || /^#[0-9a-f]{3,8}$/i.test(v))) out[k] = v;
    else if (typeof v === 'string') out[k] = `(a text of ${v.length} characters)`;
    else out[k] = '(not sent)';
  }
  return out;
}

/** The number the person keeps: MOE-7K2F9Q. The same report sent again keeps it. */
function newId(random = Math.random) {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.min(ALPHABET.length - 1, Math.floor(random() * ALPHABET.length))];
  return `MOE-${s}`;
}

/**
 * The report itself. subject: { kind: 'problem', toolId, toolName, label, params, args, error, code }
 *                         or  { kind: 'check', check } (the result of Diagnostics' tool check)
 *                         or  { kind: 'note' } (v1.28: only what the person wrote, from MOE Quick's settings).
 */
function build({ id, subject, note, names, version, product, ae, system, at }) {
  const m = nameMatcher(names), s = subject || {};
  const out = {
    app: 'moe-motion', v: 1, id, kind: s.kind === 'check' || s.kind === 'note' ? s.kind : 'problem', at: at || new Date().toISOString(),
    versions: { moe: String(version || ''), product: String(product || ''), afterEffects: String(ae || ''), system: String(system || '') },
    note: scrub(String(note || '').trim().slice(0, MAX_NOTE))
  };
  if (out.kind === 'check') {
    const c = s.check || {};
    const check = redactDeep({ ae: (c.ae && c.ae.appVersion) || '', totals: c.totals || {}, stopped: !!c.stopped, error: c.error || undefined, reader: c.reader || undefined,
      rows: (c.rows || []).map((r) => Object.assign({ id: r.id, status: r.status, detail: r.detail, undo: r.undo, numbers: r.numbers }, r.moe ? { moe: String(r.moe) } : {})) }, m);
    check.rows.forEach((r, i) => { r.id = String((c.rows[i] || {}).id || ''); }); // MOE's own tool id, also when a layer is called "Title"
    // a text too long to send keeps every row's result and drops only the numbers
    if (JSON.stringify(check).length > MAX_CHECK) check.rows = check.rows.map((r) => ({ id: r.id, status: r.status, detail: String(r.detail || '').slice(0, 200), moe: r.moe }));
    out.check = check;
  } else if (out.kind === 'problem') {
    // label = the tile's or button's own name in MOE; a preset the user named themselves is redacted like any name
    out.tool = { id: String(s.toolId || ''), name: String(s.toolName || ''), label: redact(s.label || '', m) };
    out.settings = settingsOf(s.params, s.args);
    out.error = { code: String(s.code || ''), message: redact(s.error || '', m).slice(0, MAX_ERROR) };
  }
  return out;
}

/** The report in words: the email's text, and what Copy copies. */
function asText(r) {
  const L = [];
  if (r.note) L.push(r.note, '');
  L.push(titleOf(r), versionsOf(r), '');
  if (r.kind === 'check') {
    if (r.check.stopped) L.push('Stopped before the end');
    if (r.check.error) L.push(`Error: ${r.check.error}`);
    const rows = r.check.rows || [], of = (s) => rows.filter((y) => y.status === s), one = (s) => String(s || '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
    const older = (x) => (x.moe && x.moe !== r.versions.moe ? ` (MOE ${x.moe})` : ''); // v1.24.4: a kept result says which MOE it is from
    // what went wrong first, with the numbers After Effects gave: an email cut to a link's length still holds the point
    for (const x of of('fail')) L.push(`FAIL  ${x.id}${older(x)}: ${one(x.detail)}${x.numbers ? `  ${JSON.stringify(x.numbers).slice(0, 1500)}` : ''}`);
    for (const x of of('unread')) L.push(`NOT READ  ${x.id}${older(x)}: ${one(x.detail)}`);
    if (of('pass').length) L.push(`Passed: ${of('pass').map((x) => x.id + older(x)).join(', ')}`);
    if (r.check.reader) L.push(`Colours read through: ${r.check.reader.via || 'nothing worked'}  ${JSON.stringify(r.check.reader.tries).slice(0, 400)}`);
    L.push('');
    for (const x of of('pass')) L.push(`pass  ${x.id}: ${one(x.detail)}`);
  } else if (r.kind === 'problem') {
    L.push(`Tool: ${r.tool.name} (${r.tool.id})`, `Error: ${r.error.message}${r.error.code ? ` [${r.error.code}]` : ''}`, `Settings: ${JSON.stringify(r.settings)}`);
  }
  return L.join('\n');
}
const titleOf = (r) => {
  const t = (r.check && r.check.totals) || {};
  if (r.kind === 'note') return `${r.id} · A problem in ${r.versions.product || 'MOE'}`;
  return `${r.id} · ${r.kind === 'check' ? `Tool check: ${t.pass || 0} passed, ${t.fail || 0} failed${t.unread ? `, ${t.unread} not read` : ''}` : `${r.tool.label || r.tool.name} did not finish`}`;
};
const versionsOf = (r) => `MOE ${r.versions.moe} (${r.versions.product}) · After Effects ${r.versions.afterEffects || 'not read'} · ${r.versions.system}`;

/** Text for a link: half of a pair (an emoji cut in two) cannot be written in one. */
const enc = (s) => encodeURIComponent(String(s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '').replace(/\r?\n/g, '\r\n'));
/** The start of a text that still fits in `room` characters of a link. */
function fit(text, room) {
  if (enc(text).length <= room) return text;
  const c = Array.from(text);
  let lo = 0, hi = c.length;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (enc(`${c.slice(0, mid).join('')}…`).length <= room) lo = mid; else hi = mid - 1; }
  return lo ? `${c.slice(0, lo).join('')}…` : '';
}

const LINKS = {
  app: (subject, body) => `mailto:${TO}?subject=${subject}&body=${body}`, // the person's own email program (RFC 6068)
  gmail: (subject, body) => `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(TO)}&su=${subject}&body=${body}` // Gmail in the browser
};
const PASTE = 'The full report is copied. Paste it here (Ctrl+V):';

/**
 * The new email as a link: { url, text, whole }. `text` is the whole report, for the clipboard. A report too long for a
 * link (whole: false) opens with a line that asks to paste it, and with as much of the report as fits below.
 */
function mail(report, way) {
  const link = LINKS[way] || LINKS.app, text = asText(report);
  const subject = enc(fit(titleOf(report), 400));
  let url = link(subject, enc(text));
  if (url.length <= MAX_URL) return { url, text, whole: true };
  const head = `${PASTE}\n\n\n`;
  url = link(subject, enc(head + fit(text, MAX_URL - link(subject, enc(head)).length)));
  return { url, text, whole: false };
}

module.exports = { TO, MAX_URL, PASTE, EXPECTED, isProblem, reasonOf, nameMatcher, redact, redactDeep, settingsOf, newId, build, asText, mail };
