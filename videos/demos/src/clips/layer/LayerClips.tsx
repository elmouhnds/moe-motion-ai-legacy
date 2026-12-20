import React from 'react';
import {ClipE, clipTimes, Step} from '../../kit/ClipE';
import {CompView} from '../../kit/CompView';
import {AccentName} from '../../kit/theme';
import {EXPO_OUT, ramp} from '../../kit/ease';
import {ALIGN_X, NULL, PANEL, RUNS, gapsOf, layersAt} from './plan';

const KICK = 'Layer';
const compH = (tall: boolean) => (tall ? 620 : 480);

/** Anchor (Motion Control rail): one dot moves the anchor, the layer stays; Alt also places the layer on that point of the comp. */
const S_ANCHOR: Step[] = [
  {at: 122, button: 'Bottom left', caption: 'Bottom left', hint: 'The anchor jumps to the corner — the layer does not move.', lit: 'grid-anchorBL', toast: 'toast-anchorBL'},
  {at: 190, button: 'Top right', mod: 'Alt', caption: 'Alt · Top right', hint: 'Alt also puts the layer on the comp\'s top-right.', lit: 'grid-anchorTRalt', toast: 'toast-anchorTRalt'},
];
export const ANCHOR_FRAMES = clipTimes(S_ANCHOR).frames;
export const AnchorPoint: React.FC<{accent?: AccentName}> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Anchor,', 'one click']} sub="Nine points on every layer — the layer stays where it is."
    marquee="ANCHOR · نقطة الارتكاز · " panel={PANEL} steps={S_ANCHOR} stageH={compH}
    stage={({p, w, tall, A}) => {
      const ls = p[1] > 0 ? layersAt('anchorTRalt', p[1], {anchor: true}) : layersAt('anchorBL', p[0], {anchor: true});
      return <CompView A={A} w={w} h={compH(tall)} tall={tall} layers={ls} label="HERO_Title_v03 · schematic" />;
    }}
    end={['Anchor anywhere.', 'Nothing jumps.']} endSub="Keys kept · scaled, rotated, parented and 3D layers" />
);

/** Align (Motion Control rail): left edges to the selection, then the gaps made even. */
const S_ALIGN: Step[] = [
  {at: 122, button: 'Align left edges to the selection', caption: 'Align left', hint: 'Every left edge on the selection\'s left.', lit: 'grid-alignL', toast: 'toast-alignL'},
  {at: 190, button: 'Space evenly ↕', caption: 'Space evenly', hint: 'The same gap between every layer.', lit: 'grid-spaceV', toast: 'toast-spaceV'},
];
export const ALIGN_FRAMES = clipTimes(S_ALIGN).frames;
const G0 = gapsOf(RUNS.spaceV.before), G1 = gapsOf(RUNS.spaceV.after);
export const AlignLayers: React.FC<{accent?: AccentName}> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Align', '& space']} sub="Edges, centres and even gaps — measured, not guessed."
    marquee="ALIGN · محاذاة · " panel={PANEL} steps={S_ALIGN} stageH={compH}
    stage={({f, p, w, tall, A}) => {
      const sel = ['Title', 'Subtitle', 'Logo'];
      const ls = p[1] > 0 ? layersAt('spaceV', p[1], {hl: sel}) : layersAt('alignL', p[0], {hl: sel});
      const guideO = Math.min(ramp(f, S_ALIGN[0].at, S_ALIGN[0].at + 10), 1 - ramp(f, S_ALIGN[1].at - 14, S_ALIGN[1].at - 2));
      const gapO = ramp(f, S_ALIGN[1].at + 4, S_ALIGN[1].at + 20, EXPO_OUT);
      const gx = ALIGN_X - 46;
      const gaps = G1.map((g, i) => ({x: gx, a: g.a + (G0[i].a - g.a) * (1 - p[1]), b: g.b + (G0[i].b - g.b) * (1 - p[1]), o: gapO}));
      return <CompView A={A} w={w} h={compH(tall)} tall={tall} layers={ls} guides={[{x: ALIGN_X, o: guideO}]} gaps={gaps} label="HERO_Title_v03 · schematic" />;
    }}
    end={['Line them up.', 'Space them out.']} endSub="Edges, centres and even gaps · from the layers' own boxes" />
);

/** Parent to Null (Motion Control rail): one null at the centre of the selection, every layer parented to it. */
const S_NULL: Step[] = [
  {at: 122, button: 'Parent to Null', caption: 'Parent to Null', hint: 'One null, at the centre of the selection — all of it parented.', lit: 'grid-null', toast: 'toast-null'},
];
export const NULL_FRAMES = clipTimes(S_NULL).frames;
export const SmartNull: React.FC<{accent?: AccentName}> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Smart', 'Null']} sub="One null that drives the whole selection."
    marquee="PARENT TO NULL · نل ذكي · " panel={PANEL} steps={S_NULL} stageH={compH}
    stage={({f, p, w, tall, A}) => {
      const ls = layersAt('null', 0, {hl: p[0] > 0.3 ? NULL.kids : []});
      const nO = ramp(f, S_NULL[0].at + 2, S_NULL[0].at + 16, EXPO_OUT);
      // after the run, the null moves and its children follow (a drawing of what parenting does, not a key the tool writes)
      const drift = ramp(f, S_NULL[0].at + 50, S_NULL[0].at + 90, EXPO_OUT) - ramp(f, S_NULL[0].at + 110, S_NULL[0].at + 150, EXPO_OUT);
      const dx = drift * 260;
      const kids = ls.map((l) => ({...l, x: l.x + dx, ax: l.ax + dx}));
      const links = ls.map((l, i) => ({from: {x: l.ax + dx, y: l.ay}, to: {x: NULL.x + dx, y: NULL.y}, o: ramp(f, S_NULL[0].at + 8 + i * 4, S_NULL[0].at + 30 + i * 4, EXPO_OUT)}));
      return <CompView A={A} w={w} h={compH(tall)} tall={tall} label="HERO_Title_v03 · schematic" links={links}
        layers={[...kids, {name: NULL.name, kind: 'null', x: 0, y: 0, w: 0, h: 0, ax: NULL.x + dx, ay: NULL.y, o: nO}]} />;
    }}
    end={['One click.', 'One null.']} endSub="It drives the whole selection · roots only · Release takes it away" />
);
