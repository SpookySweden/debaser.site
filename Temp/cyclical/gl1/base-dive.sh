#!/bin/sh
# Is the dive step's failure GL1's? The same drive on HEAD's app files (surroundings.ts set aside), then everything restored.
cd "$(dirname "$0")/../../.."
K=Temp/cyclical/gl1/keep; rm -rf $K; mkdir -p $K
FILES="app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/readout.ts app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/rails.ts app/lib/backdrops/cyclical/fated.ts scripts/drive-cyclical.cjs"
for f in $FILES; do mkdir -p $K/$(dirname $f); cp $f $K/$f; git show HEAD:$f > $f; done
mv app/lib/backdrops/cyclical/surroundings.ts $K/surroundings.ts
node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs --dive-only 2>&1 | grep -E "FAILED|drive-cyclical:|ruler|CYCLE [0-9]+ ·|through a" | head -5 | cut -c1-300
for f in $FILES; do cp $K/$f $f; done; mv $K/surroundings.ts app/lib/backdrops/cyclical/surroundings.ts; rm -rf $K
git status --short app/ scripts/
