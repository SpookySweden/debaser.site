# HEARTH, built as the site is and opened in three real browsers, in this throwaway checkout: bash Temp/FAST/hearth-three.sh [branch or commit]
set -e; what=${1:-claude/hearth}; mkdir -p keep3; cp -r Temp/FAST/hearth-three Temp/FAST/hearth-three.cjs Temp/FAST/hearth-built.cjs keep3/
git fetch -q origin "$what" && git checkout -q -f FETCH_HEAD && git log --oneline -1; npm ci --no-audit --no-fund > /dev/null 2>&1
node Temp/check-omega-hearth.cjs --one 5 | sed 's/^/THREE Node: /'
mkdir -p app/hearth-proof && cp keep3/hearth-three/page.txt app/hearth-proof/page.tsx; sed -i 's/export const HEARTH = { on: false };/export const HEARTH = { on: true };/' app/lib/backdrops/starfieldplus/hearth.ts; grep -n "export const HEARTH = " app/lib/backdrops/starfieldplus/hearth.ts
npm run build > build.txt 2>&1 || { tail -30 build.txt; exit 1; }; node keep3/hearth-built.cjs
node node_modules/playwright-core/cli.js install --with-deps chromium firefox webkit > pw.txt 2>&1 || { tail -15 pw.txt; exit 1; }
(node node_modules/next/dist/bin/next start -p 3477 > start.txt 2>&1 &) ; for i in $(seq 1 40); do curl -s -o /dev/null http://localhost:3477/hearth-proof && break; sleep 1; done
timeout 600 node keep3/hearth-three.cjs --port 3477
