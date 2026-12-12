#!/bin/sh
# C8: phase check's full error; the heart claims alone (a temporary copy whose other claims only print); plant B on them.
cd "$(dirname "$0")/../../.."
T=Temp/check-cyclical-c8tmp.cjs
node -e "const fs=require('fs');let s=fs.readFileSync('Temp/check-cyclical-crowd-hookup.cjs','utf8');s=s.replace(/const ok = \(yes, words\) => \{\r?\n  claims \+= 1;\r?\n  assert\.ok\(yes, words\);/, 'const ok = (yes, words) => {\n  claims += 1;\n  if (String(words).startsWith(\"11b\")) assert.ok(yes, words); else if (!yes) console.log(\"(not this run) \" + words);');fs.writeFileSync('$T',s)"
grep -c "not this run" $T
echo "== phase, full"; npm run -s checks -- --only check-cyclical-phase 2>&1 | grep -v "^\s*at " | head -30
echo "== heart claims, green"; npm run -s checks -- --only check-cyclical-c8tmp 2>&1 | grep -E "11b|checks passed|Error" | head -8
D=app/lib/backdrops/cyclical/dive.ts; cp $D $D.keep
sed -i 's/keepHearts(galaxy, heartOf(gv));/keepHearts(galaxy, 1);/' $D
echo "== heart claims, plant B (must be red)"; npm run -s checks -- --only check-cyclical-c8tmp 2>&1 | grep -E "11b|checks passed|Error" | head -6
cp $D.keep $D; rm $D.keep; rm $T
git status --short
