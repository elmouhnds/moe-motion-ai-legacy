# MOE Quick for After Effects - five films on the work (1080 x 1920, 60 fps, with sound)

The wheel over a picture being made, in the wheel's own light (violet, rose, peach). Made for 1.46.1. English on screen.

| Film | Says |
| --- | --- |
| `hand` | Select, Ctrl Shift Space, look, pull a number out, take it back, try the next |
| `type` | Click the middle and type: blur 40, a colour, Arabic |
| `pro` | The Pro side: Parallax 2.5D, Smart Sequence, Comp Check, choose your eight |
| `knows` | The eight follow what is selected: text, a layer, keyframes, nothing |
| `yours` | Looks, themes, shortcut, your own eight, see-through |

What is real: the wheel, the search, the settings and the lists are pictures of MOE Quick's own page on the preview's mock host (`capture.js`), and the
small moving pictures are drawn by the plugin's own code. What is a drawing: the comp behind, the timeline, and what a command does to them.
**Never an After Effects result.** The sound is made in `../sound.py`; the type is Sora (OFL).

    node tools/dev-server.js &
    node videos/vertical/work/capture.js <pictures>
    node videos/vertical/work/render.js <pictures> <out> <film> --sheet     # stills to look at first
    node videos/vertical/work/render.js <pictures> <out> <film>             # one film a process, three at once
    python3 videos/vertical/sound.py <out>/sound-<film>.json <out>
