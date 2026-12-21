#!/usr/bin/env python3
"""
v1.21 MOE Sign (docs/features/SIGN_FONT.md) - the owner: the client's font must stay on the digits, and the riyal /
dirham sign must come from its own font, in five weights.

Builds extension/assets/fonts/moe-sign/MOESign-{Light,Regular,Medium,Bold,Black}.ttf from the two bundled sign fonts:
  - U+20C1 SAUDI RIYAL SIGN  from saudi-riyal-sign.woff2 (SIL OFL 1.1, Emran Alhaddad; its Regular and Bold carry the
    same outline, so the weights are made here)
  - U+20C3 UAE DIRHAM SIGN   from uae-dirham-sign.woff2 (MIT, pooyagolchian/dirham)
The result is a derivative under a new name (no Reserved Font Name in either licence), licensed SIL OFL 1.1 with the
MIT notice of the dirham kept (LICENSE-moe-sign.txt).

How a weight is made: the outline is flattened, its strokes grown or shrunk by an offset (a fraction of the measured
stroke width, mitred corners so the cut ends stay sharp), then scaled back so every weight has the same height on the
baseline - only the stroke changes. Both signs are normalised to the same height (SIGN_H of the em) and sit on the
baseline, with equal side bearings, so they line up with digits of most fonts.

Run:  python3 tools/build-sign-fonts.py      (needs: pip install fonttools brotli shapely)
"""
import os
from functools import reduce

from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.fontBuilder import FontBuilder
from shapely.geometry import Polygon, MultiPolygon, box
from shapely.geometry.polygon import orient
from shapely import affinity
from shapely.ops import unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONTS = os.path.join(ROOT, 'extension', 'assets', 'fonts')
OUT = os.path.join(FONTS, 'moe-sign')

UPM = 1000
SIGN_H = 700          # height of both signs, from the baseline (about a cap / digit height)
SIDE = 60             # side bearing on each side
VERSION = '1.000'
# weight name, OS/2 class, target stroke width in font units (UPM 1000, signs SIGN_H tall) - the SAME for both signs,
# so a riyal and a dirham of one weight look equally heavy (their sources differ: the dirham's stroke is much thicker)
WEIGHTS = [('Light', 300, 44), ('Regular', 400, 60), ('Medium', 500, 74), ('Bold', 700, 88), ('Black', 900, 100)]
# (the riyal's own spacing between its bars caps the heaviest stroke near 100 units: heavier closes the gaps)
SOURCES = [('uni20C1', 0x20C1, 'saudi-riyal-sign.woff2'), ('uni20C3', 0x20C3, 'uae-dirham-sign.woff2')]


class FlattenPen(BasePen):
    """Outline -> list of closed point rings (curves sampled finely)."""
    def __init__(self, glyphset, steps=28):
        super().__init__(glyphset)
        self.rings, self.cur, self.steps = [], [], steps

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
            self.cur.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t ** 2
            self.cur.append((a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]))

    def _closePath(self):
        if len(self.cur) >= 3:
            self.rings.append(self.cur)
        self.cur = []

    _endPath = _closePath


def shape_of(path, cp):
    font = TTFont(path)
    gs = font.getGlyphSet()
    pen = FlattenPen(gs)
    gs[font.getBestCmap()[cp]].draw(pen)
    # nonzero winding, as TrueType fills: rings turning the same way as the largest one add, the others cut (counters).
    # (The riyal is drawn as overlapping strokes - an even-odd read would cut the overlaps out.)
    def signed(r):
        return sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r))) / 2
    rings = sorted(pen.rings, key=lambda r: -abs(signed(r)))
    outer = signed(rings[0]) > 0
    fill = [Polygon(r).buffer(0) for r in rings if (signed(r) > 0) == outer]
    cut = [Polygon(r).buffer(0) for r in rings if (signed(r) > 0) != outer]
    geom = unary_union(fill)
    if cut:
        geom = geom.difference(unary_union(cut))
    # heal the seams where stroke pieces only touch (a closing by 1 unit), so a stroke is one piece
    geom = geom.buffer(1, join_style='mitre').buffer(-1, join_style='mitre')
    # normalise: SIGN_H tall, on the baseline, left edge at 0
    x0, y0, x1, y1 = geom.bounds
    s = SIGN_H / (y1 - y0)
    geom = affinity.scale(geom, s, s, origin=(x0, y0))
    return affinity.translate(geom, -x0, -y0)


def stroke_width(geom):
    """Mean stroke width of a stroke-like shape: 2 * area / perimeter."""
    return 2 * geom.area / geom.length


MIN_GAP = 20   # the white between two strokes never gets narrower than this (units), or the sign stops reading


def narrow_white(geom):
    """Area of the white space (inside a margin box) that is narrower than MIN_GAP: zero while every gap between
    strokes - a counter or an open notch between two bars - is wide enough; it jumps when a weight starts to close one."""
    x0, y0, x1, y1 = geom.bounds
    white = box(x0 - 40, y0 - 40, x1 + 40, y1 + 40).difference(geom)
    opened = white.buffer(-MIN_GAP / 2, join_style='mitre').buffer(MIN_GAP / 2, join_style='mitre')
    return white.difference(opened).area


def topology(geom):
    """Pieces, holes, and whether every gap is still at least MIN_GAP wide."""
    parts = list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom]
    return (len(parts), sum(len(p.interiors) for p in parts), narrow_white(geom) <= 100)


def offset(geom, d):
    g = geom.buffer(d, join_style='mitre', mitre_limit=2.5, quad_segs=16) if abs(d) > 1e-9 else geom
    x0, y0, x1, y1 = g.bounds
    s = SIGN_H / (y1 - y0)                       # same height in every weight: only the stroke changes
    g = affinity.scale(g, s, s, origin=(x0, y0))
    return affinity.translate(g, -x0, -y0)


def weighted(geom, target):
    """The sign with its stroke at `target` units. The rescale to SIGN_H thins a grown stroke again, so d is found by
    bisection on the measured result. Never closes a gap or a counter: if the target would (the parts / holes change),
    the heaviest weight that keeps the shape is used and reported."""
    keep = topology(geom)
    lo, hi = -stroke_width(geom) * 0.45, stroke_width(geom) * 2.0
    best = None
    for _ in range(40):
        d = (lo + hi) / 2
        g = offset(geom, d)
        if topology(g) != keep:      # too thin breaks a stroke, too heavy closes a gap: step back toward the source
            if d < 0:
                lo = d
            else:
                hi = d
            continue
        best = (d, g)
        if stroke_width(g) < target:
            lo = d
        else:
            hi = d
    return best[1]


def draw(geom):
    """Shapely geometry -> TrueType glyph (outer rings clockwise, holes counter-clockwise), simplified."""
    pen = TTGlyphPen(None)
    parts = list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom]
    for poly in parts:
        poly = orient(poly.simplify(0.35, preserve_topology=True), sign=-1.0)
        for ring in [poly.exterior] + list(poly.interiors):
            pts = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
            clean = [p for i, p in enumerate(pts) if p != pts[i - 1]]
            if len(clean) < 3:
                continue
            pen.moveTo(clean[0])
            for p in clean[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph()


def empty():
    return TTGlyphPen(None).glyph()


def build():
    os.makedirs(OUT, exist_ok=True)
    base = {name: shape_of(os.path.join(FONTS, src), cp) for name, cp, src in SOURCES}
    made = []
    for style, cls, target in WEIGHTS:
        glyphs = {'.notdef': empty(), 'space': empty()}
        metrics = {'.notdef': (500, 0), 'space': (260, 0)}
        for name, _cp, _src in SOURCES:
            g = weighted(base[name], target)
            if abs(stroke_width(g) - target) > 3:
                print(f'  note: {style} {name} stops at stroke {stroke_width(g):.0f} (wanted {target}): heavier would close a gap')
            g = affinity.translate(g, SIDE, 0)
            glyphs[name] = draw(g)
            metrics[name] = (round(g.bounds[2] + SIDE), SIDE)
        ps = f'MOESign-{style}'
        fb = FontBuilder(UPM, isTTF=True)
        fb.setupGlyphOrder(['.notdef', 'space', 'uni20C1', 'uni20C3'])
        fb.setupCharacterMap({0x20: 'space', 0x20C1: 'uni20C1', 0x20C3: 'uni20C3'})
        fb.setupGlyf(glyphs)
        fb.setupHorizontalMetrics(metrics)
        fb.setupHorizontalHeader(ascent=900, descent=-250)
        fb.setupNameTable({
            'copyright': 'MOE Sign: Saudi Riyal sign derived from Saudi Riyal Font (c) Emran Alhaddad, SIL OFL 1.1; UAE Dirham sign from dirham (c) Pooya Golchian, MIT.',
            'familyName': 'MOE Sign', 'styleName': style, 'uniqueFontIdentifier': f'MOE Sign {style} {VERSION}',
            'fullName': f'MOE Sign {style}', 'psName': ps, 'version': f'Version {VERSION}',
            'licenseDescription': 'SIL Open Font License 1.1 (the dirham sign also MIT) - see LICENSE-moe-sign.txt',
            'licenseInfoURL': 'https://openfontlicense.org',
            'typographicFamily': 'MOE Sign', 'typographicSubfamily': style,
        })
        fb.setupOS2(version=4, usWeightClass=cls, sTypoAscender=800, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=900, usWinDescent=250,
                    sxHeight=500, sCapHeight=SIGN_H, fsType=0, achVendID='MOE ',
                    fsSelection=(0x40 if style == 'Regular' else 0x20 if style == 'Bold' else 0) | 0x80,
                    ulUnicodeRange1=1, ulCodePageRange1=1)
        fb.setupPost()
        fb.setupHead(unitsPerEm=UPM, fontRevision=float(VERSION), macStyle=1 if style == 'Bold' else 0)
        path = os.path.join(OUT, f'{ps}.ttf')
        fb.save(path)
        made.append((path, round(stroke_width(weighted(base['uni20C1'], target))), round(stroke_width(weighted(base['uni20C3'], target)))))
    return made


if __name__ == '__main__':
    for path, r, d in build():
        print(f'{os.path.relpath(path, ROOT)}  stroke ~{r} (riyal) / ~{d} (dirham) units')
