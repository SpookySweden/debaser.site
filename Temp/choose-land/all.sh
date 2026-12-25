#!/bin/sh
# All four movements side by side: sh Temp/choose-land/all.sh [old,new]
cd "$(dirname "$0")/../.." || exit 1
for m in WALKING TURNING "TURNING FAST" FALLING; do node Temp/choose-land/sim.cjs "$m" "${1:-new}" 2>&1 & done; wait
