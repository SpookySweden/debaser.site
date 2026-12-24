#!/bin/sh
# The storm alone at seven moments, this tree as it is now: `sh Temp/storm-fast/quick.sh [copy]`
cd "$(dirname "$0")/../.."
C=${1:-tree}
[ "$C" = tree ] && sh Temp/storm-fast/touch.sh
node Temp/storm-fast/flight.cjs water --copy "$C" --again 4,9,15,22 & node Temp/storm-fast/flight.cjs gas --copy "$C" --again 4,10 & wait
