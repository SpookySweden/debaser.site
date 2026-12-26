# A tree of the lane in a built page on one's own machine, one build for many rides.
#   bash Temp/NEAR-WAYS/page-here.sh build <tree> <build folder>       copies the tree's app and Temp there, both switches on (WORLDS=0: the near ways alone), builds
#   bash Temp/NEAR-WAYS/page-here.sh ride <build folder> <out folder> <young, middle, old> <ms between rolls> <rolls between stills> <name> <port>       in and out; a sheet of its stills beside them (ASIDE=<cells>: page.cjs)
set -e
if [ "$1" = build ]; then
  T=$(cd "$2" && pwd); mkdir -p "$3"; B=$(cd "$3" && pwd)
  # (What an earlier build copied is copied anew; its node_modules and Next's own cache stay.)
  rm -rf "$B/app" "$B/Temp"
  tar -C "$T" --exclude=./node_modules --exclude=./.next --exclude=./.git --exclude=./docs --exclude='*.mp4' -cf - . | tar -C "$B" -xf -
  [ -d "$B/node_modules" ] || cp -al "$(readlink -f "$T/node_modules")" "$B/node_modules"
  cd "$B"
  if [ "${WORLDS-1}" = 1 ]; then f=app/lib/backdrops/starfieldplus/true-worlds.ts; sed -i 's/^  on: false as boolean/  on: true as boolean/' $f; grep -q '^  on: true as boolean' $f; fi
  FLEET=1 NEAR=1 PAGE=build node Temp/NEAR-WAYS/page.cjs x middle; exit
fi
B=$2; O=$3/$7; mkdir -p "$O"; O=$(cd "$O" && pwd); cd "$B"
FLEET=1 PAGE=ride BACK=${BACK-1} WAIT=$5 PORT=$8 node Temp/NEAR-WAYS/page.cjs "$O" $4 $6 > "$O/told.txt" 2>&1 || true
tail -1 "$O/told.txt"
node -e 'const fs=require("fs"),o=process.argv[1];const l=JSON.parse(fs.readFileSync(o+"/"+process.argv[2]+"-page.json"));const n=24;for(let k=0;k*n<l.length;k+=1)require("child_process").execFileSync("node",["Temp/NEAR-WAYS/sheet.cjs",o+"/sheet-"+k+".png","4","600",...l.slice(k*n,k*n+n).map(q=>o+"/"+q.f+"="+q.name.replace(/ /g,"_"))]);console.log(process.argv[2],l.length,"stills",o)' "$O" $4
