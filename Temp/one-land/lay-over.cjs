// TWO HEIGHTS LAID OVER ONE ANOTHER: every cell of the higher picture against the mean of the cells the nearer one has on the same ground. Its ink before light and air: so only the land itself is judged, not the hour.
// node Temp/one-land/lay-over.cjs <folder>      numbers to stdout, pictures of where it differs beside
const { open, put } = require('./lib.cjs'), path = require('node:path'), fs = require('node:fs'), D = open(process.argv[2]), out = []; const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
let sharp = null; try { sharp = require('sharp'); } catch { /* no pictures then */ }
(async () => {
  for (let k = 0; k + 1 < D.frames.length; k += 1) {
    const A = D.frames[k], B = D.frames[k + 1], n = A.w * A.h, sum = new Float64Array(n * 4), wet = new Float64Array(n), hi = new Float64Array(n);
    for (let c = 0; c < B.w * B.h; c += 1) { if (B.D[c] === 0) continue; const u = [B.U[c * 3], B.U[c * 3 + 1], B.U[c * 3 + 2]], p = put(A, u, B.H[c]); if (p === null) continue; const a = (p.y | 0) * A.w + (p.x | 0); if (A.D[a] === 0 || Math.abs(A.D[a] / p.d - 1) > 0.03) continue; for (let i = 0; i < 3; i += 1) sum[a * 4 + i] += B.ink[c * 3 + i]; sum[a * 4 + 3] += 1; wet[a] += B.told[c * 3 + 1] / 255; hi[a] += B.H[c]; }
    const off = [], signed = [0, 0, 0], light = []; let seen = 0, wetA = 0, wetB = 0, wetMoved = 0; const picture = new Uint8Array(n * 3);
    for (let a = 0; a < n; a += 1) { const m = sum[a * 4 + 3]; if (m < (A.up < 200 ? 1 : 3)) continue; seen += 1; const d = [0, 1, 2].map((i) => sum[a * 4 + i] / m - A.ink[a * 3 + i]), e = Math.hypot(...d) / Math.sqrt(3); off.push(e); d.forEach((v, i) => { signed[i] += v; }); light.push((lum(...[0, 1, 2].map((i) => sum[a * 4 + i] / m)) + 13) / (lum(...[0, 1, 2].map((i) => A.ink[a * 3 + i])) + 13)); const wa = A.told[a * 3 + 1] / 255, wb = wet[a] / m; wetA += wa; wetB += wb; if ((wa > 0.5) !== (wb > 0.5)) wetMoved += 1; const v = Math.min(255, e * 4); picture[a * 3] = v; picture[a * 3 + 1] = v * 0.6; picture[a * 3 + 2] = 40; }
    off.sort((x, y) => x - y); const at = (q) => off[Math.floor(off.length * q)] ?? 0;
    out.push({ from: A.up, to: B.up, seen, middle: +at(0.5).toFixed(1), ninth: +at(0.9).toFixed(1), over24: +(100 * off.filter((v) => v > 24).length / Math.max(1, off.length)).toFixed(1), mean: signed.map((v) => +(v / seen).toFixed(1)), water: [+(100 * wetA / seen).toFixed(1), +(100 * wetB / seen).toFixed(1)], waterMoved: +(100 * wetMoved / seen).toFixed(1) }); console.log(JSON.stringify(out.at(-1)));
    if (sharp) await sharp(Buffer.from(picture), { raw: { width: A.w, height: A.h, channels: 3 } }).png().toFile(path.join(D.dir, `off-${String(k).padStart(2, '0')}.png`));
  }
  fs.writeFileSync(path.join(D.dir, 'lay-over.json'), JSON.stringify(out, null, 1));
})();
