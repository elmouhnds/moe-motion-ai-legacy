/** MoGraph › More › Proximity (nine cards selected): Grow and Repel play under the pointer, ▶ Proximity Grow. */
module.exports = require('./libtiles').chipClip('Proximity',
  [['Proximity Grow', 'Proximity', 'Layers grow as a point comes near'], ['Proximity Repel', 'Repel', 'Layers step out of its way']],
  ['Proximity Grow', '▶ Apply', 'An effector null you move — every layer reacts']);
