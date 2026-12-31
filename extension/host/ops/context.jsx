/*
 * MOE Motion AI - read-only host operations: ping and selection context.
 * Never scans the full project: only the active comp and its current selection.
 */
(function (G) {
    var MOE = G.MOE, U = MOE.util, ops = MOE.ops;

    /* true while a Type tool is the active tool (v1.11.1, see context.get). Project.toolType and the ToolType enum
       exist from After Effects 14.0; anything that cannot be read answers false, so an older host reads as before. */
    MOE.context = MOE.context || {};
    MOE.context.typing = function () {
        try {
            if (typeof ToolType === 'undefined' || !app.project) { return false; }
            var t = app.project.toolType;
            return t === ToolType.Tool_TextH || t === ToolType.Tool_TextV;
        } catch (e) { return false; }
    };

    /* v1.21 MOE Sign (docs/features/SIGN_FONT.md) - read-only: is this After Effects new enough for a per-character
       font from an expression (TextStyle.setFont with startIndex - After Effects 25.0, expression reference), and are
       these fonts installed? app.fonts.getFontsByPostScriptName (After Effects 24.0, scripting guide FontsObject) answers
       an empty array for a font that is not there; a substitute (FontObject.isSubstitute) does not count.
       args: { names: [postScriptName] } -> { aeVersion, perChar, fontsApi, found: { name: bool } } */
    ops['fonts.check'] = {
        mutates: false,
        run: function (args) {
            var v = parseFloat(String(app.version)) || 0, out = { aeVersion: String(app.version), perChar: v >= 25, fontsApi: false, found: {} }, i, list, f;
            var names = (args && args.names) || [];
            try {
                if (app.fonts && typeof app.fonts.getFontsByPostScriptName === 'function') {
                    out.fontsApi = true;
                    for (i = 0; i < names.length; i++) {
                        list = app.fonts.getFontsByPostScriptName(String(names[i]));
                        f = list && list.length ? list[0] : null;
                        out.found[names[i]] = !!(f && !f.isSubstitute);
                    }
                }
            } catch (e) { out.fontsApi = false; }
            return out;
        }
    };

    ops['host.ping'] = {
        mutates: false,
        run: function () {
            return {
                appName: 'After Effects',
                appVersion: app.version,
                buildNumber: app.buildNumber,
                buildName: app.buildName,
                language: app.isoLanguage,
                os: $.os,
                engineVersion: $.version,
                hostModuleVersion: MOE.version,
                projectOpen: !!app.project,
                projectFile: (app.project && app.project.file) ? app.project.file.fsName : null
            };
        }
    };

    function describeProperty(prop, layer, limits) {
        var info = {
            address: U.addressOf(prop, layer),
            name: prop.name,
            matchName: prop.matchName,
            valueType: U.valueTypeName(prop.propertyValueType),
            isSpatial: prop.isSpatial,
            canVaryOverTime: prop.canVaryOverTime,
            numKeys: prop.numKeys,
            selectedKeys: [],
            canSetExpression: prop.canSetExpression,
            expression: '',
            expressionEnabled: false,
            expressionError: ''
        };
        var sel = prop.selectedKeys || [], i;
        for (i = 0; i < sel.length && i < limits.maxKeys; i++) { info.selectedKeys.push(sel[i]); }
        if (sel.length > limits.maxKeys) { info.selectedKeysTruncated = sel.length; }
        if (prop.numKeys > 0) {
            info.firstKeyTime = prop.keyTime(1);
            info.lastKeyTime = prop.keyTime(prop.numKeys);
        }
        if (prop.canSetExpression) {
            info.expression = U.truncate(prop.expression, limits.maxExpressionChars);
            info.expressionLength = String(prop.expression || '').length;
            info.expressionEnabled = prop.expressionEnabled;
            info.expressionError = prop.expressionError || '';
        }
        return info;
    }

    function textOf(layer) {
        try {
            var tp = layer.property('ADBE Text Properties');
            if (!tp) { return null; }
            return U.truncate(tp.property('ADBE Text Document').value.text, 300);
        } catch (e) { return null; }
    }

    /* v1.17 Smart Null: the layer's track matte (AVLayer.trackMatteLayer, After Effects 23.0+) - null when none or unknown */
    function matteIdOf(L) {
        try { return (L.hasTrackMatte && L.trackMatteLayer) ? L.trackMatteLayer.id : null; } catch (e) { return null; }
    }

    function listEffects(layer) {
        var out = [], parade = null, i, fx;
        try { parade = layer.property('ADBE Effect Parade'); } catch (e) { parade = null; }
        if (!parade) { return out; }
        for (i = 1; i <= parade.numProperties && i <= 40; i++) {
            fx = parade.property(i);
            out.push({ index: i, name: fx.name, matchName: fx.matchName, enabled: fx.enabled });
        }
        return out;
    }

    ops['context.get'] = {
        mutates: false,
        run: function (args) {
            var limits = {
                maxLayers: (args && args.maxLayers) || 200,
                maxProps: (args && args.maxProps) || 200,
                maxKeys: (args && args.maxKeys) || 500,
                maxExpressionChars: (args && args.maxExpressionChars) || 4000,
                maxCompLayers: (args && args.maxCompLayers) || 300
            };
            var result = { project: null, comp: null, layers: [], properties: [], truncated: false };
            if (!app.project) { return result; }
            result.project = {
                name: app.project.file ? app.project.file.name : 'Untitled Project',
                saved: !app.project.dirty
            };
            try { result.expressionEngine = app.project.expressionEngine; } catch (eEngine) { result.expressionEngine = 'unknown'; }
            try { result.project.bitsPerChannel = app.project.bitsPerChannel; } catch (eBpc) { result.project.bitsPerChannel = null; }
            /* v1.11.1 (the owner's report: with a MOE panel open, a word selected inside a text layer was deselected,
               a font change was refused and typing misbehaved - all gone with the panels closed). The panels read
               the context in the background, and a background read that walks the selected layers (their text
               documents, effects, selected properties) runs on After Effects' main thread in the middle of a text
               edit. Editing text in the Composition panel needs a Type tool, and Project.toolType (AE 14.0+, read
               only here - After Effects Scripting Guide, Project object, toolType; ToolType.Tool_TextH /
               Tool_TextV) says which tool is active. So a QUIET read (args.quiet - the panel's own timers, hover and
               focus reads, never a tool run) answers at once with { typing: true } and touches nothing else while a
               Type tool is active. A tool the user runs still reads everything. */
            if (args && args.quiet && MOE.context.typing()) {
                result.typing = true;
                return result;
            }
            var comp = app.project.activeItem;
            if (!comp || !(comp instanceof CompItem)) { return result; }

            result.comp = {
                id: comp.id,
                name: comp.name,
                width: comp.width,
                height: comp.height,
                pixelAspect: comp.pixelAspect,
                frameRate: comp.frameRate,
                frameDuration: comp.frameDuration,
                duration: comp.duration,
                time: comp.time,
                workAreaStart: comp.workAreaStart,
                workAreaDuration: comp.workAreaDuration,
                numLayers: comp.numLayers,
                displayStartTime: comp.displayStartTime
            };

            var layers = comp.selectedLayers, i, L;
            for (i = 0; i < layers.length; i++) {
                if (i >= limits.maxLayers) { result.truncated = true; break; }
                L = layers[i];
                result.layers.push({
                    id: L.id,
                    index: L.index,
                    name: L.name,
                    type: U.layerType(L),
                    parentIndex: L.parent ? L.parent.index : null,
                    parentId: L.parent ? L.parent.id : null,
                    matteId: matteIdOf(L),
                    startTime: L.startTime,
                    inPoint: L.inPoint,
                    outPoint: L.outPoint,
                    stretch: L.stretch,
                    locked: L.locked,
                    enabled: L.enabled,
                    threeD: !!L.threeDLayer,
                    sound: L.hasVideo === false && L.hasAudio === true,
                    selectionOrder: i,
                    width: L.width || 0,
                    height: L.height || 0,
                    effects: listEffects(L),
                    text: textOf(L)
                });
            }

            /* Lightweight list of every layer in the active comp (names only, capped). */
            result.compLayers = [];
            for (i = 1; i <= comp.numLayers && i <= limits.maxCompLayers; i++) {
                L = comp.layer(i);
                result.compLayers.push({ index: L.index, id: L.id, name: L.name, type: U.layerType(L), inPoint: L.inPoint, outPoint: L.outPoint, parentId: L.parent ? L.parent.id : null });
            }

            var props = comp.selectedProperties, p, owner;
            for (i = 0; i < props.length; i++) {
                p = props[i];
                if (p.propertyType !== PropertyType.PROPERTY) { continue; }
                if (result.properties.length >= limits.maxProps) { result.truncated = true; break; }
                owner = p.propertyGroup(p.propertyDepth);
                result.properties.push(describeProperty(p, owner, limits));
            }
            return result;
        }
    };

    /* Key value as plain numbers (arrays for multi-dimensional); null for non-numeric values. */
    function keyVal(v) {
        var a, i;
        if (typeof v === 'number') { return v; }
        if (v && typeof v === 'object' && v.length !== undefined) { a = []; for (i = 0; i < v.length; i++) { a.push(Number(v[i])); } return a; }
        return null;
    }
    ops['keyframes.read'] = {
        mutates: false,
        run: function (args) {
            var comp = U.compById(args.compId), out = [], t, r, prop, keys, k, j, idx;
            for (t = 0; t < args.targets.length; t++) {
                r = U.resolveProperty(comp, args.targets[t].address);
                prop = r.prop;
                keys = [];
                idx = args.targets[t].keys;
                for (j = 0; j < idx.length; j++) {
                    k = idx[j];
                    keys.push({
                        index: k,
                        time: prop.keyTime(k),
                        inInterp: U.interpName(prop.keyInInterpolationType(k)),
                        outInterp: U.interpName(prop.keyOutInterpolationType(k)),
                        easeIn: U.easeToPlain(prop.keyInTemporalEase(k)),
                        easeOut: U.easeToPlain(prop.keyOutTemporalEase(k)),
                        value: keyVal(prop.keyValue(k))
                    });
                }
                out.push({ address: args.targets[t].address, keys: keys });
            }
            return { targets: out };
        }
    };
}($.global));
