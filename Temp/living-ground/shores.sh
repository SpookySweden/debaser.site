#!/bin/bash
# Shores and roots on LAND BY RAIN's own land: numbers (roots off, roots on) and pictures; answers into out15. shores.sh [scenes]
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out15; mkdir -p $O; rm -rf $O/raw; S=${1:-newdelta,newdelta2,seacliff,roots}
P="git fetch -q --depth 1 origin claude/land-by-rain-3 && git worktree add -q --detach ../other FETCH_HEAD && ln -s \$PWD/node_modules ../other/node_modules && export OTHER=\$PWD/../other"
node scripts/fleet.cjs LIVING-SHORES --minutes 18 --keep $R/out/pan -- "$P && node $R/shores.cjs --out $R/out/pan" "$P && ROOTS=1 node $R/shores.cjs --out $R/out/pan" "$P && node $R/draw.cjs --scenes $S --most 4 --out $R/out/pan" "$P && ROOTS=1 node $R/draw.cjs --scenes roots --out $R/out/pan && mv $R/out/pan/roots-near.png $R/out/pan/rootson-near.png && mv $R/out/pan/roots-high.png $R/out/pan/rootson-high.png" > $O/fleet.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-60; ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2); timeout 120 gh run download "$ID" -D $O/raw < /dev/null; for f in $O/raw/*/*; do [ -f "$f" ] && cp "$f" $O/; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+" $f | head -6 | cut -c1-240; done; cat $O/shores.txt; echo; cat $O/shores-roots.txt
