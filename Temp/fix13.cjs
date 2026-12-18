const fs=require('fs');const f='Temp/cyclical/mutate-tide.cjs';
let s=fs.readFileSync(f,'utf8');
const a="'  const meanR = (a.radius + b.radius) / 2;', '  Date.now();\\n  const meanR = (a.radius + b.radius) / 2;'";
if(!s.includes("['  const meanR = (a.radius + b.radius) / 2;'")) throw 1;
s=s.split("'  const meanR = (a.radius + b.radius) / 2;'").join("'  const plan = planKeys(sepOf, fold, meanR);'");
s=s.replace("'  Date.now();\\n  const meanR = (a.radius + b.radius) / 2;'","'  Date.now();\\n  const plan = planKeys(sepOf, fold, meanR);'").replace("'  Math.random();\\n  const meanR = (a.radius + b.radius) / 2;'","'  Math.random();\\n  const plan = planKeys(sepOf, fold, meanR);'");
fs.writeFileSync(f,s);
