/*
 * SOME PICTURES OF A FILM (`nebula-body/film.cjs`: <name>.rgb, <name>.film.json) side by side, and where each differs most from the one before.
 *   node Temp/nebulae-live/frames.cjs <folder> <name> <from> <to> <out.png> [cols=3]
 */
const fs = require('node:fs'), path = require('node:path'), { png } = require('../NEBULAE/png.cjs');
const [dir, name, from, to, out, ...rest] = process.argv.slice(2), cols = Number(rest.find((a) => a.startsWith('cols='))?.slice(5) ?? 3), { w, h, says } = JSON.parse(fs.readFileSync(path.join(dir, `${name}.film.json`))), b = fs.openSync(path.join(dir, `${name}.rgb`)), one = w * h * 3, cards = [];
let was = null;
for (let n = Number(from) - 1; n <= Number(to); n += 1) {
  const p = Buffer.alloc(one); fs.readSync(b, p, 0, one, n * one);
  if (was !== null) {
    const B = 20; let [most, at, sum] = [0, '', 0];
    for (let y = 0; y + B <= h; y += B) for (let x = 0; x + B <= w; x += B) { let [s, t] = [0, 0]; for (let j = 0; j < B; j += 1) for (let i = 0; i < B; i += 1) { const o = ((y + j) * w + x + i) * 3; s += p[o] + p[o + 1] + p[o + 2]; t += was[o] + was[o + 1] + was[o + 2]; } const d = Math.abs(s - t) / (3 * B * B); sum += d; if (d > most) [most, at] = [d, `${x},${y}: ${(t / (3 * B * B)).toFixed(0)} to ${(s / (3 * B * B)).toFixed(0)}`]; }
    console.log(`${n}: most ${most.toFixed(1)} at ${at}; in all ${(sum / 100).toFixed(1)}; ${JSON.stringify(says?.[n] ?? '').slice(0, 260)}`);
    cards.push(Uint32Array.from({ length: w * h }, (_, k) => (0xff000000 | (p[k * 3 + 2] << 16) | (p[k * 3 + 1] << 8) | p[k * 3]) >>> 0));
  }
  was = p;
}
png(out, cards, cols, w, h, 1);
