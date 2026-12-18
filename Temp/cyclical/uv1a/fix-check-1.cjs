const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("        if (p !== coreColour && p !== 0xffffff) coreWrong += 1;\n",
  "        if (p !== coreColour && p !== 0xffffff) coreWrong += 1;\n        if (process.env.UV1A_SHOW) console.log(`    core cell ${x},${y}: mine ${p.toString(16)} base ${rgbOf(v.b, i).toString(16)} core ${coreColour.toString(16)} ink ${rgbPx(c.colour[j]).toString(16)}`);\n");
fs.writeFileSync(f, s);
console.log('ok');
