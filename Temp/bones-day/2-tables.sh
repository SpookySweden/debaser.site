#!/usr/bin/env bash
# Step 2: what the coarse land is told of steep ground, measured anew: `steep-table.ts` whole. The switches must be on (1-switch.cjs on).
#   bash Temp/bones-day/2-tables.sh [helpers=4]      a run that is there already isn't made again: delete Temp/land-record/out to begin anew
set -euo pipefail
cd "$(dirname "$0")/../.."; O=Temp/land-record/out; mkdir -p $O; H=${1:-4}; T0=$(date +%s)
node Temp/bones-day/1-switch.cjs look | grep -q "false" && { echo "a switch is off"; exit 1; }
jobs() { # the dear ones first, so that no helper is left with a long one at the end
  for w in temperate:3 temperate:0 temperate:11 temperate:6 ocean:1 ocean:2 desert:2 desert:5 temperate:2 temperate:7 desert:0 ocean:4; do f=$O/${w/:/-}; [ -f $f.json ] || echo "$w 40 all"; done
  for w in temperate:3 temperate:0 temperate:11 temperate:6 ocean:1 ocean:2 desert:2 desert:5 temperate:2 temperate:7 desert:0 ocean:4; do f=$O/${w/:/-}; [ -f $f-hills.json ] || echo "$w 24 hills"; done
  for w in temperate:3 temperate:0 temperate:11 temperate:6 ocean:1 desert:2 temperate:2 temperate:7; do [ -f $O/dug-${w/:/-}-great.json ] || echo "$w 16 great"; done
}
# (A job the machine kills for want of memory mustn't take the rest with it: what is lacking afterwards is made in a second and a third round. Three helpers of up to 1 GB each, and a board beside them, are as much as 16 GB hold.)
for round in 1 2 3; do [ -z "$(jobs)" ] && break; jobs | xargs -P "$H" -L 1 sh -c 'node --max-old-space-size=3000 Temp/bones-day/2-sample.cjs "$@" || echo "LOST $*"' sample; done
[ -z "$(jobs)" ] || { echo "still lacking:"; jobs; exit 1; }
echo "grown in $(( $(date +%s) - T0 )) s"
node Temp/land-record/fit.cjs --write --plant      # rock, soil, hanging woods, cuts; the last four worlds only judge
node Temp/land-record/fit-dug.cjs --write          # after the other, for that writes the file whole
echo "tables in $(( $(date +%s) - T0 )) s"
