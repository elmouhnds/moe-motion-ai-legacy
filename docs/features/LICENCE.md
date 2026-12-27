# The licence (built, switched off)

The owner approved the screen and the numbers on 2026-12-22: a free trial of 14 days, one key on 2 computers, 30 days with
no internet. **It is off** (`core/licence.js LIVE = false`): the store is chosen (Polar, 2026-12-24) but has no account yet, so nothing is asked, stored, sent or
refused, and no one sees a window.

## How it works
```
key from the store's email → panel → licence.moemotion.com → the store: is it good, how many computers?
                              panel ← a signed pass (this product, this computer, 30 days) ←
```
- **The panel never talks to the store.** It knows MOE's own address and a public key. Another store later changes only the server.
- **The pass** is signed with Ed25519 and checked in the panel with no internet. Edited, copied to another computer or
  made for another product, it is worth nothing. The panel renews it quietly when it is 3 days old. With no internet
  nothing changes until day 30; then one check. Only a clear "no" from the server (a refund) ends a licence.
- **The computer** is sent as a one-way code made from Windows' MachineGuid. Names, projects and emails are not sent.
- **The gate** is one place, `executor.run`. With no licence a tool opens the window instead of running. Restore, Trash,
  removing one rig and Relink always work, and the work in the projects is untouched.
- Each plugin has its own trial and its own pass (`updater.product`).

## Where
`core/licence.js` (rules, states, pass) · `app/ui/licenceSheet.js` (window + the row in Settings) ·
`core/platform/node.js` (`machineId`, `verifyEd25519`) · `server/licence/handler.js` (the server's logic), `polar.js` (the store), `api/licence.js` (the address): **not deployed** ·
`tools/stage-licence.js` (puts the server's files together; deploys nothing) · `tests/licence-polar.test.js` ·
`tests/licence.test.js` (the real panel code against the real handler, with a store made for the test).

## Polar, the store
The owner chose it (2026-12-24): it pays to a bank in Saudi Arabia, counts computers per key and gives a place back. How it behaves
was read in its own open source (`polarsource/polar`, `server/polar/license_key`), because its site cannot be reached from here.
- **The same computer twice is two places in Polar.** The adapter looks for the computer's own place first.
- **A refund does not end the key by itself.** For a one-time purchase, choose to revoke the benefits in the refund.
- **A wrong organisation id answers "not found" for every key.** Before a renewal ends a licence for a key that is not found, Polar must
  show that the organisation has keys. A bad token, a limit, a fault or a timeout never ends one: the panel keeps its pass.
- A key reads `MOE-` and 36 characters, in capitals; the panel already takes it.

**In the Polar account**, for each product sold: a one-time product with a *License Keys* benefit: prefix `MOE`, no expiry, *Limit
activations* 2. The server's settings: `POLAR_TOKEN` (only license_keys:read and license_keys:write), `POLAR_ORG`, `POLAR_ENV`
(`sandbox` first), `POLAR_PRODUCTS` (which plugins each benefit opens), `LICENCE_PRIVATE_KEY`.

## What it does not do
- It is JavaScript on the person's own computer: someone who edits the files can pass it, and deleting MOE's data folder
  starts a new trial. It keeps honest people honest.
- While the repository is public, anyone can read the source and download the trial installers. It must be private before this is on.

## To switch it on
0. A paid tool run from the free MOE Quick must follow its own plugin's licence (docs/features/QUICK_REACH.md, Later).
1. [x] The store: Polar. [ ] The owner's account there: identity, the bank in Saudi Arabia, the products and prices.
2. [x] The adapter, tested against a stand-in for Polar. [ ] The same against Polar's sandbox.
3. A key pair: the private key goes only into the server's environment, the public one into `PUBLIC_KEY`.
4. The server at licence.moemotion.com (preview first), the repository private (docs/features/UPDATES.md, "Making the repository private"), `BUY_URL`, then `LIVE = true`.
5. A trial version for the owner: trial, key, second computer, Remove, 30 days, on Windows in After Effects.
   Decide first what people who already have MOE get: today they would start at the 14-day trial.
