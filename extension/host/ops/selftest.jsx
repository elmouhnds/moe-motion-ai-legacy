/*
 * MOE Motion AI - Self-Test operations (ExtendScript / ES3, ASCII only). v0.40, docs/features/SELF_TEST.md
 * The self-test runs MOE's own tools in a temporary composition and removes it afterwards:
 *   selftest.begin     ItemCollection.addComp + CompItem.openInViewer (the test comp becomes the active comp);
 *                      returns the comp that was active before
 *   selftest.addText   LayerCollection.addText + TextDocument (fontSize, justification, direction) on the test comp
 *   selftest.commands  app.findMenuCommandId for a list of menu names (read-only)
 *   selftest.end       removes the test comp (only a comp named "MOE Self-Test ..." with that id), then the solid
 *                      items its layers used that nothing else uses (AVItem.usedIn), and reopens the comp that was
 *                      active before
 */
(function (G) {
    var MOE = G.MOE, U = MOE.util, ops = MOE.ops;
    var PREFIX = 'MOE Self-Test';

    /* v1.27: how a key leaves and arrives, for the fingerprint (an ease alone changes neither the time nor the value) */
    function easeOf(p, m) {
        var i = p.keyInTemporalEase(m), o = p.keyOutTemporalEase(m);
        return ' ' + Math.round(i[0].influence) + '/' + Math.round(o[0].influence) + ':' + Number(p.keyInInterpolationType(m)) + '/' + Number(p.keyOutInterpolationType(m));
    }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function itemById(id) {
        var i, it;
        for (i = 1; i <= app.project.numItems; i++) { it = app.project.item(i); if (it.id === id) { return it; } }
        return null;
    }

    /* args: { name, width, height, duration, frameRate, time? } -> { compId, previousId, name } (v1.24: time = the playhead) */
    ops['selftest.begin'] = {
        mutates: true,
        run: function (args) {
            var prev = app.project.activeItem, prevId = (prev && prev instanceof CompItem) ? prev.id : null;
            var name = String(args.name || PREFIX);
            if (name.substring(0, PREFIX.length) !== PREFIX) { U.fail('BAD_ARGS', 'The test comp name must start with "' + PREFIX + '".'); }
            return U.withUndo('MOE: Self-Test', function () {
                var before = {}, q;
                for (q = 1; q <= app.project.numItems; q++) { before[app.project.item(q).id] = true; }
                MOE.stBefore = before; /* v1.43: what the person's project held, so the end removes only comps the test made */
                var c = app.project.items.addComp(name, Math.round(num(args.width) || 1920), Math.round(num(args.height) || 1080), 1, num(args.duration) || 10, num(args.frameRate) || 25);
                c.openInViewer();
                if (args.time) { c.time = num(args.time); }
                return { compId: c.id, previousId: prevId, name: c.name };
            });
        }
    };

    /* v1.43 a small pre-comp as footage: its own comp "MOE Self-Test Part" with one rectangle that fills it, placed on the test
       comp. args: { compId, name, width, height, position } -> { layerId, sourceId } */
    ops['selftest.addPre'] = {
        mutates: true,
        run: function (args) {
            var comp = testComp(args.compId);
            return U.withUndo('MOE: Self-Test Part', function () {
                var w = Math.round(num(args.width) || 400), h = Math.round(num(args.height) || 300), p = app.project.items.addComp(PREFIX + ' Part', w, h, 1, comp.duration, comp.frameRate), S = p.layers.addShape(), g, v, L;
                S.name = 'ST Fill'; g = S.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group'); v = g.property('ADBE Vectors Group');
                v.addProperty('ADBE Vector Shape - Rect').property('ADBE Vector Rect Size').setValue([w, h]);
                S.property('ADBE Root Vectors Group').property(1).property('ADBE Vectors Group').addProperty('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color').setValue([0.5, 0.32, 1, 1]);
                L = comp.layers.add(p); L.name = String(args.name || 'ST Pre');
                if (args.position) { L.property('ADBE Transform Group').property('ADBE Position').setValue([num(args.position[0]), num(args.position[1])]); }
                return { layerId: L.id, sourceId: p.id };
            });
        }
    };

    /* args: { compId, text, name, fontSize, justification: 'left'|'center'|'right', rtl, position, keys? } -> { layerId }
       v1.24: keys [{ t, text }] = Source Text keyframes (a text that changes while a box follows it) */
    ops['selftest.addText'] = {
        mutates: true,
        run: function (args) {
            var comp = U.compById(args.compId);
            return U.withUndo('MOE: Self-Test Text', function () {
                var L = comp.layers.addText(String(args.text)), sp = L.property('ADBE Text Properties').property('ADBE Text Document'), d = sp.value;
                d.fontSize = num(args.fontSize) || 80;
                d.justification = args.justification === 'right' ? ParagraphJustification.RIGHT_JUSTIFY : args.justification === 'center' ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
                if (args.rtl) { try { d.direction = ParagraphDirection.DIRECTION_RIGHT_TO_LEFT; } catch (eD) { } }
                if (args.color) { d.applyFill = true; d.fillColor = [num(args.color[0]), num(args.color[1]), num(args.color[2])]; }
                sp.setValue(d);
                for (var tk = 0; args.keys && tk < args.keys.length; tk++) { d = sp.value; d.text = String(args.keys[tk].text); sp.setValueAtTime(num(args.keys[tk].t), d); }
                if (args.name) { L.name = String(args.name); }
                if (args.position) { L.property('ADBE Transform Group').property('ADBE Position').setValue([num(args.position[0]), num(args.position[1])]); }
                return { layerId: L.id, name: L.name };
            });
        }
    };

    /* args: { names: [...] } -> { commands: [{ name, id }] } */
    /* v0.61 (ENGINE2.md): one Edit > Undo of a MOE run, by its menu name "Undo <label>". Refused unless the label is
       MOE's own ("MOE: ...") and the active comp is the self-test's own comp, so it can never undo the user's work.
       args: { label } -> { found, id } */
    ops['selftest.undoOnce'] = {
        mutates: true,
        run: function (args) {
            var label = String(args.label || ''), comp = app.project.activeItem, id = 0;
            if (label.substring(0, 5) !== 'MOE: ') { U.fail('BAD_ARGS', 'Only a MOE undo step can be undone here.'); }
            if (!(comp instanceof CompItem) || String(comp.name).substring(0, 13) !== 'MOE Self-Test') { U.fail('NOT_SELFTEST', 'Undo is only run on the self-test comp.'); }
            try { id = app.findMenuCommandId('Undo ' + label); } catch (eF) { id = 0; }
            if (!id) { return { found: false, id: 0 }; }
            app.executeCommand(id);
            return { found: true, id: num(id) };
        }
    };

    /* v0.98.2 tile test: read-only counts of the self-test comp and the project, to prove Ctrl+Z brought it back.
       args: { compId } -> { layers, items, names, undoLabels } */
    ops['selftest.census'] = {
        mutates: false,
        run: function (args) {
            var c = itemById(args.compId), names = [], i;
            if (!c || !(c instanceof CompItem) || String(c.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('NOT_SELFTEST', 'Only the self-test comp is counted.'); }
            for (i = 1; i <= c.numLayers; i++) { names.push(String(c.layer(i).name)); }
            return { layers: c.numLayers, items: app.project.numItems, names: names, undoLabels: (MOE.undoLabels || []).slice(0) };
        }
    };

    function testComp(id) {
        var c = itemById(id);
        if (!c || !(c instanceof CompItem) || String(c.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('NOT_SELFTEST', 'Only the self-test comp.'); }
        return c;
    }
    function r4(v) { return Math.round(num(v) * 10000) / 10000; }
    function flat(v) { var a = [], i; if (v && typeof v === 'object' && v.length !== undefined) { for (i = 0; i < v.length; i++) { a.push(r4(v[i])); } return a.join(','); } return String(r4(v)); }
    function namesOf(g) { var a = [], i; if (g) { for (i = 1; i <= g.numProperties; i++) { a.push(String(g.property(i).name)); } } return a.join(','); }

    /* v1.24 Tool Check (docs/features/TOOL_CHECK.md): one line per layer of the self-test comp - name, parent, times,
       switch, effects, masks, text animators, text, and the Transform values with their keys - so "one Ctrl+Z brought
       it all back" is measured for tools that change only values too (the census above sees layers and items only).
       Read-only. args: { compId } -> { items, layers: [string] } */
    ops['selftest.fingerprint'] = {
        mutates: false,
        run: function (args) {
            var c = testComp(args.compId), out = [], i, k, m, L, tg, p, row, tx, sp, T = ['ADBE Anchor Point', 'ADBE Position', 'ADBE Scale', 'ADBE Rotate Z', 'ADBE Opacity'];
            out.push(['the comp', r4(c.duration), r4(c.workAreaStart), r4(c.workAreaDuration)].join(' ; ')); /* v1.43 a tool may change the comp itself */
            for (i = 1; i <= c.numLayers; i++) {
                L = c.layer(i);
                row = [L.name, L.parent ? L.parent.name : '-', r4(L.startTime), r4(L.inPoint), r4(L.outPoint), L.enabled ? 1 : 0, 'fx:' + namesOf(L.property('ADBE Effect Parade')), 'mask:' + namesOf(L.property('ADBE Mask Parade'))];
                tx = L.property('ADBE Text Properties');
                if (tx) {
                    sp = tx.property('ADBE Text Document');
                    row.push('text:' + String(sp.valueAtTime(c.time, true).text) + '|' + num(sp.valueAtTime(c.time, true).justification) + '|' + String(sp.expression || '').length, 'anim:' + namesOf(tx.property('ADBE Text Animators')));
                }
                /* v1.43: a retimed layer, and which layer is its matte */
                p = L.timeRemapEnabled ? L.property('ADBE Time Remapping') : null;
                for (m = 1; p && m <= p.numKeys; m++) { row.push('time@' + r4(p.keyTime(m)) + '=' + flat(p.keyValue(m))); }
                if (L.hasTrackMatte) { row.push('matte:' + (L.trackMatteLayer ? L.trackMatteLayer.name : '-')); }
                tg = L.property('ADBE Transform Group');
                for (k = 0; tg && k < T.length; k++) {
                    p = tg.property(T[k]);
                    if (!p) { continue; }
                    if (p.numKeys > 0) { for (m = 1; m <= p.numKeys; m++) { row.push(k + '@' + r4(p.keyTime(m)) + '=' + flat(p.keyValue(m)) + easeOf(p, m)); } }
                    else { row.push(k + '=' + flat(p.valueAtTime(c.time, true))); }
                    if (p.expression) { row.push(k + ' expr ' + String(p.expression).length); }
                }
                out.push(row.join(' ; '));
            }
            return { items: app.project.numItems, layers: out };
        }
    };

    /* v1.24 Tool Check: what After Effects shows on a text layer of the self-test comp - its text after expressions
       (Property.valueAtTime), its box (Layer.sourceRectAtTime) and, for each point, the colour and alpha that
       sampleImage() reads there with animators and effects on.
       via 'comp' (the default): the test comp is placed in a temporary comp "MOE Self-Test Probe" and the probe reads THAT
       layer, whose pixels are the frame itself. via 'layer': the text layer is read directly - on After Effects 26.5.4x3
       every tool judged that way came back empty, so the check only uses it if the calibration says it works.
       Points are in the layer's own space: [x, y, half width, half height]; the layer may be moved and scaled, not turned.
       args: { compId, layerId, times: [sec] (max 12), points: [[x, y, rx, ry]] (max 24), via }
       -> { samples: [{ t, text, rect: [left, top, width, height], cells: [[r, g, b, a]] }] } */
    ops['selftest.readText'] = {
        mutates: true,
        run: function (args) {
            var c = testComp(args.compId), pts = args.points || [], times = args.times || [c.time], fd = c.frameDuration, direct = args.via === 'layer';
            if (times.length > 12 || pts.length > 24) { U.fail('BAD_ARGS', 'At most 12 times and 24 points.'); }
            return U.withUndo('MOE: Read Text (temporary)', function () { return U.keepSelection(c, function () {
                var L = U.findLayer(c, { layerId: args.layerId }), sp = L.property('ADBE Text Properties').property('ADBE Text Document'), out = [], probe = null, pc = null, src = L, col = null, i, k, r, v, cells, q, P = [], T = [];
                var tg = L.property('ADBE Transform Group'), pos = tg.property('ADBE Position').valueAtTime(num(times[0]), false), anc = tg.property('ADBE Anchor Point').valueAtTime(num(times[0]), false), scl = tg.property('ADBE Scale').valueAtTime(num(times[0]), false);
                if (pts.length && !direct && (L.parent || num(tg.property('ADBE Rotate Z').value) !== 0)) { U.fail('BAD_ARGS', 'Only a layer that is not turned and has no parent is read.'); }
                for (i = 0; i < pts.length; i++) {
                    q = direct ? pts[i] : [pos[0] + (pts[i][0] - anc[0]) * scl[0] / 100, pos[1] + (pts[i][1] - anc[1]) * scl[1] / 100, pts[i][2] * scl[0] / 100, pts[i][3] * scl[1] / 100];
                    P.push('[' + r4(q[0]) + ',' + r4(q[1]) + ',' + r4(q[2]) + ',' + r4(q[3]) + ']');
                }
                for (i = 0; i < times.length; i++) { T.push(num(times[i])); }
                try {
                    if (pts.length) {
                        if (!direct) {
                            pc = app.project.items.addComp(PREFIX + ' Probe', c.width, c.height, 1, c.duration, c.frameRate);
                            src = pc.layers.add(c);
                        }
                        probe = (pc || c).layers.addNull(c.duration);
                        probe.name = 'MOE Probe (temporary)';
                        col = probe.property('ADBE Effect Parade').addProperty('ADBE Color Control').propertyIndex;
                        col = probe.property('ADBE Effect Parade').property(col).property('ADBE Color Control-0001');
                        col.expression = [
                            'var P = [' + P.join(',') + '], T = [' + T.join(',') + '];',
                            'var k = Math.round(time / ' + fd + '); if (k > P.length * T.length - 1) { k = P.length * T.length - 1; } if (k < 0) { k = 0; }',
                            'var q = P[k % P.length];',
                            'thisComp.layer(' + src.index + ').sampleImage([q[0], q[1]], [q[2], q[3]], true, T[Math.floor(k / P.length)]);'
                        ].join('\n');
                        if (col.expressionError) { U.fail('SAMPLE_FAILED', 'Pixel sampling failed: ' + col.expressionError); }
                    }
                    for (i = 0; i < times.length; i++) {
                        cells = [];
                        for (k = 0; k < pts.length; k++) { v = col.valueAtTime((i * pts.length + k) * fd, false); cells.push([r4(v[0]), r4(v[1]), r4(v[2]), r4(v[3])]); }
                        r = L.sourceRectAtTime(num(times[i]), false);
                        out.push({ t: num(times[i]), text: String(sp.valueAtTime(num(times[i]), false).text), rect: [num(r.left), num(r.top), num(r.width), num(r.height)], cells: cells });
                    }
                } finally {
                    U.dropProbe(probe);
                    if (pc) { try { pc.remove(); } catch (ePc) { /* already gone */ } }
                    if (app.project.activeItem !== c) { c.openInViewer(); }
                }
                return { samples: out };
            }); });
        }
    };

    /* v1.24.3 Tool Check: Text on Path was laid somewhere the check did not expect. This changes ONE of After Effects' own
       Path Options on a text of the self-test comp and reads them all back, so the check can see which one moves the text.
       args: { compId, layerId, set?: { reverse, perpendicular, force, first, last, justify: 'left'|'center'|'right', shape: { vertices, inTangents, outTangents, closed } } }
       -> { path, reverse, perpendicular, force, first, last, justify, mask: { n, closed, a: [x, y], z: [x, y] }, hidden: [names] } */
    ops['selftest.pathOptions'] = {
        mutates: true,
        run: function (args) {
            var c = testComp(args.compId), s = args.set || {};
            return U.withUndo('MOE: Self-Test Path', function () {
                var L = U.findLayer(c, { layerId: args.layerId }), tp = L.property('ADBE Text Properties'), sp = tp.property('ADBE Text Document'), d, S;
                var N = [['reverse', 'ADBE Text Reverse Path'], ['perpendicular', 'ADBE Text Perpendicular To Path'], ['force', 'ADBE Text Force Align Path'], ['first', 'ADBE Text First Margin'], ['last', 'ADBE Text Last Margin']];
                var out = { hidden: [] }, i, M, v, po;
                if (s.justify) {
                    d = sp.value;
                    d.justification = s.justify === 'right' ? ParagraphJustification.RIGHT_JUSTIFY : s.justify === 'center' ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
                    sp.setValue(d);
                }
                for (i = 0; i < N.length; i++) {
                    po = tp.property('ADBE Text Path Options');
                    if (s[N[i][0]] !== undefined) { try { po.property(N[i][1]).setValue(num(s[N[i][0]])); } catch (eS) { out.hidden.push(N[i][0]); } }
                    out[N[i][0]] = r4(po.property(N[i][1]).value);
                }
                out.path = num(tp.property('ADBE Text Path Options').property('ADBE Text Path').value);
                out.justify = String(sp.value.justification);
                M = L.property('ADBE Mask Parade');
                if (out.path > 0 && out.path <= M.numProperties) {
                    if (s.shape) {
                        S = new Shape();
                        S.vertices = s.shape.vertices; S.inTangents = s.shape.inTangents; S.outTangents = s.shape.outTangents; S.closed = !!s.shape.closed;
                        M.property(out.path).property('ADBE Mask Shape').setValue(S);
                    }
                    v = M.property(out.path).property('ADBE Mask Shape').value;
                    out.mask = { n: v.vertices.length, closed: !!v.closed, a: [r4(v.vertices[0][0]), r4(v.vertices[0][1])], z: [r4(v.vertices[v.vertices.length - 1][0]), r4(v.vertices[v.vertices.length - 1][1])] };
                }
                return out;
            });
        }
    };

    /* v0.98.2 tile test: Edit > Undo of the newest MOE group (found by its menu text, never a numeric id), only in the
       self-test comp. args: {} -> { found, label } */
    ops['selftest.undoLast'] = {
        mutates: true,
        run: function () {
            var comp = app.project.activeItem, label, id = 0;
            if (!(comp instanceof CompItem) || String(comp.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('NOT_SELFTEST', 'Undo is only run on the self-test comp.'); }
            if (!(MOE.undoLabels instanceof Array) || !MOE.undoLabels.length) { return { found: false, label: '' }; }
            label = MOE.undoLabels.pop();
            /* v0.99.1 (Tile Test on After Effects 26.5: "Undo MOE: ..." is not found by name): Edit > Undo is found
               by its text - first "Undo <label>", then plain "Undo" (app.findMenuCommandId) - never by a numeric id.
               v0.99.6 (Group 8 manual test): on After Effects 26.5.3 the labelled text is never found and the plain
               "Undo" is what answers - and After Effects performs it only sometimes. The caller is told whether the
               press changed anything (below) so a refusal is never read as the tool failing to undo. */
            var tried = ['Undo ' + label, 'Undo'], t, how = '';
            for (t = 0; t < tried.length && !id; t++) {
                try { id = app.findMenuCommandId(tried[t]); } catch (eF) { id = 0; }
                if (id) { how = tried[t]; }
            }
            if (!id) { return { found: false, label: label, tried: tried }; }
            /* v0.99.6 (Group 8 manual test): After Effects sometimes IGNORES Edit > Undo run from a script - the
               command is found and executed and nothing changes, four times in a row in one call. A press that
               changes nothing did not consume an undo step, so say so instead of blaming the tool: the caller
               reports the undo rule as not measured. The signature is the same one the tile test compares
               (layers, project items, layer names), so a rename counts as a change too. */
            var sig = function () {
                var n = [], k;
                for (k = 1; k <= comp.numLayers; k++) { n.push(String(comp.layer(k).name)); }
                return comp.numLayers + '|' + app.project.numItems + '|' + n.join(String.fromCharCode(10));
            };
            /* v1.0 (review of the manual-test fixes): ONE press per call. Pressing again inside the call until the
               signature changed counted a two-group tool as one Ctrl+Z (the first press undid a values-only group,
               which the signature cannot see, the second the layers) - a false pass on the owner's rule. */
            var was = sig();
            app.executeCommand(id);
            return { found: true, label: label, menu: how, changed: sig() !== was, attempts: 1 };
        }
    };

    /* v0.98.2 tile test: select one property of a layer of the self-test comp (PropertyBase.selected, read/write in
       the Scripting Guide), as a user clicks its name. args: { compId, layerId, matchNames: [] } -> { selected } */
    ops['selftest.selectProp'] = {
        mutates: false,
        run: function (args) {
            var c = itemById(args.compId), L, p, i;
            if (!c || !(c instanceof CompItem) || String(c.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('NOT_SELFTEST', 'Only the self-test comp.'); }
            L = U.findLayer(c, { layerId: args.layerId });
            p = L;
            for (i = 0; i < args.matchNames.length; i++) { p = p.property(args.matchNames[i]); if (!p) { U.fail('NO_PROPERTY', 'No ' + args.matchNames[i]); } }
            L.selected = true;
            p.selected = true;
            /* and its keyframes (Property.setSelectedAtKey), as a click on the property name in the timeline does */
            for (i = 1; i <= p.numKeys; i++) { p.setSelectedAtKey(i, true); }
            return { selected: !!p.selected, name: p.name, keys: p.numKeys };
        }
    };

    /* v0.99.4 Host profile: what THIS After Effects really has for every native effect MOE writes - each parameter's
       name, match name, value type and range (Property.hasMin / minValue / hasMax / maxValue), read on a temporary solid
       of the self-test comp and removed again. After Effects 26 changed four of these silently; this shows it on day
       one. args: { compId, matchNames: [] } -> { effects: [{ matchName, available, name, params: [...] }] } */
    ops['selftest.effectProfile'] = {
        mutates: true,
        run: function (args) {
            var c = itemById(args.compId), out = [], i, k, mn, L, parade, fx, p, row, list = args.matchNames || [];
            if (!c || !(c instanceof CompItem) || String(c.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('NOT_SELFTEST', 'Only the self-test comp.'); }
            if (list.length > 80) { U.fail('BAD_ARGS', 'At most 80 effects.'); }
            return U.withUndo('MOE: Host Profile', function () {
                L = c.layers.addSolid([0.5, 0.5, 0.5], 'ST Profile', 64, 64, 1, 1); U.noteTestSolid(c, L);
                parade = L.property('ADBE Effect Parade');
                try {
                    for (i = 0; i < list.length; i++) {
                        mn = String(list[i]);
                        row = { matchName: mn, available: false, params: [] };
                        if (parade.canAddProperty(mn)) {
                            fx = parade.addProperty(mn);
                            row.available = true; row.name = fx.name;
                            for (k = 1; k <= fx.numProperties; k++) {
                                p = fx.property(k);
                                var q = { i: k, name: String(p.name), matchName: String(p.matchName) };
                                try { q.type = Number(p.propertyValueType); } catch (eT) { q.type = null; }
                                try { if (p.hasMin) { q.min = p.minValue; } } catch (eMin) { /* not numeric */ }
                                try { if (p.hasMax) { q.max = p.maxValue; } } catch (eMax) { /* not numeric */ }
                                row.params.push(q);
                            }
                            fx.remove();
                        }
                        out.push(row);
                    }
                } finally {
                    try { L.remove(); } catch (eL) { /* the comp goes anyway */ }
                }
                return { effects: out, appVersion: String(app.version) };
            });
        }
    };

    /* v0.98.2 tile test: forget the labels before a tile (so Undo only ever goes back over that tile's own groups). */
    /* v0.99.6: put a label back after After Effects refused its Edit > Undo, so the next call can press it again. */
    ops['selftest.pushUndoLabel'] = {
        mutates: false,
        run: function (args) {
            if (!(MOE.undoLabels instanceof Array)) { MOE.undoLabels = []; }
            MOE.undoLabels.push(String(args.label));
            return { labels: MOE.undoLabels.length };
        }
    };

    ops['selftest.resetUndoLabels'] = {
        mutates: false,
        run: function () { MOE.undoLabels = []; return { ok: true }; }
    };

    /* v0.62 (LINKS.md): rename a layer of the self-test comp (to prove a renamed grid relinks). args: { layerId, name } */
    ops['selftest.rename'] = {
        mutates: true,
        run: function (args) {
            var comp = app.project.activeItem, k, L = null;
            if (!(comp instanceof CompItem) || String(comp.name).substring(0, 13) !== 'MOE Self-Test') { U.fail('NOT_SELFTEST', 'Rename is only run on the self-test comp.'); }
            for (k = 1; k <= comp.numLayers; k++) { if (String(comp.layer(k).id) === String(args.layerId)) { L = comp.layer(k); } }
            if (!L) { U.fail('NOT_FOUND', 'Layer not found.'); }
            return U.withUndo('MOE: Self-Test Rename', function () { var from = L.name; L.name = String(args.name); return { from: from, to: L.name }; });
        }
    };

    ops['selftest.commands'] = {
        mutates: false,
        run: function (args) {
            var out = [], i, id;
            for (i = 0; i < args.names.length; i++) {
                id = 0;
                try { id = app.findMenuCommandId(String(args.names[i])); } catch (eC) { id = 0; }
                out.push({ name: args.names[i], id: num(id) });
            }
            return { commands: out };
        }
    };

    /* the solids and comps a comp uses, inside its pre-comps too (outer before inner) */
    function collect(c, depth, solids, comps, seen) {
        var i, s;
        for (i = 1; i <= c.numLayers && depth < 8; i++) {
            try { s = c.layer(i).source; } catch (eS) { s = null; }
            if (!s || seen[s.id]) { continue; }
            if (s instanceof CompItem) { seen[s.id] = true; comps.push(s); collect(s, depth + 1, solids, comps, seen); }
            else if (s.mainSource && s.mainSource instanceof SolidSource) { seen[s.id] = true; solids.push(s); }
        }
    }

    /* args: { compId, previousId } -> { removed, solidsRemoved, reopened } */
    ops['selftest.end'] = {
        mutates: true,
        run: function (args) {
            var c = itemById(args.compId), solids = [], comps = [], seen = {}, i, k, s, removed = null, gone = 0, reopened = false, prev;
            return U.withUndo('MOE: Self-Test Cleanup', function () {
                if (c && c instanceof CompItem && String(c.name).substring(0, PREFIX.length) === PREFIX) {
                    collect(c, 0, solids, comps, seen);
                    removed = c.name;
                    c.remove();
                    /* v1.43: the comps a tool made here (a pre-comp, a copy, a template), the outer ones first; never one that
                       was in the project before, never one something else uses */
                    for (k = 0; k < comps.length; k++) {
                        try { if (MOE.stBefore && !MOE.stBefore[comps[k].id] && comps[k].usedIn.length === 0) { comps[k].remove(); } } catch (eC) { }
                    }
                    for (i = 0; i < solids.length; i++) {
                        try { if (solids[i].usedIn && solids[i].usedIn.length === 0) { solids[i].remove(); gone++; } } catch (eR) { }
                    }
                    /* v0.99.5: a check that undid its own layer before the end left that layer's solid orphaned -
                       the scan above only sees layers still in the comp, so "ST Ramp", "ST Ball", "ST Wipe", ...
                       piled up in the project. "ST " is the Self-Test's own namespace (layers.remove is already
                       called with onlyNamed: 'ST '), so sweep the unused ones it left. */
                    /* v1.0 (review): only the solids the Self-Test itself made in THIS test comp (their ids were
                       recorded when made: MOE.stSolids) - never a scan of the user's project by name. */
                    var mine = (MOE.stSolids && MOE.stSolids[String(args.compId)]) || [];
                    for (i = 0; i < mine.length; i++) {
                        try {
                            s = itemById(mine[i]);
                            if (s && !(s instanceof CompItem) && s.mainSource && s.mainSource instanceof SolidSource && s.usedIn && s.usedIn.length === 0) { s.remove(); gone++; }
                        } catch (eS2) { /* leave it rather than risk the user's project */ }
                    }
                    if (MOE.stSolids) { MOE.stSolids[String(args.compId)] = null; }
                }
                if (args.previousId) {
                    prev = itemById(args.previousId);
                    if (prev && prev instanceof CompItem) { try { prev.openInViewer(); reopened = true; } catch (eO) { reopened = false; } }
                }
                return { removed: removed, solidsRemoved: gone, reopened: reopened };
            });
        }
    };
    /* v0.96 Rendered previews (docs/features/RENDERED_PREVIEWS.md). Renders a "MOE Self-Test ..." comp - and only such a
     * comp - to a JPEG sequence through After Effects' own Render Queue (RenderQueue.items.add, RenderQueueItem
     * timeSpanStart / timeSpanDuration, OutputModule.setSettings({ Format }), OutputModule.file, RenderQueue.render),
     * into <user data>/MOE Motion AI/previews/<name>/ only (Folder.userData). Items of the user's own render queue that
     * are queued are switched off while it renders and switched back on in finally; MOE's item is removed.
     * args: { compId, name ([a-z0-9-], max 80), start, duration } -> { folder, frames, pattern } */
    /* v0.99.1 (Tile Test on After Effects 26.5: "Invalid Value for key: <Format>. Property is read-only"): the format
       comes from an output-module TEMPLATE there (OutputModule.templates / applyTemplate, Scripting Guide); setSettings
       Format is tried first for older versions. JPEG, then PNG, then TIFF - whichever template exists. */
    /* web = true: only what a panel can show and send (JPEG, PNG) */
    function pickFormat(om) {
        var t, i, k, order = [[/JPEG/i, 'jpg'], [/PNG/i, 'png'], [/TIFF/i, 'tif']];
        try { om.setSettings({ 'Format': 'JPEG Sequence' }); return { ext: 'jpg', how: 'Format: JPEG Sequence' }; } catch (eS) { /* read-only on 26.x */ }
        t = om.templates || [];
        for (k = 0; k < order.length; k++) {
            for (i = 0; i < t.length; i++) {
                if (order[k][0].test(String(t[i]))) { om.applyTemplate(t[i]); return { ext: order[k][1], how: 'template: ' + t[i] }; }
            }
        }
        U.fail('NO_FORMAT', 'No JPEG / PNG / TIFF output module template in this After Effects. Templates: ' + t.join(', '));
    }

    /* v0.96, shared since v1.47 (previews.render, director.render): one comp of MOE's -> an image sequence in
       <user data>/MOE Motion AI/<folder>/<name>/, through After Effects' own Render Queue. */
    MOE.renderSequence = function (c, folder, name, start, duration) {
        var root, base, dir, rq, item = null, paused = [], i, it, om, files, k, fmt = null;
        /* v0.99.5 (side session): the format is set FIRST - nothing of the user's Render Queue is touched and no folder
           is made unless MOE's own item can be configured; the new frames carry a run stamp and the old ones are
           removed only AFTER a render that wrote frames, so a failed render never wipes a good preview */
        var stamp = String(new Date().getTime()), pattern, fresh, list = [];
        rq = app.project.renderQueue;
        item = rq.items.add(c);
        try {
            item.timeSpanStart = Math.max(0, num(start));
            item.timeSpanDuration = Math.max(c.frameDuration, Math.min(num(duration) || 2, c.duration - item.timeSpanStart));
            om = item.outputModule(1);
            fmt = pickFormat(om);
        } catch (eSet) {
            try { item.remove(); } catch (eR0) { /* gone */ }
            throw eSet;
        }
        base = new Folder(Folder.userData.fsName + '/MOE Motion AI');
        if (!base.exists) { base.create(); }
        root = new Folder(base.fsName + '/' + folder);
        if (!root.exists) { root.create(); }
        dir = new Folder(root.fsName + '/' + name);
        if (!dir.exists) { dir.create(); }
        pattern = name + '_' + stamp + '_[#####].' + fmt.ext;
        try {
            om.file = new File(dir.fsName + '/' + pattern);
            for (i = 1; i <= rq.numItems; i++) {
                it = rq.item(i);
                if (it !== item && it.status === RQItemStatus.QUEUED) { it.render = false; paused.push(it); }
            }
            rq.render();
        } finally {
            if (item) { try { item.remove(); } catch (eR) { /* already gone */ } }
            for (i = 0; i < paused.length; i++) { try { paused[i].render = true; } catch (eP) { /* removed by the user */ } }
        }
        fresh = dir.getFiles(name + '_' + stamp + '_*.' + fmt.ext);
        if (fresh.length) {
            files = dir.getFiles(name + '_*.*');
            for (k = 0; k < files.length; k++) { if (String(files[k].name).substr(0, (name + '_' + stamp + '_').length) !== name + '_' + stamp + '_') { try { files[k].remove(); } catch (eF) { /* in use */ } } }
        }
        for (k = 0; k < fresh.length; k++) { list.push(String(fresh[k].fsName)); }
        return { folder: dir.fsName, files: list, pattern: pattern, ext: fmt.ext, format: fmt.how, paused: paused.length };
    };

    ops['previews.render'] = {
        mutates: true,
        run: function (args) {
            var c = itemById(args.compId), name = String(args.name || ''), r;
            if (!c || !(c instanceof CompItem) || String(c.name).substring(0, PREFIX.length) !== PREFIX) { U.fail('BAD_ARGS', 'Only a "' + PREFIX + '" comp is rendered as a preview.'); }
            if (!/^[a-z0-9-]{1,80}$/.test(name)) { U.fail('BAD_ARGS', 'A preview name is 1 to 80 of a-z, 0-9 and -.'); }
            r = MOE.renderSequence(c, 'previews', name, args.start, args.duration, false);
            return { folder: r.folder, frames: r.files.length, pattern: r.pattern, format: r.format, paused: r.paused };
        }
    };
}($.global));
