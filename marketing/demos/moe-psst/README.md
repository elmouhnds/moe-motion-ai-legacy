# "Psst" - the third film for MOE Quick (made with 1.27.0)

Two films from one timeline: Arabic and English, 9:16, 1080 x 1920, 24 fps, about 33 s, -14 LUFS. The films are given to the owner, not kept here.

**The idea** (the owner chose it from three 3D shots: Psst, Hatly, Siesta): the mouse cursor is a street dealer in a trench coat. He sells After
Effects from under it. A stiff keyframe gets Easy Ease 80%, a dim star gets a glow typed in Arabic, five layers get one shadow on one new
adjustment layer. Then the Price turns up like the police. The dealer hides in the bin: "Still free. Hurry!"

- **MOE Psst is a proposed name.** The plugin is still called MOE Quick everywhere. The name is in the neon (`world.py`), the first line
  (`film/script.json`) and the end card (`psst.tsx`). It has not been checked as a trademark.
- "For a limited time" and the Price are promises: they need a real price that will come. No date, no old price, no countdown.
- The wheel, the lists, the numbers and the answers are pictures of the real MOE Quick window on the test host (`../moe-quick/capture.js`, then
  `../moe-blink/capture-more.js`). The characters, the alley and what happens to them are 3D drawings. Nothing was recorded in After Effects.

| File | What it is |
|---|---|
| `lib.py`, `world.py` | Blender (`bpy`) helpers, then the alley and the characters |
| `s1.py` ... `s6.py` | the six scenes: `W=720 SM=5 python s1.py 0 131`, or `python s1.py still 24` for one picture |
| `film/script.json` | every line in both languages, with its time and place: the bubbles and the voices both read it |
| `psst.tsx` | Remotion: the frames, the MOE Quick pictures, the bubbles, the end card (`P-AR`, `P-EN`) |
| `sndf.py` (with the start of `snd.py`) | the sound: bass, tabla and snaps, the effects, and made-up voices (no actor, no real words) |
| `run.sh`, `fr2p.sh`, `final.sh` | render the scenes, make the film frames, make the two films |

The scripts keep the paths of the session that made them: change those first. Needs `bpy` 5.3, Remotion 4.0.532, ffmpeg, the CC0 samples of
Sonic Pi and Kenney (as in `../moe-blink`), and the OFL fonts Rakkas, Lalezar and Baloo Bhaijaan 2 in `f/`.
