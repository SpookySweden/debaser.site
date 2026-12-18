// scratch: print a spiral stamp's ring (node Temp/OMEGA-ISLANDS/stamps-probe.cjs seed cells)
process.env.X = '1';
const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'check-stamps.cjs'), 'utf8');
const head = src.split('const FLAT = 0.5;')[0].replace(/\/\/ Seeds by what[\s\S]*?must\(seedsBy[^\n]*\n/, '').replace("__dirname, '..'", "__dirname, '..', '..'");
eval(head + `
const seed = Number(process.argv[2] || 21), cells = Number(process.argv[3] || 10); const st = ST.makeStamp("spiral","spiral",seed,cells,0.5,0.7); let nz=0, sum=0; for (const d of st.dens) { if (d>0) nz+=1; sum+=d/255; } console.log("cells>0", nz, "sum dens", sum.toFixed(1), "oval cells", (Math.PI*cells*cells*0.5).toFixed(0)); const px = new Uint32Array(64*64); console.log("lit", ST.stampAt(px,64,64,31.5,31.5,st,cells,()=>1,1));
`);
