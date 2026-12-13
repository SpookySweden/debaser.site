// Per function and per line (ticks) of grand.js in a .cpuprofile folder: node Temp/check-grand-speed-lines.cjs <dir>
const fs=require('fs'),path=require('path');
const d=process.argv[2];const f=path.join(d,fs.readdirSync(d).find(x=>x.endsWith('.cpuprofile')));
const p=JSON.parse(fs.readFileSync(f));
const lines=new Map();let total=0;
for(const n of p.nodes){ if(!n.callFrame.url.endsWith('grand.js'))continue; for(const t of n.positionTicks||[]){const k=n.callFrame.functionName+':'+t.line;lines.set(k,(lines.get(k)||0)+t.ticks);}}
for(const n of p.nodes){for(const t of n.positionTicks||[])total+=t.ticks;}
const arr=[...lines.entries()].sort((a,b)=>b[1]-a[1]).slice(0,25);
const sum=[...lines.values()].reduce((a,b)=>a+b,0);
console.log('grand ticks %',(sum/total*100).toFixed(1));
for(const[k,v]of arr)console.log((v/total*100).toFixed(2).padStart(6),k);

const by=new Map();for(const n of p.nodes){for(const t of n.positionTicks||[]){if(n.callFrame.url.endsWith('grand.js')){const k=n.callFrame.functionName;by.set(k,(by.get(k)||0)+t.ticks);}}}
console.log('per function (of the whole profile):');for(const [k,v] of [...by.entries()].sort((a,b)=>b[1]-a[1]).slice(0,14))console.log((v/total*100).toFixed(2).padStart(6),k);
