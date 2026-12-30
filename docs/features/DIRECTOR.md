# The Director (v1.47)

The owner asked for AI tools that are truly smart, and for a clear line between what needs Claude and what does not. The Director is the first of
five. Prepared as a live preview (artifact *MOE AI: the Director*); the owner approved it whole on 2026-12-30 ("build the Director").

## What the person sees
Assistant > *Ask the Director* (or Ctrl+K: "director", or his name in Arabic). His window covers the panel; its words are plain Modern Standard Arabic.

| Step | What happens | Costs |
|---|---|---|
| Open | One read of the open comp: a sketch of where things stand, and what a ruler and a clock can say | free |
| Ask | Eight pictures of the comp, then Claude: three problems at most, each with its place, reason and complete fix | the person's key |
| Try | The fixes on a temporary copy, pictured again; Claude looks at his own result and may correct it once | the person's key |
| Decide | Before / after, a switch for each fix, one more change in words, play (After Effects renders a short light clip) | only the words cost |
| Apply | The chosen fixes on the comp, one Ctrl+Z; *Undo* in the window is Restore | free |

*Pictures or video*: up to eight pictures, or eight moments of a video. No layers, so advice only. About 0.20$ for a review is an estimate; the window shows the real cost after.

## What he may change
Place, size, order, colour, the words and their lines, hiding a decoration, when and how a layer comes in, and a soft shade right above the background (`MOE Director Shade`). Each element says
what it `can` take: a locked layer, a 3D layer, a layer moved by an expression, a keyed text or a paragraph box is left out by name with the reason. What hangs on a layer (children, its own matte) moves with it. A layer with keys after its entrance
keeps them where they are. At most 40 elements are read. A comp that is one pre-comp asks to open the inside.

## How it works
- `director.frames`: a temporary comp that shows the comp at up to 12 moments, one frame each; `director.render` sends only that comp to the Render Queue (the first template of JPEG, PNG or TIFF pictures that After Effects has; the panel's browser does not read TIFF, so `tiff.js` does; the person's queued items are paused and put back). The files go to `<user data>/MOE Motion AI/director`,
  each set replacing the one before. `CompItem.saveFrameToPng` is not in the Scripting Guide, so it is not used.
- Text whose words or lines change is measured by After Effects on a copy first, so places are worked out from real widths.
- `plan.queue` writes the copy and the comp: what was seen is what is done. `director.apply` measures the result in the same step and compares it (4 px + 1 %).
- `sig` (layers, times, values, keys) is compared before writing: a comp that changed since he looked is not touched. Moving the playhead is not a change.
- Looking leaves temporary entries of its own in Edit > Undo (measuring, the copy). They come before Apply; after Apply nothing calls After Effects, so the first Ctrl+Z takes his edits back.

## What is sent to Claude
On a press only: the pictures (JPEG, 1280 px at most), layer names, texts, places, times and colours of this comp, the goal chosen, and what was said in this window. No file paths. Nothing is kept after After Effects closes.

## Tests
`tests/director.test.js`, two rows of the Tool Check, `tools/audit-overlay.js`. What is proven where: TEST_REPORT.md.
