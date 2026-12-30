/*
 * MOE Motion AI - the Pro commands of MOE Quick (v1.43, docs/features/QUICK_PRO.md). ExtendScript / ES3, ASCII only.
 * What to do is decided in the panel (features/pro/plan.js); here are only the readings and the small writes it needs. Every method
 * and match name is from the After Effects Scripting Guide (ae-scripting.docsforadobe.dev): AVLayer.doSceneEditDetection,
 * timeRemapEnabled, frameBlendingType, isTrackMatte / trackMatteLayer, LayerCollection.addCamera, CompItem.duration / width / height /
 * workArea*, FontsObject.missingOrSubstitutedFonts, Property.expressionError, RenderQueueItemCollection.add, OutputModule.file.
 */
(function (G) {
    var MOE = G.MOE, U = MOE.util, ops = MOE.ops;
    var TG = 'ADBE Transform Group';

    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function plain(v) {
        if (v && typeof v === 'object' && v.length !== undefined) { var a = [], i; for (i = 0; i < v.length; i++) { a.push(num(v[i])); } return a; }
        return typeof v === 'boolean' ? (v ? 1 : 0) : num(v);
    }
    function get(fn, d) { try { var v = fn(); return v === undefined || v === null ? d : v; } catch (e) { return d; } }
    function tr(L, mn) { return get(function () { return L.property(TG).property(mn); }, null); }
    function exprOf(p) { return get(function () { return p.canSetExpression && p.expressionEnabled ? String(p.expression || '') : ''; }, ''); }

    /* Every property with keys or an expression, wherever it is on the layer (not markers, not text documents with nothing on them). */
    function walk(group, L, out, all, depth) {
        var i, p, n = get(function () { return group.numProperties; }, 0), keyed, ex, one;
        if (depth > 14 || out.length > 1500) { return; }
        for (i = 1; i <= n; i++) {
            p = get(function () { return group.property(i); }, null);
            if (!p) { continue; }
            if (p.propertyType !== PropertyType.PROPERTY) { walk(p, L, out, all, depth + 1); continue; }
            if (p.matchName === 'ADBE Marker') { continue; }
            keyed = get(function () { return p.numKeys; }, 0); ex = exprOf(p);
            if (!keyed && !ex) { continue; }
            one = { name: p.name, matchName: p.matchName, type: U.valueTypeName(p.propertyValueType), expr: ex, error: ex ? get(function () { return String(p.expressionError || ''); }, '') : '', numKeys: keyed };
            if (all) { one.address = U.addressOf(p, L); one.keyable = U.keyable(p); one.keys = one.keyable && keyed ? U.snapKeys(p) : []; one.now = one.keyable ? U.serValue(p.valueAtTime(L.containingComp.time, true)) : null; }
            out.push(one);
        }
    }

    function sourceOf(L, o) {
        var s = get(function () { return L.source; }, null), m;
        if (!s) { return; }
        o.sourceId = s.id;
        o.w = num(s.width); o.h = num(s.height); o.par = num(get(function () { return s.pixelAspect; }, 1)) || 1;
        if (s instanceof CompItem) { o.kind = 'comp'; o.srcDuration = s.duration; o.compFps = s.frameRate; return; }
        m = get(function () { return s.mainSource; }, null);
        o.kind = m && m instanceof SolidSource ? 'solid' : 'footage';
        o.missing = !!get(function () { return s.footageMissing; }, false);
        o.still = !!get(function () { return m.isStill; }, false) || o.kind === 'solid';
        o.alpha = get(function () { return !!m.hasAlpha; }, null);
        if (!o.still) { o.fps = num(get(function () { return m.displayFrameRate; }, 0)) || num(s.frameRate); o.srcDuration = num(s.duration); }
        if (o.kind === 'solid') { o.color = plain(m.color); }
    }

    function facts(L) {
        var o = { id: L.id, index: L.index, name: L.name, type: U.layerType(L), enabled: !!L.enabled, locked: !!L.locked, start: num(L.startTime), 'in': num(L.inPoint), out: num(L.outPoint), stretch: num(L.stretch),
            parent: L.parent ? L.parent.id : null, threeD: !!get(function () { return L.threeDLayer; }, false), solo: !!get(function () { return L.solo; }, false), guide: !!get(function () { return L.guideLayer; }, false),
            hasVideo: !!get(function () { return L.hasVideo; }, false), hasAudio: !!get(function () { return L.hasAudio; }, false), adjustment: !!get(function () { return L.adjustmentLayer; }, false),
            motionBlur: !!get(function () { return L.motionBlur; }, false), collapse: !!get(function () { return L.collapseTransformation; }, false),
            matte: get(function () { return L.trackMatteLayer.id; }, null), isMatte: !!get(function () { return L.isTrackMatte; }, false),
            remap: !!get(function () { return L.timeRemapEnabled; }, false), canRemap: !!get(function () { return L.canSetTimeRemapEnabled; }, false),
            effects: get(function () { return L.property('ADBE Effect Parade').numProperties; }, 0), masks: get(function () { return L.property('ADBE Mask Parade').numProperties; }, 0),
            styles: !!get(function () { return L.property('ADBE Layer Styles').enabled; }, false),
            normal: get(function () { return L.blendingMode === BlendingMode.NORMAL; }, true) };
        sourceOf(L, o);
        return o;
    }

    function value(L, mn, t) { var p = tr(L, mn); return p ? get(function () { return plain(p.valueAtTime(t, false)); }, null) : null; }

    function compFacts(c) {
        var used = [], u = get(function () { return c.usedIn; }, []), i;
        for (i = 0; i < u.length; i++) { used.push(u[i].name); }
        return { id: c.id, name: c.name, width: c.width, height: c.height, fps: c.frameRate, fd: c.frameDuration, duration: c.duration, time: c.time, workStart: c.workAreaStart, workDuration: c.workAreaDuration,
            motionBlur: !!get(function () { return c.motionBlur; }, false), usedIn: used, project: app.project.file ? String(app.project.file.displayName || app.project.file.name) : '' };
    }

    /* args: { compId, any, layerIds (none = all of them), props: 'keys' | 'names' | none } - read-only. */
    ops['pro.read'] = {
        mutates: false,
        run: function (args) {
            var comp = args.any ? U.compAny(args.compId) : U.compById(args.compId), out = [], i, L, o, list = [], c;
            if (args.layerIds) { for (i = 0; i < args.layerIds.length; i++) { list.push(U.findLayer(comp, { layerId: args.layerIds[i] })); } }
            else { for (i = 1; i <= comp.numLayers && i <= 600; i++) { list.push(comp.layer(i)); } }
            for (i = 0; i < list.length; i++) {
                L = list[i]; o = facts(L);
                o.scale = value(L, 'ADBE Scale', comp.time); o.position = value(L, 'ADBE Position', comp.time); o.anchor = value(L, 'ADBE Anchor Point', comp.time); o.rotation = num(value(L, 'ADBE Rotate Z', comp.time));
                o.opacity = num(value(L, 'ADBE Opacity', comp.time)); o.separated = !!get(function () { return tr(L, 'ADBE Position').dimensionsSeparated; }, false);
                if (o.type === 'camera') {
                    c = get(function () { return L.property('ADBE Camera Options Group').property('ADBE Camera Zoom'); }, null);
                    o.zoom = c ? num(c.valueAtTime(comp.time, false)) : 0; o.zoomBusy = !!(c && (c.numKeys || exprOf(c)));
                    o.twoNode = get(function () { return L.autoOrient === AutoOrientType.CAMERA_OR_POINT_OF_INTEREST; }, false);
                }
                if (args.props) { o.props = []; walk(L, L, o.props, args.props === 'keys', 0); }
                out.push(o);
            }
            return { comp: compFacts(comp), layers: out, truncated: !args.layerIds && comp.numLayers > 600 };
        }
    };

    /* The box every layer covers over all of `times`, in the comp. args: { compId, layers: [{ layerId, times: [sec] }] } A temporary null reads it. */
    ops['pro.union'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Measure (temporary)', function () { return U.keepSelection(comp, function () {
                var probe = null, out = [], i, j, L, lo, hi, a, b, err, before = comp.numLayers;
                function code(ix, times, max) {
                    var t = [], k, f = max ? 'Math.max' : 'Math.min';
                    for (k = 0; k < times.length; k++) { t.push(num(times[k])); }
                    return ['var L = thisComp.layer(' + ix + '), T = [' + t.join(',') + '], x = ' + (max ? '-1e9' : '1e9') + ', y = x;',
                        'for (var i = 0; i < T.length; i++) {',
                        '  var t = T[i], r = L.sourceRectAtTime(t, true), q = [[r.left, r.top], [r.left + r.width, r.top], [r.left, r.top + r.height], [r.left + r.width, r.top + r.height]];',
                        '  if (r.width <= 0 || r.height <= 0) continue;',
                        '  for (var j = 0; j < 4; j++) { var p = L.toComp(q[j], t); x = ' + f + '(x, p[0]); y = ' + f + '(y, p[1]); }',
                        '}', '[x, y];'].join('\n');
                }
                try {
                    probe = comp.layers.addNull(comp.duration);
                    probe.name = 'MOE Probe (temporary)';
                    i = probe.property('ADBE Effect Parade').addProperty('ADBE Point Control').propertyIndex;
                    j = probe.property('ADBE Effect Parade').addProperty('ADBE Point Control').propertyIndex;
                    lo = probe.property('ADBE Effect Parade').property(i).property(1); hi = probe.property('ADBE Effect Parade').property(j).property(1);
                    for (i = 0; i < args.layers.length; i++) {
                        L = U.findLayer(comp, { layerId: args.layers[i].layerId });
                        lo.expression = code(L.index, args.layers[i].times, false); hi.expression = code(L.index, args.layers[i].times, true);
                        err = String(lo.expressionError || hi.expressionError || '');
                        if (err) { U.fail('NOT_MEASURED', '"' + L.name + '" cannot be measured: ' + err); }
                        a = lo.valueAtTime(0, false); b = hi.valueAtTime(0, false);
                        out.push({ layerId: L.id, box: a[0] > b[0] ? null : [num(a[0]), num(a[1]), num(b[0]), num(b[1])] });
                    }
                } finally { U.dropProbe(probe); }
                return { layers: out, layerCountBefore: before, layerCountAfter: comp.numLayers };
            }); });
        }
    };

    var SWITCH = { motionBlur: 'motionBlur', audio: 'audioEnabled', name: 'name', label: 'label', enabled: 'enabled', threeD: 'threeDLayer', start: 'startTime', 'in': 'inPoint', out: 'outPoint' };
    var ORDER = ['name', 'label', 'enabled', 'motionBlur', 'audio', 'threeD', 'start', 'in', 'out'];

    /* args: { compId, label, layers: [{ layerId, name, label, enabled, motionBlur, audio, threeD, start, in, out }], comp: { motionBlur, frameBlending, duration, workStart, workDuration } } */
    ops['pro.set'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo(args.label || 'MOE: Pro', function () {
                var i, j, it, L, c = args.comp || {}, k;
                if (c.motionBlur) { comp.motionBlur = true; }
                if (c.frameBlending) { comp.frameBlending = true; }
                if (c.duration) { comp.duration = num(c.duration); }
                for (i = 0; args.layers && i < args.layers.length; i++) {
                    it = args.layers[i]; L = U.findLayer(comp, { layerId: it.layerId });
                    for (j = 0; j < ORDER.length; j++) {
                        k = ORDER[j];
                        if (!it.hasOwnProperty(k) || (k === 'label' && !U.isLabel(it[k]))) { continue; }
                        L[SWITCH[k]] = it[k];
                    }
                }
                if (c.workDuration) { /* both ends stay inside the comp whichever moves first */
                    if (num(c.workStart) + comp.workAreaDuration > comp.duration) { comp.workAreaDuration = num(c.workDuration); comp.workAreaStart = num(c.workStart); }
                    else { comp.workAreaStart = num(c.workStart); comp.workAreaDuration = num(c.workDuration); }
                }
                return { comp: compFacts(comp) };
            });
        }
    };

    /* Time Remapping with exactly these keys, the layer's own in and out kept. args: { compId, label, layerId, keys, blend, out } */
    ops['pro.remap'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo(args.label || 'MOE: Time Remap', function () {
                var L = U.findLayer(comp, { layerId: args.layerId }), a = L.inPoint, b = args.out || L.outPoint, p, k, j, mine;
                L.timeRemapEnabled = true;
                p = L.property('ADBE Time Remapping');
                U.writeKeys(p, args.keys);
                for (k = p.numKeys; k >= 1; k--) { /* the two keys After Effects puts there; ours are in first, for a remap with no key is switched off */
                    mine = false;
                    for (j = 0; j < args.keys.length; j++) { if (Math.abs(p.keyTime(k) - args.keys[j].t) < 0.0005) { mine = true; } }
                    if (!mine) { p.removeKey(k); }
                }
                L.outPoint = b; L.inPoint = a;
                if (args.blend) { L.frameBlendingType = FrameBlendingType.PIXEL_MOTION; comp.frameBlending = true; }
                return { layerId: L.id, keys: U.snapKeys(p), 'in': L.inPoint, out: L.outPoint, blend: get(function () { return L.frameBlendingType === FrameBlendingType.PIXEL_MOTION; }, false) };
            });
        }
    };

    /* A pre-comp just made is cut to its content and put back where it was seen.
       args: { compId, innerId, holderId, box: [x, y, w, h], roots: [names of layers with no parent, by index], start, duration, keepTime } */
    ops['pro.tighten'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId), inner = U.compAny(args.innerId), H = U.findLayer(comp, { layerId: args.holderId });
            return U.withUndo('MOE: Tight Pre-comp', function () {
                var x = num(args.box[0]), y = num(args.box[1]), w = num(args.box[2]), h = num(args.box[3]), i, L, s = args.keepTime ? 0 : num(args.start), t = H.property(TG);
                if (!H.source || H.source.id !== inner.id) { U.fail('CHANGED', 'The pre-comp is not where it was made.'); }
                for (i = 1; i <= inner.numLayers; i++) {
                    L = inner.layer(i);
                    if (!L.parent && (x || y)) { U.shiftPos(L.property(TG), [-x, -y]); }
                }
                if (s) { for (i = 1; i <= inner.numLayers; i++) { L = inner.layer(i); L.startTime = L.startTime - s; } }
                inner.width = w; inner.height = h;
                inner.duration = num(args.duration) + (args.keepTime ? num(args.start) : 0);
                inner.workAreaStart = 0; inner.workAreaDuration = inner.duration;
                t.property('ADBE Anchor Point').setValue([w / 2, h / 2]);
                t.property('ADBE Position').setValue([x + w / 2, y + h / 2]);
                H.startTime = s;
                H.inPoint = num(args.start); H.outPoint = num(args.start) + num(args.duration);
                return { compId: inner.id, name: inner.name, size: [inner.width, inner.height], duration: inner.duration, holder: { 'in': H.inPoint, out: H.outPoint, start: H.startTime, position: plain(t.property('ADBE Position').value), anchor: plain(t.property('ADBE Anchor Point').value) } };
            });
        }
    };

    /* comp("Old name") inside the copies finds the copies. */
    function repoint(ids, names) {
        var n = 0, i, j;
        function go(group, depth) {
            var k, p, ex, was, a;
            if (depth > 14) { return; }
            for (k = 1; k <= get(function () { return group.numProperties; }, 0); k++) {
                p = get(function () { return group.property(k); }, null);
                if (!p) { continue; }
                if (p.propertyType !== PropertyType.PROPERTY) { go(p, depth + 1); continue; }
                ex = exprOf(p);
                if (!/\bcomp\s*\(/.test(ex)) { continue; }
                was = ex;
                for (a = 0; a < names.length; a++) { ex = ex.split('comp("' + names[a][0] + '")').join('comp("' + names[a][1] + '")').split("comp('" + names[a][0] + "')").join("comp('" + names[a][1] + "')"); }
                if (ex !== was) { p.expression = ex; n++; }
            }
        }
        for (i = 0; i < ids.length; i++) { var c = U.compAny(ids[i]); for (j = 1; j <= c.numLayers; j++) { go(c.layer(j), 0); } }
        return n;
    }

    /* args: { compId, layerIds: [pre-comp layers] | none = the comp itself } */
    ops['pro.duplicate'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: True Duplicate', function () {
                var map = { names: [] }, made = [], out = [], i, L, d, c;
                if (!args.layerIds || !args.layerIds.length) {
                    c = U.deepDup(comp, ' copy', map, made, 0);
                    i = repoint(made, map.names);
                    c.openInViewer();
                    return { compId: c.id, name: c.name, created: made, layers: [], repointed: i };
                }
                for (i = 0; i < args.layerIds.length; i++) {
                    L = U.findLayer(comp, { layerId: args.layerIds[i] });
                    c = L.source;
                    if (!map['c' + c.id]) { map['c' + c.id] = U.deepDup(c, ' copy', map, made, 0); }
                    d = L.duplicate();
                    d.replaceSource(map['c' + c.id], false);
                    out.push({ layerId: d.id, name: d.name, sourceId: d.source.id, from: L.id, fromSource: L.source.id });
                }
                return { created: made, layers: out, repointed: repoint(made, map.names) };
            });
        }
    };

    /* The person's own look at the copies: which comps they hold. args: { ids: [comp id] } */
    ops['pro.sources'] = {
        mutates: false,
        run: function (args) {
            var out = [], i, j, c, s;
            for (i = 0; i < args.ids.length; i++) {
                c = U.compAny(args.ids[i]);
                for (j = 1; j <= c.numLayers; j++) { s = get(function () { return c.layer(j).source; }, null); if (s && s instanceof CompItem) { out.push(s.id); } }
            }
            return { ids: out };
        }
    };

    /* args: { compId, layerId, name, scale: [x, y], position: [x, y] } - a still, silent copy right behind the layer. */
    ops['pro.copyBehind'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Fill Frame', function () { return U.keepSelection(comp, function () {
                var L = U.findLayer(comp, { layerId: args.layerId }), d = L.duplicate(), p, k, a;
                d.moveAfter(L);
                d.name = args.name;
                if (get(function () { return d.hasAudio; }, false)) { d.audioEnabled = false; }
                for (a = 0; a < 2; a++) {
                    p = tr(d, a ? 'ADBE Position' : 'ADBE Scale');
                    if (a && p.dimensionsSeparated) { p.dimensionsSeparated = false; }
                    if (exprOf(p)) { p.expression = ''; }
                    for (k = p.numKeys; k >= 1; k--) { p.removeKey(k); }
                    p.setValue(a ? args.position : args.scale);
                }
                return { layerId: d.id, name: d.name, index: d.index };
            }); });
        }
    };

    /* args: { compId, name, zoom, from, to, t0, t1 } - two keys that rest at both ends; it looks straight ahead all the way. */
    ops['pro.camera'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Parallax', function () { return U.keepSelection(comp, function () {
                var C = comp.layers.addCamera(args.name, [comp.width / 2, comp.height / 2]), t = C.property(TG), i, p, a = args.from, b = args.to, z = num(args.zoom), e = [new KeyframeEase(0, 50)], k;
                C.property('ADBE Camera Options Group').property('ADBE Camera Zoom').setValue(z);
                for (i = 0; i < 2; i++) {
                    p = t.property(i ? 'ADBE Position' : 'ADBE Anchor Point');
                    p.setValueAtTime(num(args.t0), [a[0], a[1], i ? a[2] : a[2] + z]);
                    p.setValueAtTime(num(args.t1), [b[0], b[1], i ? b[2] : b[2] + z]);
                    for (k = 1; k <= p.numKeys; k++) { p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER); p.setTemporalEaseAtKey(k, e, e); }
                }
                return { layerId: C.id, name: C.name };
            }); });
        }
    };

    /* After Effects' own Scene Edit Detection (22.3): the times only, nothing is changed. It waits until the whole clip was looked at. */
    ops['pro.scenes'] = {
        mutates: true,
        run: function (args) {
            var L = U.findLayer(U.compById(args.compId), { layerId: args.layerId });
            if (typeof L.doSceneEditDetection !== 'function') { U.fail('AE_VERSION', 'Scene Edit Detection needs After Effects 22.3 or newer.'); }
            return U.withUndo('MOE: Scene Split', function () { return { times: plain(L.doSceneEditDetection(SceneEditDetectionMode.NONE) || []) }; });
        }
    };

    /* args: { compId, layerId, cuts: [sec], labels: [n] } - one layer per shot, Shot 01 on top. */
    ops['pro.split'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Scene Split', function () {
                var L = U.findLayer(comp, { layerId: args.layerId }), a = L.inPoint, b = L.outPoint, prev = L, out = [], i, d, n = args.cuts.length + 1;
                for (i = 0; i < n; i++) {
                    d = i ? L.duplicate() : L;
                    if (i) { d.moveAfter(prev); }
                    prev = d;
                    d.name = 'Shot ' + (i < 9 ? '0' : '') + (i + 1);
                    if (U.isLabel(args.labels[i % args.labels.length])) { d.label = args.labels[i % args.labels.length]; }
                    out.push(d);
                }
                for (i = 0; i < n; i++) { out[i].outPoint = i < n - 1 ? args.cuts[i] : b; out[i].inPoint = i ? args.cuts[i - 1] : a; }
                for (i = 0; i < n; i++) { out[i] = { layerId: out[i].id, name: out[i].name, 'in': out[i].inPoint, out: out[i].outPoint }; }
                return { layers: out };
            });
        }
    };

    function colours(group, L, out, depth) {
        var i, p, c, mn;
        if (depth > 12) { return; }
        for (i = 1; i <= group.numProperties; i++) {
            p = group.property(i); mn = p.matchName;
            if (get(function () { return p.enabled; }, true) === false) { continue; }
            c = mn === 'ADBE Vector Graphic - Fill' ? p.property('ADBE Vector Fill Color') : mn === 'ADBE Vector Graphic - Stroke' ? p.property('ADBE Vector Stroke Color') : null;
            if (c) { out.push({ layerId: L.id, name: L.name, address: U.addressOf(c, L), rgb: plain(c.value).slice(0, 3), busy: !!(c.numKeys || exprOf(c)) }); }
            else if (p.propertyType !== PropertyType.PROPERTY) { colours(p, L, out, depth + 1); }
        }
    }
    /* args: { compId, layerIds } - the colours of shapes (fills and strokes) and solids. */
    ops['pro.colours'] = {
        mutates: false,
        run: function (args) {
            var comp = U.compById(args.compId), out = [], i, L, g, o;
            for (i = 0; i < args.layerIds.length; i++) {
                L = U.findLayer(comp, { layerId: args.layerIds[i] });
                g = get(function () { return L.property('ADBE Root Vectors Group'); }, null);
                if (g) { colours(g, L, out, 0); continue; }
                o = {}; sourceOf(L, o);
                if (o.kind === 'solid' && U.layerType(L) !== 'null' && !get(function () { return L.adjustmentLayer; }, false)) { out.push({ layerId: L.id, name: L.name, solid: true, rgb: o.color.slice(0, 3), busy: !!get(function () { return L.property('ADBE Effect Parade').property('MOE Colour Link'); }, null) }); }
            }
            return { items: out };
        }
    };

    /* ---------- Comp Check: read-only ---------- */
    var VECTOR = /\.(ai|eps|pdf|svg)$/i;
    ops['pro.check'] = {
        mutates: false,
        run: function (args) {
            var top = U.compById(args.compId), list = [], seen = {}, count = 0, fonts = {}, f, i, cut = false, tops = [];
            f = get(function () { return app.fonts.missingOrSubstitutedFonts; }, []);
            for (i = 0; i < f.length; i++) { fonts[f[i].postScriptName] = f[i].familyName + ' ' + f[i].styleName; }
            function add(c, L, kind, text, t) { if (list.length < 200) { list.push({ kind: kind, compId: c.id, comp: c.name, layerId: L.id, layer: L.name, text: text, time: t }); } else { cut = true; } }
            /* from: the enlargement this comp already gets from the comps around it */
            function look(c, from) {
                var n, L, s, o, p, k, v, big, at, props, d, kids = [];
                if (seen['c' + c.id]) { return; }
                seen['c' + c.id] = true;
                for (n = 1; n <= c.numLayers; n++) {
                    if (count++ > 3000) { cut = true; return; }
                    L = c.layer(n); o = facts(L); at = Math.max(0, Math.min(o['in'], c.duration - c.frameDuration));
                    if (o.missing) { add(c, L, 'missing', 'The file is missing', at); }
                    if (o.type === 'text') { d = get(function () { return L.property('ADBE Text Properties').property('ADBE Text Document').value.font; }, ''); if (fonts.hasOwnProperty(d)) { add(c, L, 'font', 'Font not on this computer: ' + fonts[d], at); } }
                    if (o.solo) { add(c, L, 'solo', 'Solo is on, so the others are hidden', at); }
                    if (o.guide && o.enabled) { add(c, L, 'guide', 'A guide layer: it is not in the render', at); }
                    props = []; walk(L, L, props, false, 0);
                    for (k = 0; k < props.length; k++) { if (props[k].error) { add(c, L, 'expression', 'Expression error on ' + props[k].name, at); } }
                    if (!o.enabled && !o.isMatte) { continue; }
                    big = 0;
                    if (!o.threeD && !o.adjustment && (o.kind === 'comp' || o.kind === 'footage')) {
                        p = tr(L, 'ADBE Scale'); v = plain(p.valueAtTime(at, false)); big = Math.max(Math.abs(v[0]), Math.abs(v[1]));
                        for (k = 1; k <= p.numKeys; k++) { v = p.keyValue(k); if (Math.max(Math.abs(v[0]), Math.abs(v[1])) > big) { big = Math.max(Math.abs(v[0]), Math.abs(v[1])); at = p.keyTime(k); } }
                        s = get(function () { return L.source.file.name; }, '');
                        if (o.kind === 'footage' && !o.missing && big * from > 130 && !VECTOR.test(s)) { add(c, L, 'large', 'Enlarged to ' + Math.round(big * from) + '%: it may look soft', at); }
                    }
                    if (o.kind === 'comp') { kids.push([L.source, big ? from * big / 100 : from]); }
                }
                for (k = 0; k < kids.length; k++) { look(kids[k][0], kids[k][1]); }
            }
            look(top, 1);
            for (i in seen) { if (seen.hasOwnProperty(i)) { tops.push(i); } }
            return { items: list, comps: tops.length, layers: count, truncated: cut };
        }
    };

    /* To what the check found: its comp, the layer selected, the playhead where it can be seen. */
    ops['pro.go'] = {
        mutates: true,
        run: function (args) {
            var c = U.compAny(args.compId);
            return U.withUndo('MOE: Go to Layer', function () {
                var L = U.findLayer(c, { layerId: args.layerId }), i;
                c.openInViewer();
                for (i = 1; i <= c.numLayers; i++) { if (c.layer(i).selected) { c.layer(i).selected = false; } }
                L.selected = true;
                c.time = Math.max(0, Math.min(num(args.time), c.duration - c.frameDuration));
                return { comp: c.name, layer: L.name };
            });
        }
    };

    /* ---------- Render Ready: it never starts a render ---------- */
    function fileName(f) { return decodeURI(String(f.name)); }
    /* args: { compId, base, workStart, workDuration } - the name takes the first number after the last one, in the folder and in the queue. */
    ops['pro.render'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Render Ready', function () {
                var RQ = app.project.renderQueue, item, om, f, folder, ext, taken = [], i, j, n = 0, m, name, re, g;
                for (i = 1; i <= RQ.numItems; i++) { for (j = 1; j <= RQ.item(i).numOutputModules; j++) { g = get(function () { return RQ.item(i).outputModule(j).file; }, null); if (g) { taken.push(fileName(g)); } } }
                ops['pro.set'].run({ compId: args.compId, comp: { workStart: args.workStart, workDuration: args.workDuration } });
                item = RQ.items.add(comp);
                om = item.outputModule(1);
                f = get(function () { return om.file; }, null);
                folder = f ? f.parent : app.project.file ? app.project.file.parent : Folder.desktop;
                m = f ? /\.[a-z0-9]{2,5}$/i.exec(fileName(f)) : null; ext = m ? m[0] : '';
                g = folder.exists ? folder.getFiles() : [];
                for (i = 0; i < g.length; i++) { taken.push(fileName(g[i])); }
                re = new RegExp('^' + String(args.base).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_v(\\d+)(?!\\d)', 'i');
                for (i = 0; i < taken.length; i++) { m = re.exec(taken[i]); if (m && Number(m[1]) > n) { n = Number(m[1]); } }
                n += 1; name = args.base + '_v' + (n < 10 ? '0' : '') + n;
                /* an image sequence keeps the number pattern its template gave it */
                m = f ? /[_ .]?\[#+\]/.exec(fileName(f)) : null;
                om.file = new File(folder.fsName + '/' + name + (m ? m[0] : '') + ext);
                item.timeSpanStart = num(args.workStart); item.timeSpanDuration = num(args.workDuration);
                try { RQ.showWindow(true); } catch (eW) { /* the queue is only shown */ }
                return { name: name + (m ? m[0] : '') + ext, folder: folder.fsName, start: item.timeSpanStart, duration: item.timeSpanDuration, queued: RQ.numItems, comp: compFacts(comp) };
            });
        }
    };
}($.global));
