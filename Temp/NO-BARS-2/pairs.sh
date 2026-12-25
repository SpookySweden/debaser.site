#!/bin/sh
# BEFORE beside NEW, at full size: pairs.sh <a copy of main's code> <out folder> [windows]. Five hours (1:48, 9:00, 30:00, 39:00, 46:48), a brown page and a near-black one. One process a window, page and side, four at a time.
AT=0.03,0.15,0.5,0.65,0.78
mkdir -p "$2"
for s in ${3:-1920x1080 2400x1290 3440x1440 1000x1400}; do for t in tigerbread-crumb signal; do echo "before $1 $s $t"; echo "new . $s $t"; done; done | xargs -P4 -L1 sh -c 'node Temp/NO-BARS-2/still.cjs "$0/$1" --root "$2" --size $3 --theme $4 --at '$AT' > /dev/null || echo "failed: $1 $3 $4"' "$2"
ls "$2/new" | xargs -P4 -I{} ffmpeg -v error -y -i "$2/before/{}" -i "$2/new/{}" -filter_complex "[0]pad=iw+16:ih:0:0:white[a];[a][1]hstack,split[x][y];[x]palettegen=max_colors=255:reserve_transparent=0[p];[y][p]paletteuse=dither=none" -compression_level 9 "$2/{}"
