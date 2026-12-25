#!/bin/sh
# The four galaxies at once: sh Temp/INTO-THE-ROPE/all.sh <folder for what they say> [options]
o=$1; shift; mkdir -p "$o"; for i in 0 1 2 3; do node --max-old-space-size=3500 "$(dirname "$0")/bend.cjs" --only $i "$@" > "$o/b$i.txt" 2>&1 & done; wait; sed -n 1,4p "$o/b0.txt"; for i in 0 1 2 3; do grep -A40 "^galaxy\|Error" "$o/b$i.txt"; done
