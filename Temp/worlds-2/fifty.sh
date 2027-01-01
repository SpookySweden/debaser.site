#!/bin/sh
# The fifty, drawn four at a time and laid on a sheet: sh Temp/worlds-2/fifty.sh <folder> <switches | all | none> [plain | turned]
for p in 0 1 2 3; do node Temp/worlds-2/draw.cjs "$1" $p 4 "$2" "" 240 "${3:-plain}" > "$1.$p.log" 2>&1 & done; wait
cat "$1".?.log | grep -v ' ms$'; mkdir -p "$1/sheet"; node Temp/fifty-worlds/sheet.cjs "$1" "$1/sheet" | head -3
