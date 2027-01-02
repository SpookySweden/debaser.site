// THE GREAT RIVERS OF THE WHOLE BALL, for levels 0 and 1, which have none of their own: every piece of COUNTRY's (level 2, 1,536 of them), those that drain so much land that a map seen from there would show them. Once for a world (a minute, four helpers).
// Kept as rivers.bin beside its squares, six numbers a stretch: face, x0, y0, x1, y1 (in level 2's samples over the whole face, 0 to 2,048), water. `coursesOf(name)`: a square's, as round.ts wants them (x0, y0, x1, y1 in its own samples, water).
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { fork } = require('node:child_process'), LEAST = 2.5e9;
// (Several pictures at once each ask for the rivers: made ONCE, the others wait for it. Each made it with four helpers of its own, and GitHub's computer ran out of memory, 2026-12-25.)
let making = null; const ready = (W) => (making ??= make(W));
async function make(W) {
  const file = path.join(W.KEPT, 'rivers.bin'); if (fs.existsSync(file)) return; const t = Date.now(), n = Math.min(+(process.env.LAND_HANDS ?? 4), os.cpus().length), all = [];
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => { const c = fork(__filename, ['--hand', String(k), String(n)], { serialization: 'advanced' }); c.on('message', (a) => { for (const v of a) all.push(v); }); c.on('exit', (e) => (e ? no(new Error(`rivers: a helper ended with ${e}`)) : ok())); })));
  fs.writeFileSync(file, Buffer.from(Float32Array.from(all).buffer)); console.log(all.length / 6, 'stretches of great rivers', Date.now() - t, 'ms');
}
let kept = null;
function coursesOf(W, name, lines) {
  const [l, f, i, j] = name.split('/').map(Number), out = []; if (l >= 2) { for (let k = 0; k < lines.length; k += 6) out.push(lines[k], lines[k + 1], lines[k + 2], lines[k + 3], lines[k + 5]); return Float32Array.from(out); }
  kept ??= (() => { const b = fs.readFileSync(path.join(W.KEPT, 'rivers.bin')); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); })(); const e = 4 ** (2 - l);
  for (let k = 0; k < kept.length; k += 6) { if (kept[k] !== f) continue; const p = [kept[k + 1] / e - i * 128, kept[k + 2] / e - j * 128, kept[k + 3] / e - i * 128, kept[k + 4] / e - j * 128]; if (Math.max(p[0], p[2]) < -5 || Math.max(p[1], p[3]) < -5 || Math.min(p[0], p[2]) > 133 || Math.min(p[1], p[3]) > 133) continue; out.push(...p, kept[k + 5]); }
  return Float32Array.from(out);
}
module.exports = { ready, coursesOf };
if (process.argv[2] === '--hand') {
  const X = require('../metre/lib.cjs'), L = X.open(), W = X.world(L, process.env.ROUND_WORLD ?? 'temperate:3'), k = +process.argv[3], n = +process.argv[4]; let left = 1; const done = () => { left -= 1; if (left === 0) process.disconnect(); };
  for (let q = k; q < 1536; q += n) { const f = q >> 8, i = q & 15, j = (q >> 4) & 15, id = L.ball.nameOf(2, f, i, j), out = []; X.grow(L, W.land, id); const r = L.DEEP.riversOf(W.land, id, 30);
    for (let c = 0; c < r.length; c += 8) { if (r[c + 6] < LEAST) continue; const mx = (r[c] + r[c + 3]) / 2, my = (r[c + 1] + r[c + 4]) / 2; if (mx < 15.5 || my < 15.5 || mx >= 143.5 || my >= 143.5) continue; out.push(f, r[c] - 16 + i * 128, r[c + 1] - 16 + j * 128, r[c + 3] - 16 + i * 128, r[c + 4] - 16 + j * 128, r[c + 6]); }
    if (out.length) { left += 1; process.send(out, done); } } done();
} else if (require.main === module) { const W = require('../round-ground/world.cjs'); ready(W).then(() => { const a = coursesOf(W, '1/0/1/1', []); console.log(a.length / 5, [...a.slice(0, 10)]); process.exit(0); }); }
