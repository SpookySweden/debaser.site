#!/bin/sh
# Sends each command to a computer of its own at GitHub and fetches what they keep (they write into Temp/bh-out). sh Temp/black-holes/go.sh <GROUP> <folder to fetch into> "node ..." "node ..."
G=$1; O=$2; shift 2; L=Temp/fleet/$G.txt
node scripts/fleet.cjs $G --single --no-main --minutes 15 --keep Temp/bh-out -- "$@" > $L 2>&1; grep -E "^(ok|FAIL|fleet)" $L | cut -c1-200
R=$(grep -o "runs/[0-9]*" $L | tail -1 | cut -d/ -f2); mkdir -p "$O"; for k in 1 2 3; do gh run download $R -R SpookySweden/debaser.site -D "$O" && break; sleep 3; done
D=$(ls -dt Temp/fleet/$G-* | head -1); grep -ahE "holes shown|half widths|Error|two rules|BENT|NEAR|FED|FLOWS|COST" $D/*.log | sed "s/^[0-9TZ:.-]* //" | cut -c1-700 | head -60; find "$O" -type f
