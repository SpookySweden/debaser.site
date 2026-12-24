/**
 * THE NEW EVENING SKY SWITCHED OFF (`EVENING`, app/lib/backdrops/starfieldplus/terrain/sunair.ts, SECOND SUNS 4 to 6; Luke has yet to judge it): the sky and the ground of every kind of world, as visitors
 * have them (READ off), are cell for cell the ones there were before it, at noon, at evening, in the dusk and at night, with one sun and with two. PINS: each picture's sum, made from `main` as it was then (0a4423b8).
 *   node Temp/check-terrain-evening-off.cjs [--plants] [--pin <a commit>]   (that commit's own sums, to be written in here once the ground itself is changed on purpose)
 * Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts, sunair.ts.
 */
'use strict';
const crypto = require('node:crypto');
const { load, fly } = require('./terrain-readable/lib.cjs');
const PINS = {
  "temperate noon": "b1fc985e53c0",
  "temperate noon, two suns": "b1fc985e53c0",
  "temperate evening": "38d968ae60c6",
  "temperate evening, two suns": "38d968ae60c6",
  "temperate low": "e24fd13b2b59",
  "temperate low, two suns": "e24fd13b2b59",
  "temperate dusk": "a375cc6e93fd",
  "temperate dusk, two suns": "a375cc6e93fd",
  "temperate night": "b8be325d58ea",
  "ocean noon": "ef1ab76d5ebf",
  "ocean noon, two suns": "ef1ab76d5ebf",
  "ocean evening": "4e19a3e136d4",
  "ocean evening, two suns": "4e19a3e136d4",
  "ocean low": "2154d73bcc7b",
  "ocean low, two suns": "2154d73bcc7b",
  "ocean dusk": "dfb00bb9a07e",
  "ocean dusk, two suns": "dfb00bb9a07e",
  "ocean night": "82443c505920",
  "desert noon": "ee929523ffa9",
  "desert noon, two suns": "ee929523ffa9",
  "desert evening": "aeed6f152170",
  "desert evening, two suns": "aeed6f152170",
  "desert low": "0205dc5cc071",
  "desert low, two suns": "0205dc5cc071",
  "desert dusk": "091a6490870a",
  "desert dusk, two suns": "091a6490870a",
  "desert night": "48224d9505e9",
  "ice noon": "cb3f6c71562f",
  "ice noon, two suns": "cb3f6c71562f",
  "ice evening": "f092cb5defde",
  "ice evening, two suns": "f092cb5defde",
  "ice low": "70fef61d0104",
  "ice low, two suns": "70fef61d0104",
  "ice dusk": "fc078c537185",
  "ice dusk, two suns": "fc078c537185",
  "ice night": "3d853b162b2c",
  "volcanic noon": "6df0c320738d",
  "volcanic noon, two suns": "6df0c320738d",
  "volcanic evening": "4ef386f6cb09",
  "volcanic evening, two suns": "4ef386f6cb09",
  "volcanic low": "2ad4bc23cf65",
  "volcanic low, two suns": "2ad4bc23cf65",
  "volcanic dusk": "4a9cf6664523",
  "volcanic dusk, two suns": "4a9cf6664523",
  "volcanic night": "c46364235d47",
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
    ["the second sun's glow gone, as the new sky wants it", [[G, '(d) => (!covered ? 0.7 : EVENING.on ? 0 : 0.45)', '(d) => (covered ? 0 : 0.7)']], false, 1],
    ["the second sun's glow in its deeper colour", [[G, 'covered && !EVENING.on ? o.pale : o.hue', 'o.hue']], false, 1],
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
