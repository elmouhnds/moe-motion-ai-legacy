'use strict';
/**
 * What the Windows helpers (hotkeyWin.js, shapeWin.js) must know of the program they work for. Fixed text, like the scripts:
 * MOE Quick for Premiere Pro replaces this file with premiere/overlay/core/platform/hostWin.js.
 *
 *   PROCESSES  who may own the wheel's window and be in front when the shortcut is pressed
 *   RIVALS     the other program with a MOE Quick: while it is in front the shortcut is left to it (one shortcut, two wheels)
 *   TITLE      the wheel's window
 *   KEYS       may the helper press one of the program's own shortcuts? ("send"; Premiere has no command for everything)
 *   STAY       the wheel's window is never closed: it waits, painted and invisible, and the shortcut only brings it (docs/features/QUICK_FAST.md)
 *   GATED      a waiting wheel never runs a script in the program: it is read only after a press (After Effects' own text edit, docs/features/FOCUS_GATE.md)
 *   ALONE      the wheel's own page holds the shortcut when no panel does (it was opened from the Window menu; docs/features/QUICK_FAST.md)
 *   HOME       MOE Quick Home is a panel people see: the wheel's page never opens it by itself
 *   ONLY       the shortcut is held only while the program (or the wheel) is in front, so no other program loses it
 *   LOOSE      a click anywhere else puts the wheel away, seen by the helper itself; so the wheel has no X (v1.49, docs/features/QUICK_EDGE.md)
 *   SOFT       the wheel's edge is smooth on a 100 % screen (v1.49, softEdge.js)
 *   COMBOS     the shortcuts offered (hotkeyWin.js COMBOS), the first is the one it comes with
 */
module.exports = { PROCESSES: ['AfterFX', 'CEPHtmlEngine'], RIVALS: ['Adobe Premiere Pro', 'Adobe Premiere', 'Adobe Premiere Pro (Beta)', 'Adobe Premiere (Beta)'], TITLE: 'MOE Quick', KEYS: false, STAY: true, GATED: true, ALONE: true, HOME: true, ONLY: false, LOOSE: true, SOFT: true, COMBOS: ['ctrl+shift+space', 'ctrl+alt+space', 'ctrl+alt+q'] };
