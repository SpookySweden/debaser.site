#!/bin/sh
# Times OMEGA's picture with and without the deep field (LIVING SKY's bench needs sim.ts unhooked; restored after).
cd "$(dirname "$0")/../.."
S=app/lib/backdrops/cyclical/sim.ts
cp $S $S.keep; git show HEAD:$S > $S
node Temp/DEEPFIELD/bench.cjs "$(pwd)" 2>&1 | grep -E "whole picture|readWeb|zoom 48"
cp $S.keep $S; rm $S.keep
git diff --stat HEAD -- $S
