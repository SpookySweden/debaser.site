# One evening by main (above) and by this tree (below), four moments: sh Temp/SECOND-SUNS/before-after.sh <main's commit> <name> <t,t,t,t> <ground.cjs's own words ...>
rev=$1; name=$2; t=$3; shift 3
node -e "const L=require('./Temp/SECOND-SUNS/laptop.cjs');Promise.all([L.build(null,process.cwd()+'/Temp/g-now'),L.build('$rev',process.cwd()+'/Temp/g-main')]).catch((e)=>{console.error(e);process.exit(1)})"
mkdir -p Temp/shots
for k in main now; do node Temp/SECOND-SUNS/ground.cjs --out $PWD/Temp/g-$k "$@" --live 1 --w 320 --h 172 --cell 1 --t $t --name ba-$k & done; wait
node -e "
const sharp=require('sharp');(async()=>{const t=[];for(const [r,k] of ['main','now'].entries())for(let n=0;n<4;n++)t.push({input:'Temp/second-suns-shots/ba-'+k+'-'+n+'.png',left:n*324,top:r*176});await sharp({create:{width:1292,height:348,channels:3,background:'#0a0a0c'}}).composite(t).png().toFile('Temp/shots/$name.png');})()"
