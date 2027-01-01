'use strict';
/** The wheel's eight for each state in Premiere Pro (extension/app/ui/quickCases.js draws the page): what is offered for it, the wheel's own eight first. */
const { SETS } = require('../../core/pr/commands');
const c = (...l) => l.map((n) => `ae:${n}`), p = (...l) => l.map((n) => `pro:${n}`), f = (...l) => l.map((n) => `fx:|${n}`), t = (...l) => l.map((n) => `tr:|${n}`);
const VAL = ['val:scale', 'val:opacity', 'val:rotation'];
const ALL = c('Add Edit', 'Add Edit to All Tracks', 'Add Marker', 'Mark Clip', 'Mark In', 'Mark Out', 'Match Frame', 'Lift', 'Extract', 'Snap', 'Render In to Out', 'Export Frame...', 'Export Media...', 'Save');
const CLIP = c('Speed/Duration...', 'Ripple Delete', 'Clear', 'Enable', 'Nest...', 'Unlink', 'Group', 'Ungroup', 'Copy', 'Paste Attributes...', 'Add Edit', 'Add Edit to All Tracks', 'Add Marker', 'Mark Clip', 'Match Frame', 'Export Frame...');
const MOVES = p('punch', 'push', 'fill', 'fade', 'pip', 'shake', 'beat', 'beatcut', 'zoom', 'whip');
const LOOK = f('Lumetri Color', 'Gaussian Blur', 'Warp Stabilizer', 'Transform', 'Crop', 'Ultra Key', 'Directional Blur', 'Sharpen', 'Tint', 'Black & White', 'Drop Shadow', 'Mosaic', 'Horizontal Flip', 'Edge Feather', 'Noise');
const LISTS = {
  none: ALL.concat(c('Select All', 'Paste', 'Paste Insert', 'New Sequence...', 'Import...'), p('gaps', 'click', 'check', 'zoom', 'whip', 'lcut', 'jcut')),
  clip: VAL.concat(['val:volume'], CLIP, MOVES, c('Cross Dissolve', 'Constant Power', 'Audio Gain...'), LOOK),
  clips: VAL.concat(['val:volume'], CLIP, p('split', 'beatcut', 'beat', 'punch', 'push', 'fill', 'fade', 'gaps', 'click'), c('Cross Dissolve', 'Constant Power', 'Audio Gain...'), LOOK.slice(0, 10)),
  picture: VAL.concat(MOVES, CLIP, c('Cross Dissolve'), LOOK),
  sound: ['val:volume'].concat(p('ends', 'fit', 'fade', 'duck', 'click', 'jcut', 'lcut'), c('Audio Gain...', 'Constant Power'), CLIP.filter((x) => !/Nest|Export/.test(x)), c('Mark In', 'Mark Out')),
  cut: p('zoom', 'whip', 'lcut', 'jcut', 'click', 'gaps'),
  keys: p('kease', 'kover', 'kfill', 'kloop', 'kdel', 'kback', 'khold', 'klin', 'push', 'punch', 'shake', 'beat').concat(VAL, CLIP.slice(0, 12))
};
LISTS.cut = LISTS.cut.concat(c('Cross Dissolve', 'Constant Power'), t('Film Dissolve', 'Dip to Black', 'Dip to White', 'Additive Dissolve', 'Push', 'Slide', 'Wipe', 'Cross Zoom', 'Iris Round'), c('Add Marker', 'Match Frame', 'Render In to Out', 'Mark In', 'Mark Out', 'Add Edit to All Tracks'));
Object.keys(LISTS).forEach((k) => { LISTS[k] = [...new Set(SETS[k].concat(LISTS[k]))]; });
const CASES = [['none', 'Nothing selected', 'cursor'], ['clip', 'One clip', 'square'], ['clips', 'Several clips', 'layers'], ['picture', 'Picture only', 'eye'], ['sound', 'Music', 'lu-audio-waveform'], ['cut', 'On a cut', 'scissors'], ['keys', 'On a keyframe', 'ease']];
module.exports = { CASES, LISTS };
