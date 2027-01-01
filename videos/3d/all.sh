cd $MOE_SCR
for f in "$@"; do bl/bin/python f3d/films.py $f fr/$f 2>&1 | grep -A8 "Traceback\|Error:" ; echo "$f done $(ls fr/$f | wc -l)"; done
