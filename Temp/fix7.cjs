const fs=require('fs');const f='Temp/check-cyclical-tide.cjs';
let s=fs.readFileSync(f,'utf8');
const a="assert.ok(apart <= 5, 'at most 5 keys while the hearts are more than 3 mean radii apart');";
if(!s.includes(a)) throw 1;
s=s.replace(a,"assert.ok(apart <= 8, 'at most 8 keys (0, a/4, a/2, 3a/4 and the up to 4 ticks a rounds down by) while the hearts are more than 3 mean radii apart');");
fs.writeFileSync(f,s);
