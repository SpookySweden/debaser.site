# A web of webs, painted: bash Temp/FAST/webs.sh <name> [options]
n=$1; shift; node Temp/FAST/cascade.cjs Temp/shots/$n "$@" && node Temp/WHOLE/stills.cjs Temp/shots/$n woven Temp/shots/$n 384 2 && rm -f Temp/shots/$n/*.gz
