'use strict';
/** Premiere Pro's words for the shared pages (extension/app/ui/host.js says what each one is). */
module.exports = {
  cases: require('./prCases'), settings: () => require('./prSettings'),
  app: 'Premiere Pro', ONE: 'clip', MANY: 'clips', adjust: false, inPanel: false, first: 'clip',
  search: 'Search Premiere Pro commands, effects and transitions',
  reading: 'Premiere Pro’s effects and transitions',
  KINDS: [['clip', 'Clip'], ['clips', 'Clips'], ['picture', 'Picture'], ['sound', 'Music'], ['cut', 'On a cut'], ['keys', 'Keyframe'], ['none', 'Nothing']],
  /** v1.45 the line in the centre, where it is more than a count */
  line: (ctx) => { const k = require('../../core/pr/commands').kindOf(ctx); return ['picture', 'cut', 'keys', 'sound', 'ends'].includes(k) ? require('./actions').CONTEXT_LABEL[k] : ''; },
  eight: 'These eight are for one clip. Several clips, sound, a cut and a keyframe get their own.',
  FIRST: ['Gaussian Blur', 'Lumetri Color', 'Cross Dissolve', 'Add Edit', 'Ripple Delete', 'Opacity'],
  listens: 'Not listening. Close Premiere Pro and open it again.',
  more: (app) => [['keys', 'Premiere’s shortcuts', 'menu', () => require('./prKeys').list(app)]],
  pro: () => require('./pro'),
  picture: (id) => require('./pro').picture(id) || require('./prPictures').of(id)
};
