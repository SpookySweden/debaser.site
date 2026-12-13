#!/bin/sh
cd "$(dirname "$0")/../../.."
echo "== mine"; sh Temp/cyclical/m2/run-all.sh 2>&1 | tail -8
echo "== theirs"; npm run -s checks -- --only check-cyclical-home-arrival 2>&1 | grep -E "FAIL|passed" | head -3
npm run -s checks -- --only check-structure 2>&1 | grep -E "FAIL|passed" | head -3
