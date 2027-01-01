# The light on Premiere's wheel (proposal, not built)

MOE Quick 1.46.0 for After Effects gave the Live screen a quiet light and smooth changes. The files are shared; the owner asked (2026-12-30) to see it on Premiere's wheel first.

    git worktree add --detach <tree> HEAD, then merge origin/plugin/quick there
    node wheels.js <folder>            # before.html: the wheel as it ships (1.45.0)
    node wheels.js <folder> <tree>     # after.html: the same wheel with 1.46.0's files

`index.html` shows both, side by side. The stand-in for Premiere, never Premiere.
