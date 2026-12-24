#!/bin/bash
# Every place, three ways, on one page, four at a time: Temp/TO-SCALE/all.sh <copy> <out folder> <brown|black> [places]
cd "$(dirname "$0")/../.."
for a in ${4:-web deep galaxy heart gulf system arrive orbit ground}; do for b in today true readable; do echo "$a $b"; done; done |
  xargs -P4 -L1 bash -c 'timeout 200 node Temp/TO-SCALE/bench.cjs "$0" "$1" "$3" "$4" "$2" 2>&1 | grep -E "Error|empty" | head -2' "$1" "$2" "$3"
