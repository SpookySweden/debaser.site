# A lane's own branch in a built page, by my wheel: bash Temp/NEAR-WAYS/lane-page.sh <out> <case> <ms between rolls> <rolls between stills> <name>
# LANE=<branch, near-ways> WORLDS=1 (true worlds' switch on too) NEAR= (all as today) BACK= (in only)
set -e
H=$(git rev-parse HEAD); git fetch -q --depth 1 origin claude/${LANE-near-ways}; git checkout -q -f FETCH_HEAD; echo "RIDDEN $(git rev-parse --short=9 HEAD)"; git checkout -q $H -- Temp/NEAR-WAYS
if [ -n "$WORLDS" ]; then f=app/lib/backdrops/starfieldplus/true-worlds.ts; sed -i 's/^  on: false as boolean/  on: true as boolean/' $f; grep -q '^  on: true as boolean' $f || { echo "RED no switch for the worlds"; exit 1; }; echo "RIDDEN worlds on"; fi
if [ -n "$WHY" ]; then node Temp/NEAR-WAYS/why.cjs; fi
mkdir -p "$1/$5"; NEAR=${NEAR-1} BACK=${BACK-1} WAIT=$3 node Temp/NEAR-WAYS/page.cjs /tmp/p $2 $4 | tail -260 | cut -c1-330
node -e 'const fs=require("fs");const l=JSON.parse(fs.readFileSync("/tmp/p/'$2'-page.json"));fs.writeFileSync("/tmp/p/list.txt",l.map(q=>"/tmp/p/"+q.f+"="+q.name.replace(/ /g,"_")).join(" "));console.log("STILLS",l.length)'
node Temp/NEAR-WAYS/sheet.cjs "$1/lane-$5.png" 6 400 $(cat /tmp/p/list.txt)
cp /tmp/p/*.png /tmp/p/*.json "$1/$5/"
