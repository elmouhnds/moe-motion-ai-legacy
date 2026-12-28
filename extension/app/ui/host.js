'use strict';
/**
 * The program MOE Quick stands in: its name, and the words for what is selected in it. The wheel, its settings and Quick Home read
 * them here, so one wheel serves two programs. In MOE Quick for Premiere Pro (premiere/, docs/features/QUICK_PREMIERE.md) this
 * file is replaced by premiere/overlay/app/ui/host.js; nothing else may say a program's name in those pages.
 *
 * picture(ref): a picture of this program's own for a slice, or null (the library's, quickPictures.js).
 */
module.exports = {
  app: 'After Effects', ONE: 'layer', MANY: 'layers', adjust: true, first: 'layer',
  search: 'Search MOE tools, After Effects effects, presets and commands',
  reading: 'After Effects’ effects and presets',
  KINDS: [['keys', 'Keys'], ['layer', 'Layer'], ['layers', 'Layers'], ['text', 'Text'], ['shapes', 'Shapes'], ['none', 'Nothing']],
  eight: 'These eight are for one layer. Keyframes, text and shapes get their own.',
  FIRST: ['Gaussian Blur', 'Glow', 'Drop Shadow', 'Pre-compose', 'New Null', 'Easy Ease'],
  picture: () => null
};
