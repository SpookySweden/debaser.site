#!/bin/sh
# M2 + homeDotOf: the readout and dive checks green (the dive's speed lines off: a known red), then the HOME plant must be red.
cd "$(dirname "$0")/../../.."
run() { CYCLICAL_SPEED=off npm run -s checks -- --only "$1" 2>&1 | grep -E "checks passed|FAIL" | head -2 | cut -c1-300; }
echo "== green"; run check-cyclical-readout; run check-cyclical-dive
F=app/lib/backdrops/cyclical/sim.ts; cp $F $F.keep
sed -i 's/    if (d < bestD \&\& isHomePatch(...patchOf(m.qx\[i\], m.qy\[i\]))) {/    if (d < bestD) {/' $F; grep -c "    if (d < bestD) {" $F
echo "== plant: the plain nearest dot (must be red)"; run check-cyclical-dive
cp $F.keep $F; rm $F.keep; git status --short app/lib/backdrops/cyclical/sim.ts
