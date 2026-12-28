W=/tmp/claude-0/s/950949881498/scratchpad/lock/w; I=/tmp/claude-0/s/950949881498/scratchpad/inst; cd $W
cp $I/box-setup.exe wp/drive_c/; rm -rf "wp/drive_c/users/root/AppData/Roaming/Adobe/CEP/extensions/tv.madtomato.moe.animate"
(TO=30 ./w.sh wine 'C:\box-setup.exe' >/dev/null 2>&1 &); sleep 4; DISPLAY=:97 import -window root b1.png
ffmpeg -loglevel error -y -f x11grab -framerate 25 -draw_mouse 0 -video_size 680x420 -i :97+210,190 -t 4.6 -c:v libx264 -crf 16 -pix_fmt yuv420p b.mp4 & sleep .5; python3 $I/click.py 798 450; wait %1 2>/dev/null; wait
DISPLAY=:97 import -window root b3.png; find "wp/drive_c/users/root/AppData/Roaming/Adobe/CEP/extensions/tv.madtomato.moe.animate" -type f | wc -l
ffmpeg -loglevel error -y -ss 1.2 -i b.mp4 -frames:v 1 b2.png; convert b1.png b2.png b3.png +append -resize 1650x bb.png

for t in 0.3 0.9 1.2 1.6 2.0 2.4; do ffmpeg -loglevel error -y -ss $t -i b.mp4 -frames:v 1 t$t.png; done; montage t0.3.png t0.9.png t1.2.png t1.6.png t2.0.png t2.4.png -tile 3x -geometry 520x+4+4 m.png
mkdir -p chk && cp -r "wp/drive_c/users/root/AppData/Roaming/Adobe/CEP/extensions/tv.madtomato.moe.animate" chk/i$$; ./w.sh wine ZXPSignCmd.exe -verify chk/i$$ 2>&1 | tail -1
