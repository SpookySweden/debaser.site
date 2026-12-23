#!/bin/bash
# Ice: its numbers and its two pictures on the fleet; answers into out11.
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out11; mkdir -p $O; rm -rf $O/raw
node scripts/fleet.cjs LIVING-ICE --minutes 15 --keep $R/out/pan -- "node $R/ice2.cjs --out $R/out/pan" "node $R/draw.cjs --scenes icelands,oldice --out $R/out/pan" > $O/fleet.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-160; ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2); timeout 120 gh run download "$ID" -D $O/raw < /dev/null; for f in $O/raw/*/*; do [ -f "$f" ] && cp "$f" $O/; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+" $f | head -8 | cut -c1-240; done; cat $O/ice2.txt
