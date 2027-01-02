#!/usr/bin/env bash
# The page of this very commit built at GitHub for the laptop to ride (laptop.cjs), with the true map's tables, and looked at once there, without the holes and with them.   bash Temp/one-in-hand/made.sh <name>
cd "$(dirname "$0")/../.." || exit 2
name="${1:-page}"
node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built --ways off --rounds 1 --seconds 5 --warm 5 --window 480x270 --at 3950:35.5 --search '?ending=1' | tee made.log; grep -q "^HAND 3950" made.log || { echo "NOT MADE: the page was not built, or did not draw"; exit 1; }
mkdir -p Temp/shots && { echo "$name $(git rev-parse --short HEAD)"; echo "bend made ahead: $(grep -c takeMade app/lib/backdrops/cyclical/one-hole.ts), dots the short way: $(grep -c layCells app/lib/backdrops/cyclical/one-hole.ts)"; echo "one grid: $(grep -c 'onLadder' app/lib/backdrops/cyclical/darkmatter.ts)"; echo "lean fire: $(grep -c readRun app/lib/backdrops/cyclical/own-fire.ts)"; echo "quick slide between grids: $(grep -c fine app/lib/backdrops/cyclical/slide.ts)"; } > Temp/shots/"$name".txt
tar -czhf Temp/shots/"$name".tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts public/truemap && ls -l Temp/shots/"$name".tgz && cat Temp/shots/"$name".txt
