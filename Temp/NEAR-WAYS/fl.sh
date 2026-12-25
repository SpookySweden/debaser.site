# Jobs on GitHub's computers, what they wrote fetched: bash Temp/NEAR-WAYS/fl.sh <NAME> <minutes> <words to print> "<command>" ...
n=$1; m=$2; g=$3; shift 3; mkdir -p Temp/shots; o=Temp/shots/fl-$n.txt
node Temp/NEAR-WAYS/fleet-quick.cjs NEARWAYS$n --minutes $m --keep Temp/shots -- "$@" > $o 2>&1
id=$(grep -oE "actions/runs/[0-9]+" $o | tail -1 | grep -oE "[0-9]+"); [ -z "$id" ] && { tail -20 $o; exit 1; }
tail -12 $o | cut -c1-300
d=Temp/shots/fleet-$id; mkdir -p $d; gh run download $id -D $d 2>/dev/null; for a in $d/*/; do [ -d "$a" ] && cp -r "$a". Temp/shots/; done; rm -rf $d
gh run view $id --log 2>/dev/null | sed -E 's/^([^\t]*)\t[^\t]*\t[^ ]* /[\1] /' | grep -E "$g" | cut -c1-420 > Temp/shots/log-$n.txt; wc -l Temp/shots/log-$n.txt
