/* ONE HOLE at three sizes at once, each cell as large as in the others: filling the picture, 30 cells across, 6 cells. node Temp/one-hole/sizes.cjs out.mp4 [seconds] */
'use strict';
const { engine } = require('../THE-VIEW/load.cjs');
const { sheet, film } = require('./words.cjs');
const e = engine();
const O = e.lib('cyclical/one-hole.ts');
const { pixel } = e.lib('engine.ts');
const GROUND = pixel(3, 4, 8);
const [LONG, FPS, BY] = [Number(process.argv[3] ?? 12), 30, 3];
const INKS = [[pixel(255, 236, 190), pixel(238, 176, 74), pixel(214, 120, 60)], [pixel(255, 236, 200), pixel(170, 196, 255), pixel(120, 150, 240)], [pixel(255, 226, 200), pixel(240, 150, 150), pixel(200, 110, 190)]];
// (The same hole and the same galaxies in all three; how many dots, by the hole's size, as on the map: `one-hole-map.ts`.)
const VIEWS = [[42, 260, 200], [15, 150, 200], [3, 60, 200]].map(([r, w, h]) => ({ r, w, h, px: new Uint32Array(w * h) }));
const plane = O.planeOf(11);
const N = 60;
const meals = (r) => { const stay = Math.min(2200, 24 + 1.7 * r * r) / (N * 0.75 + 25); return Array.from({ length: N }, (_, k) => ({ id: 1000 + k * 7, at: -60 + (k * 75) / N, fall: 7, dx: 6 * r * O.cosTurn(O.luck(k, 1)), dy: 6 * r * O.sinTurn(O.luck(k, 1)), size: 0.15 * r, flat: 0.5, inks: INKS[k % 3], stars: Math.max(6, Math.ceil(stay) + 1), stay, beam: 0.3 })); };
(async () => {
  const s = sheet(VIEWS.reduce((v, { w }) => v + w * BY + 6, -6), 200 * BY);
  const f = film(process.argv[2], s.W, s.H, FPS, '20');
  for (let k = 0; k < LONG * FPS; k += 1) {
    let x = 0;
    s.clear();
    VIEWS.forEach(({ r, w, h, px }, n) => {
      px.fill(0);
      O.DOTS.n = 0;
      for (const meal of meals(r)) O.starsOf({ x: w / 2, y: h / 2, r, plane }, meal, k / FPS, 600);
      O.layDots(px, w, h, GROUND, false);
      O.layDiscs(px, w, h, [O.discAt(w / 2, h / 2, r)]);
      O.layDots(px, w, h, GROUND, true);
      s.paste(px, w, h, x, 0, BY, GROUND);
      s.words(['FILLING IT', '30 CELLS', '6 CELLS'][n], x + 12, h * BY - 30, 3);
      x += w * BY + 6;
    });
    await f.add(s.data);
  }
  await f.end();
})();
