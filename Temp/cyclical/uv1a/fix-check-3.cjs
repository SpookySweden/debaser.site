const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("      const i = y * W + x;\n      if (rgbOf(v.b, i) === rgbOf(v.m, i)) continue;\n      const p = rgbOf(v.m, i);\n",
  "      const i = y * W + x;\n      if (process.argv.includes('--show')) console.log(`    oval cell ${x},${y}: mine ${rgbOf(v.m, i).toString(16)} base ${rgbOf(v.b, i).toString(16)}`);\n      if (rgbOf(v.b, i) === rgbOf(v.m, i)) continue;\n      const p = rgbOf(v.m, i);\n");
rep("  say(`ink: potential step", "  say(`ink: tones ${[...tones.keys()].map((t) => t.toString(16))}; potential step");
fs.writeFileSync(f, s);
console.log('ok');
