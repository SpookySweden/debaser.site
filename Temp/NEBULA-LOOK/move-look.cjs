/*
 * THE RIDE OF THE NEAR LANE'S FILM AS STILLS (`film-told.cjs` page): in by single turns of the wheel, a rest, and out; today's page above the new one at the same moments.
 *   node Temp/NEBULA-LOOK/move-look.cjs <out folder> galaxy=0 turns=38 at=3.5,5,6.5,8,...
 * Told: how sharp each is by itself (`grain`: the mean step between neighbouring blocks of 2 cells less that of blocks of 8, so neither scatter nor a slow slope counts), and the greatest changes from one shown picture to the next.
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { execFileSync } = require('node:child_process');
const { ride } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [W, H] = [600, 323], g = opt.galaxy ?? '0', at = opt.at.split(',').map(Number), every = 54, many = 20 * 60;
const file = (q) => path.join(out, `move-${g}-${q}.v8`), light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255);
fs.mkdirSync(out, { recursive: true });
if (opt.one !== undefined) {
  const shots = [], gave = []; let [on, n, was] = [false, 0, null];
  const keep = (p) => { if (!on || n > many) return; if (n % 2 === 0) { const px = Uint32Array.from(p.px, (q) => (((q & 0xffffff) === 0 ? p.env.ground : q) | 0xff000000) >>> 0); if (was !== null) { let d = 0; for (let k = 0; k < px.length; k += 1) d += Math.abs(light(px[k]) - light(was[k])); gave.push([d / px.length, n / 60]); } was = px; if (at.includes(n / 60)) shots.push({ s: n / 60, px, off: p.cell(p.it).off / p.it.size }); } n += 1; };
  const p = ride({ told: '0', galaxy: g, every, stop: 0.01, past: 999, rolls: opt.turns ?? 38, thin: 7, size: `${W}x${H}`, met: opt.one === 'new' ? 'near,inside' : '' }, (q, i) => { if (i.off < 2.9) on = true; }, keep);
  const v = p.L.of('knobs.ts').parseValues(p.L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 180, cell: 4 }), O = p.L.of('cyclical/dive.ts');
  for (let k = 0; k < 180 && n <= many; k += 1) p.frame();
  while (n <= many) { O.omegaEngine.action(p.state, 'wheel-out', v, p.env); for (let k = 0; k < every; k += 1) p.frame(); }
  fs.writeFileSync(file(opt.one), v8.serialize({ shots, gave, ground: p.env.ground })); process.exit(0);
}
for (const one of ['today', 'new']) execFileSync(process.execPath, [__filename, ...process.argv.slice(2), `one=${one}`], { stdio: 'inherit' });
const [a, b] = ['today', 'new'].map((q) => v8.deserialize(fs.readFileSync(file(q))));
const step = (px, B) => { const w = Math.floor(W / B), h = Math.floor(H / B), m = new Float64Array(w * h); for (let y = 0; y < h * B; y += 1) for (let x = 0; x < w * B; x += 1) m[Math.floor(y / B) * w + Math.floor(x / B)] += light(px[y * W + x]) / B / B; let s = 0, c = 0; for (let y = 0; y + 1 < h; y += 1) for (let x = 0; x + 1 < w; x += 1) { s += Math.abs(m[y * w + x] - m[y * w + x + 1]) + Math.abs(m[y * w + x] - m[(y + 1) * w + x]); c += 2; } return s / c; };
a.shots.forEach((q, k) => console.log(`MOVE cloud ${g} ${q.s.toFixed(1)} s, ${q.off.toFixed(2)} off: today 4 cells ${step(q.px, 4).toFixed(2)} | new ${step(b.shots[k].px, 4).toFixed(2)} (${b.shots[k].off.toFixed(2)})`));
for (const [n, q] of [['today', a], ['new', b]]) console.log(`GAVE cloud ${g} ${n}: ${q.gave.sort((x, y) => y[0] - x[0]).slice(0, 10).map(([d, s]) => `${d.toFixed(1)} at ${s.toFixed(2)}`).join(', ')}`);
const cols = 4, pages = Math.ceil(a.shots.length / cols), all = []; for (let r = 0; r < pages; r += 1) for (const q of [a, b]) for (let c = 0; c < cols; c += 1) all.push(q.shots[r * cols + c]?.px ?? new Uint32Array(W * H).fill(0xff404040));
png(path.join(out, `move-${g}.png`), all, cols, W, H, 1, a.ground); for (const q of ['today', 'new']) fs.unlinkSync(file(q));
