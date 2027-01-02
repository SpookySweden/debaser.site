/* ONE UNIVERSE FOR EVERYBODY? Visitors with one window and one view of the whole map at the very same moment, who came at other times or whose computers draw at another pace: how many cells of their pictures differ, and whether it is the web's threads.   node Temp/black-holes/one-sky.cjs <case> */
'use strict';
const L = require('../THE-VIEW/load.cjs'), [w, h] = [600, 323];
const CASES = [[3950, 0.35, 10], [3950, 0.5667, 10], [3927, 0.5, 10], [3950, 0.5, 60], [3927, 0.45, 60], [674, 0.45, 10], [674, 0.45, 60]], [N, f, minutes] = CASES[Number(process.argv[2])];
const lum = (p) => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
// (`held`: one view for all, set anew before every picture; else a page nobody touches, which sees to its own.)
const visit = (before, pace, bare = false, held = true) => {
  const own = L.engine((file, text) => { const at = file.replace(/\\/g, '/'); if (!at.endsWith('cyclical/darkmatter.ts')) return text; const gone = '  const share = Math.ceil(wideAt(view.z) * 256);\n  if (share <= 0) return;'; const t = text.replace(/\r\n/g, '\n'); if (!t.includes(gone)) throw new Error('place'); return bare ? t.replace(gone, '  const share = Math.ceil(wideAt(view.z) * 256);\n  if (share <= 1e9) return;') : t; });
  own.lib('cyclical/deepfield.ts').DEEP.from = Infinity;
  if (process.env.TRUE_MAP === '1') { const M = own.lib('cyclical/true-map.ts'); M.TRUE_MAP.on = true; if (!M.putTable(require('../TRUE-WEB/make.cjs').open(require('node:fs').readFileSync(require('node:path').join(__dirname, `../../public/truemap/${N}.tmap`))))) throw new Error('no table'); }
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = own.values({ minutes }), px = new Uint32Array(w * h), T = own.moment(N, f, minutes), E = own.V.surveyEngine;
  own.clock.now = T - before * 1000;
  const state = E.init(env, values), rest = 1 / own.spreadAt(f);
  const hold = () => { if (!held) return; const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z: rest, lift: 0 }; root.camTo = { ...root.cam }; root.glide = null; root.roamed = true; };
  hold();
  const many = Math.round((before * 1000) / pace), D = own.lib('cyclical/darkmatter.ts').DREW;
  for (let k = many; k >= 0; k -= 1) { own.clock.now = T - k * pace; hold(); E.step(state, values, env); hold(); px.fill(0); E.render(state, values, px, own.palette, env); }
  return { px: px.slice(), grid: D.grid, keeps: D.keeps, specks: D.specks, z: state.cosmos.root.cam.z };
};
const WHO = [['the same again', 25, 1000 / 60], ['came half a second sooner', 25.5, 1000 / 60], ['draws 30 pictures a second', 25, 1000 / 30], ['draws 20 pictures a second', 25, 50], ['came 8 s before', 8, 1000 / 60], ['comes now', 0, 1000 / 60], ['came 60 s before', 60, 1000 / 60], ['came 120 s before', 120, 1000 / 60]];
for (const [bare, held, says] of [[false, true, 'one view held'], [true, true, 'one view held, WITHOUT the threads'], [false, false, 'pages left untouched']]) {
  const a = visit(25, 1000 / 60, bare, held); let lit = 0; for (const p of a.px) if (lum(p)) lit += 1;
  console.log(`universe ${N} at ${f}, CYCLE ${minutes}, ${says}: ${lit} of ${w * h} cells lit, grid ${a.grid}`);
  for (const [name, before, pace] of bare ? WHO.slice(0, 7) : WHO) {
    const b = visit(before, pace, bare, held); let [other, lost, far1, far2] = [0, 0, 0, 0];
    for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) {
      const k = y * w + x; if (a.px[k] === b.px[k]) continue; other += 1; const v = lum(a.px[k]); if (v === 0) continue; lost += 1;
      let [one, two] = [false, false]; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) if (b.px[k + j * w + i] === a.px[k]) { two = true; if (Math.abs(i) < 2 && Math.abs(j) < 2) one = true; }
      if (!one) far1 += 1; if (!two) far2 += 1;
    }
    // (As an eye has it: the light of squares of 8 x 8 cells.)
    let [sum, off] = [0, 0]; for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) { let [p, q] = [0, 0]; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { p += lum(a.px[(y + j) * w + x + i]); q += lum(b.px[(y + j) * w + x + i]); } sum += p; off += Math.abs(p - q); }
    console.log(`  who ${name.padEnd(27)}: ${other} cells other (${((100 * other) / (w * h)).toFixed(1)} in 100 of the picture); of the ${lit} lit ${((100 * lost) / lit).toFixed(1)} in 100 are another, ${((100 * far1) / lit).toFixed(1)} with no such dot a step off, ${((100 * far2) / lit).toFixed(1)} none two steps off; light by squares of 8: ${((100 * off) / sum).toFixed(1)} in 100 off; grid ${b.grid}, zoom ${(b.z / a.z).toFixed(3)} of the other's`);
  }
}
