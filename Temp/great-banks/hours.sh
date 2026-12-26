#!/usr/bin/env bash
# The rehearsal's two bad banks seen again: bash Temp/great-banks/hours.sh OUT "<universe> <minutes>" ...      the landing chosen on the land without a great river's width (hours-near's rule: the first 7-near.cjs), then the same river on the land with it.
set -uo pipefail
cd "$(dirname "$0")/../.."; ROOT=$PWD; O=$ROOT/$1; shift; mkdir -p "$O"; export LAND_HANDS=4; ME=$(git rev-parse HEAD); git fetch -q --unshallow origin 2>/dev/null; git fetch -q origin claude/land-for-all:refs/remotes/origin/claude/land-for-all claude/bones-day:refs/remotes/origin/claude/bones-day; git config user.email a@b; git config user.name bench
D=$ROOT/../hours; git worktree add -q --detach "$D" origin/claude/land-for-all && ln -s "$ROOT/node_modules" "$D/node_modules"; cd "$D"; git merge --no-edit -q "$ME" || { git status --short | grep -E '^(UU|AA)'; exit 1; }
node -e 'const fs=require("fs");for(const m of [60,10]){const f=`Temp/land-for-all/day-${m}.json`;if(fs.existsSync(f)){const d=JSON.parse(fs.readFileSync(f));fs.writeFileSync(f,JSON.stringify({...d,worlds:{}}));}}'
git show 61a26ccd8:Temp/bones-day/7-near.cjs > /tmp/near.cjs; node /tmp/near.cjs "$D" || echo "the chooser is as it is here"
SW=app/lib/backdrops/starfieldplus/terrain/grown/bones-switch.ts
for u in "$@"; do set -- $u; for k in was now; do sed -i "s/wide: \(true\|false\) as boolean/wide: $([ $k = now ] && echo true || echo false) as boolean/" $SW; rm -rf Temp/round-ground/out Temp/land-record/out; [ $k = was ] && node Temp/land-for-all/choose.cjs $1 --minutes $2 > "$O/$1-choose.txt" 2>&1; node Temp/land-for-all/look.cjs $1 --minutes $2 --from 160,bank > "$O/$1-$k.txt" 2>&1; echo "$1 $k ended $?"; for f in Temp/land-for-all/out/stills/$2-$1-*.png; do cp "$f" "$O/$k-$(basename "$f")"; done; done; done
