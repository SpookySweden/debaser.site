#!/bin/bash
# Ice on LAND BY RAIN 3's own land: its numbers and its pictures on the fleet; answers into out11.
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out11; mkdir -p $O; rm -rf $O/raw
P="git fetch -q --depth 1 origin claude/land-by-rain-3 && git worktree add -q --detach ../other FETCH_HEAD && ln -s \$PWD/node_modules ../other/node_modules && export OTHER=\$PWD/../other"
node scripts/fleet.cjs LIVING-ICE --minutes 15 --keep $R/out/pan -- "$P && node $R/ice2.cjs --out $R/out/pan" "$P && node $R/draw.cjs --scenes ${1:-icelands,oldice,icelands2} --most 3 --out $R/out/pan" > $O/fleet.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-60; ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2); timeout 120 gh run download "$ID" -D $O/raw < /dev/null; for f in $O/raw/*/*; do [ -f "$f" ] && cp "$f" $O/; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+" $f | head -8 | cut -c1-240; done; cat $O/ice2.txt
