#!/bin/sh
# The film of 30 seconds, its pictures made in four parts side by side. sh Temp/WEB-DEPTH/film.sh <out.mp4>
set -e; O="$1"; node -e "require('./Temp/WEB-DEPTH/kit.cjs').grains(456, 27)" > /dev/null
for i in 0 1 2 3; do node Temp/WEB-DEPTH/film.cjs "$O" --part $i/4 & done; wait
cat "$O.0.raw" "$O.1.raw" "$O.2.raw" "$O.3.raw" | ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 384x216 -r 30 -i - -vf 'scale=iw*4:ih*4:flags=neighbor,format=yuv420p' -c:v libx264 -crf 16 -maxrate 6200k -bufsize 12400k -preset medium -movflags +faststart "$O"; rm "$O".?.raw; ls -la "$O"
