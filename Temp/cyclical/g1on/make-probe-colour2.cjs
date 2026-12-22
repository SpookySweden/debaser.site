// Builds probe-colour2.cjs from check-cyclical-true-colour's helpers: one close sun drawn with the gear off then on, the cells that
// differ listed (place, colour, distance from the sun's centre over r). `node probe-colour2.cjs <look> <k> <zoom> [websky0]`.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'check-cyclical-true-colour.cjs'), 'utf8').replace(/\r\n/g, '\n');
let head = src.slice(0, src.indexOf('/* ------------------------------------------------------------------ every body */'));
head = head.replace("const ROOT = process.env.TRUE_COLOUR_OUT || path.join(__dirname, 'cyclical-true-colour-out');", "const ROOT = path.join(__dirname, '..', '..', 'cyclical-true-colour-out');");
const tail = `
const SR = at('starfieldplus/stretch.js');
const [, , lookName, kk, zz, cut] = process.argv;
if (cut === 'websky0') at('cyclical/websky.js').WEBSKY.most = 0;
G.rememberGalaxy(31337, { kind: 'dwarf', heart: PL.heartOf('dwarf', 31337) });
const v = values({ colours: lookName });
const e = env(0);
const k = Number(kk);
const z = Number(zz);
const pics = {};
for (const g of [false, true]) {
  SR.gearStars(g);
  const sky = alone({ name: 'dwarf', seed: 31337, age: 0.6 }, k, -1, e);
  ST.goTo(sky, k, v);
  stand(sky, v, e, 1, 2);
  stand(sky, v, e, z);
  U.project(sky.camera, sky.systems[k].x, sky.systems[k].y, sky.systems[k].z, W, H, seen);
  const r = (sky.systems[k].radius * 3 * sky.camera.focal) / seen.depth;
  pics[g] = { px: pixels.slice(), sx: seen.sx, sy: seen.sy, r, ruler: JSON.stringify(sky.ruler), pair: JSON.stringify(sky.systems[k].companions ?? null), planets: sky.systems[k].planets.length, under: [[46,20],[59,23]].map(([x,y]) => JSON.stringify(ST.bodyUnder(sky, x, y))).join(' '), drawn: JSON.stringify(typeof ST.pairDrawn === 'function' ? ST.pairDrawn() : 'none') };
}
const a = pics[false];
const b = pics[true];
console.log('off: centre', a.sx.toFixed(1), a.sy.toFixed(1), 'r', a.r.toFixed(1), a.ruler, '| on: centre', b.sx.toFixed(1), b.sy.toFixed(1), 'r', b.r.toFixed(1), b.ruler);
const diff = [];
for (let i = 0; i < W * H; i += 1) if (a.px[i] !== b.px[i]) diff.push(i);
console.log('cells that differ', diff.length); console.log('companions', a.pair, 'planets', b.planets, 'bodyUnder at the two cells, gear on:', b.under, '| off:', a.under); console.log('pairDrawn off', a.drawn, '| on', b.drawn);
const hex = (p) => '#' + channels(p).map((c) => c.toString(16).padStart(2, '0')).join('');
const rings = {};
for (const i of diff) { const x = i % W; const y = (i - x) / W; const d = Math.hypot(x + 0.5 - b.sx, y + 0.5 - b.sy) / b.r; const band = d < 1 ? 'inside' : d < 1.04 ? 'edge' : d <= 1.3 ? 'flames ring' : 'beyond'; rings[band] = (rings[band] || 0) + 1; }
console.log('where', JSON.stringify(rings));
for (const i of diff.slice(0, 12)) { const x = i % W; const y = (i - x) / W; console.log(' ', x, y, 'd/r', (Math.hypot(x + 0.5 - b.sx, y + 0.5 - b.sy) / b.r).toFixed(2), 'off', hex(a.px[i]), 'on', hex(b.px[i])); }
`;
fs.writeFileSync(path.join(__dirname, 'probe-colour2.cjs'), head + tail);
console.log('written');
