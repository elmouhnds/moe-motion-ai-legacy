# MOE Quick - vertical films (1080 x 1920, 60 fps, with sound)

Five films in one style: flat colour, black type cut to fill its block, the wheel large, a cut on every beat. English on screen.

| Film | Says |
| --- | --- |
| `pictures` | See it before you click: the picture of every command (164 effects, 67 commands, 16 kinds of preset) |
| `numbers` | Type the number (blur 40, opacity 50, scale 200, rotation 15, fill #ff5a3c), or pull it out of the slice |
| `looks` | Five looks |
| `onekey` | Ctrl Shift Space, and the eight change with what is selected |
| `eight` | Your eight: fill the slices, same place every time |

What is real: the wheel, its search and its numbers are pictures of MOE Quick's own page on the preview's mock host (`capture.js`), and the
small screen is drawn by the plugin's own `quickPictures.js`. **Never an After Effects result.** The words that blur, fade, scale and turn
are the film's own drawing. The sound is made in `sound.py`; the type is Archivo (OFL, licence in `fonts/`).

    node tools/dev-server.js &
    node videos/vertical/capture.js <pictures>
    node videos/vertical/render.js <pictures> <out> --sheet      # stills to look at first
    node videos/vertical/render.js <pictures> <out> && python3 videos/vertical/sound.py <out>/sound.json <out>
