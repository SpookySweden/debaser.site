#!/bin/sh
# The fifty with the paper worlds in it (draw.cjs' folder, out).
for p in 0 1 2 3; do node Temp/world-pasts/fifty-paper.cjs $1 $2 $p 4 > /dev/null & done; wait; node Temp/fifty-worlds/sheet.cjs $2 $2 | head -3
