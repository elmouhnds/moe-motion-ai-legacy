# The daily tools of each state - MOE Quick for Premiere Pro (study, 2027-01-02)

The owner asked for a wide study of the daily tools for each state of the wheel, and what to recommend when a person wants another one. **A proposal: nothing here is built.** Live before / after:
`prototypes/quick-daily-premiere`.

## What was found
1. **The two most valued trims are missing**: *Ripple Trim Previous / Next Edit to Playhead* (Q, W).
2. Paste Attributes, which editors say they use often, is on no wheel. *Apply Default Transitions to Selection* (Shift+D) is not in the plugin at all.
3. Nest is called daily work, but has no default shortcut, so a person who gave it none sees Link / Unlink on that slice.
4. The music state has nothing for speech, and Adobe's API does have the sound effects (`AudioFilterFactory.getDisplayNames`, `createComponentByDisplayName`).
5. A right click shows every tool at once; nothing says which few are worth it.

## Evidence, and how strong
| What | Said by | Strength |
|---|---|---|
| Add Edit "hundreds of times per day" | Editors Keys | they sell keyboards: a claim |
| Q and W "my top used" | an editor, Adobe Community | one person; Artlist and Editors Keys name them too |
| Add Edit, Paste Attributes "used frequently" | a Community Expert, same thread | one person |
| Nest used "daily" by many professionals; transitions among the most used effects; speed; Match Frame; markers | Editors Keys | a claim |
| Insert Frame Hold about 70 times a video, no shortcut | an editor, Adobe Community, 2018 | one person |
| Ease In / Out of many keyframes at once | Adobe Community, asked since 2017 | several people |
| Cross dissolve, J and L cuts | transition guides (search summaries only) | agree with each other |
| Alternating punch-ins and Morph Cut hide jump cuts | talking-head guides (search summaries only) | vendors of plugins |
| EQ, compressor, limiter, DeNoise, DeReverb for speech | audio guides (search summaries only) | agree on the tools, not on the order |

No published count of how often each tool is used was found. **The order below is a judgement from these.** Adobe's own shortcut page refused this machine; the shortcuts are from Evercast's table (January 2026), Q and W from the others.

## The eight (N, NE, E, SE, S, SW, W, NW)
Rules: a direction has a meaning (Trim Start left, Trim End right); a tool keeps its place from state to state; a tool with a state of its own leaves the others; no evidence, no change.

| State | Now | Proposed |
|---|---|---|
| Nothing | Cut, Marker, Export, Export Frame, Render, Mark Clip, Match Frame, Import | Cut, Marker, **Trim End**, Export, **Close Gaps**, Render, **Trim Start**, Match Frame |
| One clip | Cut, Cross Dissolve, Speed, Opacity, Ripple Delete, Enable, Nest, Scale | Cut, Speed, **Trim End**, **Paste Attributes**, Ripple Delete, Enable, **Trim Start**, Scale |
| Several | Cross Dissolve, Nest, Speed, Opacity, Ripple Delete, Enable, Group, Scale | **All Transitions**, Nest, Speed, **Paste Attributes**, Ripple Delete, Enable, **Punch In**, Scale |
| Picture alone | Cut, Slow Push, Speed, Opacity, Ripple Delete, Vertical Fill, Punch In, Scale | Cut, Speed, **Trim End**, Slow Push, Ripple Delete, Vertical Fill, **Trim Start**, Scale |
| Music | Cut, Endings, Fit, Volume, Ripple Delete, Fade, Duck, Audio Gain | the same |
| On a cut | Cross Dissolve, Zoom, Whip, Dip to White, Dip to Black, L-Cut, J-Cut, Crossfade | **Morph Cut** for Dip to White |
| On a keyframe | Smooth, Overshoot, Stretch, Loop, Remove, Reverse, Hold, Linear | the same |

## Recommended instead (a *Best* page, in this order; the rest stays in All)
- **Nothing**: Import, Mark Clip, Export Frame, Clear In & Out, Extend Edit, Cut All Tracks, Find in Timeline, Subsequence, Clean Joins, Final Check
- **One clip**: Cross Dissolve, Opacity, Volume, Lumetri Color, Nest, Link / Unlink, Audio Gain, Punch In, Slow Push, Fade In & Out, Warp Stabilizer, Match Frame
- **Several**: Opacity, Group, Cross Dissolve, Audio Crossfade, Mark Selection, Cut to Beat, Split Screen, Fade In & Out, Lumetri Color, Audio Gain, Copy, Nudge Right
- **Picture alone**: Opacity, Punch In, PiP Corner, Fade In & Out, Lumetri Color, Warp Stabilizer, Crop, Gaussian Blur, Ultra Key, Paste Attributes, Enable, Cross Dissolve
- **Music**: Trim Start, Trim End, Audio Crossfade, Link / Unlink, Enable, Add Marker, Nudge Left, Nudge Right, Clean Joins, Paste Attributes, Speed
- **On a cut**: Extend Edit, Clean Joins, Close Gaps, Dip to White, Push, Film Dissolve, Trim Start, Trim End, Add Marker
- **On a keyframe**: Scale, Rotation, Opacity, Copy, Paste Attributes, Cut Here, Slow Push, Punch In, Impact Shake, Beat Hit

## New tools worth building (Adobe's typings `@adobe/premierepro` 27.0.0)
| Tool | The way | |
|---|---|---|
| Level Voice | the file is read as for the endings, Volume is written | possible |
| DeNoise, DeReverb, DeEsser, Parametric EQ, Limiter | `AudioFilterFactory` | possible |
| Remove Transitions | `createRemoveVideoTransitionAction` (picture only) | possible |
| Clear Effects | `createRemoveComponentAction` | possible |
| Duplicate Above | `createCloneTrackItemAction` | possible, used by Vertical Fill |
| Fit Frame | the sizes Vertical Fill reads | possible |
| Cut at Scenes | `performSceneEditDetectionOnSelection` | possible |
| Mark Silence | the file is read, markers are added; nothing is cut | possible |
| Freeze Here | Insert Frame Hold Segment is not in the API and has no default shortcut | only once the person gives it one |

*Possible* means the call is in Adobe's reference, not that it was seen working in Premiere.

## Not known
- Q and W act on the targeted tracks, and Sync Lock changes what moves with them: to be tried in a real Premiere.
- Morph Cut's name in Premiere's own list, and how it feels while Premiere analyses.
- For the build: searching "cut" finds Morph Cut before Cut Here; that order must be kept as it is today.

## Sources
- https://community.adobe.com/t5/premiere-pro-discussions/favorite-keyboard-shortcuts/m-p/13454948
- https://community.adobe.com/t5/premiere-pro-discussions/setting-keyboard-shortcut-for-insert-frame-hold-segment/m-p/13410604
- https://community.adobe.com/questions-729/ease-in-ease-out-shortcuts-1420619
- https://www.editorskeys.com/blogs/news/every-adobe-premiere-pro-shortcut-you-actually-need
- https://www.editorskeys.com/blogs/news/10-adobe-premiere-pro-shortcuts-every-editor-should-start-using-today
- https://artlist.io/blog/five-premiere-pro-keyboard-shortcuts-to-save-you-crazy-amounts-of-time/
- https://www.evercast.us/blog/premiere-pro-shortcuts
- Read only as search summaries: https://filmit.io/blog/how-to-hide-jump-cuts-with-punch-ins-in-premiere-pro , https://editbuddy.app/blog/how-to-bulk-apply-remove-transitions-premiere-pro , https://borisfx.com/blog/how-to-clean-up-audio-in-premiere-pro/ , https://www.studiobinder.com/blog/types-of-editing-transitions-in-film/
