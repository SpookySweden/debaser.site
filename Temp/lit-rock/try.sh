#!/bin/sh
# One try beside BEFORE: sh Temp/lit-rock/try.sh <name> <folder of the pictures before> <out.png> [heights ...]: the heights side by side, each in a helper of its own.
N=$1; B=$2; O=$3; shift 3; H=${*:-3000 700 143}; L=""; P=""
export RECORD_AS=$N; node -e 'const W=require("./Temp/round-ground/world.cjs"),{need}=require("./Temp/round-ground/need.cjs"),E=require("./Temp/country/eyes.cjs"),C=W.code();require("./Temp/land-record/ball.cjs").ready(W).then(()=>need(C,process.argv.slice(1).map((u)=>E.eyeOf(C,{up:+u,fall:true})))).then((l)=>{console.log(l.length,"squares");W.rest();process.exit(0)})' $H || exit 1
for u in $H; do node Temp/country/still.cjs "{\"$u\":{\"up\":$u,\"fall\":true}}" --name $N $EXTRA > /tmp/lit-$N-$u.log 2>&1 & L="$L $!"; P="$P $B/was-fall-$u.png Temp/country/out/$N-fall-$u.png"; done; wait $L; grep -hi "error\|wrong" /tmp/lit-$N-*.log
python3 Temp/lit-rock/beside.py $O BEFORE NOW $P
