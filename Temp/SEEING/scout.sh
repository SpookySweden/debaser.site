# Several looks at once, each in a process of its own, then put together small. Lines on stdin: <name> <scene> <layer> [VAR=x ...]
O=${O:-I:/DEBASER/sessions/handovers/seeing-1222/work}; names=()
while read -r n s l rest; do [ -z "$n" ] && continue; names+=("$n/$s"); mkdir -p "$O/$n"; (env $rest timeout 100 node Temp/SEEING/pictures.cjs "$O/$n" $s $l 2>&1 | tail -3 | cut -c1-260) & done
wait
node -e "
const sharp=require('sharp');const O='$O';const f=process.argv.slice(1);const C=Number(process.env.COLS||2);const w=900,h=483;(async()=>{const c=await Promise.all(f.map(async(n,i)=>({input:await sharp(O+'/'+n+'.png').resize(w,h,{kernel:'nearest',fit:'fill'}).toBuffer(),left:(i%C)*(w+8),top:Math.floor(i/C)*(h+8)})));await sharp({create:{width:C*(w+8)-8,height:Math.ceil(f.length/C)*(h+8)-8,channels:3,background:'#555'}}).composite(c).png().toFile(O+'/scout.png')})()" "${names[@]}"
