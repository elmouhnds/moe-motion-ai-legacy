# Key timing tools (v1.20)

The owner asked for more key buttons after Clone Keys came back (v1.19.2), and chose all four of the ones proposed:

| Tool | Id | What it does |
|---|---|---|
| **Keys to Playhead** | `motion.keysToPlayhead` | The selected keys move together so the first one sits on the playhead. |
| **Space Keys Evenly** | `motion.spaceKeys` | The first and last selected key stay; the keys between land at equal steps. |
| **Offset Keys** | `motion.offsetKeys` | The selected keys move N frames later (negative = earlier). The button: 1 frame; Shift 10 frames; Alt 1 frame earlier. |
| **Random Timing** | `motion.randomTiming` | Each selected layer starts a random number of frames later, up to the Range. Same seed, same result. |

No keys selected = all the keys of the selected properties (Keys to Playhead, Offset). Space Evenly needs three keys
or more on a property.

## How they write

- The maths is `features/motion/keyPlan.js`, pure and tested: `toPlayhead`, `spaceEvenly`, `offset`,
  `randomOffsets`. The tools and the tests use the same functions.
- The three key tools **read first** (`keys.snapshot`, which changes nothing), plan every property, then write ALL of
  them in **one** `keys.rebuild` call: one Ctrl+Z, named after the tool (`MOE: Keys to Playhead` …). They then read the
  keys back and compare the times with the plan.
- A snapshot keeps each key's value, ease, interpolation and spatial tangents; only the times change. Every new time is
  on the comp's frame grid (`core/framegrid`).
- **Refused before writing, never merged silently:**
  - a key would land on a key that is not moving;
  - two moving keys would share a frame;
  - a key would go before the comp starts;
  - Space Evenly: an unselected key sits between the selected ones (select a run), or the keys are already even.
  A property that is refused is named in the result; the others are written.
- **Random Timing** moves layer start times (`layers.setStartTimes`), like Stagger, so the keys travel with each layer.
  - Each layer's offset is a hash of the seed and the layer's id (`keyPlan.hash01`), never a seeded generator's first
    value. So the selection order does not change the result.
  - The smallest offset is made 0: the earliest layer stays.
  - Moves are by whole frames, relative to where each layer starts; a layer between frames keeps its own phase.

## Where they are

- Control's key row (Motion page with keys selected), 12 buttons in three columns, timing first: Stagger · Random
  timing · Offset · To playhead · Space evenly · Reverse · Mirror · Clone keys · Retime · Same property · Copy motion ·
  Paste motion. Each tooltip says what it does.
- Timing › Keyframes & Loops: a **Time** row (Offset · To playhead · Even · Random) above Keys / Motion / Loop.
- Quick Bar actions `k_toPlayhead`, `k_spaceKeys`, `k_offsetKeys` (with Shift / Alt), `k_randomTime`; Ctrl+K finds
  them in English and Arabic.
- They belong to MOE Animate (`scope.js`).

## Verified

- Mock: `tests/keytiming.test.js` (6). The plan: snapping, spacing, refusals, the input never changed, the same
  scatter for one seed in any order. On the mock: one undo step named after the tool, values travel with their keys, a
  refused offset writes nothing, Restore exact, the same seed twice gives the same start times.
- **Not yet in After Effects.** `keys.rebuild` is the same op Retime and Restore already use, now with its own undo
  name.
