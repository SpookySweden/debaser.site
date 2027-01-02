#!/usr/bin/env bash
# The page built at GitHub for another computer to ride (laptop.cjs), and looked at once there.   bash Temp/one-in-hand/made.sh <name> [the branch or commit whose site code it has]
cd "$(dirname "$0")/../.." || exit 2
name="${1:-page}"; if [ -n "$2" ]; then git fetch -q --depth 1 origin "$2" && git checkout -q FETCH_HEAD -- app || exit 2; fi
rm -rf .next; node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built --ways off --rounds 1 --seconds 5 --warm 5 --window 480x270 | tee made.log; grep -q "^HAND 3950" made.log || { echo "NOT MADE: the page was not built, or did not draw"; exit 1; }
mkdir -p Temp/shots && { echo "$name ${2:-HEAD}"; echo "meetings once: $(grep -c askedOf app/lib/backdrops/cyclical/pair-map.ts)"; echo "step once: $(grep -c AGAIN_MS app/lib/backdrops/cyclical/sim.ts)"; echo "by beats: $(grep -c missedOf app/lib/backdrops/cyclical/governor.ts)"; echo "dots first: $(grep -c mayGrow app/lib/backdrops/cyclical/sim.ts)"; } > Temp/shots/"$name".txt
tar -czhf Temp/shots/"$name".tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts && ls -l Temp/shots/"$name".tgz && cat Temp/shots/"$name".txt
