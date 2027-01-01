#!/bin/sh
# The same fifty, as the site has them and with a switch on (four at a time), and their two sheets. sh Temp/fifty-worlds/both.sh <folder> <switches, e.g. PASTS.on> [after: only the new ones]
F=$1; mkdir -p $F/before $F/after
if [ "$3" != after ]; then for p in 0 1 2 3; do node Temp/fifty-worlds/draw.cjs $F/before $p 4 > $F/before-$p.log 2>&1 & done; wait; node Temp/fifty-worlds/sheet.cjs $F/before $F/before; fi
for p in 0 1 2 3; do SWITCH_ON=$2 node Temp/fifty-worlds/draw.cjs $F/after $p 4 > $F/after-$p.log 2>&1 & done; wait; node Temp/fifty-worlds/sheet.cjs $F/after $F/after; grep -h FAILED $F/*.log
