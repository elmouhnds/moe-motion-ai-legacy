# The wheel by what is there (v1.45, MOE Quick for Premiere Pro)

The owner (2026-12-30): the wheel does not know keyframes, sound alone, picture alone or the playhead on a cut; and music needs a professional ending made from the track itself, in more than one way and at any
length. Five parts were shown on a live preview (`prototypes/quick-smart`) and approved: "build the five".

## Which wheel
| What is there | Wheel |
|---|---|
| Sound alone | Cut Here, **Endings**, **Fit to Picture**, Volume, Ripple Delete, Fade In & Out, Duck Music, Audio Gain |
| The playhead on a cut (nothing selected, or a clip that starts or ends there) | Cross Dissolve, Zoom Cut, Whip Cut, Dip to White, Dip to Black, **L-Cut**, J-Cut, Audio Crossfade |
| The playhead on a keyframe of the selected picture | **Smooth, Overshoot, Stretch, Loop, Remove, Reverse, Hold, Linear** |
| Picture alone | Cut Here, Slow Push, Speed, Opacity, Ripple Delete, Vertical Fill, Punch In, Scale |
| A clip with its sound, several clips, nothing | as before |

- In that order. The link says it (`ops.js read({ here })`, `smart.js here`) as the wheel opens. Premiere sends no event for the playhead, so the wheel that waits is the usual one and turns once the answer is there;
  never while a slice is aimed at. No link, more than 1500 clips on the tracks, or an error: the usual wheel.
- On a cut a transition goes on that cut only. With several clips selected it goes on every cut between them, as before.

## Keyframes
- Adobe's reference has no way to know which keyframes are selected. So a command is for all the keyframes of the clip's picture, and says how many.
- All are read before the first write. A clip with another speed, or a value that cannot be read, is left alone and counted. Places, values and the ease are read back.
- A keyframe that is moved gets Premiere's own ease again: a custom curve cannot be read or written. The answer says so.
- Overshoot leaves Opacity alone, and needs some time after the move. Loop stops at the clip's last frame. Remove keeps the look at the playhead (two Ctrl+Z where Premiere kept another value).

## Music
1. `smart.js song`: the selected clip's file, where it lies, and where it should end: the playhead inside the clip, else the clip's end. *Fit to Picture*: the end of the last clip of picture that is on.
2. `core/pr/music.js` reads that file in the wheel's page (`decodeAudioData`) and `features/music/sound.js` finds the beat, the bars and the song's own end. Nothing is sent anywhere.
3. The new part is written as `<song> - <ending>.wav` in `MOE Music` beside the project (or MOE Quick's own folder). The song's file is never changed.
4. `smart.js finish`: the file comes into the project, the clip stops at the cut and the new part goes after it, in one step. The cut is on a quiet frame before the ending starts, where both files are the same sound.
   The new part takes the clip's Volume (then two Ctrl+Z). Ctrl+Z leaves the file in the project, and the answer says it stays.

| Ending | How |
|---|---|
| Real Ending | the song's own ending, joined on the beat where the two places sound alike |
| Hit and Ring | the last hit rings in a hall |
| Echo Out | the last beat goes away in time |
| Tape Stop | slows to a stop |
| Stop on Beat | clean silence on a beat |
| Under Water | goes dull and away |
| Held Chord | the last chord is held |
| Soft Fade | a fade that starts on the beat |

Refused in words, with nothing written: another speed, reversed, no file of its own, a file that cannot be read, longer than 20 minutes, another clip in the way, too little of the song before the end.

## Not known until it runs in Premiere
- How fast the state is read, and whether the ease of a new keyframe is kept in one step.
- Whether `importFiles` needs a file permission in the link's manifest (none is documented for it), and what Ctrl+Z does after it.
- Whether this page and Premiere start an MP3 at the same sample. The quiet frame hides a small difference, not a large one.
- **Audio Gain** is not in Adobe's reference: if the song's gain was changed, the new part is at the file's own level.
