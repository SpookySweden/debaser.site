# Where the time goes with the near ways on, by function: bash Temp/NEAR-WAYS/prof.sh <case>
mkdir -p /tmp/prof; ALWAYS=1 node --cpu-prof --cpu-prof-dir=/tmp/prof Temp/NEAR-WAYS/ride.cjs /tmp/t $1 time | grep TIME
node -e '
const fs=require("fs");const p=JSON.parse(fs.readFileSync("/tmp/prof/"+fs.readdirSync("/tmp/prof")[0]));const by=new Map();const d=p.timeDeltas;const id=new Map(p.nodes.map(n=>[n.id,n]));let all=0;
p.samples.forEach((s,i)=>{const n=id.get(s),c=n.callFrame,k=c.functionName+" "+c.url.split("/").slice(-1)[0]+":"+c.lineNumber;by.set(k,(by.get(k)||0)+d[i]);all+=d[i];});
[...by].sort((a,b)=>b[1]-a[1]).slice(0,34).forEach(([k,v])=>console.log("PROF",(v/all*100).toFixed(1)+"%",k));'
