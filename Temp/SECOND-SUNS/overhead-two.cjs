/* OVERHEAD UNDER TWO SUNS (READ on, the new ground: only there a second sun lights the sky): a red sun 2 degrees up, and a white one 20 up, gone 20 under, and none at all; toward the red one (left) and with one's back to it (right).
     node Temp/SECOND-SUNS/overhead-two.cjs <out.png> <depth of air> */
'use strict';
const sharp = require('sharp'), { load, fly } = require('../terrain-readable/lib.cjs');
const [out, deep] = process.argv.slice(2), DEPTH = Number(deep ?? 1), [W, H, PX, BAR, GAP] = [320, 190, 2, 44, 12], FOV = 0.9, PITCH = (34 * Math.PI) / 180;
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const WIDE = 2 * W * PX + GAP, bar = (l, r, big) => Buffer.from(`<svg width="${WIDE}" height="${big ? 60 : BAR}"><rect width="100%" height="100%" fill="#0a0a0c"/><text x="6" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${l}</text><text x="${W * PX + GAP + 6}" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${r}</text></svg>`);
(async () => {
  const one = load(), codes = [one, one], g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, tiles = [{ input: bar('TOWARD THE RED SUN', 'BEHIND YOU', true), left: 0, top: 0 }]; let top = 60;
  for (const L of [one]) { const drawn = L.T.terrainDraw; L.hook = drawn; L.T = Object.create(L.T, { terrainDraw: { value: (...a) => L.hook(...a) } }); L.drawn = drawn; }
  const [RED, WHITE] = [one.E.pixel(255, 110, 70), one.E.pixel(255, 250, 240)];
  for (const [words, other] of [['RED 2° UP, WHITE 20° UP', 20], ['RED 2° UP, WHITE GONE', -20], ['RED ALONE, 2° UP', null]]) { const up = 2;
    const e = (up * Math.PI) / 180, said = []; tiles.push({ input: bar(words, '', false), left: 0, top }); top += BAR;
    for (const [col, L] of codes.entries()) { const turn = col * 180;
      L.Air.EVENING.on = true; L.FIN.READ.on = true; L.T.SKYCOVER.depth = DEPTH;
      L.hook = (ts, w, px, ww, hh, v) => {
        const c = v.camera, f = un([c.fx, c.fy, c.fz]), ahead = un(f.map((q, i) => q - g[i] * dot(f, g))), right = un([c.rx, c.ry, c.rz]), a = (turn * Math.PI) / 180;
        const flat = ahead.map((q, i) => q * Math.cos(a) + right[i] * Math.sin(a)), r = right.map((q, i) => q * Math.cos(a) - ahead[i] * Math.sin(a)), F = flat.map((q, i) => q * Math.cos(PITCH) + g[i] * Math.sin(PITCH)), D = flat.map((q, i) => q * Math.sin(PITCH) - g[i] * Math.cos(PITCH));
        return L.drawn(ts, w, px, ww, hh, { ...v, fovHalf: FOV, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2], rx: r[0], ry: r[1], rz: r[2] } });
      };
      let px = null; fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 12, W, H, over, clouds: false, user: 0, sunInk: RED, suns: (_n, at) => { const o = { first: at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)) }; if (other !== null) { const [b, a] = [(other * Math.PI) / 180, (70 * Math.PI) / 180], [x, y, z] = at.g.map((v, i) => v * Math.sin(b) + (at.t[i] * Math.cos(a) + at.right[i] * Math.sin(a)) * Math.cos(b)); o.second = { x, y, z, lit1: 1, lit2: 1, ink: WHITE, heats: [0.05, 0.7] }; } return o; } }, (f) => { px = f.px.slice(); });
      const b = Buffer.alloc(W * H * 3), sum = [0, 0, 0]; for (let i = 0; i < W * H; i += 1) { for (let k = 0; k < 3; k += 1) { b[i * 3 + k] = (px[i] >>> (8 * k)) & 255; if (i < W * 40) sum[k] += b[i * 3 + k]; } }
      said.push(sum.map((v) => (v / (W * 40)).toFixed(0)).join('/')); tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * PX + GAP), top });
    }
    console.log(`STILL air ${DEPTH} sun ${up} ${words}: overhead, red/green/blue, toward the red one ${said[0]}, behind you ${said[1]}`); top += H * PX + GAP;
  }
  await sharp({ create: { width: WIDE, height: top, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
