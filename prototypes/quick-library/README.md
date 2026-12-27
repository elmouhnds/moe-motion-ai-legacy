# MOE Quick: a picture for everything on the wheel (proposal)

**Approved and built in 1.29.0** (docs/features/QUICK_PICTURES.md). To build this page again, check out ccd1f46: the source it patches has moved on.

The owner asked (2026-12-27) for a library of shapes and motion for most of what a person may put on their own wheel.
In 1.28.3 only the wheel's own 29 commands have a moving picture; the other 23 commands, every effect and every preset show a name, and all
effects share one icon.

    node build.js && python3 mk.py     # quick.html (the wheel on the mock) and index.html (the page); both are generated
    node shot.js <folder>              # pictures of the wheel in each state

- `pictures.js` the library: 23 + 15 commands, 164 effects, 16 kinds of preset. Written to move into `extension/app/ui/` as it is.
- `patch.js` what changes in `quickLooks.demoOf` and `quickPie.resolve` / `resolveItem`. `wheels.js` sample wheels. `gallery.js` the page's library.

The pictures are drawings of the idea on our own sample, never After Effects' render.

## When it is approved, building it needs
- effects matched by match name too (`fx:<match name>|<name>`), or an After Effects in another language gets the general picture; the match names
  must be read from a real After Effects, never guessed;
- the category from the catalogue for an effect the table does not know (`FAMILY`);
- icons through `tools/build-ui-icons.js` MAP, never by hand; the search list and the Slices picker use the same icons;
- the new commands in `quickapply/catalog.js MENU` and `quickPie.COMMANDS` (offered only when After Effects knows the name), and which of them Ctrl+Z
  takes back (`NO_UNDO`: Copy, Copy Expression Only, Copy with Property Links, New Composition, Save and the project commands);
- the four other looks have no screen: only icons and names change there;
- Reduced motion holds one frame; tests that every command has a picture and every icon exists; audits (cut names, size, overlay, quick).
