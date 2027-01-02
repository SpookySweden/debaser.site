#!/bin/sh
# Steps to GitHub's computers, what they said, and their pictures into Temp/shots/<name>. sh Temp/SUN-FACES/send.sh <name> [fleet flags] -- "step" "step" ...
N=$1; shift; L=Temp/shots/$N.log
node scripts/fleet.cjs SUN-FACES-$N --keep Temp/shots "$@" > "$L" 2>&1
grep "^ok\|FAIL\|RED\|passed\|refused\|Error" "$L" | cut -c1-200
U=$(grep -o "https://github.com/[^/]*/[^/]*/actions/runs/[0-9]*" "$L" | tail -1); rm -rf "Temp/shots/$N"
[ -n "$U" ] && { timeout 120 gh run download "${U##*/}" -R "$(echo "$U" | cut -d/ -f4,5)" -D "Temp/shots/$N" || timeout 120 gh run download "${U##*/}" -R "$(echo "$U" | cut -d/ -f4,5)" -D "Temp/shots/$N"; }
ls -td Temp/fleet/SUN-FACES-$N* | head -1
