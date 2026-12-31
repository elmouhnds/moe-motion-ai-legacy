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

## Who gets a release (v1.23.1)
All six products are built from one source, so releases are made in **one place** and name their plugins.

| What changed | Who gets it |
|---|---|
| A tool of one plugin | that plugin · MOE Quick (its search runs every tool) · MOE Motion |
| A page only one plugin shows | that plugin · MOE Motion |
| Shared: the shell, styles, updates, the installer | all six |

- **MOE Quick is a free product of its own** (the owner, 2026-12-27): `--for quick` releases Quick alone and the full panel stays where it is.
  Any paid plugin still takes the full panel along.
- `--suggest` works this out from the files changed since each product's last approved release (`tools/release-scope.js`
  reads `app/ui/scope.js`) and gives its reasons. The owner decides.
- One version line: 1.24 for Animate leaves Look at 1.23; Look's next release is 1.25. A version always means one source.
- The rest of the server is carried over from the branch `update-live` = the last release the owner APPROVED. A release that
  was prepared but not approved never leaks into the next one.
- Plugins of different versions share one data folder (`%APPDATA%\MOE Panels`): a new setting must have a default and an
  old one must keep its meaning.
- Side sessions are for building something long, each on its own branch. Releases come only from the main one: every
  deployment replaces the whole server, so two sessions releasing would undo each other.

## Make a release
1. Raise the version, write `release-notes/<version>.txt` (or `<version>.<plugin>.txt` for one plugin's own words) and the
   CHANGELOG; commit.
2. `npm run release:update -- --suggest`, agree on the plugins with the owner, then `-- --for animate,look`.
3. `npm run release:update -- --push` → one commit on `update-files` and `dist/update/vercel.json`.
4. Deploy that one file to `moe-updates` as a **preview**. The build takes everything from that commit and checks each
   SHA-256.
5. The owner looks at it and approves THAT version. Vercel's API does not promote a preview: create a deployment with
   `deploymentId` = the preview and `target: production` (it rebuilds the same commit, SHA-256 checked again). In Vercel's
   own page the button is *Promote to Production*. Read the feeds back from updates.moemotion.com, then
   `npm run release:update -- --approved <commit>`.
6. Stop a release: Instant Rollback in Vercel, and `--approved` with the commit it went back to. Copies that already
   updated get the fix as a higher version.

## Trial versions (v1.24.2)
For the owner's own computer, so a trial needs no manual install:
```
commit → npm run trial -- --for full,animate --push → branch "trial" → the owner's panel finds it (at start, then every
15 min) → downloaded and verified → replaced when nobody is at the panel (before 1.24.9: when After Effects closes)
```
- Only a copy built by `tools/trial.js` carries `trial.json`. It sets `updates.trial` once; *Settings › Updates › Trial
  versions* turns it off, and it then stays off. A release build that has the mark is refused (`stage-update.js`).
- Nothing is pressed because the owner asked for that on their own computer. Everyone else still presses *Update*.
- It reads both addresses and takes the newer, so an approved release reaches this computer too.
- Same checks as any update: product, version, size, SHA-256, HTTPS. Whoever can push to the repository can reach this computer.
- A trial is not a release: `updates.moemotion.com` and `update-live` do not move, and no approval is needed.
  The repository becomes private only through the steps below.
- Raise the version for every trial; the installed copy only goes up.
- A trial names its plugins, and the others keep the trial they have (`tools/trial.js carried`), so MOE Quick's own chat never touches MOE Motion or MOE Animate.

### MOE Quick for Premiere Pro (v1.33)
- Named alone: `npm run trial -- --for quickpr --push`. Its files are `MOE-Quick-Premiere-latest.json` and its installer. It is in `tools/trial.js ALL`, not in `release-scope.js`: customers get it only when the owner says so.
- Its settings are its own folder, so the first trial copy is installed by hand once; a copy of 1.30 to 1.32 was not a trial and never joins by itself.
- It looks when MOE Quick Home opens, then every 15 minutes, and is replaced while Premiere stays open. MOE Quick Link is installed again only when `LINK.version` moved (`link/version.txt` of the installed copy is compared), or
  when a person runs the installer: replacing a UXP panel under an open Premiere was not tried.
- A trial made from a branch without this `trial.js` would drop Premiere's files; the next `--for quickpr` puts them back.
- `server/trial` hands them on after its next deploy. Until then Premiere's copy reads the branch itself, which works while the repository is public. **Before the repository is made private**: deploy, and one Premiere trial with the address.

## Making the repository private (before the licence is on)
```
npm run trial -- --push → branch "trial" (as today) → server/trial reads it with a read-only token → https://<server>/t/<key>/ → the owner's panel
```
- `server/trial/api/trial.js` hands on the trial feeds and installers only; a wrong key and a wrong file get the same empty 404, and a token that ran out gets 502.
- The address is in the trial copy (`trial.json`), never in the code: a released copy would show it to everyone. While the repository is public it is given as
  `MOE_TRIAL_FROM`; afterwards it is the file `server/trial/address`, which Quick's chat needs too.
- A panel asks both places while `updater.js TRIAL` exists, so one that is wrong stops nothing.

In this order:
1. The owner makes a GitHub token: fine-grained, this one repository, *Contents: read-only*, with an end date written down. It goes only into Vercel, never into a chat.
2. A Vercel project for `server/trial` with `SOURCE_TOKEN` and `TRIAL_KEY`; `SOURCE_TOKEN` on `moe-updates` for preview and production.
3. Read all the trial feeds and installers through the new address, SHA-256 compared.
4. One trial of every product on the owner's computer with `MOE_TRIAL_FROM`; its panel must arrive at it.
5. The owner makes the repository private. Then: one more trial (it can only come from the new address), and one release preview built with the token.
6. Then commit `server/trial/address` and take `TRIAL` out of `updater.js`. The key was in a public trial for a while: change it here.

Where it stands (2026-12-27): steps 1 to 3 are done, step 4 is on its way.
- The Vercel project `moe-trial` (`prj_jzFYgV4QJknODDsy879ccyfNFdv6`) answers at https://trial.moemotion.com (the owner: everything of MOE is on their own site's address).
  `SOURCE_TOKEN` is saved there and on `moe-updates` as a sensitive value nobody can read back. The key is not written here.
- MOE Motion 1.27.2, Animate 1.27.2 and Quick 1.28.0 came through it whole (size and SHA-256); a wrong key and a file that is not a trial got 404.
- 1.28.1 (full panel and Animate) carries the address. The settings are shared, so an installed MOE Quick reads it too.
- A release preview was built on `moe-updates` with the token set (`dpl_5hUKPKGgyT6ZW5aGz3tYgHaBBSSZ`, the files customers already have; never promote it). Two builds before it stopped on a
  single 503 from GitHub, so the build now asks again (`server/updates/build.js bring`). A public repository cannot show that the token opens a private one: that is step 5's first check.
- **Before step 5, change the token**: the first one passed through a chat. Regenerate it on GitHub, save it over `SOURCE_TOKEN` in both projects, deploy `moe-trial` again.

## Live update (v1.24.9, the owner's choice)
```
Update (or a trial, when nobody is at the panel) → downloaded and verified → a solid cover → installer /LIVE
   → install.json says the new version → the page loads again, on the same page
   → anything else: the old copy is whole, and the installer waits for After Effects to close
```
- **Who**: copies from 1.24.9 on (`LIVE_FROM`); an older open panel would keep old code, so it still waits for the close.
- **Installer** `/LIVE`: unpacks beside, saves the installed copy, writes file by file (`CopyFileW`, every answer read: NSIS `CopyFiles`
  left one file behind and reported nothing in Wine), retries for 2.4 s, removes files the new version does not have. Exit 3 = old copy back.
- **Every open panel** reads its own `install.json` every 3 s (a file, never After Effects) and loads again once per version.
- **Quiet** (no press): no tool or job running, no window open, no field in edit, Test Bridge off, 8 s without input; 30 min at most, then `/WAITAE`.
- **After it** the panel calls After Effects only with the focus: the user may be in a text edit (docs/features/FOCUS_GATE.md).
- If the page still shows the old version after loading again, it says to close and open After Effects, and does not try again.
- v1.24.10: each panel downloads into its own folder (`<temp>/MOE Motion AI/<process id>`); a trial that fails says why.
- Copies 1.24.3 to 1.24.7 with an update waiting do not look again until After Effects closes: they need two closes to reach a newer trial.
- v1.24.11: the Tool Check's copied result carries `liveUpdate` (`live.proof()`): read it before saying a live update worked.
- Needs a restart anyway: a new panel in the Window menu, new fonts.
- Test: `tools/test-installer.sh <older> <newer>` runs the real installer in Wine.

## Not missed (v1.24.8)
- The installer waits on After Effects' process (`OpenProcess` + `WaitForSingleObject`), not on a look every 3 seconds.
- While one version waits, the panel keeps looking. A newer one starts its own installer; the older one leaves by itself.

## Where it stands
- **MOE Quick 1.49.0 is live** (the owner's word, 2026-12-31, after the preview; from `plugin/quick` d3be6a9, files `018cb44`, preview `dpl_EjXDS5dEcDBJvHzAxXaKK3UyG9Kx`, production
  `dpl_4pXVSL8FAvFUoDfww54mN7g2QK9C`). Checked on stand-ins, not in a real After Effects. Read back from updates.moemotion.com: Quick 1.49.0, MOE Motion and Animate still 1.37.0 with the same files.
  To take it back: Instant Rollback to `dpl_9iDTgD5WSVaYqVRqsJSqypuFGBFw` (1.48.0), then `--approved 70336d928c0332812faa811efd5b451e6933cf3c`. Never promote a preview made before it.
- **MOE Quick 1.48.0 was live before it** (the owner's word, 2026-12-31, after the preview; from `plugin/quick` 1133089, files `70336d9`, preview `dpl_9kKvv7vBtVNCCi3fFgV4ajcsWEBT`, production
  `dpl_9iDTgD5WSVaYqVRqsJSqypuFGBFw`). It fixes the Windows frame and the empty wheel of 1.46.1 when it is opened from the Window menu; checked on stand-ins, not in a real After Effects. Read back from
  updates.moemotion.com: Quick 1.48.0, MOE Motion and Animate still 1.37.0 with the same files. To take it back: Instant Rollback to `dpl_HxL8gsvDTAWzYNndpEpuB8gUnkAa` (1.46.1), then
  `--approved d697cd2f39e9de7f9b95de65836e57d9c9534911`. Never promote a preview made before it.
- **MOE Quick 1.46.1 was its first release for people** (the owner's word, 2026-12-30, after the preview; from `plugin/quick` 509b793, files `d697cd2`, preview `dpl_gNsqNSTs5ERMgSYmFJD35c3cycGP`,
  production `dpl_HxL8gsvDTAWzYNndpEpuB8gUnkAa`). Read back from updates.moemotion.com: Quick 1.46.1, MOE Motion and Animate still 1.37.0 with the same files. Not run in a real After Effects before it.
  To take it back: Instant Rollback to `dpl_8u2iDgbDYZyFkGJF1FTCVrXT4m3D`, then `--approved d89455c1bfdb45f86c02365afeee3be7210b52de` (Quick's feed answers 404 again; a copy already installed stays: fix forward).
  Never promote a preview made before it, Quick's 1.36.1 (`dpl_FukTKMPCWx8zHhrw8zwNuVjJpxAG`) and 1.43.0 (`dpl_7XMWxPduRSzNyc25ZYZeuAJkc3mg`) included.
- **1.37.0 is live for the full MOE Motion and MOE Animate** (the owner's word, 2026-12-29; files `d89455c`, preview `dpl_hqMHKZs1mAJmPGkiLz3u3EzHWG63`,
  production `dpl_8u2iDgbDYZyFkGJF1FTCVrXT4m3D`). Both feeds were read back from updates.moemotion.com. It was published before a report from After Effects.
  To take it back: Instant Rollback to `dpl_6s7h4tvBGGXkqgK8nPyTsRGvfaf3` (1.24.11), then `--approved 434b0f10caf96e90443f4f8e9de26c3c67f1e4d5`. A copy already at 1.37.0 stays there: fix forward.
- **1.27.1 is prepared for MOE Quick alone, not published** (2026-12-27): its first release for people. Files `0f254e8`, preview
  `dpl_6dXyCHytwqpRPS4vvPXvAZGUYLFS` (`target: null`); the full panel and Animate stay at 1.24.11 in it. Never promote the preview before it
  (`dpl_GmQY5Q9CFXmeWmtTKQCrD6qZdAv4`): it takes the full panel along. The owner sends the same Quick installer by hand; it is a release copy, so it
  takes any later version once Quick is on the server. Wine: installing and removing Quick beside the full panel 1.24.11 changes nothing of the bundle.
- 2026-12-24: 1.24.11 was published for the full MOE Motion and MOE Animate (approved by the owner 2026-12-24; files `434b0f1`, preview `dpl_AQtdUA96rPLrs3NLaDSyHyjqXLk8`,
  production `dpl_6s7h4tvBGGXkqgK8nPyTsRGvfaf3`). Both feeds were read back from updates.moemotion.com. Copies of the full panel at 1.23.1 cannot draw the offer:
  they install 1.24.11 by hand once.
- 2026-12-22: **1.23.1 is published** for MOE Animate + MOE Motion, on the owner's word (commit `e570e9e7`, production
  deployment `dpl_Ebq3pxtXA2gySP4gPKHDUzujxevv`). Both feeds were read back from updates.moemotion.com; MOE Look's feed
  answers 404, as meant. The owner reports it arrived in
  MOE Animate and updated (Windows, After Effects) — the first full round of the system.
- Vercel makes the FIRST deployment of a new project production by itself, whatever the call asks. It was replaced by the
  empty page before the domain was connected. Check `target` in the answer of every deployment: a release must say `null`.

## Good to know
- **The full panel 1.23.1 cannot take an update by itself**: when its feed offers a newer version its page stops drawing and
  the offer never shows (reproduced on the released source, mock + jsdom, 2026-12-23; fixed in 1.24.2). Before 1.24 is released
  for the full panel, decide with the owner: those copies need one manual install, or a MOE Animate beside them updates both.
- Copies older than 1.23.0 do not know the server: 1.23.0 is the last one installed by hand.
- The address is built into every copy. Keep the domain and its renewal; the host behind it may change.
- The installers are not code-signed, and their links are not protected: anyone who has a link can download one.
- What customers download is on the update server itself: making the source repository private does not touch it.

## Every version on GitHub (2026-12-27)
docs/VERSIONS.md names the commit of each version, and `npm run versions -- --build <version> --for <plugin>` builds its installer again beside the present work. Tried on 0.99.5 (full),
1.2.0 and 1.26.0 (Quick), 1.14.0 (MoGraph) and 1.24.11 (Animate): each made its installer. They were not installed on Windows again.
