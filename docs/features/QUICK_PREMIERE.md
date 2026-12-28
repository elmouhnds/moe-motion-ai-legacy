# MOE Quick for Premiere Pro (v1.30)

The owner asked (2026-12-27 and 28) for the same wheel in Adobe Premiere Pro, as a real plugin. It is its own product: own bundle (`tv.madtomato.moe.quickpr`), own data folder,
own installer and own update feed (`MOE-Quick-Premiere-latest.json`). It needs no other MOE plugin, and does not touch MOE Quick for After Effects.
Both use one shortcut: each lets it go while the other's program is in front. That needs 1.30.0 or newer of both; an older one for After Effects keeps the shortcut while After Effects is open.

## The same as in After Effects
The wheel that follows the selection (one clip, several, audio, nothing), the five looks, a moving picture for everything, the search in English and Arabic, a name with its number
(`blur 40`, `opacity 50`, `volume -6`), a slice pulled for its number, My pie, the settings card, themes, colours and See-through, the shortcut that opens it at the mouse, the
answer after a run, *Send a problem* and the updates. These are MOE Quick's own files, not copies: `tools/build-premiere.js` takes them from `extension/` and `premiere/overlay` replaces the few that
say what the program is.

## How it speaks to Premiere, in this order
| Way | For | Needs |
|---|---|---|
| **MOE Quick Link** (`premiere/uxp`), Adobe's UXP API | effects, transitions, numbers, enable, delete, ripple delete, marker, the selection as it changes. Read back; one Ctrl+Z (an effect with a number: two, and said) | Premiere 25.6 or newer; the panel open once from Window › UXP Plugins and left docked |
| ExtendScript (`premiere/host/pr.jsx`) | the selection and the clip's own numbers without the link | nothing |
| Premiere's own shortcut, pressed by the helper | what Adobe gives plugins no way to do: Add Edit, Speed, Nest, Unlink, Group, Match Frame, Render, Export... | the person's own shortcut, if they changed Adobe's default: Quick Home › Premiere's shortcuts |

- **A pressed shortcut is not proof.** The answer says "Ctrl K pressed in Premiere Pro", never "Done", and promises no Ctrl+Z.
- The key goes out only when Premiere is in front and the person's own Ctrl, Shift, Alt, Enter and mouse are up. Undo, Alt+F4 and the like are refused.
- Nest has no default shortcut in Premiere: until the person gives it one, the slice is Link / Unlink.
- The link is a WebSocket on 127.0.0.1:47653: web pages are refused, a token is asked for, and only the listed ops run. Nothing leaves the computer.
- UXP's network permission is "all" because Adobe documents no form of it for a local port that we could check. The link's code connects to that one address only.
- A clip with keyframes on the number is left alone, and said.
- Objects read before a change are fetched again before the read-back: the old ones may keep the old value.

## Files
`premiere/overlay` (pages, commands, link, keys, run) · `premiere/uxp` (the link) · `premiere/host/pr.jsx` · `tools/build-premiere.js` · `tests/mock/ppro-mock.js`.
The helper is the shared `core/platform/hotkeyWin.js`; its key pressing exists only when `hostWin.KEYS` is true, which After Effects' is not.

## Check
`tests/premiere.test.js` (the staged plugin, real sockets, a strict stand-in of Premiere's API); `node tools/audit-premiere.js [folder]` (pictures in Chromium);
`tools/test-installer.sh <older> <newer> premiere` (the installer, in Wine). Build: `node tools/build-premiere.js --out dist/premiere`.

**Not in a real Premiere Pro yet**: all of it. To look at first: the wheel over the timeline, the link's connection, Adobe's installer taking the link, a pressed shortcut arriving, effect names in a Premiere that is not
English, and the volume scale (after a wrong guess it changes nothing and says so).
