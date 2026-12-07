const fs=require('fs');
let s=fs.readFileSync('Temp/check-terrain-raycast.cjs','utf8');
const a="  const lines = [];\n  const busy = (peak) => {";
if(!s.includes(a)) throw new Error('a');
s=s.replace(a,()=>"  const lines = [];\n  // Fresh copies of both modules, so the claims above (plain arrays, frozen inputs) have not made their call sites slow.\n  const fresh = (code) => {\n    const m = { exports: {} };\n    new Function('module', 'exports', code)(m, m.exports);\n    return m.exports;\n  };\n  const NEWF = fresh(js);\n  const OLDF = fresh(refJs);\n  const busy = (peak) => {");
s=s.replace("const o = median(OLD, cam, g, h, peak);\n      const nw = median(R, cam, g, h, peak);",()=>"const o = median(OLDF, cam, g, h, peak);\n      const nw = median(NEWF, cam, g, h, peak);");
s=s.replace("const pure = median(OLD, cam, g, cheap, peak);\n      const purN = median(R, cam, g, cheap, peak);",()=>"const pure = median(OLDF, cam, g, cheap, peak);\n      const purN = median(NEWF, cam, g, cheap, peak);");
fs.writeFileSync('Temp/check-terrain-raycast.cjs',s);
