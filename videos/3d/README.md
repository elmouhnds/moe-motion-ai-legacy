# MOE Quick for After Effects - six films in 3D (1080 x 1920, 30 fps, with sound)

The wheel as an object: eight satin keys, a rim of light, a glass screen, in a soft bright studio. Blender (Cycles, `pip install bpy`). English on screen.

| Film | Says |
| --- | --- |
| `open` | One shortcut. Eight tools, under your hand |
| `pull` | Pull out the number. Let go: only then the blur is there, as in the plugin |
| `type` | Or just type it: blur 40, and Arabic |
| `knows` | It sees what is selected, and the eight keys turn over |
| `pro` | Parallax 2.5D and Smart Sequence, one press each |
| `yours` | Black, light, midnight |

Real: the names and icons on the keys, the search and its results, the numbers, and the small pictures on the screen, all taken from MOE Quick's own page
on the mock host. A drawing: the objects above the wheel, that show what a command does. **Never an After Effects result.** The sound is made in `sound.py`.

`MOE_SCR` is a working folder. It needs `cap8/` (`../vertical/work/capture.js` at `deviceScaleFactor: 8`), `demo/` (`demos.js`), `tex/` (the middle of the
wheel cut out of those pictures: `pull_0..40`, `search`, `search-light`, `search-pro`) and Sora / Alexandria as `sora600.ttf`, `sora700.ttf`, `soraar.ttf`.

    python films.py pull out --sheet 1,3,5     # stills to look at first
    bash all.sh open pull pro type knows yours # about 5 s a frame on 4 cores; goes on where it stopped
    node words.js $MOE_SCR/wd open pull ...    # the words
    bash join.sh open 1-one-shortcut           # one film, with sound
