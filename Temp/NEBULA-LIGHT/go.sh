# go.sh <list> <cols>: runs a list on the gaming PC and makes one sheet of it
export NODE_PATH=/c/DRIVES/G/debaser.site/node_modules
L=$1; S=Temp/shots/neblight; N=$(node -e "console.log(JSON.parse(require('fs').readFileSync('Temp/NEBULA-LIGHT/$L.json','utf8')).all.map(a=>'$S/'+a[0]+'.png').join(' '))"); rm -f $N $S/$L-sheet.png
node Temp/NEBULA-LIGHT/pc.cjs --host gaming-pc -- ../NEBULA-LIGHT/set.cjs out $L.json 2>&1 | grep -E "Error|dots|NOT|waiting"; node Temp/NEBULA-LIGHT/sheet.cjs $S/$L-sheet.png $2 $N
