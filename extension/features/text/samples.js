'use strict';
/**
 * The phrase a text preset's preview plays (v1.13.2 — the owner: "the previews should be phrases of lines, not only
 * two words, for the presets that work by lines and words"). It follows the preset's own unit (its Range Selector's
 * Based On), so a move by lines shows lines moving and a move by words shows a sentence:
 *   letters (basedOn 1, 2)  two short words — "MOE Motion" (the v0.75 rule)
 *   words   (basedOn 3)     a phrase on two lines
 *   lines   (basedOn 4)     three lines
 * Arabic always moves by words or lines (its letters would come apart), so an Arabic letters sample is the short one.
 */
const SAMPLES = {
  en: { chars: 'MOE Motion', words: 'Motion that\nfeels alive', lines: 'MOE Motion\nmade to move\nin After Effects' },
  ar: { chars: 'مو موشن', words: 'حركة تحس\nإنها عايشة', lines: 'مو موشن\nحركة تليق بيك\nجوه افتر افكتس' }
};

/** 'chars' | 'words' | 'lines' — the unit a preset moves by. */
const unitOf = (preset) => (preset && preset.basedOn === 4 ? 'lines' : preset && preset.basedOn === 3 ? 'words' : 'chars');

/** The phrase for this preset (arabic: the selection is Arabic text, or the Arabic sample was picked). */
function sampleFor(preset, arabic) { return SAMPLES[arabic ? 'ar' : 'en'][unitOf(preset)]; }

module.exports = { SAMPLES, unitOf, sampleFor };
