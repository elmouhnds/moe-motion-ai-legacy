'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md — the owner approved the screens on 2026-12-22 and wants the
 * reports by email). Pure: what a report holds, and what never leaves the computer. The panel posts the report to MOE's
 * own small server, which emails it; the address it goes to is a setting of that server, never in this code.
 *
 * Goes: the tool and its settings, the error, the versions, the person's own note and (their switch) a picture.
 * Never goes: the project, footage, comp / layer / project names, file paths, keys, texts typed into a tool.
 */
const { scrub } = require('./logger');

const SERVER = 'https://reports.moemotion.com/api/report';
const MAX_NOTE = 2000, MAX_ERROR = 1200, MAX_CHECK = 60000;
/* no 0/O, 1/I/L: the number is read aloud and typed by people */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/* Refusals a person can put right themselves (a locked layer, nothing selected…): the message already says what to do,
   so they get the plain message, never "Send the problem". Everything else is a problem worth hearing about. */
const EXPECTED = new Set(('AWAY STOPPED NOTHING EMPTY EMPTY_TEXT NOT_TEXT THREE_D LOCKED LAYER_LOCKED ANIMATED ANIMATED_TEXT BOX_TEXT NO_PROJECT NO_LAYERS '
  + 'COMP_NOT_FOUND SELECTION_CHANGED CHANGED TOO_MANY TOO_MANY_LAYERS TOO_FEW TOO_LARGE TOO_BIG REFUSED EXPRESSION_CONFLICT KEYED NOTHING_TO_BAKE '
  + 'NOTHING_TO_DELAY NO_AUDIO NO_BEATS NO_HISTORY NO_MASK NO_REFERENCE NO_SCREEN NO_SOURCE SCREEN_NOT_KEYED FILE_MISSING FONT_MISSING AE_VERSION '
  + 'UNSUPPORTED BAD_URL NOT_HTTPS REDIRECTS NOT_ALLOWED ETIMEDOUT ENOTFOUND ECONNREFUSED ECONNRESET EAI_AGAIN').split(' '));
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
 *                         or  { kind: 'check', check } (the result of Diagnostics' tool check).
 */
function build({ id, subject, note, names, version, product, ae, system, at }) {
  const m = nameMatcher(names), s = subject || {};
  const out = {
    app: 'moe-motion', v: 1, id, kind: s.kind === 'check' ? 'check' : 'problem', at: at || new Date().toISOString(),
    versions: { moe: String(version || ''), product: String(product || ''), afterEffects: String(ae || ''), system: String(system || '') },
    note: scrub(String(note || '').trim().slice(0, MAX_NOTE))
  };
  if (out.kind === 'check') {
    const c = s.check || {};
    const check = redactDeep({ ae: (c.ae && c.ae.appVersion) || '', totals: c.totals || {}, stopped: !!c.stopped, error: c.error || undefined,
      rows: (c.rows || []).map((r) => ({ id: r.id, status: r.status, detail: r.detail, undo: r.undo, numbers: r.numbers })) }, m);
    check.rows.forEach((r, i) => { r.id = String((c.rows[i] || {}).id || ''); }); // MOE's own tool id, also when a layer is called "Title"
    // a text too long to send keeps every row's result and drops only the numbers
    if (JSON.stringify(check).length > MAX_CHECK) check.rows = check.rows.map((r) => ({ id: r.id, status: r.status, detail: String(r.detail || '').slice(0, 200) }));
    out.check = check;
  } else {
    // label = the tile's or button's own name in MOE; a preset the user named themselves is redacted like any name
    out.tool = { id: String(s.toolId || ''), name: String(s.toolName || ''), label: redact(s.label || '', m) };
    out.settings = settingsOf(s.params, s.args);
    out.error = { code: String(s.code || ''), message: redact(s.error || '', m).slice(0, MAX_ERROR) };
  }
  return out;
}

/** The same report in words: what Copy instead copies. */
function asText(r) {
  const L = [`${r.id} · ${r.kind === 'check' ? 'Tool check' : `${r.tool.label || r.tool.name} did not finish`}`,
    `MOE ${r.versions.moe} (${r.versions.product}) · After Effects ${r.versions.afterEffects || 'not read'} · ${r.versions.system}`];
  if (r.note) L.push('', r.note);
  if (r.kind === 'check') {
    const t = r.check.totals || {};
    L.push('', `${t.pass || 0} passed · ${t.fail || 0} failed${r.check.stopped ? ' · stopped' : ''}${r.check.error ? ` · ${r.check.error}` : ''}`);
    for (const x of r.check.rows || []) L.push(`${x.status === 'pass' ? 'pass' : 'FAIL'}  ${x.id}: ${x.detail || ''}`);
  } else {
    L.push('', `Tool: ${r.tool.name} (${r.tool.id})`, `Error: ${r.error.message}${r.error.code ? ` [${r.error.code}]` : ''}`, `Settings: ${JSON.stringify(r.settings)}`);
  }
  return L.join('\n');
}

/** Post it. { ok: true } only when the server says the email was accepted; otherwise a plain reason. */
async function send(http, report, { url = SERVER, timeoutMs = 25000 } = {}) {
  let res;
  try {
    res = await http.request({ method: 'POST', url, headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(report), timeoutMs });
  } catch (e) {
    return { ok: false, error: e && e.code === 'ETIMEDOUT' ? 'The server did not answer in time' : 'No connection to the MOE server' };
  }
  let body = null;
  try { body = JSON.parse(res.body); } catch (_) { body = null; }
  if (res.status === 200 && body && body.ok === true && body.id === report.id) return { ok: true };
  if (res.status === 429) return { ok: false, error: 'Too many reports in a short time. Try again later' };
  if (res.status === 413) return { ok: false, error: 'The report is too big. Try it without the picture' };
  return { ok: false, error: 'The MOE server could not take the report now' };
}

module.exports = { SERVER, EXPECTED, isProblem, reasonOf, nameMatcher, redact, redactDeep, settingsOf, newId, build, asText, send };
