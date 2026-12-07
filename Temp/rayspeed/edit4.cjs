const fs=require('fs');
let s=fs.readFileSync('Temp/check-terrain-raycast.cjs','utf8');
const a="  for (const { name, cam, peak } of REF_CAMS) {\n    const h = sines(peak);\n    const a = R.makeRayGrid();";
if(!s.includes(a)) throw new Error('missing a');
s=s.replace(a,()=>"  // The REF_CAMS, and cameras looking away from the planet or along its limb (the ground behind or beside them: the walk's\n  // view angle crosses the backward axis there, where the turn count keeps the order).\n  const AWAY = [\n    { name: '1.01 straight up', cam: camera(1.01, 10, 20, 30, 180), peak: 0.006 },\n    { name: '1.1 tilt 172', cam: camera(1.1, -20, 120, 30, 172, 20), peak: 0.006 },\n    { name: '1.003 tilt 165', cam: camera(1.003, 50, 300, 200, 165), peak: 0.003 },\n    { name: '1.02 tilt 120', cam: camera(1.02, 0, 60, 10, 120, -30), peak: 0.006 },\n    { name: '1.005 tilt 100', cam: camera(1.005, -35, 10, 250, 100), peak: 0.004 },\n  ];\n  for (const { name, cam, peak } of [...REF_CAMS, ...AWAY]) {\n    const h = sines(peak);\n    const a = R.makeRayGrid();");
fs.writeFileSync('Temp/check-terrain-raycast.cjs',s);
let m=fs.readFileSync('Temp/terrain/mutate-raycast.cjs','utf8');
m=m.replace("{ name: \"RAYSPEED: the horizon's cos and sin taken from the wrong complement (sin = cos)\", from: 'const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));', to: 'const sinT = cosT;' },",()=>"{ name: \"RAYSPEED: the horizon's sin taken as 0 (which way is far read from a point off the circle)\", from: 'const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));', to: 'const sinT = 0;' },");
fs.writeFileSync('Temp/terrain/mutate-raycast.cjs',m);
