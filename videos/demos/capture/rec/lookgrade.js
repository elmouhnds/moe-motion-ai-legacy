/** Look › Key & Colour (one card selected): Analyze Shot measures the layer, Grade recolours it and reads it back. */
module.exports = require('./looklib')({ tab: 'Key & Colour', vh: 900, select: ['Card 5'],
  hover: [['Analyze Shot', 'Analyze', 'Colour, exposure, cast and clipping — measured'], ['Grade', 'Grade', 'Exposure, contrast, saturation, temperature']],
  apply: [['Analyze Shot', '▶ Analyze Shot', 'Reads the layer — nothing changes'], ['Grade', '▶ Grade', 'One MOE Grade, verified by read-back']],
  hero: ['Analyze Shot', 'Grade'], closeTune: true });
