/* eslint-disable */
/**
 * ONE LIGHT (app/lib/backdrops/starfieldplus/terrain/one-light.ts; docs/lanes/one-light/).
 *  OFF    with the switch off every picture is, cell for cell, the one there was before it: six kinds of world, from space, on the way down and near the ground, half lit and by night, under
 *         one sun and two, through a camera and as a plain disc; and the readable ground (READ), and a ground seen by its warmth (HEAT's own inks). PINS: each picture's sum, made from `main` as it was before (4405f5715).
 *  LOW    on, near the ground nothing of it is left: the pictures there are the pins too.
 *  WAY    on, coming down from space to the ground's own light, no picture differs from the one before by a leap: never by more than LEAP times what its neighbours do, or a tenth more than it does with the switch off: one sun, two, the readable ground.
 *  ENDS   a breath of it looks as none does, and all but a breath as all: of the cells of a picture at most ENDS in a hundred are others, empty sky counted (dots, clouds, air: nothing comes at once).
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
    // The readable ground, which visitors don't have.
    if (kind === 'temperate' || kind === 'ice') for (const away of [1.9, 1.3]) {
      const name = `${kind} readable ${away}`; if (only !== null && !only(name)) continue;
      L.FIN.READ.on = true;
      fly(L, { kind, path: 'still', frames: 1, W: 160, H: 120, away, suns: (n, { g, t, right }) => ({ first: at(0.3, g, right, t, -0.9, 0.35) }) }, ({ px }) => { out[name] = sumOf(px); });
      L.FIN.READ.on = false;
    }
    // The plain disc, as a world not yet flown to is drawn; and by its own warmth.
    for (const warm of [false, true]) {
    const name = `${kind} disc${warm ? ', by its warmth' : ''}`;
    if ((warm && kind !== 'temperate') || (only !== null && !only(name))) continue;
    const { w, body } = worldOf(L, kind); const [W, H] = [120, 120]; const px = new Uint32Array(W * H); const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
    for (let n = 0; n < 24; n += 1) { px.fill(0); L.T.terrainDraw(ts, w, px, W, H, { cx: 60, cy: 60, r: 44, away: 4, lx: -0.8, ly: -0.2, lz: -0.4, spin: 0.6, tilt: 0.3, colour: 0xff80a0c0, sun: 0xffb0e0ff, airHeight: body.air, palette: paletteOf(L), clock: 1000 + n * 0.5, manmade: false, weather: null, bakeMs: 1e6, now: () => 0, ...(warm ? { inks: Uint32Array.from({ length: 1000 }, (_, k) => (0xff000000 | (k * 2654435)) >>> 0) } : {}) }); }
    out[name] = sumOf(px);
    }
  }
  return out;
}
/** The greatest leap on the way down: a picture's difference from the one before, against the middle of the eight round it. */
const LEAP = 1.6;
function leapOf(L, how, on) {
  L.FIN.READ.on = how === 'readable'; L.get('one-light.ts').ONE_LIGHT.on = on;
  const N = 72; let last = null; const moved = []; const [from, to] = [1.3, 0.13].map(Math.log);
  fly(L, { kind: how === 'readable' ? 'ice' : how === 'two suns' ? 'temperate' : 'desert', path: 'still', frames: N, W: 160, H: 100, away: 2.3,
    suns: (n, { g, t, right }) => { const first = at(0.3, g, right, t, -0.9, 0.35); if (how !== 'two suns') return { first }; const [x, y, z] = at(0.12, g, right, t, 0.8, -0.6); return { first, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff } }; },
    steer: (cam, n) => { cam.lhAim = from + (to - from) * Math.min(1, n / (N - 8)); } }, ({ px }) => {
    if (last !== null) { let d = 0; for (let i = 0; i < px.length; i += 1) for (const k of [0, 8, 16]) d += Math.abs(((px[i] >>> k) & 255) - ((last[i] >>> k) & 255)); moved.push(d / px.length); }
    last = px.slice();
  });
  let most = 0, where = 0; const each = [];
  for (let n = 8; n < moved.length - 8; n += 1) { const round = [-4, -3, -2, -1, 1, 2, 3, 4].map((k) => moved[n + k]).sort((a, b) => a - b); const leap = moved[n] / (0.5 * (round[3] + round[4]) + 0.2); each[n] = leap; if (leap > most) [most, where] = [leap, n]; }
  return { most, where, each };
}
/** In a hundred cells, how many may be others at either end of it, and by how much of 255 a cell must differ to be another. */
const ENDS = 0.6;
const OTHER = 14;
function endsOf(L, only = null) {
  const M = L.get('one-light.ts'); const share = M.oneShare; const out = {};
  for (const how of ['one sun', 'two suns', 'readable', 'ice']) {
    if (only !== null && how !== only) continue;
    L.FIN.READ.on = how === 'readable';
    const draw = (much) => { M.ONE_LIGHT.on = much > 0; M.oneShare = () => much; let px = null;
      fly(L, { kind: how === 'ice' || how === 'readable' ? 'ice' : 'temperate', path: 'still', frames: 1, W: 200, H: 160, away: 1.4, suns: (n, { g, t, right }) => { const first = at(0.3, g, right, t, -0.9, 0.35); if (how !== 'two suns') return { first }; const [x, y, z] = at(0.12, g, right, t, 0.8, -0.6); return { first, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff } }; } }, (f) => { px = f.px.slice(); }); return px; };
    const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if ((a[i] === 0) !== (b[i] === 0) || [0, 8, 16].some((k) => Math.abs(((a[i] >>> k) & 255) - ((b[i] >>> k) & 255)) > OTHER)) n += 1; return (100 * n) / a.length; };
    out[how] = [apart(draw(0), draw(1e-4)), apart(draw(1 - 1e-4), draw(1))];
  }
  M.oneShare = share; L.FIN.READ.on = false; return out;
}
/** Whether any picture leaps, that does not leap the same with the switch off. */
const leaps = (one, was) => one.each.some((leap, n) => leap > LEAP && leap > was.each[n] * 1.1);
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
    ['the readable ground given dots it never had', [['one-light.ts', 'const was = flat ? 0 : BAYER4[n] - 0.5;', 'const was = BAYER4[n] - 0.5;']], false, 2],
    ['its air in place of the rim whatever the switch says', [[G, 'if (one >= 1 && edgeOn) {', 'if (edgeOn) {']], false, 2],
  ]) {
    const now = sums(load({ plants }), on, some); const n = others(now).length;
    if (n < least) missed += 1;
    console.log(`${n >= least ? 'seen red' : 'NOT SEEN'}: ${name} (${n} of ${Object.keys(now).length} pictures are others)`);
  }
  for (const [name, how, plants] of [
    ['the light changed all at once on the way down', 'one sun', [['one-light.ts', '  return t * t * t * (t * (t * 6 - 15) + 10);', '  return t < 0.5 ? 0 : 1;']]],
    ['...and under two suns', 'two suns', [['one-light.ts', '  return t * t * t * (t * (t * 6 - 15) + 10);', '  return t < 0.5 ? 0 : 1;']]],
    ['...and on the readable ground', 'readable', [['one-light.ts', '  return t * t * t * (t * (t * 6 - 15) + 10);', '  return t < 0.5 ? 0 : 1;']]],
  ]) {
    const L = load({ plants }); const one = leapOf(L, how, true); const { most, where } = one; const red = leaps(one, leapOf(L, how, false));
    if (!red) missed += 1;
    console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${name} (a leap of ${most.toFixed(2)} at picture ${where})`);
  }
  for (const [name, how, plants] of [
    ['faint air laid black over the empty sky', 'one sun', [[G, 'if (one >= 1 || (c & 0xf0f0f0) !== 0) pixels[i] = c;', 'pixels[i] = c;']]],
    ['the clouds given their new inks at once', 'one sun', [['one-light.ts', 'CLOUD_DAY[n * 3] = one > 0 ? mix(cloud, CLOUD_ONE[n], one) : cloud;', 'CLOUD_DAY[n * 3] = one > 0 ? CLOUD_ONE[n] : cloud;']]],
  ]) {
    const [none, all] = endsOf(load({ plants }), how)[how]; const red = none > ENDS || all > ENDS; if (!red) missed += 1;
    console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${name} (${none.toFixed(2)} and ${all.toFixed(2)} in a hundred cells are others)`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
if (Object.keys(PINS).length < 50) throw new Error('no pins');
const L = load();
const off = sums(L, false); const red = others(off);
if (Object.keys(off).length !== Object.keys(PINS).length || red.length > 0) { console.log(`FAIL OFF: ${red.length} pictures are not the ones there were: ${red.join('; ')}`); process.exit(1); }
const low = others(sums(L, true, (name) => name.includes(' low ')));
if (low.length > 0) { console.log(`FAIL LOW: with the switch on ${low.length} pictures near the ground are others: ${low.join('; ')}`); process.exit(1); }
const ends = endsOf(L); const said = Object.entries(ends).map(([how, [none, all]]) => `${how} ${none.toFixed(2)}, ${all.toFixed(2)}`).join('; ');
if (Object.values(ends).some(([none, all]) => none > ENDS || all > ENDS)) { console.log(`FAIL ENDS: in a hundred cells, a breath of it and all but a breath: ${said} (at most ${ENDS})`); process.exit(1); }
const ways = ['one sun', 'two suns', 'readable'].map((how) => { const [one, was] = [leapOf(L, how, true), leapOf(L, how, false)]; return { how, ...one, was: was.most, red: leaps(one, was) }; });
if (ways.some((w) => w.red)) { console.log(`FAIL WAY: ${ways.map((w) => `${w.how}: picture ${w.where} leaps by ${w.most.toFixed(2)}, off ${w.was.toFixed(2)}`).join('; ')} (at most ${LEAP})`); process.exit(1); }
console.log(`ok: OFF all ${Object.keys(PINS).length} pictures are the ones there were; LOW near the ground nothing of it is left; ENDS in a hundred cells ${said}; WAY the greatest leaps ${ways.map((w) => `${w.how} ${w.most.toFixed(2)} (off ${w.was.toFixed(2)})`).join(', ')}`);
