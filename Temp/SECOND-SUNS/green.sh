# Why land turns green as the light goes: one moment of an evening, by main, by this tree, and by this tree with one thing after another left out.
node -e "const L=require('./Temp/SECOND-SUNS/laptop.cjs');(async()=>{await Promise.all([L.build(null,process.cwd()+'/Temp/g-now'),L.build('$1',process.cwd()+'/Temp/g-main')])})()"
v() { cp -r Temp/g-now Temp/g-$1; node -e "const fs=require('fs'),f='Temp/g-$1/backdrops/starfieldplus/terrain/$2';let s=fs.readFileSync(f,'utf8');if(!s.includes(process.argv[1]))throw Error('no '+process.argv[1]);fs.writeFileSync(f,s.split(process.argv[1]).join(process.argv[2]))" "$3" "$4"; }
v nosecond globe.js 'const second = v.second !== undefined' 'const second = read && v.second !== undefined'
v notint globe.js 'const twoRow = (bj) => {' 'const twoRow = (bj) => { return;'
v nostars globe.js 'let { pal, nightPal, starPal } = seen;' 'let { pal, nightPal, starPal } = seen; starPal = new Uint32Array(starPal.length).fill(0xff0000ff);'
v nonight globe.js 'let { pal, nightPal, starPal } = seen;' 'let { pal, nightPal, starPal } = seen; nightPal = new Uint32Array(nightPal.length).fill(0xff0000ff);'
mkdir -p Temp/shots
for k in main now nosecond notint nostars nonight; do node Temp/SECOND-SUNS/ground.cjs --out $PWD/Temp/g-$k --dot 18 --sys 40 --world 2 --spot 365,1 --user 0.14 --live 1 --w 420 --h 226 --cell 1 --t 2374,2379.3 --name g-$k & done; wait
cp Temp/second-suns-shots/g-*.png Temp/shots/
