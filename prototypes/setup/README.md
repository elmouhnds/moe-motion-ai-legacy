# Prototype: one-window Setup + locked build (nothing here ships)
Waiting for the owner's decisions on the proposal page. Paths inside point at the session's scratch folder.
- `win.js` / `win.css`: the window, drawn once; `frames.js` renders it to pictures; `box.nsi` is the real Setup that shows them (NSIS, frameless).
- `lock.js`: staged extension -> one bundled + obfuscated panel file and one host file. `jsxbin.js`: the host file through Adobe's own ExtendScript compiler (npm `jsxbin` 2.3.0, Windows node 16 in Wine). Signing: ZXPSignCmd 4.1.1 (npm `zxp-provider`) in Wine.
- `run.js`: the plain and the locked panel side by side on the mock.
## Measured on Animate 1.28.1 (2026-12-28, Wine + mock, NOT After Effects or Windows)
- 238 panel files -> 1 (+ Adobe's CSInterface); 23 host files -> 1 compiled (+ the MOE Quick script).
- 126 of 126 tools gave the same answer with default settings (36 ran, the rest refused the same way).
- Adobe's verifier: clean copy passes; one changed line, one added file or one removed file fails. The copy the Setup installed passes.
- Setup 3.7 MB with the window's 38 pictures.
## Before it ships
- `install.json` and `trial.json` are written INTO the extension folder and would break the signature: move them to the data folder (updater, /LIVE, node.js `extensionInfo`).
- PlayerDebugMode=1 makes CEP skip the signature check, and every copy so far has set it: a check of our own inside the panel as well.
- The signing key never enters the repository. The compiled host has not run in After Effects: a trial version first.
- The welcome text "What's new" in moe-motion-ai.nsi is still from 0.99.1.
