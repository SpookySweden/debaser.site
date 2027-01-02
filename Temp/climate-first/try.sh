# Sheets of sea worlds by several numbers of TORN: sh Temp/climate-first/try.sh <out> <numbers of worlds>
mkdir -p "$1"; n=0
while read -r v; do n=$((n+1)); TORN="$v" node Temp/climate-first/draw.cjs "$1/v$n" 0 1 seas,winds "$2" 300 > /dev/null & done; wait
