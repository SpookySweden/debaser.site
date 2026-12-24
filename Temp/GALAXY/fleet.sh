# Many at once on GitHub's computers, their pictures back in Temp/shots/<name>: bash Temp/GALAXY/fleet.sh <minutes> "<command>" ...
m=$1; shift; git add -f Temp/GALAXY; git commit -qam "THINK GALAXY, a bench: work under way

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
out=$(node scripts/fleet.cjs GALAXY --minutes $m --keep Temp/shots -- "$@" 2>&1); echo "$out" | cut -c1-260 | tail -30
id=$(echo "$out" | grep -oE "actions/runs/[0-9]+" | tail -1 | grep -oE "[0-9]+"); d=Temp/shots/fleet-$id; mkdir -p $d; gh run download $id -D $d; for a in $d/*/; do cp -r "$a". Temp/shots/; done; rm -rf $d; 
