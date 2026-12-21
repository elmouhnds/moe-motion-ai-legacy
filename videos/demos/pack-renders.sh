#!/usr/bin/env bash
# Packs every approved demo video (renders/) into two zips (each under the 400 MB a chat upload takes), one folder per
# plugin: out/MOE-Motion-demos-1-Animate-MoGraph.zip and out/MOE-Motion-demos-2-Design-Look-Quick.zip (out/ is git-ignored). MP4s are already compressed, so the zip only stores them.
set -e
cd "$(dirname "$0")"
T=out/pack/MOE-Motion-demos; rm -rf out/pack out/MOE-Motion-demos*.zip; mkdir -p "$T"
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
pack() { # name, folders...
  local z=$1; shift; local args=("MOE-Motion-demos/READ ME.txt")
  for d in "$@"; do args+=("MOE-Motion-demos/$d"); done
  (cd out/pack && zip -q -0 -r "../$z" "${args[@]}")
  echo "out/$z: $(unzip -l "out/$z" | grep -c '\.mp4') mp4, $(du -h "out/$z" | cut -f1)"
}
pack MOE-Motion-demos-1-Animate-MoGraph.zip "MOE Animate" "MOE MoGraph"
pack MOE-Motion-demos-2-Design-Look-Quick.zip "MOE Design" "MOE Look" "MOE Quick"
n=$(find out/pack -name '*.mp4' | wc -l); rm -rf out/pack
echo "$n mp4 in renders/ packed"
