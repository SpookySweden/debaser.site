# The drawn-out ending's two helper threads, built as the site is and opened in three real browsers, in this throwaway checkout on GitHub: [PLANT=1] [IN=firefox] bash Temp/ending/three/three.sh
set -e; mkdir -p keep3; cp Temp/ending/three/* keep3/; node keep3/patch.cjs
npm run build > build.txt 2>&1 || { tail -30 build.txt; exit 1; }
for t in 1 2 3; do timeout 240 node node_modules/playwright-core/cli.js install --with-deps chromium firefox webkit > pw.txt 2>&1 && break; [ $t = 3 ] && { tail -15 pw.txt; exit 1; }; done # (Now and then a download hangs for good.)
(node node_modules/next/dist/bin/next start -p 3478 > start.txt 2>&1 &) ; for i in $(seq 1 40); do curl -s -o /dev/null http://localhost:3478/ending-proof && break; sleep 1; done
timeout 900 node keep3/three.cjs ${IN:+--in $IN}
