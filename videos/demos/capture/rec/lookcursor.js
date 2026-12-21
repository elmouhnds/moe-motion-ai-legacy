/** Look › Zoom › Cursor (three cards selected): a cursor clicks each card at its measured centre. */
module.exports = require('./looklib')({ tab: 'Zoom', vh: 760, select: ['Card 2', 'Card 5', 'Card 8'], chip: 'Cursor',
  hover: [['Cursor · Arrow', 'Cursor', 'Arrow, hand or clicks'], ['Cursor · Hand', null, null], ['Cursor · Clicks', 'Clicks', 'Each layer pressed in place, at its visual centre']],
  apply: [['Cursor · Clicks', '▶ Clicks', 'One MOE Cursor, one click per selected layer']],
  hero: ['Cursor · Arrow', 'Cursor · Clicks'] });
