'use strict';
/**
 * v1.20.1 — a failure always says why (the v0.44 rule of the Quick Bar, now for every toast about a run): its errors,
 * else its reasons, else the read-back checks that failed (e.g. "Title › Position — already at the playhead"), never
 * just "failed". Every place that tells the user how a run ended reads the result here.
 */
function whyFailed(r) {
  if (!r) return ['not run'];
  if (r.errors && r.errors.length) return r.errors;
  if (r.reasons && r.reasons.length) return r.reasons;
  const bad = ((r.verification && r.verification.checks) || []).filter((c) => !c.ok).slice(0, 2).map((c) => (c.detail ? `${c.label} — ${c.detail}` : c.label));
  return bad.length ? bad : [r.status];
}
const why = (r) => whyFailed(r).join(' · ');
const okOf = (r) => !!r && (r.status === 'success' || r.status === 'partial');

/** One toast for a run whose button has no result card of its own: the summary, or why it did not run. */
function say(app, r, label) {
  if (!r || r.status === 'needs-approval') return r; // the user cancelled the approval dialog: nothing to say
  if (okOf(r)) app.toast(r.summary || label, 2600, r.status === 'partial' ? 'warn' : 'ok');
  else app.toast(`${label}: ${why(r)}`, 5000, r.status === 'blocked' ? 'warn' : 'err');
  return r;
}

module.exports = { whyFailed, why, okOf, say };
