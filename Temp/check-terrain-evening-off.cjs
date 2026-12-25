/**
 * THE NEW EVENING SKY SWITCHED OFF (`EVENING`, app/lib/backdrops/starfieldplus/terrain/sunair.ts, SECOND SUNS 4 to 7): the sky and the ground of every kind of world, as visitors
 * have them (READ off), are cell for cell the ones there were before it, at noon, at evening, in the dusk and at night, with one sun and with two. PINS: each picture's sum, made from `main` as it was then (0a4423b8);
 * those of two suns from 0035521d6 (2026-12-25): till then a second sun lit nothing here.
 *   node Temp/check-terrain-evening-off.cjs [--plants] [--pin <a commit>]   (that commit's own sums, to be written in here once the ground itself is changed on purpose)
 * Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts, sunair.ts.
 */
'use strict';
const crypto = require('node:crypto');
const { load, fly } = require('./terrain-readable/lib.cjs');
const PINS = {
  "temperate noon": "6166785647f0",
  "temperate noon, two suns": "8c4cb5d05d15",
  "temperate evening": "dac38a8d3863",
  "temperate evening, two suns": "8c1816262f57",
  "temperate low": "0fd1a5fc320a",
  "temperate low, two suns": "eea29cdd906c",
  "temperate dusk": "61c268eb8abc",
  "temperate dusk, two suns": "ee65d5662ea0",
  "temperate night": "d72868964ac9",
  "ocean noon": "69b6994662f9",
  "ocean noon, two suns": "05eed3f4e090",
  "ocean evening": "7b283b42b070",
  "ocean evening, two suns": "db8579d928b3",
  "ocean low": "fe00f2341209",
  "ocean low, two suns": "36066d3ebcda",
  "ocean dusk": "7fe673a09985",
  "ocean dusk, two suns": "1781f4a58c9f",
  "ocean night": "82443c505920",
  "desert noon": "cb9ce582be7b",
  "desert noon, two suns": "7f532fd16b7d",
  "desert evening": "454734c9ffc6",
  "desert evening, two suns": "8da9f5a4f367",
  "desert low": "d3675c9a0b5c",
  "desert low, two suns": "8c8bcef29fb3",
  "desert dusk": "0f0e1c931629",
  "desert dusk, two suns": "8c4a6e6bc37c",
  "desert night": "f5b6e7b42bcd",
  "ice noon": "cddce32a5f00",
  "ice noon, two suns": "02f2b2fed39e",
  "ice evening": "35ad5370fc49",
  "ice evening, two suns": "8807c63672c1",
  "ice low": "f8658658e9df",
  "ice low, two suns": "a590ca30537c",
  "ice dusk": "073e77e3b12b",
  "ice dusk, two suns": "859d0196a890",
  "ice night": "3d853b162b2c",
  "volcanic noon": "3bced5c9a980",
  "volcanic noon, two suns": "d782b9028554",
  "volcanic evening": "3d74e9a25a39",
  "volcanic evening, two suns": "b4af8082d3e7",
  "volcanic low": "bb6de0e4028a",
  "volcanic low, two suns": "31c4405ac328",
  "volcanic dusk": "da05d7053508",
  "volcanic dusk, two suns": "36e5d3b7dade",
  "volcanic night": "f4fd999d3c4a",
  "airless noon": "c47e4eac456b",
  "airless evening": "e25285af7f31",
  "airless low": "300cedec90ca",
  "airless dusk": "773b80d67dc9",
  "airless night": "95c0b043c90d"
};
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1] ?? ''; };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const KINDS = ['temperate', 'ocean', 'desert', 'ice', 'volcanic', 'airless'];
const HOURS = { noon: 0.62, evening: 0.16, low: 0.05, dusk: -0.03, night: -0.35 };
/** Its first sun so high (a sine), over the way ahead; the second beside it, a little higher, redder and dimmer. */
const at = (high, g, t, right, aside) => unit(g.map((v, i) => v * high + (t[i] + right[i] * aside) * Math.sqrt(1 - high * high)));
function sums(L, evening) {
  if (L.FIN.READ !== undefined) L.FIN.READ.on = false;
  if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = evening;
  const out = {};
  for (const kind of KINDS) for (const [hour, high] of Object.entries(HOURS)) for (const two of [false, true]) {
    if (two && (kind === 'airless' || hour === 'night')) continue;
    const suns = (n, { g, t, right, px, W, H }) => {
      const first = at(high, g, t, right, 0.1);
      // (Each sun's own disc in the sky, put down before the air, as the site does.)
      const paint = (cx, cy, r, ink) => { for (let y = cy - r; y <= cy + r; y += 1) for (let x = cx - r; x <= cx + r; x += 1) if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) px[y * W + x] = ink; };
      const sun = { x: Math.round(W * 0.4), y: Math.round(H * 0.3), r: 3 };
      paint(sun.x, sun.y, 3, 0xffe8f4ff);
      if (!two) return { first, sun };
      const [x, y, z] = at(high + 0.05, g, t, right, -0.3);
      const [dx2, dy2] = [Math.round(W * 0.68), Math.round(H * 0.26)];
      paint(dx2, dy2, 3, 0xff4060ff);
      return { first, sun, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff, discs: [{ x: dx2, y: dy2, r: 3, dx: x, dy: y, dz: z, ink: 0xff4060ff, lit: 0.4, shows: 1 }] } };
    };
    let sum = '';
    fly(L, { kind, path: 'still', frames: 2, W: 192, H: 108, away: 1.006, suns }, ({ px }) => { sum = crypto.createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 12); });
    out[`${kind} ${hour}${two ? ', two suns' : ''}`] = sum;
  }
  return out;
}
const pin = arg('--pin');
if (pin !== null) { console.log(JSON.stringify(sums(load({ rev: pin }), false), null, 2)); process.exit(0); }
const off = (now) => Object.keys(PINS).filter((name) => now[name] !== PINS[name]);
if (process.argv.includes('--plants')) {
  const G = 'globe.ts';
  let missed = 0;
  for (const [name, plants, evening, least] of [
    ['the switch on', [], true, 12],
    ['the new air given its suns whatever the switch says', [[G, 'if (covered && EVENING.on) {', 'if (covered) {']], false, 12],
    ["no glow round the sun, as the new sky wants it", [[G, 'const sunGlow = sunR > 0 && !(covered && EVENING.on)', 'const sunGlow = sunR > 0 && !covered']], false, 1],
  ]) {
    const n = off(sums(load({ plants }), evening)).length;
    if (n < least) missed += 1;
    console.log(`${n >= least ? 'seen red' : 'NOT SEEN'}: ${name} (${n} of ${Object.keys(PINS).length} pictures are others)`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const others = off(sums(load(), false));
if (Object.keys(PINS).length < 40) throw new Error('no pins');
if (others.length > 0) { console.log(`FAIL: with EVENING off ${others.length} pictures are not the ones there were: ${others.join('; ')}`); process.exit(1); }
console.log(`ok: with EVENING off all ${Object.keys(PINS).length} pictures are the ones there were`);
