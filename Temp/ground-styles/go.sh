#!/bin/sh
# Sends commands to the fleet and brings the pictures home: go.sh <group> <folder> "cmd" "cmd" ...
g=$1; f=$2; shift 2
node scripts/fleet.cjs "$g" --keep Temp/ground-styles/out -- "$@" > "Temp/ground-styles/$g.txt" 2>&1; code=$?
grep -E "^(FAIL|fleet)|error|Error" "Temp/ground-styles/$g.txt" | cut -c1-220
id=$(grep -o "runs/[0-9]*" "Temp/ground-styles/$g.txt" | tail -1 | cut -d/ -f2)
mkdir -p "$f"; for n in 1 2 3; do gh run download "$id" -R SpookySweden/debaser.site -D "$f" && break; done
echo "fleet exit $code, $(find "$f" -name '*.png' | wc -l) pictures"
