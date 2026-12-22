// node clip.cjs <his|widest|opens|passage|gas>: moving clips into the hand-over folder; the first three with the live look on the left and this branch on the right, both run frame by frame as the page does.
const { sky, load, D } = require('./kit.cjs');
const fs = require('node:fs');
const { GIFEncoder } = require('gifenc');
const { spreadAt } = load('cyclical/cosmology.js');
const OUT = 'I:/DEBASER/sessions/handovers/dark-web-1222/round-4/';
fs.mkdirSync(OUT, { recursive: true });
const which = process.argv[2];
const JOBS = {
  his: { f: 0.772, z: (f) => 1 / spreadAt(f), name: '1-clip-his-moment-live-left-new-right', both: true, ms: 300, sub: 6, n: 56 },
  widest: { f: 0.45, z: (f) => 1 / spreadAt(f), name: '2-clip-widest-live-left-new-right', both: true, ms: 300, sub: 5, n: 50 },
  opens: { f: 0.5, z: () => 1, name: '3-clip-as-it-opens-live-left-new-right', both: true, ms: 300, sub: 6, n: 56 },
  passage: { f: 0.24, z: () => 0.6, name: '4-clip-clay-into-the-filaments', both: false, ms: 700, sub: 6, n: 78 },
  gas: { f: 0.13, z: () => 1.5, name: '5-clip-gas-falling-onto-the-clay', both: false, ms: 60, sub: 1, n: 70, x: 0.33, y: 0.27 },
};
const job = JOBS[which];
const [w, h] = job.both ? [400, 270] : [520, 292];
const GAP = 6;
const W = job.both ? w * 2 + GAP : w;
const cam = (f) => ({ x: job.x ?? 0.5, y: job.y ?? 0.25, z: job.z(f) });
const sides = job.both ? ['unseen', 'layer'] : ['layer'];
const skies = sides.map((look) => { D.DARK.look = look; const s = sky({ f: job.f, cam: cam(job.f), w, h }); s.draw(); return s; });
const frames = [];
let f = job.f;
for (let i = 0; i < job.n; i += 1) {
  const out = new Uint32Array(W * h).fill(0xff404040);
  for (let j = 0; j < job.sub; j += 1) { f += job.ms / job.sub / 600000; for (let k = 0; k < sides.length; k += 1) { D.DARK.look = sides[k]; skies[k].move(job.ms / job.sub); skies[k].look(cam(f)); skies[k].draw(); } }
  for (let k = 0; k < sides.length; k += 1) for (let y = 0; y < h; y += 1) out.set(skies[k].pixels.subarray(y * w, (y + 1) * w), y * W + k * (w + GAP));
  frames.push(out);
}
const uses = new Map();
for (const p of frames) for (const c of p) uses.set(c & 0xffffff, (uses.get(c & 0xffffff) ?? 0) + 1);
const kept = [...uses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 255).map((e) => e[0]);
const table = kept.map((c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
while (table.length < 256) table.push([255, 0, 255]);
const index = new Map();
for (const c of uses.keys()) { let best = 0; let bd = Infinity; for (let i = 0; i < kept.length; i += 1) { const d = (table[i][0] - (c & 255)) ** 2 + (table[i][1] - ((c >>> 8) & 255)) ** 2 + (table[i][2] - ((c >>> 16) & 255)) ** 2; if (d < bd) { bd = d; best = i; } } index.set(c, best); }
const g = GIFEncoder();
let last = null;
const moved = sides.map(() => []);
for (let n = 0; n < frames.length; n += 1) {
  const small = Uint8Array.from(frames[n], (p) => index.get(p & 0xffffff));
  if (last !== null) for (let k = 0; k < sides.length; k += 1) { let c = 0; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const i = y * W + k * (w + GAP) + x; if (small[i] !== last[i]) c += 1; } moved[k].push((c / (w * h)) * 100); }
  const big = new Uint8Array(W * h * 4);
  for (let y = 0; y < h * 2; y += 1) for (let x = 0; x < W * 2; x += 1) { const i = (y >> 1) * W + (x >> 1); big[y * W * 2 + x] = last !== null && last[i] === small[i] ? 255 : small[i]; }
  last = small;
  g.writeFrame(big, W * 2, h * 2, { palette: n === 0 ? table : undefined, delay: n === frames.length - 1 ? 1200 : 75, transparent: n > 0, transparentIndex: 255, dispose: 1, repeat: 0 });
}
g.finish();
fs.writeFileSync(`${OUT}${job.name}.gif`, g.bytes());
console.log(which, (g.bytes().length / 1e6).toFixed(1), 'MB; cells changed a frame, middling / most:', moved.map((m, k) => { m.sort((a, b) => a - b); return `${sides[k]} ${m[m.length >> 1].toFixed(1)} / ${m[m.length - 1].toFixed(1)}%`; }).join('   '), `; ${(job.ms / 75).toFixed(0)} times the real speed at CYCLE 10`);
