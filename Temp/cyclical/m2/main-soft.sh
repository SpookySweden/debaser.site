#!/bin/sh
# main's own files and dive check, every claim logged (none stopping the rest), then restored.
cd "$(dirname "$0")/../../.."
K=Temp/cyclical/m2/keep; rm -rf $K; mkdir -p $K
FILES="Temp/check-cyclical-dive.cjs app/components/backdrops/CyclicalReadout.tsx app/globals.css app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/readout.ts app/lib/backdrops/cyclical/sim.ts"
for f in $FILES; do mkdir -p $K/$(dirname $f); cp $f $K/$f; git show origin/main:$f > $f; done
mv app/lib/backdrops/cyclical/quiet.ts $K/quiet.ts
CYCLICAL_SPEED=off npm run -s checks -- --only check-cyclical-dive 2>&1 | grep -E "FAIL|passed" | head -2 | cut -c1-120
sed -i "106s/^  assert.ok(condition, message);/  if (!condition) { console.log('SOFT-RED ' + String(message).slice(0, 110)); return; } assert.ok(condition, message);/" Temp/check-cyclical-dive.cjs
CYCLICAL_SPEED=off node Temp/check-cyclical-dive.cjs 2>&1 | grep -E "SOFT-RED|Error|held" | head -12 | cut -c1-200
for f in $FILES; do cp $K/$f $f; done; mv $K/quiet.ts app/lib/backdrops/cyclical/quiet.ts; rm -rf $K
npm run -s checks -- --only check-structure 2>&1 | grep -E "FAIL|passed" | head -2 | cut -c1-200
git status --short app/ Temp/check-cyclical-dive.cjs
