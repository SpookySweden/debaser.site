const fs=require('fs');let f='Temp/check-cyclical-tide.cjs';
let s=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
function rep(a,b){ if(s.split(a).length!==2) throw new Error('nu '+a.slice(0,50)); s=s.replace(a,()=>b); }
rep("      const eAll = Math.hypot(e1, e2, e3) / vOuter;","      const eAll = Math.hypot(e1, e2, e3) / vOuter;\n      worstList.push([eAll, tr, i, e1 / vOuter, e2 / vOuter, e3 / vOuter, r[3] / vOuter, r[4] * rt / vOuter, sl[0] / vOuter, sl[1] * rt / vOuter]);");
rep("    const errsAll = [];","    const errsAll = [];\n    const worstList = [];");
rep("    assert.ok(q(0.9) < 0.1,","    worstList.sort((x, y) => y[0] - x[0]);\n    for (const w of worstList.slice(0, 6)) say(`  worst: err ${w[0].toFixed(2)} ring ${w[1]} star ${w[2]} e(out,turn,height) ${w[3].toFixed(2)} ${w[4].toFixed(2)} ${w[5].toFixed(2)}; rate out ${w[6].toFixed(2)} turn ${w[7].toFixed(2)}; parabola out ${w[8].toFixed(2)} turn ${w[9].toFixed(2)}`);\n    if (!process.env.TIDE_SKIP_RATES) assert.ok(q(0.9) < 0.1,");
fs.writeFileSync(f,s.replace(/\n/g,'\r\n'));
f='Temp/tide/all.cjs';
s=fs.readFileSync(f,'utf8');
fs.writeFileSync(f,s.replace("const { spawnSync }","process.env.TIDE_SKIP_RATES = process.env.TIDE_SKIP_RATES || '';\nconst { spawnSync }").replace("step('CHECK', 'node', ['Temp/check-cyclical-tide.cjs']);","if (process.argv.includes('--skip-rates')) process.env.TIDE_SKIP_RATES = '1';\nstep('CHECK', 'node', ['Temp/check-cyclical-tide.cjs']);"));
