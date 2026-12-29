/*
 * MOE Quick for Premiere Pro, ExtendScript (ES3, ASCII): used only where MOE Quick Link is not open. Five fixed functions, no eval:
 *   MOE_pr("read")                 what is selected
 *   MOE_pr("follow")               Premiere says when the selection changes (Application.bind), sent to the wheel as a CSXSEvent
 *   MOE_pr("clips") / ("under")    was a cut really made, and if not, why
 *   MOE_pr("value", prop, number)  a clip's Scale, Rotation, Opacity or Volume
 * Documented calls only (ppro-scripting.docsforadobe.dev): Sequence.getSelection, TrackItem.components, Component.matchName / displayName,
 * Track.clips.numItems, Sequence.getPlayerPosition, TrackItem.start / end, ComponentParam.displayName / isTimeVarying / getValue / setValue. Premiere keeps one undo step per clip here; the panel says so.
 */
var MOE_prOps = {
  read: function () {
    var seq = app.project ? app.project.activeSequence : null, v = 0, a = 0, i, sel;
    if (!seq) { return '{"project":' + (app.project ? 'true' : 'false') + ',"sequence":false,"video":0,"audio":0}'; }
    sel = seq.getSelection() || [];
    for (i = 0; i < sel.length; i++) { if (sel[i].mediaType === 'Video') { v++; } else if (sel[i].mediaType === 'Audio') { a++; } }
    return '{"project":true,"sequence":true,"video":' + v + ',"audio":' + a + '}';
  },
  follow: function () {
    if (!$.global.MOE_prOn) {
      $.global.MOE_prLib = new ExternalObject('lib:PlugPlugExternalObject');
      app.bind('onActiveSequenceSelectionChanged', MOE_prSaid); $.global.MOE_prOn = true;
    }
    return '{"on":true}';
  },
  /* How many clips the sequence has on all its tracks (Track.clips.numItems): one more, and a cut was really made */
  clips: function () {
    var seq = app.project ? app.project.activeSequence : null, n = 0, i;
    if (!seq) { throw new Error('Open a sequence first'); }
    for (i = 0; i < seq.videoTracks.numTracks; i++) { n += seq.videoTracks[i].clips.numItems; }
    for (i = 0; i < seq.audioTracks.numTracks; i++) { n += seq.audioTracks[i].clips.numItems; }
    return '{"clips":' + n + '}';
  },
  /* Why nothing was cut: is the playhead inside a clip, and inside a selected one? */
  under: function () {
    var seq = app.project ? app.project.activeSequence : null, at, sel, all = 0, mine = 0, i, j, k, T, c;
    if (!seq) { throw new Error('Open a sequence first'); }
    at = seq.getPlayerPosition().seconds; sel = seq.getSelection() || []; T = [seq.videoTracks, seq.audioTracks];
    for (i = 0; i < sel.length; i++) { if (sel[i].start.seconds < at - 0.0001 && at + 0.0001 < sel[i].end.seconds) { mine++; } }
    for (k = 0; k < 2 && !all; k++) { for (i = 0; i < T[k].numTracks && !all; i++) { for (j = 0; j < T[k][i].clips.numItems; j++) {
      c = T[k][i].clips[j]; if (c.start.seconds < at - 0.0001 && at + 0.0001 < c.end.seconds) { all++; break; }
    } } }
    return '{"under":' + all + ',"selected":' + sel.length + ',"mine":' + mine + '}';
  },
  value: function (prop, num) {
    var W = { scale: ['Video', 'AE.ADBE Motion', 'Motion', 'Scale'], rotation: ['Video', 'AE.ADBE Motion', 'Motion', 'Rotation'], opacity: ['Video', 'AE.ADBE Opacity', 'Opacity', 'Opacity'], volume: ['Audio', '', 'Volume', 'Level'] }[prop];
    var seq = app.project ? app.project.activeSequence : null, want = prop === 'volume' ? Math.pow(10, (num - 15) / 20) : num, go = [], keyed = 0, none = 0, all = 0, i, j, k, sel, c, p, hit, now;
    if (!W || typeof num !== 'number' || !isFinite(num)) { throw new Error('Not a number of a clip'); }
    if (!seq) { throw new Error('Open a sequence first'); }
    sel = seq.getSelection() || [];
    for (i = 0; i < sel.length; i++) {
      if (sel[i].mediaType !== W[0]) { continue; }
      all++; hit = null;
      for (j = 0; j < sel[i].components.numItems && !hit; j++) {
        c = sel[i].components[j];
        if ((W[1] && c.matchName === W[1]) || c.displayName === W[2]) { for (k = 0; k < c.properties.numItems; k++) { if (c.properties[k].displayName === W[3]) { hit = c.properties[k]; break; } } }
      }
      if (!hit) { none++; } else if (hit.isTimeVarying()) { keyed++; } else {
        now = hit.getValue();
        if (prop === 'volume' && !(now >= 0 && now <= 1)) { throw new Error('This Premiere Pro keeps the volume another way, so nothing was changed'); }
        go.push(hit);
      }
    }
    if (!all) { throw new Error(W[0] === 'Audio' ? 'Select an audio clip first' : 'Select a video clip first'); }
    if (all > 200) { throw new Error('Select 200 clips or fewer'); }
    if (!go.length) { throw new Error(keyed ? W[3] + ' has keyframes on this clip. Change it in Effect Controls' : W[3] + ' was not found on this clip'); }
    for (i = 0; i < go.length; i++) { go[i].setValue(want, i === go.length - 1 ? 1 : 0); }
    for (i = 0; i < go.length; i++) { p = Number(go[i].getValue()); if (!(Math.abs(p - want) <= Math.max(0.01, Math.abs(want) * 0.001))) { throw new Error('Premiere Pro reads ' + p + ' instead of ' + want); } }
    return '{"done":' + go.length + ',"skipped":' + (keyed + none) + ',"undo":' + go.length + '}';
  }
};
function MOE_prSaid() {
  var e;
  try { e = new CSXSEvent(); e.type = 'tv.madtomato.moe.quickpr.sel'; e.data = MOE_pr('read'); e.dispatch(); } catch (x) { return; }
}
function MOE_pr(op, a, b) {
  var s = '', m, i, n;
  try {
    if (!MOE_prOps.hasOwnProperty(op)) { throw new Error('Unknown op'); }
    return '{"ok":true,"data":' + MOE_prOps[op](a, b) + '}';
  } catch (e) {
    m = String(e && e.message ? e.message : e);
    for (i = 0; i < m.length && i < 300; i++) { n = m.charCodeAt(i); s += n < 32 || n === 34 || n === 92 || n > 126 ? '\\u' + ('000' + n.toString(16)).slice(-4) : m.charAt(i); }
    return '{"ok":false,"code":"HOST","error":"' + s + '"}';
  }
}
