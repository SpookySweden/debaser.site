#!/bin/sh
# M2 words: the readout check green, then the spec's plant (the loner reads a cluster member's lonely) must turn it red.
cd "$(dirname "$0")/../../.."
run() { npm run -s checks -- --only "$1" 2>&1 | grep -E "checks passed|FAIL|AssertionError" | head -3; }
echo "== green"; run check-cyclical-readout
Q=app/lib/backdrops/cyclical/quiet.ts; cp $Q $Q.keep
sed -i 's/  const at = systems\[k\];/  const at = systems[0];/' $Q; grep -c "const at = systems\[0\]" $Q
echo "== plant: a cluster member's lonely at the loner (must be red)"; run check-cyclical-readout
cp $Q.keep $Q; rm $Q.keep
git status --short
