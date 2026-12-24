#!/bin/sh
# The film of the way in. sh Temp/WEB-HAIRS/film.sh <folder for frames> <out.mp4>
here=$(dirname "$0"); mkdir -p "$1"
for h in 0 1 2 3; do node --max-old-space-size=2600 "$here/film.cjs" "$1" --hand $h --hands 4 & done; wait
ffmpeg -v error -y -framerate 20 -i "$1/%04d.png" -c:v libx264 -crf 31 -preset slow -pix_fmt yuv420p -movflags +faststart "$2"
