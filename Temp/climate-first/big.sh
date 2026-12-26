#!/bin/sh
# Some of the fifty, large, on one sheet of four across: sh Temp/climate-first/big.sh <picture to write> <switches> <numbers, by commas (0 to 49)> [size]
D=$(mktemp -d); S=${4:-480}; for p in 0 1 2 3; do node Temp/climate-first/draw.cjs "$D" $p 4 "$2" "$3" "$S" > /dev/null & done; wait
node -e "const s=require('sharp'),fs=require('fs');const f='$3'.split(',').map((n)=>'w'+n.padStart(2,'0')+'.png');const S=$S;s({create:{width:4*S,height:Math.ceil(f.length/4)*S,channels:3,background:'#000'}}).composite(f.map((n,i)=>({input:'$D/'+n,left:(i%4)*S,top:(i>>2)*S}))).png().toFile('$1')"; rm -r "$D"
