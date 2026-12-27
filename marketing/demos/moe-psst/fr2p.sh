#!/bin/bash
# fr2p.sh s1 s2 ...: rendered frames (720x1280) to film frames (1080x1920)
cd /tmp/claude-0/s/950949881498/scratchpad/three
for s in "$@"; do ffmpeg -v error -y -start_number 0 -i film/fr/${s}_%04d.png -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0,format=yuvj444p" -q:v 2 -start_number 0 ../qvid/rm/public/p/${s}_%04d.jpg; echo "$s $(ls ../qvid/rm/public/p | grep -c "^${s}_")"; done
