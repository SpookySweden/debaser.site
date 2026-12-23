// From orbit to the ground of a grown world, by the site's own camera: node Temp/living-ground/round-film.cjs --frames 240 --part 0 --of 16 [--every 1] --out <folder>
// Each part grows for itself only the pieces its own pictures ask for: that any two parts agree is part of the proof.
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const OUT = path.resolve(opt('out', 'Temp/living-ground/out/round')); const FRAMES = Number(opt('frames', 240)), PART = Number(opt('part', 0)), OF = Number(opt('of', 1)), EVERY = Number(opt('every', 1)), AWAY = Number(opt('away', 1.014));
const only = opt('only', null);
const { load, fly } = require('../terrain-readable/lib.cjs');
const { follow, makeRound } = require('./round-world.cjs');
const { roundLive } = require('./round-look.cjs');
const { scenes } = require('./scenes.cjs');
const L = load({ plants: [['tiles.ts', 'const MOST_TILES = 900;', 'const MOST_TILES = 9000;']] });
const { makeLoader } = require('../terrain-bake2/loader.cjs'); void makeLoader;
const W = 480, H = 270, LOOK = 14;
(async () => {
  const t0 = Date.now(); fs.mkdirSync(OUT, { recursive: true });
  const { terrain } = require('./round-world.cjs');
  const own = terrain(); const w = own.worldOf(); const two = opt('chain', '1') === '2'; const first = makeRound(own, w); const way = follow(first); const spot = way[3].q; const R = two ? require('./round2.cjs').makeRound(own, w) : first;
  const live = L.looks[LOOK - 1].live; const data = roundLive(R, scenes.provinces.land.INK, two ? { finest: 2, fine: (x, y, z) => own.snoise(w.hillNoise, x, y, z) } : { finest: 3 });
  // Looking up the river: toward the highest land about.
  const el = Math.hypot(spot[2], spot[0]); const E = [spot[2] / el, 0, -spot[0] / el], U = [spot[1] * E[2], spot[2] * E[0] - spot[0] * E[2], -spot[1] * E[0]];
  let ahead = E, top = -1; for (let k = 0; k < 24; k += 1) { const a = (k * Math.PI) / 12; const d = E.map((e, i) => e * Math.cos(a) + U[i] * Math.sin(a)); let s = 0; for (const r of [0.04, 0.07, 0.1]) { const q = spot.map((v, i) => v + d[i] * r); const n = Math.hypot(...q); s += R.worldAt(R.world.h, q.map((v) => v / n)); } if (s > top) { top = s; ahead = d; } }
  const g0 = spot.map((v, i) => v - ahead[i] * (AWAY - 1) * 1.6); const gl = Math.hypot(...g0); const g = g0.map((v) => v / gl); const kd = ahead[0] * g[0] + ahead[1] * g[1] + ahead[2] * g[2]; const t1 = ahead.map((v, i) => v - kd * g[i]); const tl = Math.hypot(...t1);
  const mine = []; const list = only === null ? null : only.split(',').map(Number);
  const wanted = (n) => (list !== null ? list.includes(n) && list.indexOf(n) % OF === PART : n % EVERY === 0 && Math.floor((n / FRAMES) * OF) === PART);
  const draw = L.T.terrainDraw; const jobs = [];
  const T = { ...L.T, terrainDraw: (ts, world, px, pw, ph, v) => {
    const n = Math.round((v.clock - 1030) * 60) - 1;
    if (n < 0) { if (v.clock < 1000.6) return draw(ts, world, px, pw, ph, v); return { wanted: 0 }; }
    if (!wanted(n)) return { wanted: 0 };
    live.now = data; L.style.STYLE.n = LOOK; px.fill(0);
    draw(ts, world, px, pw, ph, v);
    L.style.STYLE.n = 0; live.now = null;
    const { rgb } = require('./draw.cjs');
    jobs.push(sharp(rgb(px, 2), { raw: { width: W * 2, height: H * 2, channels: 3 } }).png().toFile(path.join(OUT, `f${String(n).padStart(4, '0')}.png`)));
    mine.push(n); console.log(`picture ${n} at ${((Date.now() - t0) / 1000).toFixed(0)} s, ${R.count()} pieces grown`);
    return { wanted: 0 };
  } };
  fly({ ...L, T }, { kind: 'temperate', nth: 11, path: 'down', frames: FRAMES, W, H, away: AWAY, clouds: false, sunHigh: Number(opt('sun', 0.5)), over: { g, t: t1.map((v) => v / tl) } }, () => {});
  await Promise.all(jobs);
})().catch((e) => { console.error(e); process.exit(1); });
