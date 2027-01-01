/**
 * NIGHT OVER A WORLD (FEEDBACK.md, 11): down to worlds and up again by the wheel, a roll every 0.35 s. At how many rolls does one hang over the night side?
 *   node Temp/near-ways/night.cjs <case> [how many worlds, 6] [before: time and the day side as they were] [first sun, 0]
 *   node Temp/near-ways/night.cjs stills <case> <the sun's number> <out folder>: the last ten rolls down to that sun's world, before and after, and the two laid together (2-night.png).
 * The sun's height over the place below: 90 straight over it, under 0 night. Also: how far it moves in one roll, how much time's pace changes in one step as the ground's camera takes over and gives back, and how fast
 * what is below slides by (in one's own heights a second).
 */
const { stand } = require('./kit.cjs');
/** Time and the day side as they were before the mend. */
const BEFORE = ['starfieldplus/step-ground.ts', "return nearly('way') ? Math.max(", 'return false ? Math.max(', "nearly('way') ? KEEP_CALM", 'false ? KEEP_CALM'];
/** Rides over `many` worlds of one galaxy: a line each, and the sums. `still(name, T)` at every roll if asked. */
function nights(which, { many = 6, before = false, first = 0, plant = null, say = console.log, w = 300, h = 162, still = null, only = null, waits = 21 } = {}) {
  const T = stand(which, { w, h, plant: plant ?? (before ? BEFORE : null) }), { g, K, St } = T, G = K.at('starfieldplus/step-ground'), L = K.at('starfieldplus/terrain/index');
  T.N.dust = T.N.band = still !== null;
  const all = { worlds: 0, rolls: 0, night: 0, most: 0, jump: 0, slide: 0, arrived: 0 };
  for (let k = first; k < g.systems.length && all.worlds < many; k += 7) {
    if (only !== null && k !== only) continue;
    if (!K.at('starfieldplus/state').sunOn(g, k, Number(T.gv().systems))) continue;
    const m = g.systems[k].planets.findIndex((q, i) => (L.terrainWorld(g.terrain, g.systems, k, i)?.kind ?? 'gas') !== 'gas');
    if (m < 0) continue;
    St.goTo(g, k, T.gv(), m); T.go(900, 450); T.go(4, 2);
    // (Only one there is: a sun not yet born has its worlds' numbers already, and nothing to be seen of them.)
    if (g.visit === null || g.visit.planet !== m || T.spot(k, m) === null || (K.at('starfieldplus/sun-now').sunHere(g, k)?.state ?? 'shining') !== 'shining') continue;
    all.worlds += 1;
    let was = null, sun = null, seen = 0, dark = 0, most = 0, jump = 0, slide = 0, arrived = null, day = 0, told = [];
    const see = () => {
      const t = g.visit?.terrain ?? null, now = { on: t !== null, ease: g.ease };
      // (A step's pace is told before its camera moves: the step after the one that hands over has the new one's.)
      if (was !== null && (now.on !== was.on || was.fresh)) jump = Math.max(jump, Math.abs(Math.log(now.ease / was.ease)));
      now.fresh = was !== null && now.on !== was.on;
      if (t !== null) {
        day = t.day; const over = G.sunOver(g, t); if (arrived === null) arrived = 90 - (G.angleOf(t.c.g, over) * 180) / Math.PI;
        if (was?.g !== undefined) slide = Math.max(slide, (G.angleOf(was.g, t.c.g) * 60) / Math.max(0.003, L.awayOf(t.c) - 1));
        now.g = [...t.c.g];
      }
      was = now;
    };
    T.point({ x: w / 2, y: h / 2 });
    for (const way of ['wheel-in', 'wheel-out']) for (let n = 0; n < 46; n += 1) {
      T.act(way); T.go(waits, still === null ? 1e9 : 3, see);
      const t = g.visit?.terrain ?? null; if (t === null) { if (way === 'wheel-out') break; continue; }
      const up = 90 - (G.angleOf(t.c.g, G.sunOver(g, t)) * 180) / Math.PI, high = L.awayOf(t.c) - 1;
      seen += 1; if (up < 0) dark += 1; if (sun !== null) most = Math.max(most, Math.abs(up - sun)); sun = up;
      told.push(`${way === 'wheel-in' ? '' : '^'}${high.toFixed(3)}:${up.toFixed(0)}`);
      if (still !== null) still({ way, n, high, up, ease: g.ease }, T);
    }
    all.rolls += seen; all.night += dark; all.most = Math.max(all.most, most); all.jump = Math.max(all.jump, jump); all.slide = Math.max(all.slide, slide); if ((arrived ?? 0) < 0) all.arrived += 1;
    say(`world ${k}/${m}, day ${day.toFixed(0)} s, come to with the sun at ${arrived?.toFixed(0)}: ${dark} of ${seen} rolls by night, the sun moved ${most.toFixed(0)} degrees in a roll, pace ${(100 * jump).toFixed(1)}% a step, slides ${slide.toFixed(2)} | ${told.filter((_, i) => i % 5 === 0).join(' ')}`);
    while (g.visit !== null && g.visit.planet >= 0 && (g.visit.terrain ?? null) !== null) { T.act('wheel-out'); T.go(20, 1e9); }
  }
  return all;
}
module.exports = { nights, BEFORE };
/** The last ten rolls down, as pictures of 600 x 323, and what each is of. */
async function stills(which, sun, folder, before) {
  const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), kept = [], name = before ? 'before' : 'after';
  let low = false;
  nights(which, { many: 1, only: sun, first: sun, before, w: 600, h: 323, still: ({ way, n, high, up, ease }, T) => {
    if (low || way !== 'wheel-in') return;
    kept.push({ n, high, up, ease, px: Uint32Array.from(T.pixels) }); if (kept.length > 10) kept.shift();
    low = high < 0.0032;
  } });
  fs.mkdirSync(folder, { recursive: true });
  const list = [];
  for (const [i, { n, high, up, ease, px }] of kept.entries()) {
    const buf = Buffer.alloc(px.length * 3); for (let q = 0; q < px.length; q += 1) { buf[q * 3] = px[q] & 255; buf[q * 3 + 1] = (px[q] >>> 8) & 255; buf[q * 3 + 2] = (px[q] >>> 16) & 255; }
    const file = path.join(folder, `${name}-${i}.png`); await sharp(buf, { raw: { width: 600, height: 323, channels: 3 } }).png().toFile(file);
    list.push(`${file}=${name} ${n + 1}: ${high.toFixed(3)} up, sun ${up.toFixed(0)}`);
    console.log(`${file} roll ${n + 1}: ${high.toFixed(4)} radii up, the sun at ${up.toFixed(0)}, time x${ease.toFixed(3)}`);
  }
  return list;
}
if (require.main === module && process.argv[2] === 'stills') (async () => {
  const [which, sun, folder] = process.argv.slice(3), path = require('node:path');
  const a = await stills(which, Number(sun), folder, true), b = await stills(which, Number(sun), folder, false), rows = [];
  for (let k = 0; k < 10; k += 5) rows.push(...a.slice(k, k + 5), ...b.slice(k, k + 5));
  require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), path.join(folder, '2-night.png'), '5', '600', ...rows]);
})();
else if (require.main === module) {
  const [which, many = '6', when = 'after', first = '0'] = process.argv.slice(2);
  const a = nights(which, { many: Number(many), before: when === 'before', first: Number(first) });
  console.log(`${which}, ${when}: ${a.worlds} worlds (${a.arrived} come to by night), ${a.night} of ${a.rolls} rolls by night; at most the sun moved ${a.most.toFixed(0)} degrees in a roll, time's pace ${(100 * a.jump).toFixed(1)}% in a step at the hand-over, the ground ${a.slide.toFixed(2)} heights a second`);
}
