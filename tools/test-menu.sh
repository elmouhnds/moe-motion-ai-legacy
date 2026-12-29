#!/bin/bash
# One "MOE Quick" in the menu, with the REAL installers in Wine (a stand-in for Windows): tools/test-menu.sh <MOE-Motion-AI-Setup.exe> <MOE-Quick-Setup.exe>
set -u
F=$(realpath "$1"); Q=$(realpath "$2"); T=$(mktemp -d); cd "$T" || exit 1
Xvfb :96 -screen 0 800x600x24 >/dev/null 2>&1 & XV=$!
w() { env -i HOME="$T" PATH=/usr/bin:/bin USER=root LANG=C.UTF-8 DISPLAY=:96 WINEDEBUG=-all WINEDLLOVERRIDES="mscoree=;mshtml=" WINEPREFIX="$T/wp" timeout 60 "$@" >/dev/null 2>&1; }
w wineboot -i; cp "$F" wp/drive_c/full.exe; cp "$Q" wp/drive_c/quick.exe
U=wp/drive_c/users/root/AppData; X=$U/Roaming/Adobe/CEP/extensions; FM=$X/tv.madtomato.moe.motionai/CSXS/manifest.xml
bad=0; say() { [ "$2" = "$3" ] && echo "ok   $1" || { echo "FAIL $1: $2, expected $3"; bad=1; }; }
lines() { cat $X/*/CSXS/manifest.xml 2>/dev/null | grep -c '<Menu>MOE Quick</Menu>'; }
full() { grep -c '<Menu>MOE Quick</Menu>' $FM; }
w wine 'C:\full.exe' /S; say 'the full panel alone has its line' "$(full)" 1
w wine 'C:\quick.exe' /S; say 'then MOE Quick: one line in all' "$(lines)" 1; say '... and it is the plugin of its own that keeps it' "$(full)" 0
say '... the window is still there' "$(grep -c 'motionai.quick"' $FM)" 2
w wine 'C:\full.exe' /S; say 'the full panel again: still one' "$(lines)" 1
w wine 'C:\full.exe' /LIVE; say 'its live update: still one' "$?/$(lines)/$(full)" 0/1/0
w wine 'C:\quick.exe' /LIVE; say "MOE Quick's live update: still one" "$?/$(lines)" 0/1
UN="$U/Local/Programs/MOE Quick/Uninstall MOE Quick.exe"; cp "$UN" wp/drive_c/un.exe
w wine 'C:\un.exe' /S '_?=C:\windows'; # _?= : it runs where it is (Wine does not follow the copy an uninstaller makes of itself)
say 'MOE Quick removed' "$(ls $X | grep -c '\.quick$')" 0; say "... the full panel's line is back" "$(full)" 1
rm -rf $X/tv.madtomato.moe.motionai; w wine 'C:\quick.exe' /S; say 'MOE Quick alone' "$(lines)" 1
say '... nothing made in the place of the full panel' "$(ls $X | grep -c motionai)" 0
w wine 'C:\full.exe' /S; say 'then the full panel: one line' "$(lines)/$(full)" 1/0
env -i WINEPREFIX="$T/wp" PATH=/usr/bin:/bin wineserver -k; kill $XV; cd /; rm -rf "$T"; exit $bad
