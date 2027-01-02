# Every version of MOE

Written by `npm run versions` - do not edit. 212 versions; each number opens its code on GitHub.

## Going back to one
- **An installer of an old version:** `npm run versions -- --build 1.24.11 --for animate` (or `full`, `mograph`, `design`, `look`, `quick`). It builds from the version's own commit, beside
  the present work, into `dist/versions/`. The separate plugins exist since 1.2.0.
- **Its code:** open the number below (GitHub's *Code* button downloads it), or `git switch -c back-to-1.24.11 <its commit>`.
- **For customers:** an installed copy only goes up, so an old version is sent as a new, higher number built from its code (docs/features/UPDATES.md).

## What the repository holds
| Part | Where |
|---|---|
| The tools (one source for all) | `extension/features/` |
| Which tool belongs to which plugin | `extension/app/ui/scope.js` |
| MOE Animate · MoGraph · Design · Look | `extension/panel-animate.html` · `panel-mograph.html` · `panel-design.html` · `panel-look.html` |
| MOE Quick | `extension/panel-quick.html` (Home) and `quick.html` (the wheel) |
| How each plugin is cut from the source | `tools/edition.js` |
| Installers | `installer/`, `tools/build-release.js` |

| Branch | What it is |
|---|---|
| `editions/panels` | the full panel and all plugins: the main work |
| `plugin/quick` | MOE Quick for After Effects: its own chat works here |
| `plugin/quick-premiere` | MOE Quick for Premiere Pro: its own chat works here |
| `update-live` · `update-files` | what customers get now · what is prepared for them |
| `trial` | the owner's own computer |

## The versions
| Version | Date | What it brought |
|---|---|---|
| [1.57.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/cf120ca06e9c574f471bf5c370dd59f516380e67) | 2027-01-02 | Tools |
| [1.56.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/937d84a9aaed9cfcc262e7029819e7a3b0d0bef8) | 2027-01-01 | A right click on a slice |
| [1.55.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d7644393e4ff9de6878577d5db8e37d6fefff32d) | 2027-01-01 | Tools |
| [1.54.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/85909453c05f2386ede82daf81ec0c48ad5b4608) | 2027-01-01 | The wheel and the settings were drawn on each other for about a tenth of a second, and the see-through changed in one jump |
| [1.53.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/50c049ada3596182e38a48c292b826a4a68e0f39) | 2027-01-01 | Settings, Slices is the wheel |
| [1.52.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9df2c5c168cdd8b754a2592b86b41d8a3deb910f) | 2027-01-01 | Settings, Slices |
| [1.51.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/98f61638f8a3f9452e4285dc3e36117cb148e305) | 2026-12-31 | A click on the search, the gear, Pro or anywhere on the wheel keeps it open |
| [1.50.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/93a74c878107337e6e7504a8b98705bf72823187) | 2026-12-31 | Settings, Slices |
| [1.49.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/fe305eb8da7ca6978145b517360e2b16cc7f6278) | 2026-12-31 | Smooth edges on a 100 % screen |
| [1.48.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3df02f80617265ca1196e60a358f1ea6b8e7fda6) | 2026-12-30 | Fixed |
| [1.47.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/033c09dc0cd1eadfb3fd43377838dcfad6001fc6) | 2026-12-30 | He looks at the advert itself |
| [1.46.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e51b278dbe2f7b83ed40a6275672462c17848cc7) | 2026-12-30 | Fixed |
| [1.46.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/45ad8a3cc612806024e0ae5e03427617ac909aed) | 2026-12-30 | The quiet light |
| [1.45.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/7e426e3edcf8d8c9755ace0d6153cb9708eb8a30) | 2026-12-30 | The wheel changes |
| [1.44.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3cb53200c2ca33a202ae0b4f0ba730854835e41a) | 2026-12-30 | Cross Dissolve has the three dots |
| [1.43.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/50d012171958472c038e8873e8a22d731e68edf4) | 2026-12-30 | Sixteen commands |
| [1.42.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3114ec362b4e13a161b371845a56550252bb263d) | 2026-12-29 | The full panel's installer leaves out the menu line of its own Quick while MOE Quick is installed as its own plugin |
| [1.41.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a3c07061ec8acba87ef989f5c4e3ce3cf0a50197) | 2026-12-29 | Limits you pull on the layer itself |
| [1.40.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/58fc92935addb50d9da818977878920668a8186d) | 2026-12-29 | Sixteen commands |
| [1.39.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/264b97bd8910c40bc4aeb2033aa10f0f231d6a16) | 2026-12-29 | The helper remembers which panel of Premiere had the keyboard when the wheel was called, and gives it back before it presses a shortcut and after a cancel |
| [1.38.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9ab8cd181d605c03abf5a9442bbf22263c99ae4c) | 2026-12-29 | Nine new rows, one for each tool with a bar (Text Title, Text preset, Typewriter, Number Counter, Background, Template, Style, Thick glass, Glass) |
| [1.37.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d08471e9a00d7d314c3e10843dd3bef790ba0374) | 2026-12-29 | Rest the mouse on a choice |
| [1.36.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/76ea9f2356fb57068afbdca9ceee0ff2e6ec5347) | 2026-12-29 | A trial for the owner; not published. MOE Quick: **the new effects are known in any language**. 96 of 1.36.0's 110 have their match names now, read in After Effects' Scripting Guide, and 16 more effects of its |
| [1.36.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/67e5971afd809580977e03fbfb5bac576a0d5a4b) | 2026-12-29 | Every moving picture is drawn the same way |
| [1.35.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/bf798971c24933a87807399b5bd028f9dd9dfc22) | 2026-12-29 | MOE Look has its click effects as tiles |
| [1.35.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/65f2b7baa502a9a2ad80f749b4c1cd8b3d899baa) | 2026-12-29 | Rest the mouse on a choice |
| [1.34.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/72a671176270c3f462cf1445b72e523d2b8219ea) | 2026-12-29 | Nothing to open |
| [1.33.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b21d6daa6f707c40839919f0e3e0e649444d756e) | 2026-12-29 | Fixed: opened from the Window menu with MOE Quick Home closed, it could not press Premiere's shortcuts, had no shortcut of its own, and kept an empty Windows frame |
| [1.32.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/73c930f5dee0b810c4742881d49bf5df6de8bf35) | 2026-12-29 | Fixed: the shortcut's helper could not start on Windows since the 1.28.2 trial |
| [1.31.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3b468cdc131711c925ffd23cef8185c394bcd9a3) | 2026-12-29 | The next wheel waits, already painted and invisible |
| [1.30.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/cf2dc1130cc7bfabf2a3ef02acc8a51a4deac50c) | 2026-12-28 | MOE Quick for After Effects |
| [1.29.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/23f5b44ad015a88b34f9f8ad59b40432a5ee5791) | 2026-12-27 | A moving picture for everything a slice may hold |
| [1.28.3](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/8bbd6d105f69a94ac0adfd0ce10717e6c35d7fc0) | 2026-12-27 | Camera, Light and Solid |
| [1.28.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/42e4f5e67a72bde5249c6a31acccea4e2e82db74) | 2026-12-27 | No black quarter when the wheel opens |
| [1.28.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/343b32f2e82e05d69e8b01e7db45fb9b885f3554) | 2026-12-27 | trial.moemotion.com |
| [1.28.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ffb499df3f1963e23bf1c5ee96bb4b495c145742) | 2026-12-27 | A small gear on the wheel |
| [1.27.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d8b2f38266dd5af589ebcdd2ea04cfa02ead8009) | 2026-12-27 | No black window any more |
| [1.27.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/cc92443a3e7597efcc6113a15ac7455256762ac4) | 2026-12-27 | A release for `quick` alone no longer takes the full panel with it |
| [1.27.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4eb123ff1c54c5552feb36c1c77c5db3206595eb) | 2026-12-26 | Type a name and a number |
| [1.26.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/075ca7d63f23a403c1d68ffe91483f1455eaa0af) | 2026-12-26 | The full panel has MOE Quick's window but no Quick Home, so its look could not be chosen there |
| [1.26.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ecc5caeed65541ecbcce15fd0520f72f407e88e3) | 2026-12-26 | MOE Quick's wheel in five looks |
| [1.25.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/fc8e0e7e2a215bc79e56fbc181c4afcefee658b4) | 2026-12-26 | Quick on its own is After Effects |
| [1.24.11](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/af458150dad7e824e03563b8498e0511757243a5) | 2026-12-24 | The check's result says if the live update happened |
| [1.24.10](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6ee0540112eb07d79a1dfbc863f26939ab197bca) | 2026-12-24 | A trial that does not arrive says why |
| [1.24.9](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/eb833ff47f48ff379ed695591a3e55a8649aeec4) | 2026-12-24 | Updates without closing After Effects |
| [1.24.8](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9a1a5b0426e4ff61b4e15fc1e3f888b73ff753f9) | 2026-12-24 | A waiting update is not missed |
| [1.24.7](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/760b9ce61c89f66902bb666eb238f5b47d009743) | 2026-12-24 | Split words sit exactly on the text |
| [1.24.6](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a2479348535afac00b5014e5cd8c861d81232720) | 2026-12-24 | Every number is a keyframe on a line |
| [1.24.5](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4c2f2a07722b2e32edae2b44e66f95d98dfcf288) | 2026-12-24 | Text on Path sits on its path |
| [1.24.4](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/85db2afbf0d02255ef7a840a0082e94f5ffdcf43) | 2026-12-24 | Check only the tool that failed |
| [1.24.3](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ec35f1bb43eae0adf7727170df34e2d76a7b5c3a) | 2026-12-23 | Where did Text on Path go? |
| [1.24.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d208f396c0e50d06c629735cedd2b13413562401) | 2026-12-23 | Trial versions install by themselves |
| [1.24.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/1c8d001897e47d4cd6b8a2040c357239f30df052) | 2026-12-23 | What the first check in After Effects found |
| [1.24.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/eb2c7b8746b3f6a121dd3171a5c50fb41c6bd8a2) | 2026-12-23 | Unify, and check the 21 new tools |
| [1.23.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e6ae61f3ce7fe7fe778e28776a1b63d1f1026bc3) | 2026-12-23 | Choose the plugins of every release |
| [1.23.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/fe4066d008cc4531338d87d5c72ece3972e29889) | 2026-12-22 | Updates reach everyone |
| [1.22.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/50e81004966158a80a84c21b7c315469395159ea) | 2026-12-22 | Tools that know what they were given |
| [1.21.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/840f4059b3fc7998bc23137eb950a76e69ffcb3e) | 2026-12-22 | Paste Ease on a Mask Path |
| [1.21.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f2e30fda25cd214a9de41b4dad53ab7d636bff33) | 2026-12-21 | MOE Sign: the riyal sign shows in any client font |
| [1.20.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/abeba564aeb0f2281cf0d54abe17a688c5d7e998) | 2026-12-20 | Four key timing tools |
| [1.19.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/96f8a6384c345c7b0ad4f3493891fa8edac62004) | 2026-12-20 | Key jobs: no look-alikes, Clone keys back |
| [1.19.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f591806d4a50f3f0bcb9a78743a73a637c54da95) | 2026-12-20 | The selection updates when you come back to the panel |
| [1.19.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/22078d67039657830412649ccbbadd3ac79cecb2) | 2026-12-20 | Kashida: choose where it stretches |
| [1.18.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/88d547e7fa0b8ec0872a8c143e5b6bcb8fbb962e) | 2026-12-16 | Release Null and Follow Position |
| [1.17.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/df9307aa1f1511d9a76d558b5f6ca34655d83a40) | 2026-12-16 | Motion first; a Null you can trust |
| [1.16.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/aa15b0e6d142210111383294d913129618a11356) | 2026-12-14 | every plugin installer installs again |
| [1.16.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e37870528db40577c100d154ef8fb99f6803f2d3) | 2026-12-14 | the Text tab redesigned; nine new text tools + Text Lens |
| [1.15.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/22b4468781b1a71d0f5c2548ee8d8f75406fb6f6) | 2026-12-14 | Text tools: Split, Kashida, Text on Path, Highlight |
| [1.14.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2c1b4eba80b762303453dedc16857391c76dcbbd) | 2026-12-13 | After Effects no longer stops on a text edit with MOE open |
| [1.14.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c5f3cd80e51dc19db3477ebb236774d17dd50899) | 2026-12-10 | Titles from the owner's presets; Typewriter v2 |
| [1.13.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/419d2b3ad04e8d0553503fb19461dbe735d1672c) | 2026-12-10 | Text and Numbers in step; previews in phrases |
| [1.13.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/18c6d322ddd936c006aa29a34a12ea9d5fbb52dc) | 2026-12-10 | a preview for each Trim move, only under the mouse |
| [1.13.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/94fd8d3b2f99d92000644d33898f03fc3cc22a92) | 2026-12-10 | Wiggle, Trim Paths and Delay on the Motion tab |
| [1.12.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/49ab2616ffa1cc5f7470fa7c63dd2b2622afa4ef) | 2026-12-10 | each plugin holds only its own job; MOE Quick on its own |
| [1.11.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/7658ab2e33544ab60fec2ffa78eb380f3cdac7a1) | 2026-12-09 | the panels stay out of your text editing |
| [1.11.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c8cde1202973ad42b8ece74ad68d413f84205d79) | 2026-12-08 | Looks and Styles as Instruments |
| [1.10.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4049501a6456585c253c807446dba108b0bca474) | 2026-12-08 | the MoGraph Instrument |
| [1.9.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/41759a108c0e1f0099096577dd9a5136f4bc095e) | 2026-12-08 | Backgrounds as an Instrument |
| [1.9.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f05b88af01bddff490ab4acf429fd023179c3031) | 2026-12-07 | the Counter as an Instrument |
| [1.9.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e875624f35539d6087772e47c06c02ba1a5b07d8) | 2026-12-07 | Entry as an Instrument (the owner's choice of three directions) |
| [1.8.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/18c6878a1f8d7dc709108ca5d16f607c135c7146) | 2026-12-07 | Entry designed as modules; the riyal and dirham as true signs |
| [1.7.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/14cb55d768d4a54a873c2209540733d42dc40fef) | 2026-12-07 | Entry in the order a motion designer decides |
| [1.6.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6472abbf336209f47d3af27a20285823b76ac305) | 2026-12-07 | Number Counter v2: formats, the new riyal and dirham signs, its own composer |
| [1.5.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/792761a6fd381a044ebecdb08f953721dc380f13) | 2026-12-07 | Control's controls in several shapes; Styles and Looks apart |
| [1.4.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a4ca0567a24d648a731776aaaa09a70cf91f7454) | 2026-12-07 | The main plugin in the Control style; backgrounds start moving |
| [1.3.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e36e4e6a56d7531588272dad11b22d567cd04666) | 2026-12-07 | MOE Animate gets an Entry composer; Motion merged in; Design opens on animated backgrounds |
| [1.2.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9601b0f09ef63bab6f0aeda5f1ee14e555eb8109) | 2026-12-07 | Every MOE plugin in its own installer, in the Control style |
| [1.1.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4eafb599adf36e32c39ed44f5da2d5c93a713bbc) | 2026-12-06 | One look for every panel (built on the MOE style) |
| [1.1.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/51609f3fa30a97f13a126838ed19d5c7545c1672) | 2026-12-06 | MOE's own identity (moemotion.com) |
| [1.1.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/810452c74dd8f60e64255a12a6ea330618d238f7) | 2026-12-06 | MOE Panels: the same tools, one job per panel (a separate product) |
| [1.0.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ab01f0e3102abdc50a964fad417132cf141cf8bd) | 2026-12-02 | Retested by hand in After Effects; MOE Quick is only the wheel |
| [1.0.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/dbe435bdbbaa6b3501b9aaaeaf9f8d44630ae25c) | 2026-12-02 | Clone Sunflower removed |
| [1.0.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/896ca496237cb0dc6218a4832d1621afb6031fed) | 2026-11-20 | Tested by hand in After Effects, and the pie that searches After Effects |
| [0.99.5](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/cdb3ad414835bd913a40c5b6f891308d04e80c19) | 2026-11-20 | One slow call is one timeout, not a cascade; the full error list in the report |
| [0.99.4](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f2666f31ac16c684a1a8129c8f3d12874ad6f449) | 2026-11-15 | Tile Test: every tile runs, and a host profile of After Effects |
| [0.99.3](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2d59ebfec45a630a7c66e1c12a2e05b118f6a7c8) | 2026-11-15 | Render failures are logged; a partial tile run keeps the full report |
| [0.99.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/24d50d9de42ba6d5a45869e5d3eee014a580a8ef) | 2026-11-15 | The bridge reads the whole error log |
| [0.99.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/be6b29d9d58f5afb4afe134cb033796c7fc6e694) | 2026-11-15 | Fixes from the first full run inside After Effects 2026 (Claude Test Bridge) |
| [0.99.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/307cc15ed4e07d246dcbdc985501a58a66a2f141) | 2026-11-14 | Claude Test Bridge: Opus tests MOE inside After Effects |
| [0.98.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/864e90c6e39abc9f7d542dfa84cac2646b1ae956) | 2026-11-14 | Undo groups fixed, nothing left behind, every tile testable in After Effects |
| [0.98.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/11be79f476ce08d927efb57f4b79f7703c79f61e) | 2026-11-14 | Fix: Cloner and Effectors in real After Effects |
| [0.98.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6ecade6c7389f51bcb589526237f8b84b632a906) | 2026-11-14 | Click VFX, controller nulls, every effect previewed |
| [0.97.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/0ec8f9976c39bfca63b5f09f87f42381b94de218) | 2026-11-14 | Reveal Composer: Shape × Material × Motion × Palette |
| [0.96.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3033ef545ef3b6aab27fafef8ad6bad280388c45) | 2026-11-14 | Matte FX library + real rendered previews |
| [0.95.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/14ea43a6389b50a0dd1e821c365a31480ee5c623) | 2026-11-13 | Matte Reveal: alpha-matte reveals in nine styles |
| [0.94.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2484537f9746fa0a8a1b38928580b921787d1b0c) | 2026-11-13 | One Ctrl+Z per production; productions in their own comp |
| [0.93.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6ec252945c7a9184e33fc8e4d5b3b9684bd736b3) | 2026-11-13 | Controls on demand, part 2: the grid null and Proximity |
| [0.92.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3ee945194953bd54d29fc21e40f34d696baa1028) | 2026-11-13 | Effector on Property (8 of 8 from the React 3 study) |
| [0.91.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b5f88a0c7e1e750729379c8e75a784afa06a9fcf) | 2026-11-13 | Tracer (7 of 8 from the React 3 study) |
| [0.90.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f45456786a130cd75623f4d38013a80847678998) | 2026-11-13 | Remove Effector, Freeze Effector (5 of 8 from the React 3 study) |
| [0.89.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4c49740c97e05f8448ced371d384b38031d7d6e5) | 2026-11-13 | Falloff curve, Attract / Repel, Absolute (3 and 4 of 8 from the React 3 study) |
| [0.88.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/43a7ae22372d7c1544c94ddca904ddb5307b8f42) | 2026-11-13 | Wave, Snap To, Clamp (2 of 8 from the React 3 study) |
| [0.87.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/208c144cbf115d2e9aba43c52224c012ddafc5a2) | 2026-11-13 | Controls on demand (1 of 8 from the React 3 study) |
| [0.86.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/01a15c875bdfdc685f7b52049fb1c6fef366f623) | 2026-11-12 | The Assistant: AI on the button, an organised window |
| [0.85.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/be124ad2e57bec0b43e363f4c77063d961410009) | 2026-11-12 | The Assistant button says what it is |
| [0.84.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/da02f3f5c628e83882dfb77e1b7e4d35fb372d9f) | 2026-11-12 | Glass: a clean nav, controls you can hit |
| [0.83.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/74a0e644155f102870dc8c7b91cbcca5f34ba3dd) | 2026-11-12 | Glass: menus you can read |
| [0.82.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b3058ab1186d9fd09a71e0898f073db377b9c5b8) | 2026-11-12 | Easier to hit, the rest of the layout plan |
| [0.81.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/fce875f1f3ce5a889c48074733bf1f6d1caf529d) | 2026-11-12 | A shorter Home, a fuller Control |
| [0.80.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/605fab61a2efe0a5dbeaad662642918df380aece) | 2026-11-12 | Scene Check |
| [0.79.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2cc3594921489d9d04afc3139a150dd0c6d43e10) | 2026-11-12 | Dragging that follows your hand |
| [0.79.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ca5f70b9c6c0c6972cf14c49e8aaa894c533a4e3) | 2026-11-12 | Tune after you apply |
| [0.78.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/dc282f67e2a88f4c896f507efee0947aac411354) | 2026-11-12 | Recipes: checked first, everywhere, shareable |
| [0.77.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/669530885255a1281d450d84b88dae2bb543cfd5) | 2026-11-10 | Your own recipes, Beat Sync, Living Loops |
| [0.76.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ef217a00bfa16adc5ef336eee64f06988d34859b) | 2026-11-10 | Smart Kits: recipes, progress, Effectors Pro |
| [0.75.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3332dd4e2c9d7029aada6a506265cf5feba44e4b) | 2026-11-10 | Style Kits, Signature colours, a brand that moves |
| [0.74.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5bceffbd5a82c918fb739932db4127305494b947) | 2026-11-10 | Control comes alive |
| [0.73.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2a80a98df30394139ee402385a0d6737d4dbbefb) | 2026-11-09 | Palettes as backgrounds, Brand organised, Control everywhere |
| [0.72.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/185593606daf3ce34604cc2c07981468182f990a) | 2026-11-09 | Control has pages |
| [0.71.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/215a4fb9a08b7aea8f6fc49434999192be3f9aeb) | 2026-11-09 | Control, laid out better |
| [0.70.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/da49bfc8919a5f16563620690ef143f376f7acd8) | 2026-11-09 | Control: a Control Center for motion |
| [0.69.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ec5e91cb64bfd7985fb0dbe874613e904b83ce37) | 2026-11-08 | Glass with the sidebar |
| [0.68.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a7eafeab7633e7808fd9c48965b53c2898d94506) | 2026-11-07 | Glass restored |
| [0.68.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a176c33535f2d2915fc2595c9414fc26818dcd70) | 2026-11-07 | Look & Feel |
| [0.67.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/20f873e04a4165fb00aeb20df24220f9931db713) | 2026-11-07 | Smart Layer |
| [0.66.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/29fb2f625c85284868c37d833e8d1fc0a49c68b0) | 2026-11-07 | Tool Cards |
| [0.65.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ec0fb0e10d0def21bd67d4a9251e918ef32c2283) | 2026-11-07 | After Effects 2026 |
| [0.65.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/448f2078a03ffe0add3560cee09e8c808c2f43ae) | 2026-11-06 | A redesigned installer |
| [0.65.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b5f105fed6536745fef6dcdf820941fd70c2b29d) | 2026-11-06 | Workspaces: tabs in the order of the work |
| [0.64.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ef115ba127c5bc0e67ae11e39f85f7e54cdb7c4f) | 2026-11-06 | Wave 4: Decode, Exploder, Depth Reveal |
| [0.63.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2283a2ab351d4dcb277a481df1137c132c96fbd7) | 2026-11-06 | Progress + Stop, Wipe Reveal, Carousel 3D |
| [0.62.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/0939ff0e6174a866a364efb43ed9f7d3d63607d6) | 2026-11-06 | Rename-safe links |
| [0.61.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c5e56018e50a0988c526653abe48e8b006aae110) | 2026-11-06 | Engine 2 |
| [0.60.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ca5f0356440e7ee24fa037e294aa2013b53011e2) | 2026-11-06 | SaaS Interaction |
| [0.59.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/218a188ef0677f2adb286cac69316878b1d5486b) | 2026-11-06 | Styles + Shakes |
| [0.58.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5f4e1a329740a2993c4373585022485cdbb7f1fd) | 2026-11-06 | Apple Motion |
| [0.57.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/317037e1e3faa1dadb8b484b9f935cc80eb1b38b) | 2026-11-06 | Product UI |
| [0.56.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a446c3e1761290d5c0b3f136aec6bf071ff38a4a) | 2026-11-05 | Smart Controls |
| [0.55.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c8a9e2638ff9bb63e2e1b9ea8feafa6c27182127) | 2026-11-05 | Hidden sliders on Keyframe Velocity |
| [0.54.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9240d5d50b77494be32ff5e1156a0ad9e84112ff) | 2026-11-05 | Sidebar toggle always opens |
| [0.54.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a4f7eaa5405cfeae2cce5e0d9c64dc0e76c1bd3e) | 2026-11-05 | No Cut Names |
| [0.53.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ded3367a6aa70d1dcc6f5eeafb0d3254d1f17197) | 2026-11-05 | Guides menu, social safe zones, anchor pad |
| [0.52.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/083d8c3bcc92029c0bb6a013b0e898f16839b61f) | 2026-11-05 | Auto-fit Templates |
| [0.51.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/12b1a55578cdf568dfeb97f0b370725d9e721d82) | 2026-11-05 | Branded Templates |
| [0.50.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ee9d618e68ce9c191a01d3949a61f128becad333) | 2026-11-05 | More Templates + Exit |
| [0.49.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4d93631324cb8bfb7b4513eac1dd240f8bf359ae) | 2026-11-04 | Native Templates |
| [0.48.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/48657fc12118a3e561382814119ccf31795f0912) | 2026-11-04 | Combined Moves |
| [0.47.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5e2c2d84f5b6973bba6ab15b3c94df9d1a7133b8) | 2026-11-04 | Real Previews |
| [0.46.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/be79f74903123cde5ae6fa1071f5469b6da3cfa1) | 2026-11-04 | Select Modifiers + Sidebar Menus |
| [0.45.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/997bfe2f442533da4e128ecda0647bd1e17586b8) | 2026-11-04 | No Repeats |
| [0.44.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e7205a8b5215ba7b7b6902dc04a1a7856ccdf6ea) | 2026-11-03 | Find Fast |
| [0.43.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6e75a9beabc54f5c6237004d7e15bf388bef497d) | 2026-11-03 | Smart Arrange |
| [0.42.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/7be9ccd77844dbafd767d8c3bc01dc321f8fe756) | 2026-11-03 | Bake to Keyframes |
| [0.41.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/cb39d836c4570457aa5bc36c87ad4c588b4a488b) | 2026-11-03 | Clone Trails |
| [0.40.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c230c83e085f7797f9307a8dfe01c158f7766135) | 2026-11-03 | Self-Test inside After Effects |
| [0.39.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5589f4949e803f5473c8016d0a7baa3e61d15690) | 2026-11-03 | Live Preview for Effectors |
| [0.38.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/bf390b3f820b3622b2bb87a6c344cf5dfedd9073) | 2026-11-03 | Field Effectors |
| [0.37.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/13c73943c3bc2499359489758475820152a3bc39) | 2026-11-02 | Object Cloner & Text Cloner |
| [0.36.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/e30dcdad668cf883fe857d1917c8221ad81a81ef) | 2026-11-02 | Target & Audio Effectors |
| [0.35.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/95ca9511266d4b55fac610ec9aae9c38e1d5cf08) | 2026-11-02 | Spring / Inertia Effector: clones with weight |
| [0.34.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4764f8057c0e8ea2864c17efe6a3758fa0a1fed9) | 2026-11-02 | Clone Colours: a colour for every clone, effectors that tint |
| [0.33.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/65450a8571c9694272c98902620a0774fc63fd15) | 2026-11-01 | Cloner + Effectors (MoGraph in After Effects) |
| [0.32.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/1da4dde8d3cbbcc02a63e73fad0e5bb12726e437) | 2026-11-01 | Library pages: settings where you click, modes instead of a wall |
| [0.31.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/84883257b68cef1e587e878648b57888598f07c3) | 2026-11-01 | Space follows content, in every tab |
| [0.30.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5eddc23cab6d1318825f909963f3e5cf13e2fc65) | 2026-11-01 | Motion Control: no empty space, Ease Copy you can find |
| [0.30.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/aef17d4c0931ac9fcb2725977a3c083c92ab0c74) | 2026-11-01 | Motion Control: graph + anchor + align, Ease Copy, Next |
| [0.29.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4e3e7854a9b2eb5d32e14419ebf32cd53a6fe68e) | 2026-11-01 | Fewer, clearer: one place per tool |
| [0.28.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/707720d48ec1a0a24e327c43bb164f2fccf53f90) | 2026-11-01 | Organised the way you work + the Assistant |
| [0.27.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b3d8560d75181153baa2d9cbab44db2b5795ea23) | 2026-10-31 | Thick Glass (Glaze-class) |
| [0.26.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/b168b4a0ee9692d6f86b748a086b4de862cd10f3) | 2026-10-31 | Brand in action |
| [0.25.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/073f344544f9c05b97fec91e819ef12e863a46f3) | 2026-10-31 | Bento · Glass · MOE, and Brand from website / PDF |
| [0.24.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/36c40c0d3f67b619ee25498b979183df37c628a9) | 2026-10-29 | Three new styles (proposals): Glass, Apple, Bento |
| [0.23.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3e6abb89e43350bd4f6eaee144fbe0cef57f2462) | 2026-10-29 | Design system: icons, buttons, look, tools by importance |
| [0.22.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ca8871b365caaefe2e5427d8b306ff264a4fc9ff) | 2026-10-29 | Classic: your group order, ▸ Recent, keyboard |
| [0.21.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/fb18777d4fa92b3bd3eb0d19f1614fa22dcef121) | 2026-10-29 | Final layout: Classic |
| [0.20.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/6bd1776910822f286687443f49175cef761c7c75) | 2026-10-29 | Classic layout: organised like After Effects |
| [0.19.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ec7d57ab01204e9242115884a6ba87f7f05982d1) | 2026-10-29 | Grid Builder 2 (and moving palette tiles) |
| [0.18.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9b5c97b6c22e0548ff6d3e1b4dfa385a874149df) | 2026-10-29 | Moving backgrounds |
| [0.17.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2f2c76911c341deff410cb53ac71b8ebc42343aa) | 2026-10-29 | ★ MOE: the recommended layout |
| [0.16.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/7a344a9f142c8cb2332d2a8d0145ef31c6814054) | 2026-10-28 | Three panel layouts you can try |
| [0.15.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4b7ba271bf4c1d95373889539dd2c7de824c7798) | 2026-10-28 | Smart Home: the selection decides what comes first |
| [0.14.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/4218af5f2f93a5f98207771c2fc100e6c7401041) | 2026-10-28 | Layout fixes from the button audit |
| [0.14.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d0961b853e0463d3bf2f7130dc19bb1d955d9cab) | 2026-10-28 | A curve for each segment, tidier panel |
| [0.13.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/5ec466e18acf1c019be3f857da09d390e73d06cc) | 2026-10-28 | Value + Speed graphs together, icon presets, better Align |
| [0.12.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/3eae6393edb2cf43040a6dcc46554ec4d4d58e15) | 2026-10-28 | Delay matches Cinema 4D: Even · Blend · Spring + Field |
| [0.11.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/598def168b2298a6b941483f4881eaf7615dcaf5) | 2026-10-27 | Free drag on the ease graph (Motion 4) |
| [0.11.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/d283a7a8b6e531163726d4aaf7f4b4392535d346) | 2026-10-27 | Delay (C4D MoGraph) and a deeper speed graph |
| [0.10.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ac85d6cb9c22eac5e4cce6225a16f0073fec86f6) | 2026-10-27 | Motion Kit (rebuilt after studying Motion 4 and Flow) |
| [0.9.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/170bf9ba0997c56c522aab17a796cf714e39ef03) | 2026-10-27 | Ease Curves, Anchor & Align (Motion-4-style tools) |
| [0.8.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/658b61fbd1e8e97da4d46ea2a05b2ae366138edb) | 2026-10-27 | Workspaces and Pie menu |
| [0.7.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/dd9dadb892d5bc7fb8a6fbacc47f9c5561ba5f61) | 2026-10-23 | Faster workflow (UX audit recommendations) |
| [0.6.5](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/58421666173871fff9a129170c95edb8ad17868f) | 2026-10-23 | Click-every-button audit |
| [0.6.4](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/19f4798bb642bc7c5bd9b96344ebcc92d229565f) | 2026-10-21 | Fix: Copilot "compiled grammar is too large" |
| [0.6.3](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/8b95a1fc35b713541142aea98bfb9ae471388473) | 2026-10-21 | Fix: "After Effects not connected" |
| [0.6.2](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/9395894339b6fc7c52d1168246de63135b89d0b3) | 2026-10-20 | Fix: flicker, trembling icons and ignored clicks |
| [0.6.1](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/f7692a28ea36d24c670539abf2a4a24b6a22f9a7) | 2026-10-20 | Easy install & in-place updates |
| [0.6.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c4ee93b58c5473ffe6c2c3ae0a774ea33e2f6625) | 2026-10-20 | Premium: content libraries, artwork, appearance |
| [0.5.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/dd706afb142cbc32588e2c79d2d5afd0096b25a1) | 2026-10-20 | Studio interface (concept B) |
| [0.4.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/c47df300087c5f07fc0d55ed3b7d1415c3970fa9) | 2026-10-20 | Layout & Speed: Grid, Resize & Adapt, Zoom, Glass, Quick Bar |
| [0.3.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/2595ed75cf68cdc9588965fdc0dab06c28c50900) | 2026-10-20 | Studio: Text, Brand, Proximity, Select |
| [0.2.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/ec37fac194ba941eedf171d81b9679742dde3610) | 2026-10-20 | Compositing module |
| [0.1.0](https://github.com/elmouhnds/moe-motion-ai-legacy/tree/a003a057d6ff6026a1c8a984732d76b7fadcb9e7) | 2026-10-19 | Foundation milestone |
