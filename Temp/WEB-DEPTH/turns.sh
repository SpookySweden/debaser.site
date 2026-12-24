#!/bin/sh
# The turns at 5:00, 15:00 and 36:00, whole and cut open, one after another in one film. sh Temp/WEB-DEPTH/turns.sh <out.mp4>
set -e; T=$(mktemp -d)
for m in 5 15 27 36; do node Temp/WEB-DEPTH/film.cjs $T/$m-a.mp4 --turn 1 --minute $m & node Temp/WEB-DEPTH/film.cjs $T/$m-b.mp4 --turn 1 --minute $m --cut 1 & wait; printf "file '%s'\nfile '%s'\n" $T/$m-a.mp4 $T/$m-b.mp4 >> $T/list; done
ffmpeg -v error -y -f concat -safe 0 -i $T/list -c:v libx264 -crf 18 -maxrate 2600k -bufsize 5200k -pix_fmt yuv420p -movflags +faststart "$1"; rm -r $T; ls -la "$1"
