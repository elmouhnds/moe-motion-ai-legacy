# MOE Quick for Premiere Pro (v1.30)

The owner asked (2026-12-27 and 28) for the same wheel in Adobe Premiere Pro, as a real plugin. It is its own product: own bundle (`tv.madtomato.moe.quickpr`), own data folder,
own installer and own update feed (`MOE-Quick-Premiere-latest.json`). It needs no other MOE plugin, and does not touch MOE Quick for After Effects.
Each lets its shortcut go while the other's program is in front. That needs 1.30.0 or newer of both; an older one for After Effects keeps the shortcut while After Effects is open.

## The same as in After Effects
The wheel that follows the selection (one clip, several, audio, nothing), the five looks, a moving picture for everything, the search in English and Arabic, a name with its number
(`blur 40`, `opacity 50`, `volume -6`), a slice pulled for its number, My pie, the settings card, themes, colours and See-through, the shortcut that opens it at the mouse, the
answer after a run, *Send a problem* and the updates. These are MOE Quick's own files, not copies: `tools/build-premiere.js` takes them from `extension/` and `premiere/overlay` replaces the few that
say what the program is.

## How it speaks to Premiere, in this order
| Way | For | Needs |
|---|---|---|
| **MOE Quick Link** (`premiere/uxp`), Adobe's UXP API | effects, transitions, numbers, enable, delete, ripple delete, marker, the selection as it changes. Read back; one Ctrl+Z (an effect with a number: two, and said) | Premiere 25.6 or newer; started by Premiere itself (v1.34) |
| ExtendScript (`premiere/host/pr.jsx`) | the selection and the clip's own numbers without the link | nothing |
| Premiere's own shortcut, pressed by the helper | what Adobe gives plugins no way to do: Add Edit, Speed, Nest, Unlink, Group, Match Frame, Render, Export... | the person's own shortcut, if they changed Adobe's default: the wheel's settings › About › Premiere's shortcuts |

- **A pressed shortcut is not proof.** The answer says "Ctrl K pressed in Premiere Pro", never "Done", and promises no Ctrl+Z.
- The key goes out only when Premiere is in front and the person's own Ctrl, Shift, Alt, Enter and mouse are up. Undo, Alt+F4 and the like are refused.
- Nest has no default shortcut in Premiere: until the person gives it one, the slice is Link / Unlink.
- The link is a WebSocket on 127.0.0.1:47653: web pages are refused, a token is asked for, and only the listed ops run. Nothing leaves the computer.
- UXP's network permission is "all" because Adobe documents no form of it for a local port that we could check. The link's code connects to that one address only.
- A clip with keyframes on the number is left alone, and said.
- Objects read before a change are fetched again before the read-back: the old ones may keep the old value.

## A shortcut that arrives every time (v1.39, after the owner's first trial)
- A shortcut like Ctrl K belongs to the panel that has the keyboard. The helper remembers that panel when the wheel is called (`Seen`) and gives it the keyboard back before the key, and after a cancel (`Seat`).
  If only the program's frame has it, the panel of the time before is used. If the wheel was opened before the helper started, no panel is known until the timeline is clicked once. Another panel that has the keyboard is never robbed of it. MOE Quick for After Effects presses no key, so its helper is unchanged.
- **Cut Here and Cut All Tracks are checked** (`run.js cut`): `Track.clips.numItems` on every track, asked behind the open wheel and again after the key, for half a second at most. More clips: it says it cut. The same
  number: `getPlayerPosition` says whether the playhead is inside a clip (and inside the selected one); if it is, the key is pressed once more, because a second cut in the same place does nothing. Then it says so.
- Adobe gives plugins no cut: no such method in `SequenceEditor` (UXP reference) or in the ExtendScript guide, both read 2026-12-29.
- A command that uses the link still waits until the wheel is hidden: the window is on Premiere's own thread.

## The length of a transition (v1.44, the owner approved the pull on 2026-12-30)
- Cross Dissolve has the three dots: pulled outward it is a length in frames (2 to 250, from 25). Every `tr:` slice of My pie too, and `dissolve 12` in the search. A click keeps Premiere's default length.
- `AddTransitionOptions.setDuration(TickTime)` (UXP reference, 25.6, read 2026-12-30), with the ticks of a frame from `Sequence.getTimebase()`. One Ctrl+Z.
- Read back from the transition on the track: another length is said (`made`), never hidden. Not documented there: how it lies on the cut (`transitionAlignment`, `forceSingleSided`), so neither is set.
- Without the link it is refused: Premiere's shortcut has one length only. Audio Crossfade is not pulled: the link has no audio transition.
- The same preview had two more ideas, and the owner said no to both: working on the clip under the playhead when nothing is selected, and an answer that shows a picture of what happened. Do not propose them again.

## Nothing to open but the wheel (v1.34, the owner, 2026-12-29)
- `background.html` is an invisible CEP extension (Type Custom, AutoVisible false, StartOn): it holds the shortcut, listens for the link and installs the updates. It draws nothing and runs no script in Premiere.
- **Adobe's sources do not agree that it starts by itself.** Its sample says Premiere sends `com.adobe.csxs.events.ApplicationActivate` at the start; an old forum answer says only when Premiere is activated again; the cookbook's table does not list
  Premiere on Windows for `applicationActivate`. Four events are listed. If none comes, opening the wheel once from Window › Extensions starts it for that session (`main.js alone`).
- Shortcut: Alt+Q (`hostWin.COMBOS`), held only while Premiere is in front (`ONLY`). Adobe's default list has Ctrl+Shift+Space (Play In to Out) and Ctrl+Alt+Q (Trim Previous Edit to Playhead); Alt+Q was not found in it.
- MOE Quick Link: `loadEvent: startup` (seen by a developer in 25.4 Beta) and `hostUIContext.hideFromMenu` (Adobe's getting-started page). An answer on Adobe's developer forum in June 2026 says invisible UXP comes later. Where it does not load, effects and
  the transitions without a shortcut are not available, and the wheel says so; everything else goes by ExtendScript and Premiere's shortcuts.
- `MOE_pr("follow")`: `app.bind('onActiveSequenceSelectionChanged')` and a CSXSEvent, so the waiting wheel has the right eight.
- The page is hidden, so its claim is renewed with Node's timers (`main.js unseen`).

## Opened from the Window menu (v1.33, the owner's first pictures of it in Premiere)
MOE Quick Home was closed, so nobody held the Windows helper: *Cut Here* could not press Ctrl+K, the shortcut was dead, and only the wheel was cut out of a window that kept its frame. Then the page, kept alive after
the window closed, was opened again with nothing drawn.
- `hostWin.ALONE`: when no panel answers in half a second, the wheel's page takes the claim and starts the helper itself (`main.js alone`), told directly (`windowOf.holdBy`). `adopt` takes the frame off where the window stands.
- From then on it waits like any other wheel, so the shortcut works until Premiere is closed.
- A page opened again draws the wheel (`reopened`). Check: `node tools/win-check/run.js 1 --alone`.

## How fast (v1.31, the owner: "the fastest way possible when the shortcut is pressed")
The wheel's window is not closed. The next wheel is drawn as soon as one is done, and waits at 0 % (`hostWin.STAY`, `hotkeyWin.js STAY_CS`, `main.js park`), so a press opens, loads and draws nothing.
- When Quick Home starts, the helper watches for the window first (`warm` -> `WARMING`) and only then is it opened: it is never seen.
- Waiting, it lets clicks through (WS_EX_TRANSPARENT), has given the keyboard back, and is drawn again when the selection or the settings change.
- A press: the helper moves and shows it (`Lift`), then tells the page. Not ready yet, closed by hand, or a helper that is gone: the way of 1.30, by itself.
- After Effects has it too since v1.32; the whole of it, and the helper that did not start in 1.30 and 1.31: docs/features/QUICK_FAST.md.

## The Pro wheel (v1.40)
docs/features/QUICK_PRO.md.

## A right click changes a tool (v1.56)
The owner asked for it, with smoother ways in, and approved the preview (prototypes/quick-settings-premiere, right-click.html).
- `pie.js change`: a right click on a slice (or a click on an empty one) opens the settings on that slice's tools. `quickCases.js home` is the way back: a pick is saved after the card has left, so the settings' own wheel is never drawn between the two.
- On the Pro side `proPick.js` takes the slice (`one`): one pick fills it; a command that is on another slice changes places with it.
- Only where the program has pages of its own (`host.js settings`): After Effects' MOE Quick is unchanged.
- The ways in are in `pr.css`: the wheel from its middle (`ps-open`, 240 ms, 12 ms from slice to slice), the card's head from above and its page from below (`ps-down`, `ps-up`, 220 ms). From page to page `quickSettings.js arrive` slides the page 18 px from its tab's side; a slice's tools come from the right, as what is further in. What leaves still goes first (QUICK_SMOOTH.md).

## The settings (v1.55)
The owner asked for a better experience in the settings and approved four pages on a live preview (prototypes/quick-settings-premiere). Every page shows the thing itself.
- `premiere/overlay/app/ui/prSettings.js` holds the pages; the card, what is saved and the way in and out stay in `quickSettings.js`, which reads `host.js settings`. After Effects' MOE Quick has none and keeps its own pages.
- **Tools** is the page of `quickCases.js` (1.53). `host.js settings` also draws the states (`pic`): the picture says what is on the timeline, the middle of the wheel says its name.
- **Look**: `tryOn` draws the look under the mouse and saves nothing; a click saves, leaving puts back what was. The timeline behind the wheel is a drawing, never the person's own.
- **Shortcut**: a press is measured against the same number as the wheel's (`pie.tapMs`).
- **More**: *Put my settings back* stands until something else is changed or the card is left.

## The eight of each state, a click elsewhere, a smooth edge (v1.52)
The owner approved the three from a live preview (prototypes/quick-edge-premiere). They are After Effects' (docs/features/QUICK_CASES.md, QUICK_EDGE.md), on the same files; Premiere's part:
- `hostWin.LOOSE` and `SOFT`; `host.cases` is `prCases.js`: seven states (nothing, one clip, several, picture only, music, a cut, a keyframe) and what is offered for each. A list holds only what its state can run (tested).
- Kept in `ui.pie.byKind`. The endings and sound without the link follow the Music eight once it is the person's own.
- While the wheel is up the letters are the helper's. Premiere has commands whose shortcut is one plain letter (F, G, X), so `Send` waits until every letter is given back (`taken`), and `Taking` says so only after the last one. Check: `node tools/win-check/run.js 1 --hand`, also with `--popup` and `--deaf`.

## Files
`premiere/overlay` (pages, commands, link, keys, run) · `premiere/uxp` (the link) · `premiere/host/pr.jsx` · `tools/build-premiere.js` · `tests/mock/ppro-mock.js`.
The helper is the shared `core/platform/hotkeyWin.js`; its key pressing exists only when `hostWin.KEYS` is true, which After Effects' is not.

## Check
`tests/premiere.test.js` (the staged plugin, real sockets, a strict stand-in of Premiere's API); `node tools/audit-premiere.js [folder]` (pictures in Chromium);
`tools/test-installer.sh <older> <newer> premiere` (the installer, in Wine). `node tools/win-check/run.js` (from the press to the picture, on real windows in Wine). Build: `node tools/build-premiere.js --out dist/premiere`.

**Not in a real Premiere Pro yet**: all of it. To look at first: the wheel over the timeline, the link's connection, Adobe's installer taking the link, a pressed shortcut arriving, effect names in a Premiere that is not
English, and the volume scale (after a wrong guess it changes nothing and says so).
