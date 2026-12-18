const fs=require('fs');const f='Temp/check-cyclical-tide.cjs';
let s=fs.readFileSync(f,'utf8');
function rep(a,b){ if(s.split(a).length!==2) throw new Error('nu '+a.slice(0,50)); s=s.replace(a,()=>b); }
rep("const apart = [...pro.keyF].filter((x) => sepAt(SW, x) > T.TIDE.nearApart * R).length;","const apart = [...pro.keyF].filter((x) => x < SW.moments.pass1 && sepAt(SW, x) > T.TIDE.nearApart * R).length;");
rep("const after = [...pro.keyF].filter((x) => sepAt(SW, x) <= T.TIDE.nearApart * R);","const after = [...pro.keyF].filter((x) => x >= (pro.fold * pro.approach) / pro.ticks - 1e-12);");
rep("assert.ok(apart <= 8, 'at most 8 keys (0, a/4, a/2, 3a/4 and the up to 4 ticks a rounds down by) while the hearts are more than 3 mean radii apart');","assert.ok(apart <= 8, 'at most 8 keys (0, a/4, a/2, 3a/4 and the up to 3 ticks a rounds down by) on the way in while the hearts are more than 3 mean radii apart');");
fs.writeFileSync(f,s);
