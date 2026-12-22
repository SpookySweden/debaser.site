// Builds probe-crowd.cjs: check-cyclical-crowd-hookup up to section 2, with section 2 printing how many cells differ between
// two pictures (crowd at 0 vs none, none vs none, crowd at 0 vs crowd at 0), rather than asserting.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'check-cyclical-crowd-hookup.cjs'), 'utf8').replace(/\r\n/g, '\n');
const head = src.slice(0, src.indexOf('// 1. An untouched visit'));
const two = src.slice(src.indexOf('// 2. CROWD at 0'), src.indexOf("  ok(differing(pictures(false), pictures(true)) === 0"));
const out = `${head.replace("const ROOT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');", "const ROOT = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops');").replace("require('./cyclical/ts-load.cjs')", "require('../ts-load.cjs')")}${two}
  const b0 = pictures(true), a = pictures(false), b = pictures(true), c = pictures(true), d = pictures(false); console.log('FIRST none vs later none', differing(b0, b), '| 1st vs 4th', differing(b0, c)); const box = (p, q) => { for (let f = 0; f < 4; f += 1) { let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0; const hex = new Map(); for (let i = 0; i < W * H; i += 1) { const u = p[f * W * H + i], v = q[f * W * H + i]; if (u === v) continue; n += 1; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); const key = (u >>> 0).toString(16) + '>' + (v >>> 0).toString(16); hex.set(key, (hex.get(key) || 0) + 1); } console.log('   frame', f, n, 'cells, box', x0, y0, x1, y1, [...hex].sort((a, b) => b[1] - a[1]).slice(0, 4).join(' ')); } }; box(b0, b);
  console.log('crowd 0 vs none', differing(a, b), '| none vs none', differing(b, c), '| crowd 0 vs crowd 0', differing(a, d), '| cells', a.length);
  for (let f = 0; f < 4; f += 1) console.log('  frame', f, 'crowd0 vs none', differing(a.slice(f * W * H, (f + 1) * W * H), b.slice(f * W * H, (f + 1) * W * H)));
}
`;
fs.writeFileSync(path.join(__dirname, 'probe-crowd.cjs'), out);
console.log('written');
