#!/bin/sh
# Drives SANDBOX on main's card-1 files (cdaf0b77) to see if the hover step is red without card 1; restores card 1 after.
set -u
cd "$(dirname "$0")/../../.."
H=Temp/cyclical/card1/hold
mkdir -p $H
FILES="app/lib/backdrops/cyclical/sandbox.ts app/lib/backdrops/cyclical/dive.ts app/components/backdrops/SandboxStrip.tsx app/globals.css scripts/drive-cyclical.cjs"
for f in $FILES; do cp "$f" "$H/$(basename $f)"; git show "cdaf0b77:$f" > "$f"; done
# main's drive: grid 4, and stop before the x1K button (only the hover matters here).
node -e "const fs=require('fs');const f='scripts/drive-cyclical.cjs';let s=fs.readFileSync(f,'utf8');s=s.replace(\"assert.equal(grid.cell, 3,\",\"assert.equal(grid.cell, 4,\");fs.writeFileSync(f,s)"
node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs --sandbox-only
echo "drive exit $?"
for f in $FILES; do cp "$H/$(basename $f)" "$f"; done
git diff --stat
