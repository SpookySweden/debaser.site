/** At which speeds of turning, and stopping when, a shell would keep an old side of itself (SHIPPER's find): with the mend, and with it taken out. node Temp/SUNS-LIVES/turned.cjs */
const { load } = require('../SPARKLE/kit.cjs');
const [W, H2] = [200, 160], GROUND = 0xff241418;
const ways = (a) => ({ rx: Math.cos(a), ry: 0, rz: -Math.sin(a), ux: -0.36 * Math.sin(a), uy: 0.933, uz: -0.36 * Math.cos(a), fx: Math.sin(a) * 0.933, fy: 0.36, fz: Math.cos(a) * 0.933 });
const form = { seed: 91, kind: 'ring', axis: [0.3, 0.9, 0.316], waist: 0.5, uneven: 0.4 }, outs = [{ wide: 60, lit: 0.9, age: 0.4, much: 0.9 }, { wide: 38, lit: 0.6, age: 0.2, much: 0.5 }];
for (const plant of [null, ['starfieldplus/shellnear.ts', ' || of.made !== view.made', '']]) {
  const Sh = load(undefined, 'now', plant).at('starfieldplus/shellnear');
  const pic = (id, a, still = false) => { const px = new Uint32Array(W * H2).fill(GROUND); Sh.shellsMayBeMade(); Sh.drawShells(px, W, H2, 100, 80, 1, id, id, form, outs, ways(a), GROUND, 0, still); return px; };
  const apart = (p, q) => p.reduce((n, c, i) => n + (c === q[i] ? 0 : 1), 0) / p.reduce((n, c) => n + (c === GROUND ? 0 : 1), 1);
  for (let k = 0; k < 90; k += 1) pic(1, 0);
  let a = 0;
  for (const speed of [0.012, 0.03, 0.06]) {
    const list = [];
    for (let turn = 10; turn < 76; turn += 1) { for (let k = 0; k < turn; k += 1) pic(1, (a += speed)); for (let k = 0; k < 70; k += 1) pic(1, a); list.push(100 * apart(pic(1, a), pic(2, a, true))); }
    console.log(`${plant === null ? 'MENDED ' : 'WITHOUT'} ${speed}: ${list.map((v) => v.toFixed(0)).join(' ')}`);
  }
}
