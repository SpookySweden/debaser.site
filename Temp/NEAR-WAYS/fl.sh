# Jobs on GitHub's computers, what they wrote fetched: bash Temp/NEAR-WAYS/fl.sh <NAME> <minutes> <words to print> "<command>" ...
W=/i/DEBASER/sessions/thinkers/WAYS/NEAR/shots; [ -d /i/DEBASER ] || { echo 'I: is not there'; exit 1; }  # (never onto C:, it is full)
n=$1; m=$2; g=$3; shift 3; mkdir -p $W; o=$W/fl-$n.txt
node Temp/NEAR-WAYS/fleet-quick.cjs NEARWAYS$n --minutes $m --keep Temp/shots -- "$@" > $o 2>&1
id=$(grep -oE "actions/runs/[0-9]+" $o | tail -1 | grep -oE "[0-9]+"); [ -z "$id" ] && { tail -20 $o; exit 1; }
tail -12 $o | cut -c1-300
d=$W/fleet-$id; mkdir -p $d; for k in 1 2 3 4; do gh run download $id -D $d && break; echo "the pictures did not come, once more"; rm -rf $d; mkdir -p $d; sleep 20; done; for a in $d/*/; do [ -d "$a" ] && cp -r "$a". $W/; done; rm -rf $d
gh run view $id --log 2>/dev/null | sed -E 's/^([^\t]*)\t[^\t]*\t[^ ]* /[\1] /' | grep -E "$g" | cut -c1-420 > $W/log-$n.txt; wc -l $W/log-$n.txt
