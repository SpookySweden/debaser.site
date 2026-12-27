/* eslint-disable */
/**
 * ONE LIGHT (app/lib/backdrops/starfieldplus/terrain/one-light.ts; docs/lanes/one-light/).
 *  OFF    with the switch off every picture is, cell for cell, the one there was before it: six kinds of world, from space, on the way down and near the ground, half lit and by night, under
 *         one sun and two, through a camera and as a plain disc. PINS: each picture's sum, made from `main` as it was before (4405f5715).
 *  LOW    on, near the ground nothing of it is left: the pictures there are the pins too.
 *  WAY    on, coming down from space to the ground's own light, no picture differs from the one before by a leap: never by more than LEAP times what its neighbours do.
 *   node Temp/check-terrain-one-light.cjs [--plants] [--pin <a commit>]   (that commit's own sums, to be written in here once the ground itself is changed on purpose)
 * Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts, one-light.ts, two.ts.
 */
'use strict';
const crypto = require('node:crypto');
const { load, fly, worldOf, paletteOf } = require('./terrain-readable/lib.cjs');
const PINS = require('./world-light/pins.json');
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1] ?? ''; };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const KINDS = ['temperate', 'ocean', 'desert', 'ice', 'volcanic', 'airless'];
/** Heights in radii from the middle: from space, on the way down, near the ground. */
const HEIGHTS = { space: 1.9, way: 1.45, low: 1.12 };
const at = (high, g, right, t, side, back) => { const f = unit(right.map((v, i) => v * side - t[i] * back)); return unit(g.map((v, i) => v * high + f[i] * Math.sqrt(1 - high * high))); };
const sumOf = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 12);
function sums(L, on, only = null) {
  L.FIN.READ.on = false;
  const one = (() => { try { return L.get('one-light.ts').ONE_LIGHT; } catch { return null; } })();
  if (one !== null) one.on = on;
  const out = {};
  for (const kind of KINDS) {
    for (const [height, away] of Object.entries(HEIGHTS)) for (const [hour, high] of [['half', 0.3], ['night', -0.25]]) for (const two of [false, true]) {
      const name = `${kind} ${height} ${hour}${two ? ', two suns' : ''}`;
      if ((two && (kind === 'airless' || hour === 'night')) || (only !== null && !only(name))) continue;
      const suns = (n, { g, t, right }) => {
        const first = at(high, g, right, t, -0.9, 0.35);
        if (!two) return { first };
        const [x, y, z] = at(0.12, g, right, t, 0.8, -0.6);
        return { first, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff } };
      };
      fly(L, { kind, path: 'still', frames: 1, W: 160, H: 120, away, suns }, ({ px }) => { out[name] = sumOf(px); });
    }
    // The plain disc, as a world not yet flown to is drawn.
    const name = `${kind} disc`;
    if (only !== null && !only(name)) continue;
    const { w, body } = worldOf(L, kind); const [W, H] = [120, 120]; const px = new Uint32Array(W * H); const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
    for (let n = 0; n < 24; n += 1) { px.fill(0); L.T.terrainDraw(ts, w, px, W, H, { cx: 60, cy: 60, r: 44, away: 4, lx: -0.8, ly: -0.2, lz: -0.4, spin: 0.6, tilt: 0.3, colour: 0xff80a0c0, sun: 0xffb0e0ff, airHeight: body.air, palette: paletteOf(L), clock: 1000 + n * 0.5, manmade: false, weather: null, bakeMs: 1e6, now: () => 0 }); }
    out[name] = sumOf(px);
  }
  return out;
}
/** The greatest leap on the way down: a picture's difference from the one before, against the middle of the eight round it. */
const LEAP = 1.6;
function leapOf(L) {
  L.FIN.READ.on = false; L.get('one-light.ts').ONE_LIGHT.on = true;
  const N = 80; let last = null; const moved = [];
  fly(L, { kind: 'desert', path: 'still', frames: N, W: 200, H: 120, away: 1.9, suns: (n, { g, t, right }) => ({ first: at(0.3, g, right, t, -0.9, 0.35) }),
    steer: (cam, n) => { cam.lhAim = Math.log(0.9) + (Math.log(0.13) - Math.log(0.9)) * Math.min(1, n / (N - 8)); } }, ({ px }) => {
    if (last !== null) { let d = 0; for (let i = 0; i < px.length; i += 1) for (const k of [0, 8, 16]) d += Math.abs(((px[i] >>> k) & 255) - ((last[i] >>> k) & 255)); moved.push(d / px.length); }
    last = px.slice();
  });
  let most = 0, where = 0;
  for (let n = 8; n < moved.length - 8; n += 1) { const round = [-4, -3, -2, -1, 1, 2, 3, 4].map((k) => moved[n + k]).sort((a, b) => a - b); const leap = moved[n] / (0.5 * (round[3] + round[4]) + 0.2); if (leap > most) [most, where] = [leap, n]; }
  return { most, where };
}
const pin = arg('--pin');
if (pin !== null) { console.log(`PINS ${JSON.stringify(sums(load({ rev: pin }), false))}`); process.exit(0); }
const others = (now) => Object.keys(now).filter((name) => now[name] !== PINS[name]);
const G = 'globe.ts';
if (process.argv.includes('--plants')) {
  let missed = 0;
  const some = (name) => name.startsWith('temperate') || name.startsWith('desert');
  for (const [name, plants, on, least] of [
    ['the switch on', [], true, 6],
    ['its light there whatever the switch says', [[G, 'const one = !ONE_LIGHT.on ||', 'const one =']], false, 6],
    ["a cloud's shadow one step whatever the switch says", [[G, 'sTv[s] -= 1.4 - 0.4 * one;', 'sTv[s] -= 1;']], false, 2],
    ['its air as wide whatever the switch says', [[G, 'const airTop = one > 0 && edgeOn ?', 'const airTop = edgeOn ?'], [G, 'if (one > 0 && edgeOn) {', 'if (edgeOn) {']], false, 2],
  ]) {
    const now = sums(load({ plants }), on, some); const n = others(now).length;
    if (n < least) missed += 1;
    console.log(`${n >= least ? 'seen red' : 'NOT SEEN'}: ${name} (${n} of ${Object.keys(now).length} pictures are others)`);
  }
  const { most, where } = leapOf(load({ plants: [['one-light.ts', '  return t * t * t * (t * (t * 6 - 15) + 10);', '  return t < 0.5 ? 0 : 1;']] }));
  if (most <= LEAP) missed += 1;
  console.log(`${most > LEAP ? 'seen red' : 'NOT SEEN'}: the light changed all at once on the way down (a leap of ${most.toFixed(2)} at picture ${where})`);
  process.exit(missed === 0 ? 0 : 1);
}
if (Object.keys(PINS).length < 50) throw new Error('no pins');
const L = load();
const off = sums(L, false); const red = others(off);
if (Object.keys(off).length !== Object.keys(PINS).length || red.length > 0) { console.log(`FAIL OFF: ${red.length} pictures are not the ones there were: ${red.join('; ')}`); process.exit(1); }
const low = others(sums(L, true, (name) => name.includes(' low ')));
if (low.length > 0) { console.log(`FAIL LOW: with the switch on ${low.length} pictures near the ground are others: ${low.join('; ')}`); process.exit(1); }
const { most, where } = leapOf(L);
if (most > LEAP) { console.log(`FAIL WAY: picture ${where} of the way down leaps by ${most.toFixed(2)} (at most ${LEAP})`); process.exit(1); }
console.log(`ok: OFF all ${Object.keys(PINS).length} pictures are the ones there were; LOW near the ground nothing of it is left; WAY no picture leaps by more than ${most.toFixed(2)} (at most ${LEAP})`);
