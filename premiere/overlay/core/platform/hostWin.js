'use strict';
/** Premiere Pro on Windows (extension/core/platform/hostWin.js says what each one is). Adobe calls it "Premiere" in new releases. */
module.exports = {
  PROCESSES: ['Adobe Premiere Pro', 'Adobe Premiere', 'Adobe Premiere Pro (Beta)', 'Adobe Premiere (Beta)', 'CEPHtmlEngine'],
  RIVALS: ['AfterFX'], TITLE: 'MOE Quick for Premiere', KEYS: true, STAY: true, LOOSE: true, SOFT: true, GATED: false, ALONE: true, ONLY: true,
  /* Not Ctrl+Shift+Space (Play In to Out) and not Ctrl+Alt+Q (Trim Previous Edit to Playhead): Adobe's own list has both. Alt+Q was not found in it. */
  COMBOS: ['alt+q', 'alt+w', 'ctrl+alt+space']
};
