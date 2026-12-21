/** Look › Zoom (one card selected): zooms play under the pointer; ▶ Punch-in keys the comp's camera move. */
module.exports = require('./looklib')({ tab: 'Zoom', vh: 760, select: ['Card 5'],
  hover: [['Punch-in', 'Punch-in', 'Into the selected layer, and out again'], ['Smooth Zoom', 'Smooth Zoom', null], ['Detail', 'Detail', null], ['Spotlight', 'Spotlight', 'The rest of the frame dims']],
  apply: [['Punch-in', '▶ Punch-in', 'Zoom 150 % onto Card 5 — its timing is said']],
  hero: ['Punch-in', 'Detail'] });
