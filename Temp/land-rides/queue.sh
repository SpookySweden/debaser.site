#!/usr/bin/env bash
# One piece's ride jobs, one after another, each through the lane to the laptop. Args: name was now kind first last
cd "$(dirname "$0")/../.." || exit 1
LANE="C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383/heavy-step.cjs"
name=$1 was=$2 now=$3 kind=$4
for n in $(seq "$5" "$6"); do
  node "$LANE" LAND --old-new --on laptop -- node Temp/land-rides/ride.cjs --was "$was" --now "$now" --kind "$kind" --pairs 2 > "Temp/land-rides/logs/$name-$n.log" 2>&1
  echo "$name-$n: exit $? pairs $(grep -c '^PAIR' "Temp/land-rides/logs/$name-$n.log")"
done
node Temp/worlds-let-go/cost.cjs --sum Temp/land-rides/logs/$name-*.log
