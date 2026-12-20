/** MoGraph › More › Cells (four cards selected): split-screen layouts play under the pointer, ▶ 2 × 2. */
module.exports = require('./libtiles').chipClip('Cells',
  [['2 × 2', 'Cells', 'Split the frame — one layer per cell'], ['3 × 2 Tiles', 'Tiles', 'Six cells, gutters included'], ['Split 2', 'Split', 'Two halves, side by side']],
  ['2 × 2', '▶ Place', 'Each layer fitted to its cell'], { select: ['Card 1', 'Card 2', 'Card 3', 'Card 4'] });
