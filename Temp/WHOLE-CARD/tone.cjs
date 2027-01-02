/* ANOTHER BRIGHTNESS WITHOUT DRAWING ANEW: what every cell had gathered (finer.cjs --cells 1), inked with another scale. Light work, a second or so each.
   node Temp/WHOLE-CARD/tone.cjs --in file.cells --out a.png [--set thin=1,top=11,hairs=0.34] [--gain 1]; also says how many cells in 100 are bare, thin, rose, gold and white. */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), { site, opt } = require('../TRUE-WEB/kit.cjs'), I = site('whole-ink'), G = site('whole-grains');
const raw = zlib.gunzipSync(fs.readFileSync(opt('in'))), all = new Uint32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), [w, h] = all, n = w * h, sums = all.slice(2, 2 + n * 4), dots = all.slice(2 + n * 4, 2 + n * 7), sheet = all.slice(2 + n * 7, 2 + n * 11);
for (const one of opt('set', '').split(',').filter(Boolean)) { const [k, v] = one.split('='); if (!(k in I.SCALE)) throw Error(`no ${k}`); I.SCALE[k] = +v; } I.lights();
const px = G.inkGrains({ sums, dots, sheet, points: 0, galaxies: 0 }, { w, h, lit: 1, left: 0.6, ground: [3, 7, 5], gain: +opt('gain', 1) }), K = 2, rows = Buffer.alloc((w * K * 3 + 1) * h * K), share = [0, 0, 0, 0, 0];
for (let y = 0; y < h * K; y++) for (let x = 0; x < w * K; x++) { const v = px[Math.floor(y / K) * w + Math.floor(x / K)], o = y * (w * K * 3 + 1) + 1 + x * 3; rows[o] = v & 255; rows[o + 1] = (v >>> 8) & 255; rows[o + 2] = (v >>> 16) & 255; }
for (const v of px) { const [r, g, b] = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255], most = Math.max(r, g, b); share[most < 28 ? 0 : b > 180 && g > 180 ? 4 : g > 110 && b < 130 ? 3 : r > 120 ? 2 : 1]++; }
const part = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w * K, 0); head.writeUInt32BE(h * K, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(opt('out'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))]));
console.log(opt('out').split(/[\\/]/).pop(), ['bare', 'thin', 'rose', 'gold', 'white'].map((t, i) => `${t} ${((100 * share[i]) / n).toFixed(1)}`).join(' · '));
