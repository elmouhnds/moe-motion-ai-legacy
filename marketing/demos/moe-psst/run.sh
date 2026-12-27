#!/bin/bash
cd "$(dirname "$0")"; export SM=5 W=720
for x in "s1 131" "s2 131" "s3 119" "s4 111" "s5 115" "s6 119"; do set -- $x; v/bin/python $1.py 0 $2 > $1.r.log 2>&1; echo "$1 $(ls film/fr | grep -c "^$1") $(grep -m1 Error $1.r.log)"; done; echo RDONE
