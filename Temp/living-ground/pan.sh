#!/bin/bash
# The dried sea's proofs, its plant and its pictures on the fleet; answers into out6.
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out6; mkdir -p $O; rm -rf $O/raw
node scripts/fleet.cjs LIVING-GROUND --minutes 15 --keep $R/out/pan -- "node $R/pan.cjs --out $R/out/pan" "node $R/pan.cjs --plant --out $R/out/pan" "node $R/draw.cjs --scenes pan --out $R/out/pan" > $O/fleet.txt 2>&1
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-200
ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2)
timeout 120 gh run download "$ID" -D $O/raw < /dev/null
for f in $O/raw/*/*; do cp "$f" $O/; done
for f in $O/pan.txt $O/pan-plant.txt; do [ -f $f ] && { echo "== $f"; cut -c1-420 $f; }; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+" $f | head -6 | cut -c1-200; done
ls $O
