/*
 * ONE HOLE on the bench: near black, large. One hole alone, turning; a galaxy passing behind; a galaxy torn and swallowed; two holes becoming one.
 *   node Temp/one-hole/bench.cjs out.mp4            the film (25 seconds)
 *   node Temp/one-hole/bench.cjs out-folder --at 1,6,8   stills
 */
'use strict';
const path = require('node:path');
const { engine, png } = require('../THE-VIEW/load.cjs');
const { sheet, film } = require('./words.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [w, h, BY, FPS, LONG] = [480, 270, 2, 30, 25];
const e = engine();
const O = e.lib('cyclical/one-hole.ts');
const { pixel, mix } = e.lib('engine.ts');
const GROUND = pixel(3, 4, 8);
const CYCLE = 600;
const GOLD = [pixel(255, 236, 190), pixel(238, 176, 74), pixel(214, 120, 60)];
const BLUE = [pixel(255, 236, 200), pixel(170, 196, 255), pixel(120, 150, 240)];
const ROSE = [pixel(255, 226, 200), pixel(240, 150, 150), pixel(200, 110, 190)];
const R = 30;
const plane = O.planeOf(11), other = O.planeOf(5);
/** What it ate before: small galaxies, one after another. */
const small = (n, from, every, inks, beam) => Array.from({ length: n }, (_, k) => {
  const [c, s] = [O.cosTurn(O.luck(k, from, 1)), O.sinTurn(O.luck(k, from, 1))];
  return { id: 1000 + k * 7 + from, at: -70 + k * every, fall: 7, dx: c * 190, dy: s * 190, size: 5, flat: 0.5, inks: inks[k % inks.length], stars: 70, beam };
});
const FIRST = small(34, 3, 1.95, [GOLD, ROSE, BLUE, GOLD], 0.35);
const SECOND = small(24, 91, 3, [BLUE, BLUE, GOLD], 0);
const TORN = { id: 4242, at: 16.2, fall: 6.6, dx: -150, dy: 62, size: 26, flat: 0.45, inks: BLUE, stars: 3000, beam: 0.12 };
/** The sky behind: a thread of the web and a few galaxies. */
const THREAD = Array.from({ length: 620 }, (_, k) => { const u = k / 620; return { x: u * w, y: 92 + 26 * O.sinTurn(u * 0.7 + 0.1) + 7 * (O.luck(k, 1) + O.luck(k, 2) - 1), ink: O.luck(k, 3) < 0.5 ? pixel(62, 74, 168) : pixel(104, 62, 148) }; });
const FAR = Array.from({ length: 90 }, (_, k) => ({ x: O.luck(k, 11) * w, y: O.luck(k, 12) * h, ink: mix(GROUND, GOLD[k % 3], 0.3 + 0.4 * O.luck(k, 13)) }));
const PASS = Array.from({ length: 900 }, (_, q) => { const out = O.luck(q, 21) ** 1.3; const t = (q % 2) / 2 + 0.4 * out + 0.1 * O.luck(q, 22); return { x: 17 * out * O.cosTurn(t), y: 17 * out * O.sinTurn(t) * 0.55, ink: out < 0.2 ? BLUE[0] : BLUE[1 + (q % 2)] }; });
function draw(px, t) {
  px.fill(0);
  const cx = 240, cy = 135;
  const wholeR = R * 1.3;
  // (The second hole comes in from the right.)
  const left = 21 - t;
  let holes = [{ x: cx, y: cy, r: R, plane, meals: [...FIRST, TORN] }];
  let discs = [O.discAt(cx, cy, R)], neck = 0, lenses = [{ x: cx, y: cy, r: R }];
  if (t > 14.5) {
    const T = O.MEET_HOLES.circle;
    const gx = 128, gy = -34;
    const b0 = { x: cx + gx + 210 * (1 - O.soft((t - 13) / 3)), y: cy + gy, r: R * 0.78, plane: other };
    if (left < T) {
      const m = O.meet({ a: { x: cx, y: cy, r: R, plane }, b: { x: cx + gx, y: cy + gy, r: R * 0.78, plane: other }, whole: wholeR, left, pace: 1 }, gx, gy);
      holes = [{ ...m.a, meals: [...FIRST, TORN] }, { ...m.b, meals: SECOND }];
      ({ discs, neck, lenses } = m);
    } else {
      holes.push({ ...b0, meals: SECOND });
      discs.push(O.discAt(b0.x, b0.y, b0.r));
      lenses.push(b0);
    }
  }
  const put = (x, y, ink, a = 1) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const c = mix(GROUND, ink, a); const i = y * w + x; if (px[i] === 0 || a > 0.5) px[i] = c; };
  const far = (x, y, ink, size = 1) => O.behind(x, y, lenses, size, (ax, ay, a) => put(ax, ay, ink, a));
  for (const s of FAR) far(s.x, s.y, s.ink);
  for (const s of THREAD) far(s.x, s.y, s.ink);
  const go = (t - 4) / 6.5;
  if (go > -0.2 && go < 1.2) { const [gx, gy] = [-40 + 560 * go, 186 - 58 * go]; for (const s of PASS) far(gx + s.x, gy + s.y, s.ink); }
  O.DOTS.n = 0;
  for (const hole of holes) for (const meal of hole.meals) O.starsOf(hole, meal, t, CYCLE);
  O.layDots(px, w, h, GROUND, false);
  O.layDiscs(px, w, h, discs, neck);
  O.layDots(px, w, h, GROUND, true);
}
module.exports = { draw, w, h, GROUND };
if (require.main === module) (async () => {
  const px = new Uint32Array(w * h);
  if (process.argv.includes('--at')) {
    for (const t of opt('at').split(',').map(Number)) { draw(px, t); png(path.join(process.argv[2], `bench-${t}.png`), px, w, h, 2, GROUND); }
    return;
  }
  const s = sheet(w * BY, h * BY);
  const f = film(process.argv[2], s.W, s.H, FPS, '20');
  const LINES = [[0, 'ONE HOLE. WHAT IT HAS TAKEN GOES ROUND IT'], [4, 'A GALAXY PASSES BEHIND'], [10, 'A GALAXY GOES IN'], [16.4, 'TWO HOLES BECOME ONE']];
  for (let k = 0; k < LONG * FPS; k += 1) {
    draw(px, k / FPS);
    s.paste(px, w, h, 0, 0, BY, GROUND);
    s.words(LINES.filter(([t]) => t <= k / FPS).pop()[1], 16, h * BY - 30, 3);
    await f.add(s.data);
  }
  await f.end();
})();
