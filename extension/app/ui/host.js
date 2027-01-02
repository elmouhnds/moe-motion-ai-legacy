'use strict';
/**
 * The program MOE Quick stands in: its name, and the words for what is selected in it. The wheel, its settings and Quick Home read
 * them here, so one wheel serves two programs. In MOE Quick for Premiere Pro (premiere/, docs/features/QUICK_PREMIERE.md) this
 * file is replaced by premiere/overlay/app/ui/host.js; nothing else may say a program's name in those pages.
 *
 * picture(ref): a picture of this program's own for a slice, or null (the library's, quickPictures.js).
 * more(app): this program's own rows in the settings' About, [id, title, icon, body]. listens: what to do when nobody listens for the shortcut.
 */
module.exports = {
  app: 'After Effects', ONE: 'layer', MANY: 'layers', adjust: true, first: 'layer',
  search: 'Search MOE tools, After Effects effects, presets and commands',
  reading: 'After Effects’ effects and presets',
  KINDS: [['keys', 'Keys'], ['layer', 'Layer'], ['layers', 'Layers'], ['text', 'Text'], ['shapes', 'Shapes'], ['none', 'Nothing']],
  eight: 'These eight are for one layer. Keyframes, text and shapes get their own.',
  settings: () => require('./aeSettings'), // the pages of its settings
  cases: true, // v1.50 each selection has its own eight (quickCases.js)
  FIRST: ['Gaussian Blur', 'Glow', 'Drop Shadow', 'Pre-compose', 'New Null', 'Easy Ease'],
  listens: 'Open Window › Extensions › MOE Quick Home: it listens for the shortcut.',
  pro: () => require('./pro'), // v1.40 / v1.43 a second wheel of ready-made commands
  picture: (id) => require('./pro').picture(id)
};
