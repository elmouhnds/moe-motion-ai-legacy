#!/usr/bin/env bash
# Packs every approved demo video (renders/) into ONE zip, one folder per plugin: out/MOE-Motion-demos.zip
# (out/ is git-ignored). MP4s are already compressed, so the zip only stores them.
set -e
cd "$(dirname "$0")"
T=out/pack/MOE-Motion-demos; rm -rf out/pack out/MOE-Motion-demos.zip; mkdir -p "$T"
for f in renders/*; do
  b=$(basename "$f")
  case "$b" in
    mograph-*) d="MOE MoGraph" ;;
    design-*)  d="MOE Design" ;;
    look-*)    d="MOE Look" ;;
    quick-*)   d="MOE Quick" ;;
    kashida-*) d="MOE Animate/Kashida - styles A-F" ;;
    *)         d="MOE Animate" ;;
  esac
  mkdir -p "$T/$d"; cp "$f" "$T/$d/"
done
cat > "$T/READ ME.txt" <<'TXT'
MOE Motion - demo videos (one folder per plugin; each clip in 1x1 and 9x16).

What they show: the real MOE panel (its browser preview), driven by a script, with the panel's own
previews and answers. The host is a test mock, so nothing here is an After Effects render.
Details per batch: videos/demos/README.md in the repository.
TXT
(cd out/pack && zip -q -0 -r ../MOE-Motion-demos.zip MOE-Motion-demos)
rm -rf out/pack
echo "out/MOE-Motion-demos.zip: $(unzip -l out/MOE-Motion-demos.zip | grep -c '\.mp4') mp4, $(du -h out/MOE-Motion-demos.zip | cut -f1)"
