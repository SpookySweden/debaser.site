#!/bin/sh
# BEFORE beside NEW, at full size: pairs.sh <a copy of main's code> <out folder>. Five hours (1:48, 9:00, 30:00, 39:00, 46:48), four windows, a brown page and a near-black one.
AT=0.03,0.15,0.5,0.65,0.78
mkdir -p "$2"
for s in 1920x1080 2400x1290 3440x1440 1000x1400; do for t in tigerbread-crumb signal; do echo "$s $t"; done; done | xargs -P2 -L1 sh -c '
node Temp/NO-BARS/still.cjs "$1/before" --root "$0" --size $2 --theme $3 --at '$AT' > /dev/null
node Temp/NO-BARS/still.cjs "$1/new" --size $2 --theme $3 --at '$AT' > /dev/null' "$1" "$2"
for f in "$2"/new/*.png; do n=$(basename "$f"); ffmpeg -v error -y -i "$2/before/$n" -i "$f" -filter_complex "[0]pad=iw+16:ih:0:0:white[a];[a][1]hstack,split[x][y];[x]palettegen=max_colors=255:reserve_transparent=0[p];[y][p]paletteuse=dither=none" -compression_level 9 "$2/$n"; done
rm -r "$2/before" "$2/new"
