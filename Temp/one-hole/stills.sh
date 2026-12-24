#!/bin/sh
# Bench stills on one sheet: stills.sh folder "1,6,8" columns
rm -f "$1"/bench-*.png; node "$(dirname "$0")/bench.cjs" "$1" --at "$2" || exit 1
set -- "$1" "$(echo "$2" | tr ',' ' ')" "${3:-3}"; i=0; l=""; a=""
for t in $2; do a="$a -i $1/bench-$t.png"; l="$l$( [ $i -gt 0 ] && echo '|')$((i % $3 * 960))_$((i / $3 * 540))"; i=$((i+1)); done
ffmpeg -y -v error $a -filter_complex "xstack=inputs=$i:layout=$l,scale=1920:-1:flags=area" "$1/all.png"
