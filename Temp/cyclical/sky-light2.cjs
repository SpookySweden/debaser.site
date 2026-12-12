// check-cyclical-websky's light claim: the six biggest of the sky set where they are seen (the turned view holds few of the 160).
const fs = require('fs');
const f = 'Temp/check-cyclical-websky.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const from = s.indexOf('  const placed = keep.map((g) => {');
const to = s.indexOf('  let lit = 0;\n', from);
if (from < 0 || to < 0) throw new Error('not found');
s = s.slice(0, from) + `  // (Few of the 160 are in any one view: the six biggest are each set in view, each in its own place, to be measured.)
  const spots = [[-0.45, 0.2], [0.45, 0.2], [-0.45, -0.2], [0.45, -0.2], [-0.2, 0.3], [0.2, -0.3]];
  const placed = [...keep].sort((a, b) => b.size - a.size).slice(0, 6).map((g0, n) => {
    const [a, b] = spots[n];
    const d = [c.fx + a * c.rx + b * c.ux, c.fy + a * c.ry + b * c.uy, c.fz + a * c.rz + b * c.uz];
    const l = Math.hypot(d[0], d[1], d[2]);
    const g = { ...g0, x: d[0] / l, y: d[1] / l, z: d[2] / l };
    const depth = 1 / l;
    return { g, x: W / 2 + ((a / l) / depth) * c.focal, y: H / 2 - ((b / l) / depth) * c.focal, long: (g.size * c.focal) / depth };
  });
` + s.slice(to);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
