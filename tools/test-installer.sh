#!/bin/bash
# Runs the REAL installer in Wine (docs/features/UPDATES.md): Wine is a stand-in for Windows, never proof about Windows.
#   tools/test-installer.sh <older MOE-Animate-Setup.exe> <newer MOE-Animate-Setup.exe>
# Needs wine + wine32:i386, makensis, Xvfb. "AfterFX.exe" here is a dummy program of that name. About 100 s: run it beside other checks.
#   ... <older> <newer> premiere    the same for MOE Quick for Premiere (a dummy "Adobe Premiere Pro.exe")
set -u
APP=AfterFX.exe; BUNDLE=tv.madtomato.moe.animate; [ "${3:-}" = premiere ] && { APP='Adobe Premiere Pro.exe'; BUNDLE=tv.madtomato.moe.quickpr; }
OLD=$(realpath "$1"); NEW=$(realpath "$2"); T=$(mktemp -d); cd "$T" || exit 1
Xvfb :97 -screen 0 800x600x24 >/dev/null 2>&1 & XV=$!
# a clean environment: this container's own made Wine 9 stop with "free(): invalid pointer"
w() { env -i HOME="$T" PATH=/usr/bin:/bin USER=root LANG=C.UTF-8 DISPLAY=:97 WINEDEBUG=-all WINEDLLOVERRIDES="mscoree=;mshtml=" WINEPREFIX="$T/wp" timeout 60 "$@" >/dev/null 2>&1; }
w wineboot -i; cp "$OLD" wp/drive_c/old.exe; cp "$NEW" wp/drive_c/new.exe
prog() { printf 'OutFile "%s"\nSilentInstall silent\nRequestExecutionLevel user\nSection\n%s\nSleep 40000\nSectionEnd\n' "$1" "$2" > p.nsi; makensis -V1 p.nsi; cp "$1" wp/drive_c/; }
prog "$APP" ''
prog hold.exe "System::Call 'kernel32::CreateFileW(w \"\$APPDATA\\Adobe\\CEP\\extensions\\$BUNDLE\\core\\services.js\", i 0x80000000, i 1, p 0, i 3, i 0, p 0) p .r0'"
X=wp/drive_c/users/root/AppData/Roaming/Adobe/CEP/extensions/$BUNDLE
LOG=wp/drive_c/upia.txt; asked() { [ -f $LOG ] && wc -c < $LOG || echo 0; }
if [ "${3:-}" = premiere ]; then # a dummy of Adobe's installer of UXP plugins, that counts how often it was asked
  U='wp/drive_c/Program Files/Common Files/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.exe'; mkdir -p "$(dirname "$U")"
  printf 'OutFile "upia.exe"\nSilentInstall silent\nRequestExecutionLevel user\nSection\nFileOpen $0 "C:\\upia.txt" a\nFileSeek $0 0 END\nFileWrite $0 "x"\nFileClose $0\nSectionEnd\n' > u.nsi; makensis -V1 u.nsi; mv upia.exe "$U"
fi
sums() { (cd $X && find . -type f ! -name install.json | sort | xargs -d '\n' sha256sum | sha256sum | cut -c1-12); }
quit() { pkill -9 -f "C:.$1"; sleep 0.3; }
bad=0; exec 3>&2 2>/dev/null; say() { [ "$2" = "$3" ] && echo "ok   $1" || { echo "FAIL $1: $2, expected $3"; bad=1; }; }
w wine 'C:\new.exe' /S; N=$(sums)
w wine 'C:\old.exe' /S; O=$(sums)
rm -rf $X; w wine 'C:\old.exe' /S
(w wine "C:\\$APP" &); sleep 1.5
touch $X/features/stale.js; echo '{}' > $X/trial.json
w wine 'C:\new.exe' /LIVE; say '/LIVE with After Effects open: exit' $? 0; say '/LIVE: exactly the new files' "$(sums)" "$N"
w wine 'C:\old.exe' /LIVE; say '/LIVE of an older version changes nothing' "$(sums)" "$N"
rm -rf $X; w wine 'C:\old.exe' /S; (w wine 'C:\hold.exe' &); sleep 1.5
w wine 'C:\new.exe' /LIVE; say '/LIVE with a held file: exit' $? 3; say '/LIVE with a held file: the old copy is whole' "$(sums)" "$O"
(sleep 1.5; quit hold.exe) & w wine 'C:\new.exe' /LIVE; say '/LIVE, the file let go after 1.5 s: exit' $? 0; say '... the new files' "$(sums)" "$N"
quit "$APP"; (w wine "C:\\$APP" &) # a fresh one: the dummy ends by itself after 40 s
rm -rf $X; w wine 'C:\old.exe' /S; (w wine 'C:\new.exe' /WAITAE &); sleep 3
say '/WAITAE leaves an open After Effects alone' "$(sums)" "$O"
quit "$APP"; sleep 0.7; (w wine "C:\\$APP" &); sleep 3; say '/WAITAE installs although it was opened again after 1 s' "$(sums)" "$N"
if [ "${3:-}" = premiere ]; then
  rm -f $LOG; w wine 'C:\new.exe' /LIVE; say 'an update with the same MOE Quick Link leaves it alone' "$(asked)" 0
  echo 0.0.1 > $X/link/version.txt; w wine 'C:\new.exe' /LIVE; say 'an update with a newer link installs it once' "$(asked)" 1
fi
quit "$APP"; env -i WINEPREFIX="$T/wp" PATH=/usr/bin:/bin wineserver -k; kill $XV; cd /; rm -rf "$T"; exit $bad
