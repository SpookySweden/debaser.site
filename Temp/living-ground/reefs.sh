#!/bin/bash
# Reefs: numbers and pictures on the fleet; answers into out17.
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out17; mkdir -p $O; rm -rf $O/*
node scripts/fleet.cjs LIVING-REEFS --minutes 12 --keep $R/out/pan -- "node $R/reefs.cjs --out $R/out/pan" > $O/fleet.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-90; ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2); timeout 120 gh run download "$ID" -D $O/raw < /dev/null; for f in $O/raw/*/*; do [ -f "$f" ] && cp "$f" $O/; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+" $f | head -6 | cut -c1-240; done; [ -f $O/reefs.txt ] && cat $O/reefs.txt
