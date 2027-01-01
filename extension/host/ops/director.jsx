/*
 * MOE Motion AI - the Director (v1.47, docs/features/DIRECTOR.md). ExtendScript / ES3, ASCII only.
 *
 *   director.read     read-only: what the comp says about each layer besides its Transform keys (other keys, text style, source, matte)
 *   director.copy     CompItem.duplicate() of the open comp, named MOE Director Copy - fixes are tried there, never on the user's comp
 *   director.frames   a small comp that shows a comp at up to 12 times, one frame each (or as one short light clip)
 *   director.render   After Effects' own Render Queue on that comp only -> image files the panel shows and sends
 *   director.times    a layer's start / in / out, as whole values, with the ones before
 *   director.pose     a Transform property set to these keys, or to one value with no keys
 *
 * Scripting Guide: CompItem.duplicate, bgColor, LayerCollection.add / addSolid, Layer.startTime / inPoint / outPoint,
 * Layer.trackMatteLayer (23.0), AVItem.mainSource.isStill, RenderQueue (see MOE.renderSequence in selftest.jsx).
 */
(function (G) {
    var MOE = G.MOE, U = MOE.util, ops = MOE.ops;
    var COPY = 'MOE Director Copy', FRAMES = 'MOE Director Frames', GROUND = 'MOE Director Ground';

    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function starts(s, p) { return String(s || '').substring(0, p.length) === p; }
    function tg(L) { return L.property('ADBE Transform Group'); }
    /* The open comp, a copy this run made, or a comp named MOE Director ... - never another comp of the user's. */
    function mine(id) {
        var c = U.compAny(id);
        if (!starts(c.name, 'MOE Director ')) { return U.compById(id); }
        return c;
    }

    var SKIP = { 'ADBE Transform Group': 1, 'ADBE Marker': 1, 'ADBE Audio Group': 1 };
    function walk(g, acc, depth) {
        var i, p, k;
        if (depth > 12) { return; }
        for (i = 1; i <= g.numProperties; i++) {
            if (acc.nodes > 3000) { return; }
            acc.nodes++;
            p = null;
            try { p = g.property(i); } catch (e) { p = null; }
            if (!p || (depth === 0 && SKIP[p.matchName])) { continue; }
            if (p.propertyType === PropertyType.PROPERTY) {
                k = 0;
                try { k = p.numKeys; } catch (eK) { k = 0; }
                if (k > 0) { acc.lo = Math.min(acc.lo, p.keyTime(1)); acc.hi = Math.max(acc.hi, p.keyTime(k)); acc.n += k; }
                try { if (p.canSetExpression && p.expressionEnabled && p.expression) { acc.expr++; } } catch (eX) { /* no expression */ }
            } else { walk(p, acc, depth + 1); }
        }
    }

    function opacityOf(L) { try { return num(tg(L).property('ADBE Opacity').value); } catch (e) { return null; } }
    function textOf(L) {
        var sp, d, o;
        try { sp = L.property('ADBE Text Properties').property('ADBE Text Document'); d = sp.numKeys > 0 ? sp.valueAtTime(L.containingComp ? L.containingComp.time : 0, true) : sp.value; } catch (e) { return null; }
        o = { text: U.truncate(String(d.text), 200), size: num(d.fontSize), fill: null, still: sp.numKeys === 0 && !(sp.expressionEnabled && sp.expression), boxText: false };
        try { if (d.applyFill) { o.fill = [num(d.fillColor[0]), num(d.fillColor[1]), num(d.fillColor[2])]; } } catch (eF) { o.fill = null; }
        try { o.boxText = !!d.boxText; } catch (eB) { o.boxText = false; }
        return o;
    }

    /* args: { compId } -> { bg, layers: [{ layerId, other: { from, to, n } | null, expr, finite, matteId, opacity, text }] } */
    ops['director.read'] = {
        mutates: false,
        run: function (args) {
            var comp = U.compById(args.compId), out = [], i, L, acc, src, finite, matte, bg = [0, 0, 0];
            if (comp.numLayers > 300) { U.fail('TOO_MANY_LAYERS', 'This composition has more than 300 layers.'); }
            for (i = 1; i <= comp.numLayers; i++) {
                L = comp.layer(i);
                acc = { lo: Infinity, hi: -Infinity, n: 0, expr: 0, nodes: 0 };
                walk(L, acc, 0);
                src = null; finite = false; matte = null;
                try { src = L.source || null; } catch (eS) { src = null; }
                try {
                    if (src && src instanceof CompItem) { finite = true; }
                    else if (src && src.mainSource && !src.mainSource.isStill && src.duration > 0) { finite = true; }
                    if (finite && L.timeRemapEnabled) { finite = false; }
                } catch (eD) { finite = !!src; }
                try { matte = L.trackMatteLayer ? L.trackMatteLayer.id : null; } catch (eM) { matte = null; }
                out.push({ layerId: L.id, other: acc.n ? { from: acc.lo, to: acc.hi, n: acc.n } : null, expr: acc.expr, finite: finite, matteId: matte, opacity: opacityOf(L), text: textOf(L) });
            }
            try { bg = [num(comp.bgColor[0]), num(comp.bgColor[1]), num(comp.bgColor[2])]; } catch (eBg) { bg = [0, 0, 0]; }
            return { compId: comp.id, bg: bg, layers: out };
        }
    };

    /* args: { compId } -> { compId, map: { <layer id in the comp>: <layer id in the copy> } } */
    ops['director.copy'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Director (temporary)', function () {
                var c = comp.duplicate(), map = {}, i;
                c.name = COPY;
                if (c.numLayers !== comp.numLayers) { c.remove(); U.fail('COPY_FAILED', 'The copy of this comp does not have the same layers.'); }
                for (i = 1; i <= comp.numLayers; i++) { map[String(comp.layer(i).id)] = c.layer(i).id; }
                if (MOE.txComps) { MOE.txComps.push(c); }
                return { compId: c.id, name: c.name, map: map };
            });
        }
    };

    /* args: { compId, maxSide, times: [seconds] | clip: { from, to, fps } } -> { compId, width, height, count, fps } */
    ops['director.frames'] = {
        mutates: true,
        run: function (args) {
            var src = mine(args.compId), side = Math.max(160, Math.min(1920, num(args.maxSide) || 1280)), clip = args.clip || null, times = args.times || [];
            if (starts(src.name, FRAMES)) { U.fail('BAD_ARGS', 'Frames are taken from a comp, not from the frames comp.'); }
            if (!clip && (!times.length || times.length > 12)) { U.fail('BAD_ARGS', '1 to 12 times.'); }
            return U.withUndo('MOE: Director (temporary)', function () {
                var k = Math.min(1, side / Math.max(src.width, src.height)), W = Math.max(4, Math.round(src.width * k / 2) * 2), H = Math.max(4, Math.round(src.height * k / 2) * 2);
                var fps = clip ? Math.max(4, Math.min(30, num(clip.fps) || 12)) : src.frameRate, fd = 1 / fps, n, c, g, i, L, bg = [0, 0, 0], from = 0, to;
                if (clip) { from = Math.max(0, num(clip.from)); to = Math.min(src.duration, num(clip.to) || src.duration); n = Math.max(1, Math.round((to - from) * fps)); } else { n = times.length; }
                if (n > 400) { U.fail('BAD_ARGS', 'The clip is too long.'); }
                try { bg = [num(src.bgColor[0]), num(src.bgColor[1]), num(src.bgColor[2])]; } catch (eB) { bg = [0, 0, 0]; }
                c = app.project.items.addComp(FRAMES, W, H, src.pixelAspect, n * fd, fps);
                if (MOE.txComps) { MOE.txComps.push(c); }
                g = c.layers.addSolid(bg, GROUND, W, H, src.pixelAspect, n * fd);
                g.name = GROUND;
                for (i = 0; i < (clip ? 1 : n); i++) {
                    L = c.layers.add(src);
                    tg(L).property('ADBE Scale').setValue([W / src.width * 100, H / src.height * 100]);
                    if (clip) { L.startTime = -from; }
                    else { L.startTime = i * fd - num(times[i]); L.outPoint = (i + 1) * fd; L.inPoint = i * fd; }
                }
                return { compId: c.id, name: c.name, width: W, height: H, count: n, fps: fps };
            });
        }
    };

    /* args: { compId, name: 'now'|'next'|'clip-now'|'clip-next', previousId } -> { files: [full paths, in order], ext, format }
       The files stay in <user data>/MOE Motion AI/director/<name> until the next render of that name. */
    ops['director.render'] = {
        mutates: true,
        run: function (args) {
            var c = U.compAny(args.compId), name = String(args.name || ''), r, prev, i, out = [], reopened = false;
            if (!starts(c.name, FRAMES)) { U.fail('BAD_ARGS', 'Only a "' + FRAMES + '" comp is rendered here.'); }
            if (!/^(clip-)?(now|next)$/.test(name)) { U.fail('BAD_ARGS', 'Unknown render name.'); }
            try { r = MOE.renderSequence(c, 'director', name, 0, c.duration); }
            finally {
                /* the Render Queue comes forward while it renders: put the user's comp back in front */
                if (args.previousId) { try { prev = U.compAny(args.previousId); prev.openInViewer(); reopened = true; } catch (eO) { reopened = false; } }
            }
            for (i = 0; i < r.files.length; i++) { out.push(r.files[i]); }
            out.sort();
            return { files: out, ext: r.ext, format: r.format, paused: r.paused, reopened: reopened };
        }
    };

    /* args: { compId, label, items: [{ layerId, start, inPoint, outPoint }] } - whole values, never a difference. */
    ops['director.times'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo(args.label || 'MOE: Layer Timing', function () {
                var out = [], i, it, L, b;
                for (i = 0; i < args.items.length; i++) {
                    it = args.items[i];
                    L = U.findLayer(comp, { layerId: it.layerId });
                    if (L.locked) { U.fail('LAYER_LOCKED', 'Layer "' + L.name + '" is locked.'); }
                    b = { layerId: L.id, start: L.startTime, inPoint: L.inPoint, outPoint: L.outPoint };
                    L.startTime = num(it.start);
                    if (num(it.inPoint) >= L.outPoint) { L.outPoint = num(it.outPoint); L.inPoint = num(it.inPoint); } else { L.inPoint = num(it.inPoint); L.outPoint = num(it.outPoint); }
                    out.push({ layerId: L.id, name: L.name, before: b, after: { start: L.startTime, inPoint: L.inPoint, outPoint: L.outPoint } });
                }
                return { layers: out };
            });
        }
    };

    /* one ease per dimension the property really has (Scale of a 2D layer has three in After Effects) */
    function fitEase(list, n) { var o = [], i; for (i = 0; i < n; i++) { o.push(list[i] || list[0]); } return o; }

    /* args: { compId, label, items: [{ layerId, matchName, keys: [as keys.snapshot writes them], value }] } */
    ops['director.pose'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo(args.label || 'MOE: Transform', function () {
                var out = [], i, j, n, it, L, p;
                for (i = 0; i < args.items.length; i++) {
                    it = args.items[i];
                    L = U.findLayer(comp, { layerId: it.layerId });
                    if (L.locked) { U.fail('LAYER_LOCKED', 'Layer "' + L.name + '" is locked.'); }
                    p = tg(L).property(String(it.matchName));
                    if (!p) { U.fail('PROP_NOT_FOUND', String(it.matchName) + ' is not on "' + L.name + '".'); }
                    MOE.keyTools.clear(p);
                    n = U.easeDimensions(p);
                    for (j = 0; it.keys && j < it.keys.length; j++) { it.keys[j].ei = fitEase(it.keys[j].ei, n); it.keys[j].eo = fitEase(it.keys[j].eo, n); }
                    if (it.keys && it.keys.length) { MOE.keyTools.write(p, it.keys); } else { p.setValue(it.value); }
                    out.push({ layerId: L.id, name: L.name, matchName: p.matchName, keys: p.numKeys });
                }
                return { items: out };
            });
        }
    };
}($.global));
