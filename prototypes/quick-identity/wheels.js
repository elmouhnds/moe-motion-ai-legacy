'use strict';
/** Sample wheels a person may build. */
const T = '/mock/app/Support Files/Presets/', fx = (n) => `fx:PV ${n}|${n}`, ae = (n) => `ae:${n}`, pr = (n) => `pr:${T}${n}.ffx`;
const U = '/mock/user/Adobe/After Effects/User Presets/';
const OUT_FX = ['Deep Glow', 'Saber', 'Optical Flares', 'Particular'], OUT_PR = ['Smooth Pop', 'Logo Bounce', 'Lower Third Slide', 'Camera Drift'].map((n) => U + n + '.ffx');
const WHEELS = {
  fx: ['Gaussian Blur', 'Glow', 'Turbulent Displace', 'Drop Shadow', 'Mirror', 'Fractal Noise', 'Mosaic', 'Linear Wipe'].map(fx),
  colour: ['Lumetri Color', 'Curves', 'Hue/Saturation', 'Tint', 'Black & White', 'Levels', 'Leave Color', 'Vibrance'].map(fx),
  commands: ['Easy Ease', 'Pre-compose...', 'Split Layer', 'Null Object', 'Freeze Frame', 'Duplicate', 'Track Motion', 'New Mask'].map(ae),
  presets: ['Text/Animate In/Typewriter', 'Text/Blurs/Blur By Word', 'Behaviors/Wiggle - position', 'Backgrounds/Silk', 'Transitions - Wipes/Clock Wipe', 'Text/Animate In/Raining Characters In', 'Backgrounds/Grid', 'Text/Blurs/Jiggle'].map(pr),
  out: OUT_PR.map((p) => 'pr:' + p).concat(OUT_FX.map(fx)),
  mix: [fx('Gaussian Blur'), ae('Pre-compose...'), fx('Curves'), pr('Text/Animate In/Typewriter'), fx('Glow'), ae('Split Layer'), 'pr:' + OUT_PR[0], fx('Deep Glow')],
  more: ['Add Marker', '3D Layer', 'Lock', 'Solo', 'Motion Blur', 'Scene Edit Detection...', 'Separate Dimensions', 'Create Nulls From Paths'].map(ae)
};
module.exports = { WHEELS, OUT_FX, OUT_PR };
