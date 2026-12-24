# On GitHub's computers, pictures back in Temp/shots: bash Temp/FAST/fleet.sh <minutes> "<command>" ...   (Commit first.)
m=$1; shift; out=$(timeout 580 node scripts/fleet.cjs FAST --minutes $m --keep Temp/shots -- "$@" 2>&1); echo "$out" | cut -c1-240 | tail -${LAST:-60}
id=$(echo "$out" | grep -oE "actions/runs/[0-9]+" | tail -1 | grep -oE "[0-9]+"); [ -z "$id" ] && exit 1
d=Temp/shots/fleet-$id; mkdir -p $d; gh run download $id -D $d; for a in $d/*/; do cp -r "$a". Temp/shots/; done
gh run view $id --log 2>/dev/null | grep -E "the step" | sed -E 's/^([^\t]*)\t[^\t]*\t[^ ]* /\1: /' | grep -vE "##\[|env:|shell:|NEXT_|CI:|FLEET" | cut -c1-260 > Temp/shots/fast-fleet.txt; rm -rf $d; tail -${LAST:-60} Temp/shots/fast-fleet.txt
