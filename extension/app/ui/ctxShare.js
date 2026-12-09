'use strict';
/**
 * Background context reads (v1.11.1 — the owner's report: with MOE panels open, a word selected inside a text layer
 * was deselected, a font change was refused and typing misbehaved; with the panels closed, nothing).
 *
 * After Effects sends panels no selection events, so the panel re-reads the context on a timer (v0.99.5) — and every
 * read runs on After Effects' main thread. With the MOE Panels edition each open plugin did that on its own, so five
 * panels meant five reads every few seconds, in the middle of whatever the user was typing. Three rules now:
 *
 *   1. Every background read is QUIET: while a Type tool is active the host answers { typing: true } and reads
 *      nothing else (host/ops/context.jsx). The panel keeps what it showed and waits longer before the next read.
 *   2. ONE panel reads in the background for all of them — the one holding the `ctx-poll` claim in the shared data
 *      folder (the same claim mechanism as the global shortcut, quickLauncher.claimer). It publishes what it read;
 *      the others pick it up from the data folder with no host call. A panel under the pointer or with the focus
 *      reads for itself (the user is there).
 *   3. A read that answered `typing` never relinks, never switches the client and never replaces the context.
 *
 *   tick(s)          → { act: 'read' | 'pick' | 'none', wait }   pure: what one timer tick does
 *   create(services) → { leads(), publish(ctx), pick(), release() }
 */
const { claimer } = require('../quickLauncher');

const KEY = 'ctx-poll';
const SHARED = 'shared-ctx';
const CLAIM_MS = 8000;      // the reader's claim lapses this long after its panel stops ticking (closed / hidden)
const FRESH_MS = 30000;     // a published context older than this is not picked up
const TYPING_MS = 10000;    // after a `typing` answer, the next reads wait at least TYPING_WAIT
const TYPING_WAIT = 5000;
const IDLE_MS = 60000;      // nothing changed for this long and nobody at the panel → read at most every IDLE_WAIT
const IDLE_WAIT = 6000;

/**
 * s: { now, hidden, pressing, lastInput, lastPointer, focused, leads: () => bool, typingAt, changedAt, ctxMs }
 * The pointer and the focus decide who reads: the panel the user is at reads for itself; otherwise only the claim
 * holder reads and the rest pick up its result.
 */
function tick(s) {
  const here = !!s.focused || s.now - (s.lastPointer || 0) < 20000;
  const base = Math.min(10000, Math.max(2500, (s.ctxMs || 0) * 12));
  let wait = here ? base : Math.max(base, 4000);
  if (s.now - (s.typingAt || -1e12) < TYPING_MS) wait = Math.max(wait, TYPING_WAIT);
  if (!here && s.now - (s.changedAt || 0) > IDLE_MS) wait = Math.max(wait, IDLE_WAIT);
  if (s.hidden || s.pressing || s.now - (s.lastInput || 0) <= 800) return { act: 'none', wait };
  if (here) return { act: 'read', wait };
  return { act: s.leads() ? 'read' : 'pick', wait };
}

function create(services, who = 'panel', now = () => Date.now()) {
  const c = claimer(services, who, now, KEY, CLAIM_MS);
  let seen = 0;
  return {
    token: c.token,
    /** true when this panel is (or just became) the one background reader */
    leads: () => c.take(),
    /** the reader hands what it read to the other panels (only when it changed — the caller knows) */
    publish(ctx) { try { services.store.set(SHARED, { at: now(), by: c.token, ctx }); } catch (_) { /* the store is optional */ } },
    /** a context another panel read since the last pick, or null */
    pick() {
      let s = null;
      try { s = services.store.get(SHARED, null); } catch (_) { return null; }
      if (!s || !s.ctx || s.by === c.token || s.at <= seen || now() - s.at > FRESH_MS) return null;
      seen = s.at;
      return s.ctx;
    },
    release: () => c.release()
  };
}

module.exports = { tick, create, KEY, SHARED, CLAIM_MS, FRESH_MS, TYPING_MS, TYPING_WAIT, IDLE_MS, IDLE_WAIT };
