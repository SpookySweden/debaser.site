# The fall by hulls, painted: bash Temp/FAST/falls.sh <name> [options]
n=$1; shift; node Temp/FAST/fallhull.cjs Temp/shots/$n "$@" && node Temp/WHOLE/stills.cjs Temp/shots/$n woven Temp/shots/$n 384 2 && rm -f Temp/shots/$n/*.gz
