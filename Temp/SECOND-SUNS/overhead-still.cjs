/* A DRAFT, laid over the sky in memory only: OVERHEAD by cause (overhead-air.cjs), as the sky is now (left) beside it (right); the sun 5 and 1 degrees up and 4 under, toward it and with one's back to it.
     node Temp/SECOND-SUNS/overhead-still.cjs <out.png> <depth of air> */
'use strict';
const sharp = require('sharp'), { load, fly } = require('../terrain-readable/lib.cjs'), { overhead } = require('./overhead-air.cjs');
const [out, deep] = process.argv.slice(2), DEPTH = Number(deep ?? 1), [W, H, PX, BAR, GAP] = [320, 190, 2, 44, 12], FOV = 0.9, PITCH = (34 * Math.PI) / 180, G = 'globe.ts', AT = 'Math.sin(0.4363)';
/** The light overhead with the sun at `mu` (its sine): how bright to the eye against the sun at 25 degrees, and its colour against that one's (the eye gets used to a third of it). */
const made = new Map();
globalThis.OVERHEAD = (mu, depth) => {
  const key = `${mu.toFixed(4)}/${depth.toFixed(3)}`; let o = made.get(key); if (o !== undefined) return o;
  const [a, b] = [overhead(25, depth), overhead((Math.asin(Math.max(-1, Math.min(1, mu))) * 180) / Math.PI, depth)], eye = Math.min(1, (b.sum / a.sum) ** (1 / 3));
  const by = b.sum > 0 ? [0, 1, 2].map((i) => (((b.light[i] / b.sum) / (a.light[i] / a.sum)) ** (2 / 3 / 2.2))) : [1, 1, 1];
  o = { eye, tint: (c) => (0xff000000 | [16, 8, 0].reduce((n, s) => n | (Math.min(255, Math.round(((c >>> s) & 255) * by[s / 8])) << s), 0)) >>> 0 }; made.set(key, o); return o;
};
const DRAFT = [
  [G, 'let skyTop = skyIn > 0 ? topOf(mu1) : 0;', `const HIGH = globalThis.OVERHEAD(mu1, depth); let skyTop = skyIn > 0 ? topOf(mu1) : 0;`],
  [G, 'const skyLit = skyIn > 0 ? nightLift + (1 - nightLift) * dayLit : 0;', `const skyLit = skyIn > 0 ? nightLift + (1 - nightLift) * dayLit : 0;
  const high25 = mu1 >= ${AT}, bySun = high25 ? dayLit : dayAt(${AT}) * HIGH.eye, highLit = skyIn > 0 ? 0.55 * (nightLift + (1 - nightLift) * bySun) : 0, highDay = 0.55 * bySun;
  if (skyIn > 0 && !high25) { const sunny = (1 - nightLift) * bySun; skyTop = mix(topOf(-0.4), HIGH.tint(topOf(${AT})), sunny / (sunny + 0.35 * nightLift)); }`],
  [G, 'skyIn * (skyLit * (0.55 + 0.45 * low) + skyPale * low + twilight * toSun * 1.2);', 'skyIn * (highLit * (1 - low) + skyLit * low + skyPale * low + twilight * toSun * 1.2);'],
  [G, 'skyIn * (dayLight * (0.55 + 0.45 * low) + skyPale', 'skyIn * ((covered ? highDay : 0) * (1 - low) + dayLight * low + skyPale'],
  [G, 'skyIn * (lit1 * (0.55 + 0.45 * low) + pale1', 'skyIn * (highLit * (1 - low) + lit1 * low + pale1'],
];
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const WIDE = 2 * W * PX + GAP, bar = (l, r, big) => Buffer.from(`<svg width="${WIDE}" height="${big ? 60 : BAR}"><rect width="100%" height="100%" fill="#0a0a0c"/><text x="6" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${l}</text><text x="${W * PX + GAP + 6}" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${r}</text></svg>`);
(async () => {
  const codes = [load(), load({ plants: DRAFT })], g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, tiles = [{ input: bar('NOW', 'OVERHEAD, DRAFT', true), left: 0, top: 0 }]; let top = 60;
  for (const L of codes) { const drawn = L.T.terrainDraw; L.hook = drawn; L.T = Object.create(L.T, { terrainDraw: { value: (...a) => L.hook(...a) } }); L.drawn = drawn; }
  for (const up of [5, 1, -4]) for (const [words, turn] of [['TOWARD THE SUN', 0], ['BEHIND YOU', 180]]) {
    const e = (up * Math.PI) / 180, said = []; tiles.push({ input: bar(`SUN ${Math.abs(up)}° ${up < 0 ? 'UNDER' : 'UP'}: ${words}`, words, false), left: 0, top }); top += BAR;
    for (const [col, L] of codes.entries()) {
      L.Air.EVENING.on = true; L.FIN.READ.on = false; L.T.SKYCOVER.depth = DEPTH;
      L.hook = (ts, w, px, ww, hh, v) => {
        const c = v.camera, f = un([c.fx, c.fy, c.fz]), ahead = un(f.map((q, i) => q - g[i] * dot(f, g))), right = un([c.rx, c.ry, c.rz]), a = (turn * Math.PI) / 180;
        const flat = ahead.map((q, i) => q * Math.cos(a) + right[i] * Math.sin(a)), r = right.map((q, i) => q * Math.cos(a) - ahead[i] * Math.sin(a)), F = flat.map((q, i) => q * Math.cos(PITCH) + g[i] * Math.sin(PITCH)), D = flat.map((q, i) => q * Math.sin(PITCH) - g[i] * Math.cos(PITCH));
        return L.drawn(ts, w, px, ww, hh, { ...v, fovHalf: FOV, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2], rx: r[0], ry: r[1], rz: r[2] } });
      };
      let px = null; fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 12, W, H, over, clouds: false, user: 0, suns: (_n, at) => ({ first: at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)) }) }, (f) => { px = f.px.slice(); });
      const b = Buffer.alloc(W * H * 3), sum = [0, 0, 0]; for (let i = 0; i < W * H; i += 1) { for (let k = 0; k < 3; k += 1) { b[i * 3 + k] = (px[i] >>> (8 * k)) & 255; if (i < W * 40) sum[k] += b[i * 3 + k]; } }
      said.push(sum.map((v) => (v / (W * 40)).toFixed(0)).join('/')); tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * PX + GAP), top });
    }
    console.log(`STILL air ${DEPTH} sun ${up} ${words}: overhead, red/green/blue, now ${said[0]}, draft ${said[1]}`); top += H * PX + GAP;
  }
  await sharp({ create: { width: WIDE, height: top, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
