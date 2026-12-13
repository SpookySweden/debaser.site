#!/bin/sh
# Every claim of the dive check on the merged tree, none stopping the rest: compile through npm checks (current code), then the
# same check run directly with each failure logged, then restored.
cd "$(dirname "$0")/../../.."
F=Temp/check-cyclical-dive.cjs; cp $F Temp/cyclical/m2/dive-keep.cjs
CYCLICAL_SPEED=off npm run -s checks -- --only check-cyclical-dive 2>&1 | grep -E "FAIL|passed" | head -2 | cut -c1-120
sed -i "106s/^  assert.ok(condition, message);/  if (!condition) { console.log('SOFT-RED ' + String(message).slice(0, 110)); return; } assert.ok(condition, message);/" $F
CYCLICAL_SPEED=off node $F 2>&1 | grep -E "SOFT-RED|^ok|Error|held" | head -30 | cut -c1-200
cp Temp/cyclical/m2/dive-keep.cjs $F; rm Temp/cyclical/m2/dive-keep.cjs; git status --short $F
