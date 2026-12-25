# The lane's own branch in a built page, by my wheel: bash Temp/NEAR-WAYS/lane-page.sh <out> <case> <ms between rolls> <rolls between stills> <name>
set -e
H=$(git rev-parse HEAD); git fetch -q --depth 1 origin claude/near-ways; git checkout -q -f FETCH_HEAD; git checkout -q $H -- Temp/NEAR-WAYS
mkdir -p "$1"; NEAR=${NEAR-1} BACK=${BACK-1} WAIT=$3 node Temp/NEAR-WAYS/page.cjs /tmp/p $2 $4 | tail -90 | cut -c1-170
node -e 'const fs=require("fs");const l=JSON.parse(fs.readFileSync("/tmp/p/'$2'-page.json"));fs.writeFileSync("/tmp/p/list.txt",l.map(q=>"/tmp/p/"+q.f+"="+q.name.replace(/ /g,"_")).join(" "));console.log("STILLS",l.length)'
node Temp/NEAR-WAYS/sheet.cjs "$1/lane-$5.png" 6 400 $(cat /tmp/p/list.txt)
