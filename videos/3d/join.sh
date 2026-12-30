# pictures + words + sound -> one film
cd $MOE_SCR; mkdir -p out3d; f=$1; L=$(ls fr/$f/*.jpg | wc -l); S=$(python3 -c "print($L/30)"); bl/bin/python f3d/sound.py $f $S out3d/$f.wav
ffmpeg -v error -y -framerate 30 -i fr/$f/%04d.jpg -framerate 30 -i wd/$f/%04d.png -i out3d/$f.wav -filter_complex "[0]scale=1080:1920:flags=lanczos,unsharp=5:5:0.35[a];[a][1]overlay=0:0:format=auto,noise=alls=2:allf=t,format=yuv420p[v]" -map "[v]" -map 2 -frames:v $L -c:v libx264 -preset slow -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart out3d/$2.mp4
