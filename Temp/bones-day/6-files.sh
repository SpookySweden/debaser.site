#!/usr/bin/env bash
# Step 6: the page's prepared files, from the landing found anew (4-landings.cjs), and the proof that page and bench are the same picture at five heights.
#   bash Temp/bones-day/6-files.sh [folder]      without a folder it writes public/land itself: only on the day, and once (34 MB a time in the history)
set -euo pipefail
cd "$(dirname "$0")/../.."; T0=$(date +%s); export ROUND_WORLD=temperate:3; [ -n "${1:-}" ] && { mkdir -p "$1"; export LAND_FILES=$(cd "$1" && pwd); }
# The landing is a told one: the bench is not to look for another.
node -e 'const fs=require("fs"),p=require("path"),W=require("./Temp/round-ground/world.cjs"),l=JSON.parse(fs.readFileSync("Temp/bones-day/landings.json")).film.landing;const f=p.join(W.KEPT,"river.json");const had=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null;if(!had||had.at.join()!==l.at.join()){fs.writeFileSync(f,JSON.stringify(l));for(const n of fs.readdirSync(W.OUT))if(n.startsWith("things")||n==="fall-squares.json")fs.unlinkSync(p.join(W.OUT,n));}console.log("landing",l.at.join(" "),l.height)'
node Temp/land-record/ball.cjs --ready;            echo "ball      $(( $(date +%s) - T0 )) s"
node Temp/round-ground/fall.cjs | tail -1;         echo "fall      $(( $(date +%s) - T0 )) s"
node Temp/round-ground/things.cjs | tail -2;       echo "things    $(( $(date +%s) - T0 )) s"
node Temp/fly-the-land/pack.cjs | tail -9;         echo "packed    $(( $(date +%s) - T0 )) s"
node Temp/check-fly-the-land.cjs --only BENCH;     echo "BENCH     $(( $(date +%s) - T0 )) s"
