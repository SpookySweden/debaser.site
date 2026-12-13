#!/bin/sh
# C8 asks: green on both checks, then each plant must turn its check red; the files are put back after each.
cd "$(dirname "$0")/../../.."
run() { npm run -s checks -- --only "$1" 2>&1 | grep -E "checks passed|FAIL|not ok|AssertionError|Error:" | head -4; }
echo "== green"; run check-cyclical-phase; run check-cyclical-crowd-hookup
P=app/lib/backdrops/cyclical/phase-layer.ts; cp $P $P.keep
node -e "const fs=require('fs');let s=fs.readFileSync('$P','utf8');s=s.replace(\"// \`systems\` stays the galaxy's own\",\"values[KEY_SYSTEMS] = RANGES.systems.min; //\");fs.writeFileSync('$P',s)"
grep -c "values\[KEY_SYSTEMS\] = RANGES.systems.min" $P
echo "== plant A: unlit cut back to 20 (phase must be red)"; run check-cyclical-phase
cp $P.keep $P; rm $P.keep
D=app/lib/backdrops/cyclical/dive.ts; cp $D $D.keep
sed -i 's/keepHearts(galaxy, heartOf(gv));/keepHearts(galaxy, 1);/' $D; grep -c "keepHearts(galaxy, 1)" $D
echo "== plant B: full pull while heart is 0 (crowd must be red)"; run check-cyclical-crowd-hookup
cp $D.keep $D; rm $D.keep
git diff --stat
echo "== crowd check on HEAD's dive.ts and hearts.ts (is the dot count red without C8?)"
for f in app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/hearts.ts; do cp $f $f.keep; git show HEAD:$f > $f; done
run check-cyclical-crowd-hookup
for f in app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/hearts.ts; do cp $f.keep $f; rm $f.keep; done
git diff --stat
