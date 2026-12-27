#!/bin/bash
# final.sh: both languages, straight from the film frames. Two pieces at a time.
cd /tmp/claude-0/s/950949881498/scratchpad/three
OUT=/tmp/claude-0/s/950949881498/scratchpad/MOE-Psst-film; mkdir -p $OUT out
for s in "s1 132" "s2 132" "s3 120" "s4 112" "s5 116" "s6 120"; do set -- $s; n=$(ls film/fr | grep -c "^$1_"); [ "$n" = "$2" ] || { echo "MISSING $1 $n/$2"; exit 1; }; done
[ -f ../qvid/rm/public/p/s6_0118.jpg ] || ./fr2p.sh s1 s2 s3 s4 s5 s6
python3 sndf.py &
(cd ../qvid/rm; npx remotion bundle src/psst.tsx --out-dir out/bpG --log=error >/dev/null 2>&1); wait
T=$(python3 -c "import json;print(sum(d for _,d in json.load(open('film/script.json'))['shots']))"); H=$((T/2))
for L in AR EN; do l=${L,,}
 for p in "a 0 $((H-1))" "b $H $((T-1))"; do set -- $p; (cd ../qvid/rm; npx remotion render out/bpG P-$L ../../three/out/$L-$1.mp4 --frames=$2-$3 --codec=h264 --crf=10 --x264-preset=fast --pixel-format=yuv420p --color-space=bt709 --image-format=jpeg --jpeg-quality=97 --muted --concurrency=2 --log=error 2>&1 | grep -v -i "memory\|docker") & done; wait
 printf "file '%s-a.mp4'\nfile '%s-b.mp4'\n" $L $L > out/$L.txt
 F=$OUT/MOE-Psst-33s-$L-9x16.mp4
 ffmpeg -v error -y -f concat -safe 0 -i out/$L.txt -i film/${l}n.wav -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 320k -shortest -movflags +faststart $F
 echo "$L frames $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height -of csv=p=0 $F) of $T, $(du -h $F | cut -f1), $(ffmpeg -hide_banner -i $F -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):" | tail -2 | tr -s ' ' | tr '\n' ' ')"
done; echo ALLDONE
