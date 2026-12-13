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
 * *   2. (v1.14.1, below) a panel reads only while it has the keyboard focus; the others pick up what it read from the
 *      shared data folder with no host call. There is no background reader (the v1.11.1 `ctx-poll` claim is gone).
 *   3. A read that answered `typing` never relinks, never switches the client and never replaces the context.
 *
 *   tick(s)          → { act: 'read' | 'pick' | 'none', wait }   pure: what one timer tick does
 *   create(services) → { publish(ctx), pick(), release() }
 */
const SHARED = 'shared-ctx';
const FRESH_MS = 30000;     // a published context older than this is not picked up
const TYPING_MS = 10000;    // after a `typing` answer, the next reads wait at least TYPING_WAIT
const TYPING_WAIT = 5000;
const IDLE_MS = 60000;      // nothing changed for this long and nobody at the panel → read at most every IDLE_WAIT
const IDLE_WAIT = 6000;

/**
 * v1.14.1 (the owner's report: with the plugins open, After Effects stopped while ANY text was edited — a text layer,
 * a layer name, a value, an expression — with "having to focus on ourselves (76 :: 59)"): the root cause was the
 * background timer itself. Every timer read ran ExtendScript on After Effects' main thread — even a "quiet" one, which
 * still has to run a script to ask for the tool — while After Effects had one of its own text fields in edit. Only
 * the Type tool was guarded (v1.11.1); a layer name, an expression or a number field was not, and the quiet read
 * itself was still a script. So:
 *
 *   A panel reads the comp ONLY while it has the keyboard focus (the user is in it). While After Effects has the
 *   focus — and that is the only time its text fields can be in edit — no MOE panel calls After Effects at all.
 *   There is no background reader any more: the others take what the focused panel read, from the shared data folder
 *   (a file read, never a host call). A click in a panel gives it the focus, and that focus reads at once
 *   (shell.js `focus`), so the panel is right the moment you are in it.
 *
 * s: { now, hidden, pressing, lastInput, focused, typingAt, changedAt, ctxMs }
 */
function tick(s) {
  const base = Math.min(10000, Math.max(2500, (s.ctxMs || 0) * 12));
  let wait = base;
  if (s.now - (s.typingAt || -1e12) < TYPING_MS) wait = Math.max(wait, TYPING_WAIT);
  if (s.now - (s.changedAt || 0) > IDLE_MS) wait = Math.max(wait, IDLE_WAIT);
  if (s.hidden || s.pressing || s.now - (s.lastInput || 0) <= 800) return { act: 'none', wait };
  // never a host call while After Effects (not this panel) has the focus: only what another panel read
  if (!s.focused) return { act: 'pick', wait: Math.min(wait, 2500) };
  return { act: 'read', wait };
}

function create(services, who = 'panel', now = () => Date.now()) {
  const token = `${who}-${Math.random().toString(36).slice(2, 8)}`;
  let seen = 0;
  return {
    token,
    /** the focused panel hands what it read to the other panels (only when it changed — the caller knows) */
    publish(ctx) { try { services.store.set(SHARED, { at: now(), by: token, ctx }); } catch (_) { /* the store is optional */ } },
    /** a context another panel read since the last pick, or null — a file read, never a host call */
    pick() {
      let s = null;
      try { s = services.store.get(SHARED, null); } catch (_) { return null; }
      if (!s || !s.ctx || s.by === token || s.at <= seen || now() - s.at > FRESH_MS) return null;
      seen = s.at;
      return s.ctx;
    },
    release: () => {}
  };
}

module.exports = { tick, create, SHARED, FRESH_MS, TYPING_MS, TYPING_WAIT, IDLE_MS, IDLE_WAIT };
