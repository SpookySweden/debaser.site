#!/usr/bin/env bash
# The measure that decides (FEEDBACK.md, 19:47Z): the worlds of the hour, each once without and once with the bones, THE LANDING CHOSEN ANEW BOTH TIMES by claude/land-for-all's own rule; 3 km, 700 m, 160 m and the bank.
#   bash Temp/bones-day/7-hours.sh <folder for two copies> <commit with the bones>      into <folder>/off and <folder>/on, Temp/land-for-all/out/stills
# 523 keeps its dealt world and river (the bench finds the bank anew beside it): that one is to be compared as the same place.
# "Without" is claude/land-for-all as it is; "with" is the same and the commit joined. THE DAY'S DEALT LIST IS EMPTIED in both (day-60.json): it hands out a landing of the old land without a word, and the chooser is never asked.
set -uo pipefail
cd "$(dirname "$0")/../.."; ROOT=$PWD; D=$1; BONES=$2; mkdir -p "$D"
for k in off on; do git worktree add -q --detach "$D/$k" origin/claude/land-for-all; ln -s "$ROOT/node_modules" "$D/$k/node_modules"; (cd "$D/$k"; if [ $k = on ]; then git merge --no-edit -q "$BONES" || { echo "BY HAND: join $BONES in $D/on (git diff), commit, and run this again without the loop above"; exit 1; }; fi; node -e 'const fs=require("fs");for(const m of [60,10]){const f=`Temp/land-for-all/day-${m}.json`;if(fs.existsSync(f)){const d=JSON.parse(fs.readFileSync(f)),k=d.worlds[523];fs.writeFileSync(f,JSON.stringify({...d,worlds:m===60&&k?{523:k}:{}}));}}') || exit 1; done
for k in off on; do node "$ROOT/Temp/bones-day/7-near.cjs" "$D/$k"; done; node "$ROOT/Temp/bones-day/7-old-place.cjs" "$D/on" 523 60
export LAND_HANDS=4
for u in "523 60" "3010 10" "501 60" "502 60" "503 60"; do set -- $u; for k in off on; do cd "$D/$k"; t=$(date +%s); { [ -f Temp/land-for-all/out/chosen/$2-$1.json ] || node Temp/land-for-all/choose.cjs $1 --minutes $2 > "out-$1-choose.txt" 2>&1; } && node Temp/land-for-all/look.cjs $1 --minutes $2 --from 3000,700,160,bank > "out-$1-look.txt" 2>&1; e=$?; echo "$1 $k ended $e in $(( $(date +%s) - t )) s"; rm -rf Temp/round-ground/out/squares; done; done
