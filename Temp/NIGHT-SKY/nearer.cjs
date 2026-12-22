// The hole from stars nearer and nearer it, four pictures, the farthest first. node Temp/NIGHT-SKY/nearer.cjs <out folder> <home|giant>
const P = require('./pictures.cjs'); const [out, kind] = process.argv.slice(2);
const Gr = P.L.of('starfieldplus/grand.ts'), A = P.L.of('starfieldplus/faraway.ts');
const p = P.into({ kind }); const g = p.sky; const h = g.holes.find((q) => q.giant);
const off = g.systems.map((s) => Math.hypot(h.x - s.x, h.y - s.y, h.z - s.z)); const focal = P.W * 0.55; const dark = Gr.grandRadius(h.r);
const order = off.map((d, k) => [d, k]).sort((a, b) => a[0] - b[0]);
const cells = (d) => (dark * focal) / d / A.awayBy(1, d);
console.log(kind, 'dark radius in cells: nearest', cells(order[0][0]).toFixed(2), '| middle system', cells(order[order.length >> 1][0]).toFixed(3), '| under a quarter cell (not drawn):', off.filter((d) => cells(d) < 0.25).length, 'of', off.length, '| a cell or more:', off.filter((d) => cells(d) >= 1).length);
let jump = 0; for (let n = 1; n < order.length; n += 1) jump = Math.max(jump, cells(order[n - 1][0]) - cells(order[n][0])); console.log('biggest step between two neighbours', jump.toFixed(2), 'cells');
const wants = kind === 'giant' ? [order[order.length >> 1][0], 760, 440, 0] : [order[order.length >> 1][0], 420, 315, 0];
const shots = wants.map((w) => { const [d, k] = order.reduce((a, b) => (Math.abs(b[0] - w) < Math.abs(a[0] - w) ? b : a)); P.stand(p, k, { zoom: 0.05, turn: 0.22, rise: 0.05 }); const s = P.shot(p, true, 20); console.log('at', d.toFixed(0), 'units:', cells(d).toFixed(2), 'cells'); return s; });
P.png(require('node:path').join(out, `nearer-${kind}.png`), shots, 2);
