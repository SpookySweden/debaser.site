#!/bin/sh
# Sends commands to the fleet and brings the pictures home: go.sh <group> <folder> "cmd" "cmd" ...   (the folder is made new)
g=$1; f=$2; shift 2
t="Temp/ground-styles/$g.txt"
node scripts/fleet.cjs "$g" --keep Temp/ground-styles/out -- "$@" > "$t" 2>&1; code=$?
grep -E "^(FAIL|fleet)|error|Error" "$t" | cut -c1-220
id=$(grep -o "runs/[0-9]*" "$t" | tail -1 | cut -d/ -f2)
rm -rf "./Temp/ground-styles/in-$g"; mkdir -p "Temp/ground-styles/in-$g" "$f"
for n in 1 2 3; do gh run download "$id" -R SpookySweden/debaser.site -D "Temp/ground-styles/in-$g" && break; sleep 5; done
find "Temp/ground-styles/in-$g" -type f \( -name '*.png' -o -name '*.json' \) -exec cp {} "$f/" \;
echo "fleet exit $code, $(ls "$f" | grep -c png) pictures" | tee -a "$t"
