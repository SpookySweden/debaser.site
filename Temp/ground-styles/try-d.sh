#!/bin/sh
# Piece D's own files with the mends (c-try.cjs), on the fleet: try-d.sh <group> <folder> <ways> <view> ...
g=$1; f=$2; w=$3; shift 3
D=b54dd7c8ff2d7dfe91878db8a9420403b0bae110; T=app/lib/backdrops/starfieldplus/terrain
n=$#; for v in "$@"; do set -- "$@" "echo $v && cp Temp/ground-styles/c-try.cjs /tmp/c-try.cjs && git fetch -q --depth 1 origin $D && git checkout -q $D -- app Temp docs && rm -f $T/ground-style.ts $T/ground-looks.ts $T/ground-near.ts $T/ground-paper2.ts && cp /tmp/c-try.cjs Temp/ground-styles/c-try.cjs && node Temp/ground-styles/c-try.cjs $v $w $X"; done
shift $n
sh Temp/ground-styles/go2.sh "$g" "$f" "$@"
