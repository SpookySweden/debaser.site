/* A LARGE HOLE DROPPED INTO A UNIVERSE (numbers only, nothing of it is on the site): the run made anew with the hole's weight in it from the beginning, against the table with the hole's own pull laid over it. How far does the deed reach, and how far off is "table + deed"?
   The weight is there from the start, which is the most it can do: dropped later it has had less time.
   node Temp/TRUE-WEB/drop.cjs [--n 674] [--times 1,0.25]   (each run in a program of its own) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process'), K = require('./kit.cjs'), { site, web, opt, at } = K, n = Number(opt('n', '674')), GW = 256, GH = 128, P = GW * GH, N = 256, V = 0.25, out = path.join(__dirname, 'out');
const near = (d, s) => d - s * Math.round(d / s), M = require('./make.cjs'), R = site('rails'), C = web('web-cloth'), G = M.MINUTES.map(C.movesAt), { fft3 } = site('block-fields');
/** The pull's own field (a potential whose slope is the push at a growth of 1) of a weight `m` of all there is, at square (x, y) of depth 0. */
function bump(m, x0, y0) { const [nx, ny, nz] = [256, 128, 128], all = nx * ny * nz, re = new Float64Array(all), im = new Float64Array(all), w = (i, k) => 2 * Math.PI * (i < k / 2 ? i : i - k) * (256 / k); re[y0 * nx + x0] = all; fft3(re, im, nx, ny, nz, false); const zero = Math.hypot(re[0], im[0]) / all;
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const k2 = w(x, nx) ** 2 + w(y, ny) ** 2 + w(z, nz) ** 2, g = k2 === 0 ? 0 : (m * Math.exp(-k2 / (2 * 256 * 256))) / k2 / zero; re[i] *= g; im[i] *= g; }
  fft3(re, im, nx, ny, nz, true); const peak = re[y0 * nx + x0], far = re[((y0 + 64) % 128) * nx + ((x0 + 128) % 256)]; if (!(peak > far)) throw Error('the field is upside down'); return re; }
/** Its slope at a place, in map widths. */
const slope = (f, x, y) => { const at = (i, j) => f[(((j % 128) + 128) % 128) * 256 + (((i % 256) + 256) % 256)], X = x * N, Y = y * N, i = Math.floor(X), j = Math.floor(Y), [a, b] = [X - i, Y - j], dx = (i, j) => ((at(i + 1, j) - at(i - 1, j)) * N) / 2, dy = (i, j) => ((at(i, j + 1) - at(i, j - 1)) * N) / 2, mix = (d) => (1 - b) * ((1 - a) * d(i, j) + a * d(i + 1, j)) + b * ((1 - a) * d(i, j + 1) + a * d(i + 1, j + 1)); return [mix(dx), mix(dy)]; };
if (opt('run')) {
  const { m, x, y, sign, file } = JSON.parse(opt('run')), RI = web('web-ripples'), real = RI.makeRipples;
  RI.makeRipples = (c) => { const rip = real(c), f = rip.at[2], h = f.length / 2; if (m > 0) { const b = bump(m, x, y); for (let i = 0; i < f.length; i++) f[(i + h) % f.length] += (sign * b[i]) / rip.amp; } return rip; };
  const { sheet } = M.make(n); fs.writeFileSync(file, Buffer.from(sheet.buffer)); process.exit(0);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  // The heaviest hole's weight at minute 27, as a share of all matter.
  const c = R.makeCycle(0, n), eaten = c.takes.map((l) => { let k = 0; for (const t of l) k += t <= 0.45; return k / c.matter.n; }), heavy = eaten.indexOf(Math.max(...eaten)), share = eaten[heavy], g27 = C.movesAt(27);
  // Which way the push lies in the ripples: the first moment against their slope.
  const rip = web('web-ripples').makeRipples(c), h = rip.at[2].length / 2, first = Float64Array.from({ length: 256 * 128 }, (_, i) => rip.at[2][i + h] * rip.amp);
  const go = (job) => new Promise((ok) => spawn(process.execPath, ['--max-old-space-size=6000', __filename, '--n', String(n), '--run', JSON.stringify(job)], { stdio: 'inherit', windowsHide: true }).on('close', (code) => { if (code) process.exit(1); const b = fs.readFileSync(job.file); ok(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }));
  const spots = { 'beside the heaviest hole': [(Math.round(c.holes[heavy].qx * N) + 12) % 256, Math.round(c.holes[heavy].qy * N) % 128], 'across the map from it': [(Math.round(c.holes[heavy].qx * N) + 128) % 256, (Math.round(c.holes[heavy].qy * N) + 64) % 128] }, times = opt('times', '1,0.25').split(',').map(Number);
  const base = await go({ m: 0, x: 0, y: 0, sign: 1, file: path.join(out, 'drop-0.bin') });
  let [ab, aa] = [0, 0]; for (let i = 0; i < P; i++) { const s = slope(first, ((i % GW) + 0.5) / N, (Math.floor(i / GW) + 0.5) / N), o = i * 3; for (const k of [0, 1]) { ab += (base[o + k] / 65536) * s[k] * G[0]; aa += (s[k] * G[0]) ** 2; } }
  const sign = Math.sign(ab); console.log(`cycle ${n}: the heaviest hole has ${(share * 100).toFixed(2)}% of all matter by 27:00; the first moment is ${(ab / aa).toFixed(2)} of the ripples' slope (1 or -1: as it should be)`);
  const jobs = Object.entries(spots).flatMap(([name, [x, y]]) => times.map((t) => ({ name, t, x, y, sign, m: (share * t) / g27, file: path.join(out, `drop-${x}-${t}.bin`) })));
  const runs = await Promise.all(jobs.map(go)), RINGS = [0, 0.02, 0.05, 0.1, 0.2, 0.35, 0.6];
  jobs.forEach(({ name, t, x, y, m }, r) => { const B = runs[r], f = bump(m, x, y); for (const k of [5, 6]) {
    const put = (S, i) => [((i % GW) + 0.5) / N + S[(k * P + i) * 3] / 65536, (Math.floor(i / GW) + 0.5) / N + S[(k * P + i) * 3 + 1] / 65536], hole = put(base, y * GW + x), rows = RINGS.slice(1).map(() => [[], [], []]);
    for (let i = 0; i < P; i++) { const a = put(base, i), b = put(B, i), to = [near(hole[0] - a[0], 1), near(hole[1] - a[1], 0.5)], d = Math.hypot(...to), ring = RINGS.findIndex((v) => d < v) - 1; if (ring < 0) continue;
      const laid = (p) => { let [u, v] = slope(f, ...p).map((s) => s * G[k]); const l = Math.hypot(u, v), most = d * 0.9; if (l > most) { u *= most / l; v *= most / l; } return Math.hypot(near(b[0] - a[0] - u, 1), near(b[1] - a[1] - v, 0.5)); };
      rows[ring][0].push(Math.hypot(near(b[0] - a[0], 1), near(b[1] - a[1], 0.5))); rows[ring][1].push(laid([((i % GW) + 0.5) / N, (Math.floor(i / GW) + 0.5) / N])); rows[ring][2].push(laid(a)); }
    console.log(`${name}, ${t} of the heaviest, ${M.MINUTES[k]}:00 | in thousandths of the map's width, middle (nine in ten): moved by the hole | left over, pull where it began | left over, pull where it is`);
    rows.forEach((l, j) => console.log(`   ${RINGS[j]} to ${RINGS[j + 1]} (${l[0].length}): ${l.map((v) => `${(at(v, 0.5) * 1000).toFixed(1)} (${(at(v, 0.9) * 1000).toFixed(1)})`).join(' | ')}`)); } });
  for (const j of [{ file: path.join(out, 'drop-0.bin') }, ...jobs]) fs.rmSync(j.file);
})();
