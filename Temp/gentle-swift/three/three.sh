# The web's slide, built as the site is and opened in three real browsers, in this throwaway checkout on GitHub: bash Temp/gentle-swift/three/three.sh [branch or commit]
set -e; mkdir -p keep3; cp Temp/gentle-swift/three/* keep3/; git fetch -q origin "${1:-claude/gentle-swift}" && git checkout -q -f FETCH_HEAD && git log --oneline -1; npm ci --no-audit --no-fund > /dev/null 2>&1
node keep3/patch.cjs
npm run build > build.txt 2>&1 || { tail -30 build.txt; exit 1; }
node node_modules/playwright-core/cli.js install --with-deps chromium firefox webkit > pw.txt 2>&1 || { tail -15 pw.txt; exit 1; }
(node node_modules/next/dist/bin/next start -p 3477 > start.txt 2>&1 &) ; for i in $(seq 1 40); do curl -s -o /dev/null http://localhost:3477/slide-proof && break; sleep 1; done
timeout 1000 node keep3/three.cjs --port 3477 ${IN:+--in $IN}
