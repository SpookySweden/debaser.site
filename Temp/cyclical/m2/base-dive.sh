#!/bin/sh
# Is the dive drive's failure M2's? The same drive with M2's app files at 532a609d (quiet.ts set aside), then everything restored.
cd "$(dirname "$0")/../../.."
K=Temp/cyclical/m2/keep; rm -rf $K; mkdir -p $K/app
FILES="app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/readout.ts app/components/backdrops/CyclicalReadout.tsx app/globals.css"
for f in $FILES; do mkdir -p $K/$(dirname $f); cp $f $K/$f; git show 532a609d:$f > $f; done
mv app/lib/backdrops/cyclical/quiet.ts $K/quiet.ts
node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs --dive-only 2>&1 | grep -E "FAILED|drive-cyclical:|ruler" | head -4 | cut -c1-300
for f in $FILES; do cp $K/$f $f; done; mv $K/quiet.ts app/lib/backdrops/cyclical/quiet.ts; rm -rf $K
git status --short app/
