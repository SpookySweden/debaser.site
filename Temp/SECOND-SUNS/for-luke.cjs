/* THE EVENING OF THE FILM (left) BESIDE THE NEW ONE (right), for Luke: one sun in deep air, 10, 5 and 1 degrees up, from the horizon to nearly overhead; toward the sun, to the side, and with one's back to it. READ off, as visitors have it; no clouds, so that the sky is seen.
     node Temp/SECOND-SUNS/for-luke.cjs <commit of the film's evening> <out folder>     (one sheet for each height of the sun, and one of all) */
'use strict';
const sharp = require('sharp'), path = require('node:path'), { load, fly } = require('../terrain-readable/lib.cjs');
const [rev, out] = process.argv.slice(2), [W, H, PX, BAR, GAP] = [320, 190, 2, 44, 12], FOV = 0.9, PITCH = (34 * Math.PI) / 180;
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const WIDE = 2 * W * PX + GAP, bar = (l, r, big) => Buffer.from(`<svg width="${WIDE}" height="${big ? 60 : BAR}"><rect width="100%" height="100%" fill="#0a0a0c"/><text x="6" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${l}</text><text x="${W * PX + GAP + 6}" y="${big ? 42 : 31}" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${big ? 34 : 25}" fill="#f4f0e6">${r}</text></svg>`);
(async () => {
  const codes = [load({ rev }), load()], g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, sheets = [];
  for (const L of codes) { const drawn = L.T.terrainDraw; L.hook = drawn; L.T = Object.create(L.T, { terrainDraw: { value: (...a) => L.hook(...a) } }); L.drawn = drawn; }
  for (const up of [10, 5, 1]) {
    const e = (up * Math.PI) / 180, rows = []; let top = 60;
    const tiles = [{ input: bar('THE FILM', 'NEW', true), left: 0, top: 0 }];
    for (const [words, turn] of [['TOWARD THE SUN', 0], ['TO THE SIDE', 90], ['BEHIND YOU', 180]]) {
      tiles.push({ input: bar(`SUN ${up}° UP: ${words}`, words, false), left: 0, top }); top += BAR;
      for (const [col, L] of codes.entries()) {
        L.Air.EVENING.on = true; L.FIN.READ.on = false; L.T.SKYCOVER.depth = 1;
        L.hook = (ts, w, px, ww, hh, v) => {
          const c = v.camera, f = un([c.fx, c.fy, c.fz]), ahead = un(f.map((q, i) => q - g[i] * dot(f, g))), right = un([c.rx, c.ry, c.rz]), a = (turn * Math.PI) / 180;
          const flat = ahead.map((q, i) => q * Math.cos(a) + right[i] * Math.sin(a)), r = right.map((q, i) => q * Math.cos(a) - ahead[i] * Math.sin(a)), F = flat.map((q, i) => q * Math.cos(PITCH) + g[i] * Math.sin(PITCH)), D = flat.map((q, i) => q * Math.sin(PITCH) - g[i] * Math.cos(PITCH));
          return L.drawn(ts, w, px, ww, hh, { ...v, fovHalf: FOV, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2], rx: r[0], ry: r[1], rz: r[2] } });
        };
        let px = null; fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 12, W, H, over, clouds: false, user: 0, suns: (_n, at) => ({ first: at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)) }) }, (f) => { px = f.px.slice(); });
        const b = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; }
        rows.push(b); tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * PX + GAP), top });
      }
      top += H * PX + GAP;
    }
    const sheet = await sharp({ create: { width: WIDE, height: top, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toBuffer(); sheets.push([sheet, top]);
    await sharp(sheet).toFile(path.join(out, `evening-sun-${String(up).padStart(2, '0')}-up.png`)); console.log(`drawn: sun ${up} up, ${WIDE} x ${top}`);
  }
  let at = 0; const all = sheets.map(([input, tall]) => { const o = { input, left: 0, top: at }; at += tall + 30; return o; });
  await sharp({ create: { width: WIDE, height: at - 30, channels: 3, background: '#0a0a0c' } }).composite(all).png().toFile(path.join(out, 'evening-all.png'));
})();
