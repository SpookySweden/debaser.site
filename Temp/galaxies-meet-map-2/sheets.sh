#!/bin/bash
# Before (left) beside after (right), three stages to a sheet: sheets.sh <folder of the stills> <folder for the sheets>
cd "$1"; mkdir -p "$2"
for v in spiral-spiral-map spiral-spiral-ride giant-spiral-map giant-spiral-ride; do
  n=0; set --  $(ls $v-*-before.png | sed 's/-before.png//')
  while [ $# -gt 0 ]; do
    n=$((n+1)); in=(); f=""; c=0
    for s in "${@:1:3}"; do in+=(-i $s-before.png -i $s-after.png); f+="[$((c*2))][$((c*2+1))]hstack[r$c];"; c=$((c+1)); done
    r=""; for ((q=0;q<c;q++)); do r+="[r$q]"; done
    if [ $c -gt 1 ]; then f+="${r}vstack=inputs=$c"; else f="[0][1]hstack"; fi
    ffmpeg -v error -y "${in[@]}" -filter_complex "$f" -frames:v 1 -update 1 "$OLDPWD_OUT$SHEETS/$v-$n.png"
    shift $(( $# < 3 ? $# : 3 ))
  done
done
