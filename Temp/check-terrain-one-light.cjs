/* eslint-disable */
/**
 * ONE LIGHT (app/lib/backdrops/starfieldplus/terrain/one-light.ts; docs/lanes/one-light/).
 *  OFF    with the switch off every picture is, cell for cell, the one there was before it: six kinds of world, from space, on the way down and near the ground, half lit and by night, under
 *         one sun and two, through a camera and as a plain disc. PINS: each picture's sum, made from `main` as it was before (4405f5715).
 *  LOW    on, near the ground nothing of it is left: the pictures there are the pins too.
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
  process.exit(missed === 0 ? 0 : 1);
}
if (Object.keys(PINS).length < 50) throw new Error('no pins');
const L = load();
const off = sums(L, false); const red = others(off);
if (Object.keys(off).length !== Object.keys(PINS).length || red.length > 0) { console.log(`FAIL OFF: ${red.length} pictures are not the ones there were: ${red.join('; ')}`); process.exit(1); }
const low = others(sums(L, true, (name) => name.includes(' low ')));
if (low.length > 0) { console.log(`FAIL LOW: with the switch on ${low.length} pictures near the ground are others: ${low.join('; ')}`); process.exit(1); }
console.log(`ok: OFF all ${Object.keys(PINS).length} pictures are the ones there were; LOW near the ground nothing of it is left`);
