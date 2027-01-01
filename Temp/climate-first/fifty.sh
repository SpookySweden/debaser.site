#!/bin/sh
# The fifty, drawn four at a time and laid on a sheet: sh Temp/climate-first/fifty.sh <folder> <switches or none>
for p in 0 1 2 3; do node Temp/climate-first/draw.cjs "$1" $p 4 "$2" > "$1.$p.log" 2>&1 & done; wait
cat "$1".?.log | grep -v ' ms$'; ls "$1"/*.png | wc -l; mkdir -p "$1/sheet"; node Temp/fifty-worlds/sheet.cjs "$1" "$1/sheet"
