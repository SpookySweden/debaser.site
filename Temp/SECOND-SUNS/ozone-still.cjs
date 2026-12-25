/* THE SAME EVENING ON A LIVING AND A DEAD WORLD (terrain/ozone.ts): one world, one place, one sun; left as old as its galaxy grows and green, right the same with nothing alive on it. 5 and 1 degrees up and 4 under, toward the sun and with one's back to it.
     node Temp/SECOND-SUNS/ozone-still.cjs <out.png> [depth of air 0.7]     And in words: how much of each kind of world lives. */
'use strict';
const sharp = require('sharp'), { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const [out, deep] = process.argv.slice(2), DEPTH = Number(deep ?? 0.7), [W, H, PX, BAR, GAP] = [320, 190, 2, 44, 12], FOV = 0.9, PITCH = (34 * Math.PI) / 180;
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const WIDE = 2 * W * PX + GAP, bar = (l, r, big) => Buffer.from(`<svg width="${WIDE}" height="${big ? 60 : BAR}"><rect width="100%" height="100%" fill="#0a0a0c"/><text x="6" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${l}</text><text x="${W * PX + GAP + 6}" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${r}</text></svg>`);
(async () => {
  const codes = [load(), load({ plants: [['ozone.ts', 'if (w.thick <= 0) return 0;', 'return 0;']] })], g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, tiles = [{ input: bar('A LIVING WORLD', 'A DEAD ONE', true), left: 0, top: 0 }]; let top = 60;
  const O = codes[0].Ozone; for (const kind of ['temperate', 'ocean', 'eye', 'ice', 'desert', 'volcanic', 'metal', 'airless']) { const said = []; for (let n = 0; n < 4; n += 1) { try { const { w } = worldOf(codes[0], kind, n); said.push(`${O.livingOf(w).toFixed(2)} (sea ${w.water.toFixed(2)})`); } catch { break; } } console.log(`LIVES ${kind}: ${said.join(', ')}`); }
  for (const L of codes) { const drawn = L.T.terrainDraw; L.hook = drawn; L.T = Object.create(L.T, { terrainDraw: { value: (...a) => L.hook(...a) } }); L.drawn = drawn; }
  for (const up of [5, 1, -4]) for (const [words, turn] of [['TOWARD THE SUN', 0], ['BEHIND YOU', 180]]) {
    const e = (up * Math.PI) / 180, said = []; tiles.push({ input: bar(`SUN ${Math.abs(up)}° ${up < 0 ? 'UNDER' : 'UP'}: ${words}`, words, false), left: 0, top }); top += BAR;
    for (const [col, L] of codes.entries()) {
      L.Air.EVENING.on = true; L.FIN.READ.on = false; L.T.SKYCOVER.depth = DEPTH;
      L.hook = (ts, w, px, ww, hh, v) => {
        const c = v.camera, f = un([c.fx, c.fy, c.fz]), ahead = un(f.map((q, i) => q - g[i] * dot(f, g))), right = un([c.rx, c.ry, c.rz]), a = (turn * Math.PI) / 180;
        const flat = ahead.map((q, i) => q * Math.cos(a) + right[i] * Math.sin(a)), r = right.map((q, i) => q * Math.cos(a) - ahead[i] * Math.sin(a)), F = flat.map((q, i) => q * Math.cos(PITCH) + g[i] * Math.sin(PITCH)), D = flat.map((q, i) => q * Math.sin(PITCH) - g[i] * Math.cos(PITCH));
        return L.drawn(ts, w, px, ww, hh, { ...v, lived: 1, fovHalf: FOV, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2], rx: r[0], ry: r[1], rz: r[2] } });
      };
      let px = null; fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 12, W, H, over, clouds: false, user: 0, suns: (_n, at) => ({ first: at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)) }) }, (f) => { px = f.px.slice(); });
      const b = Buffer.alloc(W * H * 3), sum = [0, 0, 0]; for (let i = 0; i < W * H; i += 1) { for (let k = 0; k < 3; k += 1) { b[i * 3 + k] = (px[i] >>> (8 * k)) & 255; if (i < W * 40) sum[k] += b[i * 3 + k]; } }
      said.push(sum.map((v) => (v / (W * 40)).toFixed(0)).join('/')); tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * PX + GAP), top });
    }
    console.log(`OZONE air ${DEPTH} sun ${up} ${words}: overhead, red/green/blue, living ${said[0]}, dead ${said[1]}`); top += H * PX + GAP;
  }
  await sharp({ create: { width: WIDE, height: top, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
