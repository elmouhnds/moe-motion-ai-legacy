'use strict';
/** Sample wheels a person may build. */
const T = '/mock/app/Support Files/Presets/', fx = (n) => `fx:PV ${n}|${n}`, ae = (n) => `ae:${n}`, pr = (n) => `pr:${T}${n}.ffx`;
const WHEELS = {
  fx: ['Gaussian Blur', 'Glow', 'Turbulent Displace', 'Drop Shadow', 'CC Light Sweep', 'Fractal Noise', 'Mosaic', 'Linear Wipe'].map(fx),
  colour: ['Lumetri Color', 'Curves', 'Hue/Saturation', 'Tint', 'Black & White', 'Levels', 'Leave Color', 'Vibrance'].map(fx),
  commands: ['Track Camera', 'Create Shapes from Vector Layer', 'Convert Audio to Keyframes', 'Fit to Comp Height', 'Increment and Save', 'Extract Work Area', 'Crop Comp to Region of Interest', 'Light...'].map(ae),
  presets: ['Text/Animate In/Typewriter', 'Text/Blurs/Blur By Word', 'Behaviors/Wiggle - position', 'Backgrounds/Silk', 'Transitions - Wipes/Clock Wipe', 'Text/Animate In/Raining Characters In', 'Backgrounds/Grid', 'Text/Blurs/Jiggle'].map(pr),
  more: ['Flip Horizontal', 'Copy with Property Links', 'New Mask', 'Bring Layer to Front', 'Paste', 'Remove All', 'Keyframe Velocity...', 'Time Stretch...'].map(ae)
};
const ON = { pics: 1, icons: 1, more: 1 };
module.exports = { WHEELS, shots: [['fx-b', {}, WHEELS.fx], ['fx-a', ON, WHEELS.fx], ['co-a', ON, WHEELS.colour], ['cm-b', {}, WHEELS.commands], ['cm-a', ON, WHEELS.commands, 'black', 3700], ['pr-a', ON, WHEELS.presets], ['mo-b', {}, WHEELS.more.map(() => null)], ['mo-a', ON, WHEELS.more, 'light', 3700]] };
