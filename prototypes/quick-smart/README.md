# The wheel by what is selected, and endings for music (proposal, not built)

The owner asked (2026-12-30): the wheel should know a cut, a keyframe, sound alone and picture alone; and finish a music track professionally, by more than one technique, at any length.

    node wheels.js <folder>    # before.html and after.html: the staged plugin, the second one with the proposal patched in
    node shot.js <folder>      # every new wheel opened, every slice shown, one run in each
    node check.js [folder]     # the eight endings at nine lengths, by numbers (and as .wav files)

The page is `index.html` with `sound.js`, `song.js` and the two wheels beside it. New commands in the wheel only answer; the endings are really made.

## What Adobe documents (UXP reference, read 2026-12-30)
- No way to know which keyframes are selected, no event when the playhead moves, no audio transitions.
- `ComponentParam` reads and writes keyframes and their interpolation (LINEAR, HOLD, BEZIER), without the strength of an ease.
- `ClipProjectItem.getMediaFilePath`, `Project.importFiles`, `SequenceEditor.createOverwriteItemAction`: the song is read from its file, and an ending comes back
  as a sound file after the cut. The import is not an Action, so whether Ctrl+Z takes it out of the project is not known.

## Not known until it runs in a real Premiere
How long reading the playhead takes when the wheel opens, and any of this on the owner's own songs: the tests use a made-up song with a steady beat.
