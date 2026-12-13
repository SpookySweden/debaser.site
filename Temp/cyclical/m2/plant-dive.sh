#!/bin/sh
# The spec's plant at engine level: the visited sun reads systems[0]'s quiet; check-cyclical-dive's M2 claim must go red.
cd "$(dirname "$0")/../../.."
Q=app/lib/backdrops/cyclical/quiet.ts; cp $Q $Q.keep
sed -i 's/  const at = systems\[k\];/  const at = systems[0];/' $Q; grep -c "const at = systems\[0\]" $Q
CYCLICAL_SPEED=off npm run -s checks -- --only check-cyclical-dive 2>&1 | grep -E "FAIL|passed" | head -3 | cut -c1-300
cp $Q.keep $Q; rm $Q.keep; git status --short app/
