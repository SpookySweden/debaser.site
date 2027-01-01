/*
 * ONE HOLE at 60, 18 and 6 cells across, as it was (left) and as it is (right), 10 seconds at real pace, and how much its ring is SEEN to turn.
 *   node Temp/one-hole/turns.cjs out.mp4                the film
 *   node Temp/one-hole/turns.cjs out.png --at 3         a still
 *   node Temp/one-hole/turns.cjs --measure              the numbers alone
 * TURNS: light by angle round the hole (72 parts, each the mean of five), 4 seconds; each part's own mean taken off; what is left, against the ring's mean light.
 */
'use strict';
const { execFileSync } = require('node:child_process');
const { engine, png, REPO } = require('../THE-VIEW/load.cjs');
const { sheet, film } = require('./words.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
/** What it is held against: the ring before the pieces. */
const BEFORE = opt('before', '75b25c921');
const SECONDS = 600;
function law(old) {
  const e = engine(old ? (file, source) => (/cyclical[\\/]one-hole\.ts$/.test(file) ? execFileSync('git', ['show', `${BEFORE}:app/lib/backdrops/cyclical/one-hole.ts`], { cwd: REPO, encoding: 'utf8' }) : source) : null);
  const O = e.lib('cyclical/one-hole.ts');
  if (!old) for (const [k, v] of (opt('set', '') || '').split(',').filter(Boolean).map((s) => s.split('='))) { const [a, b] = k.split('.'); O[a][b] = Number(v); }
  const { pixel, mix } = e.lib('engine.ts');
  const GROUND = pixel(3, 4, 8);
  const GOLD = [pixel(255, 236, 190), pixel(238, 176, 74), pixel(214, 120, 60)];
  const BLUE = [pixel(255, 236, 200), pixel(170, 196, 255), pixel(120, 150, 240)];
  const ROSE = [pixel(255, 226, 200), pixel(240, 150, 150), pixel(200, 110, 190)];
  const more = old ? 1 : Number(opt('more', '1.45'));
  /** A hole `r` cells half wide that takes a galaxy every two seconds: how many stars of each, by the map's law (`STARS` in `one-hole-map.ts`), or 70 near by. */
  function hole(r, id, every = 1.95) {
    const plane = O.planeOf(id);
    const across = r * O.roomAt(r);
    const covers = 28 * across * across * Math.abs(plane.ax * plane.by - plane.ay * plane.bx) * 0.82;
    const stay = r >= 25 ? more * 180 : (old ? covers * (0.3 + 0.22 * O.soft((r - 2) / 10)) : 0.93 * O.roomIn(r, plane)) / (85 / every + 36);
    const far = 6.3 * r;
    const meals = Array.from({ length: Math.ceil(110 / every) }, (_, k) => {
      const [c, s] = [O.cosTurn(O.luck(k, 3, 1)), O.sinTurn(O.luck(k, 3, 1))];
      const id = 1000 + k * 7 + 3;
      const heavy = old ? 1 : O.weightOf(id);
      return { id, at: -92 + k * every, fall: 7, dx: c * far, dy: s * far, size: r / 6, flat: 0.5, inks: [GOLD, ROSE, BLUE, GOLD][k % 4], stars: r >= 25 ? (stay + 8 * more) * heavy : Math.max(6, stay * heavy + 1), stay: stay * heavy, beam: r >= 25 ? 0.35 : 0.2 };
    });
    return { r, plane, meals };
  }
  const thread = Array.from({ length: 700 }, (_, k) => ({ u: k / 700, d: O.luck(k, 1) + O.luck(k, 2) - 1, ink: O.luck(k, 3) < 0.5 ? pixel(62, 74, 168) : pixel(104, 62, 148) }));
  function draw(px, w, h, x, y, it, t) {
    px.fill(0);
    const { r, plane, meals } = it;
    const lens = { x, y, r };
    const put = (ax, ay, ink, a = 1) => { ax = Math.floor(ax); ay = Math.floor(ay); if (ax < 0 || ay < 0 || ax >= w || ay >= h) return; const i = ay * w + ax; if (px[i] === 0 || a > 0.5) px[i] = mix(GROUND, ink, a); };
    for (const s of thread) O.behind(s.u * w, y - r * 1.7 + 0.5 * r * O.sinTurn(s.u * 0.8 + 0.1) + s.d * (1 + r / 8), [lens], 1, (ax, ay, a) => put(ax, ay, s.ink, a));
    O.DOTS.n = 0;
    for (const meal of meals) O.starsOf({ x, y, r, plane }, meal, t, SECONDS);
    const dots = O.DOTS.n;
    O.layDots(px, w, h, GROUND, false);
    O.layDiscs(px, w, h, [O.discAt(x, y, r)]);
    O.layDots(px, w, h, GROUND, true);
    return dots;
  }
  /** (The ring alone, from its dots.) */
  function turns(it) {
    const [parts, all] = [72, []];
    let dots = 0;
    for (let t = 2; t < 6; t += 0.1) {
      const row = new Float64Array(parts);
      O.DOTS.n = 0;
      for (const meal of it.meals) O.starsOf({ x: 0, y: 0, r: it.r, plane: it.plane }, meal, t, SECONDS);
      const seen = new Map();
      for (let n = 0; n < O.DOTS.n; n += 1) {
        const [x, y] = [O.DOTS.x[n], O.DOTS.y[n]];
        if (Math.hypot(x, y) > it.r * O.roomAt(it.r) * 4.2) continue;
        const [i, j, p] = [Math.floor(x), Math.floor(y), O.DOTS.ink[n]];
        if (O.DOTS.z[n] < 0 && Math.hypot(i + 0.5, j + 0.5) < it.r) continue;
        const v = O.DOTS.light[n] * (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255));
        const key = i * 4096 + j;
        if (v > (seen.get(key)?.v ?? 0)) seen.set(key, { v, a: Math.atan2(j + 0.5, i + 0.5) });
      }
      dots += seen.size;
      for (const { v, a } of seen.values()) row[Math.floor((a / (2 * Math.PI) + 1) * parts) % parts] += v;
      all.push(row.map((_, k) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + row[(k + d + parts) % parts], 0) / 5));
    }
    let [left, mean] = [0, 0];
    for (let k = 0; k < parts; k += 1) {
      const own = all.reduce((sum, row) => sum + row[k], 0) / all.length;
      mean += own / parts;
      for (const row of all) left += (row[k] - own) ** 2 / parts / all.length;
    }
    return { turns: Math.sqrt(left) / mean, light: mean, cells: dots / all.length };
  }
  /** The ring alone, cell by cell at 30 pictures a second: how many of 36 parts of the way round have light (in the middle, at the least), and how many of its lit cells come or go in one picture (in the middle, at the most). */
  function quiet(it) {
    const [parts, moved] = [[], []];
    let was = null;
    for (let k = 0; k < 120; k += 1) {
      O.DOTS.n = 0;
      for (const meal of it.meals) O.starsOf({ x: 0.5, y: 0.5, r: it.r, plane: it.plane }, meal, 2 + k / 30, SECONDS);
      const [on, round] = [new Set(), new Set()];
      for (let n = 0; n < O.DOTS.n; n += 1) {
        const [i, j] = [Math.floor(O.DOTS.x[n]), Math.floor(O.DOTS.y[n])];
        if (Math.hypot(i, j) > it.r * O.roomAt(it.r) * 4.2 || O.DOTS.light[n] < 0.1 || (O.DOTS.z[n] < 0 && Math.hypot(i, j) < it.r)) continue;
        on.add(i * 4096 + j);
        round.add(Math.floor((Math.atan2(j, i) / (2 * Math.PI) + 1) * 36) % 36);
      }
      parts.push((100 * round.size) / 36);
      if (was !== null) moved.push((100 * ([...on].filter((c) => !was.has(c)).length + [...was].filter((c) => !on.has(c)).length)) / 2 / Math.max(1, on.size));
      was = on;
    }
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    return `round it ${mean(parts).toFixed(0)}, least ${Math.min(...parts).toFixed(0)}; come or go ${mean(moved).toFixed(0)}, most ${Math.max(...moved).toFixed(0)}`;
  }
  return { O, GROUND, hole, draw, turns, quiet };
}
const VIEWS = process.argv.includes('--small') ? [[9, 110, 95, 3, 11], [3, 110, 95, 3, 11], [5, 110, 95, 3, 11]] : [[30, 250, 190, 3, 11], [9, 110, 95, 3, 11], [3, 110, 95, 3, 11]];
const sides = [law(true), law(false)].map((one) => ({ ...one, holes: VIEWS.map(([r, , , , id]) => one.hole(r, id)) }));
sides.forEach((side, n) => side.holes.forEach((it) => { const { turns, light, cells } = side.turns(it); console.log(`${n ? 'now' : 'was'} ${it.r * 2} cells: turns ${turns.toFixed(2)}, light ${light.toFixed(0)}, cells lit ${cells.toFixed(0)}; ${side.quiet(it)}`); }));
if (!process.argv.includes('--measure')) (async () => {
  const BY = 3;
  const s = sheet((250 + 110) * 2 * BY + 18, 190 * BY);
  const frame = (t) => {
    s.clear();
    sides.forEach((side, n) => {
      const x0 = n * (360 * BY + 12);
      side.holes.forEach((it, k) => {
        const [, w, h] = VIEWS[k];
        const px = new Uint32Array(w * h);
        side.draw(px, w, h, w / 2, h / 2 + (k === 0 ? 8 : 4), it, t);
        s.paste(px, w, h, x0 + (k === 0 ? 0 : 250 * BY + 6), k === 2 ? 95 * BY : 0, BY, side.GROUND);
      });
      s.words(n ? 'NOW' : 'AS IT WAS', x0 + 12, 190 * BY - 24, 3);
    });
  };
  if (process.argv.includes('--at')) {
    frame(Number(opt('at')));
    const px = new Uint32Array(s.W * s.H);
    for (let i = 0; i < px.length; i += 1) px[i] = (0xff000000 | s.data[i * 3] | (s.data[i * 3 + 1] << 8) | (s.data[i * 3 + 2] << 16)) >>> 0;
    png(process.argv[2], px, s.W, s.H, 1, 0);
    return;
  }
  const f = film(process.argv[2], s.W, s.H, 30, '18');
  for (let k = 0; k < 300; k += 1) { frame(k / 30); await f.add(s.data); }
  await f.end();
})();
