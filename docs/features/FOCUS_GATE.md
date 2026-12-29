# Focus gate (v1.14.1)

## The report

The owner (2026-12-13), with the MOE plugins open: After Effects freezes while editing **any** text and shows
*"having to focus on ourselves (76 :: 59)"*. With the plugins closed this does not happen.

v1.11.1 had only made the background reads "quiet" while the **Type** tool was active. That did not cover:

- a layer name, an effect name, a number field or an expression (the tool stays the Selection tool);
- the quiet read itself, which still runs a script in After Effects to ask which tool is active.

## The cause

A CEP panel that does any of these while After Effects has one of its own text fields in edit:

1. **Runs ExtendScript.** Every panel call is a script on After Effects' main thread. MOE called it without the user:
   - a timer re-read the comp every few seconds;
   - a pointer passing over the panel triggered a read;
   - pages re-read after a render: the grid panel, the Motion Kit's key read, the selection counts;
   - the reconnect retried on its own.
2. **Takes the keyboard focus.** After each render the shell gave the last-focused field its focus back, and an
   Assistant answer focused the text box. A render happens when another panel's context arrives, on a toast and so on,
   so this also happened with After Effects in front.

## The fix — one gate on the one door

- **The door.** `core/host/bridge.js` is the only way to After Effects. The panel sets a gate (`shell.js`). A call goes
  through only when one of these is true:
  - this panel has the keyboard focus;
  - a job the user started is running;
  - the user pressed something in the panel in the last 1.5 s;
  - the user pressed the global shortcut in the last 3 s;
  - the panel is connecting.

  Otherwise the call is refused with code `AWAY` **before any script runs**.
- **Jobs hold the door open.** Each of these calls `host.hold()` until it ends, so it is never cut off when the user
  looks away while it runs: a tool run, a batch (Mix / recipe / Tune), a Restore, Tile Test, Self-Test, preview
  render, and each Test Bridge command and job.
- **Reads only when you are in the panel.**
  - `ctxShare.tick` reads only with the focus.
  - Another panel picks up what the focused panel read from the shared data folder. That is a file, not a host call.
  - There is no background reader any more (the v1.11.1 `ctx-poll` claim is gone).
  - A click in a panel gives it the focus, and the focus reads at once.
- **Focus is only taken by a panel that has it.** `dom.ownsFocus()` / `dom.focusOwn()` are used for the render's focus
  restore, the Assistant and dialogs. Only a key or click the user made in the panel focuses directly. A test lists the
  files allowed to call `.focus()`.
- **Pages that read after a render wait quietly.** On `AWAY`, the grid panel, the Motion Kit and the selection counts
  show no error, don't loop, and read again when the panel gets the focus (the focus also re-renders the page).
- **Animation goes still while After Effects has the focus.** Every frame a CEP panel paints, After Effects composites.
- **MOE Quick's window has no gate once its shortcut was pressed.** Since v1.32 it waits out of sight between presses, and while it waits it may call nothing (docs/features/QUICK_FAST.md).

## Coming back to the panel (v1.19.1)

The owner's report: select more layers in After Effects, come back, and the page still acts on one layer until
another tab is opened. The read on coming back was quiet, so with the Type tool still active it answered `typing`
and kept the old selection; and a read already in flight swallowed the next one.

- The first press, key or window focus after the panel lost the focus (`window` `blur`) reads the selection in full
  (`refreshContext(true)`, like Refresh), once (`shell.js cameBack`). That is a read the user's own input started,
  with the panel focused, so After Effects is not in a text edit.
- A forced read waits for a quiet read in flight and then reads; it is never answered by the quiet one.
- A press with no release (let go over After Effects) ends after 20 s, so it cannot hold renders back.
- `tests/comeback.test.js` runs the real shell on the mock and fails on the 1.19.0 shell.

## What it costs

After you change the selection in After Effects, a panel shows the new selection when you click into it. Before, it
showed it after a few seconds without a click. A tool run always reads the comp fresh, whatever the panel showed.

## Verified

- Node / mock: `tests/focusgate.test.js` and `tests/ctxshare.test.js`. The gate refuses with no script run, a held
  job goes through, and the right places ask the focus.
- **Not yet in After Effects.** The owner's check: with the plugins open, edit a text layer, a layer name and an
  expression, and see whether the error is gone.
