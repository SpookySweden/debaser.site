#!/bin/bash
# Runs a bench file against another lane's code: on the fleet, that lane's branch is laid beside this one. other.sh <group> <branch> <file.cjs> <answers folder>
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/$4; mkdir -p $O; rm -rf $O/raw
J="git fetch -q --depth 1 origin $2 && git worktree add -q --detach ../other FETCH_HEAD && ln -s \$PWD/node_modules ../other/node_modules && node $R/$3 ../other --out $R/out/pan"
node scripts/fleet.cjs $1 --minutes 20 --keep $R/out/pan -- "$J" > $O/fleet-$1.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet-$1.txt | cut -c1-160
ID=$(grep -oE 'runs/[0-9]+' $O/fleet-$1.txt | tail -1 | cut -d/ -f2); timeout 120 gh run download "$ID" -D $O/raw < /dev/null
for f in $O/raw/*/*; do [ -f "$f" ] && cp "$f" $O/; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet-$1.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+|fatal" $f | head -8 | cut -c1-240; done
