# MOE Quick: the pictures show your own layer (proposal, second round; nothing is built in the plugin)

The first round (one two-tone key as the hero, commit 820a06b) was turned down by the owner. This one:

- `identity.js`: the hero is the selected layer (kind, name, label colour); the picture fills the middle of the wheel; the ring is time.
- A preset from outside: the layer on a path drawn from its name. A tool from outside: a badge with its two letters.
- `more.js`: 110 more effects (63 drawn, 47 with the nearest effect's picture) and 32 commands. Names from memory: check them in After Effects.

To build it the panel's selection read (`context.jsx`) needs one more field, the layer's label colour; name and kind are read already.
The CSS here uses `:has()`, which After Effects' Chromium 99 does not have: use a class.
Build: `node build.js && python3 mk.py`. Check: `node lib.js && node sheet.js out.png 0.42 <layer 0-3>` and `node shot.js <folder>`.
