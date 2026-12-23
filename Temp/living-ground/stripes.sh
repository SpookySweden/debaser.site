#!/bin/bash
# The stripes' proofs, both plants and the picture on the fleet (one job: the fleet is full); answers into out7.
cd "$(git rev-parse --show-toplevel)"; R=Temp/living-ground; O=$R/out7; mkdir -p $O; rm -rf $O/raw
S="node $R/stripes.cjs --out $R/out/pan"
node scripts/fleet.cjs LIVING-STRIPES --minutes 12 --keep $R/out/pan -- "$S; A=\$?; $S --plant way; B=\$?; $S --plant face; C=\$?; echo real \$A way \$B face \$C; [ \$A = 0 ] && [ \$B = 0 ] && [ \$C = 0 ]" > $O/fleet.txt 2>&1 < /dev/null
grep -E "^(FAIL|ok|fleet)" $O/fleet.txt | cut -c1-200
ID=$(grep -oE 'runs/[0-9]+' $O/fleet.txt | tail -1 | cut -d/ -f2)
timeout 120 gh run download "$ID" -D $O/raw < /dev/null
for f in $O/raw/*/*; do cp "$f" $O/; done
for f in $O/stripes*.txt; do echo "== $f"; cat $f; echo; done
for f in $(grep -oE 'Temp/fleet/[^ ]+\.log' $O/fleet.txt); do grep -E "Error:|living-ground/[a-z0-9-]+\.cjs:[0-9]+|^real" $f | head -6 | cut -c1-200; done
