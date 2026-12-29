'use strict';
/** Premiere Pro's words for the shared pages (extension/app/ui/host.js says what each one is). */
module.exports = {
  app: 'Premiere Pro', ONE: 'clip', MANY: 'clips', adjust: false, inPanel: false, first: 'clip',
  search: 'Search Premiere Pro commands, effects and transitions',
  reading: 'Premiere Pro’s effects and transitions',
  KINDS: [['clip', 'Clip'], ['clips', 'Clips'], ['audio', 'Audio'], ['none', 'Nothing']],
  eight: 'These eight are for one clip. Several clips and audio get their own.',
  FIRST: ['Gaussian Blur', 'Lumetri Color', 'Cross Dissolve', 'Add Edit', 'Ripple Delete', 'Opacity'],
  listens: 'Not listening. Close Premiere Pro and open it again.',
  more: (app) => [['keys', 'Premiere’s shortcuts', 'menu', () => require('./prKeys').list(app)]],
  pro: () => require('./pro'),
  picture: (id) => require('./pro').picture(id) || require('./prPictures').of(id)
};
