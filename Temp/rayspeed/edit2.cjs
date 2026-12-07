const fs=require('fs');
let s=fs.readFileSync('Temp/check-terrain-raycast.cjs','utf8');
const a="    for (let i = 0; i < 15; i++) {\n      const t0 = process.hrtime.bigint();\n      impl.raycastGrid(cs, K, us, vs, h, out, peak + 1e-4, 3);";
if(!s.includes(a)) throw new Error('missing');
s=s.replace(a,()=>"    for (let i = 0; i < 40; i++) impl.raycastGrid(cs, K, us, vs, h, out, peak + 1e-4, 3); // warm the JIT first\n    for (let i = 0; i < 41; i++) {\n      const t0 = process.hrtime.bigint();\n      impl.raycastGrid(cs, K, us, vs, h, out, peak + 1e-4, 3);");
s=s.replace("return { ms: times[7], calls: out.calls };",()=>"return { ms: times[20], calls: out.calls };");
fs.writeFileSync('Temp/check-terrain-raycast.cjs',s);
