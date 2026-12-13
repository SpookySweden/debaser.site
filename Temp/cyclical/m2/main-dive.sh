#!/bin/sh
# Is "= over the same dot dives again" red on main? main's own app files and drive, then everything restored.
cd "$(dirname "$0")/../../.."
K=Temp/cyclical/m2/keep; rm -rf $K; mkdir -p $K
FILES="app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/readout.ts app/components/backdrops/CyclicalReadout.tsx app/globals.css scripts/drive-cyclical.cjs"
for f in $FILES; do mkdir -p $K/$(dirname $f); cp $f $K/$f; git show origin/main:$f > $f; done
mv app/lib/backdrops/cyclical/quiet.ts $K/quiet.ts
node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs --dive-only 2>&1 | grep -E "FAILED|drive-cyclical:" | head -3 | cut -c1-300
for f in $FILES; do cp $K/$f $f; done; mv $K/quiet.ts app/lib/backdrops/cyclical/quiet.ts; rm -rf $K
git status --short app/ scripts/
