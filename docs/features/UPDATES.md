# Updates that reach everyone (v1.23)

The owner: *"I want every release I approve to be sent to everyone who installed the plugin; they press Approve and it
updates completely, with no manual install."*

## How it works
```
new version ready → PREVIEW on the server (only the owner sees it) → the owner approves → everyone's panel offers it
   → one press on Update → downloaded and checked → After Effects closes → installed → next start = the new version
```
- **Server**: `https://updates.moemotion.com/`, the Vercel project `moe-updates` in the owner's team. Static files: one
  feed and one installer per MOE product, and a small page. Vercel keeps every earlier deployment, so *Instant Rollback*
  stops a bad release at once.
- **Approval** = promoting that preview to production. Nothing else changes what people get.
- **Panel** (`core/updater.js`, `shell.js`): looks 4 s after it opens and every 4 hours, over HTTPS only. It never calls
  After Effects and never takes the keyboard. It checks itself and the MOE products installed beside it.
- **The offer** opens once by itself, never over another window or a running tool. *Later* = a day. x keeps a dot on Settings.
- **One press** downloads all, compares size and SHA-256, and only then starts the installers, each waiting for After
  Effects to close. One bad file starts nothing.
- **Installer** (`/WAITAE`): a second copy of the same update leaves; an older version never goes over a newer one; 24 hours
  without a close installs nothing, and the panel offers it again.

## Make a release
1. Raise the version, write `release-notes/<version>.txt` (what customers read) and the CHANGELOG.
2. `npm run release:update` → `dist/update/`. Nothing is published.
3. Push `dist/update/files` as one commit to the branch `update-files`, then
   `node tools/stage-update.js --source https://raw.githubusercontent.com/<repo>/<commit>/`.
4. Deploy `dist/update/server` to `moe-updates` as a **preview**. The build copies the installers and checks each SHA-256.
5. The owner looks at it and approves; promote that deployment.
6. Stop a release: Instant Rollback in Vercel. Copies that already updated get the fix as a higher version.

## Good to know
- Copies older than 1.23.0 do not know the server: 1.23.0 is the last one installed by hand.
- The address is built into every copy. Keep the domain and its renewal; the host behind it may change.
- The installers are not code-signed, and their links are not protected: anyone who has a link can download one.
- If the source repository becomes private, give the Vercel project a read-only `SOURCE_TOKEN`; the panels are not affected.
