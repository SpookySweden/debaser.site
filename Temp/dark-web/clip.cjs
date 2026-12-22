// node clip.cjs <passage|drag|gas> [frames]: a short moving clip, cell by cell, into the hand-over folder.
const { sky, load, D } = require('./kit.cjs');
const fs = require('node:fs');
const { GIFEncoder } = require('gifenc');
const { spreadAt } = load('cyclical/cosmology.js');
const OUT = 'I:/DEBASER/sessions/handovers/dark-web-1222/round-2/';
D.DARK.look = 'layer';
const [which, count] = process.argv.slice(2);
const [w, h] = [480, 270];
const frames = [];
let delay = 80;
if (which === 'passage') {
  const n = Number(count || 80);
  const s = sky({ f: 0.238, cam: { x: 0.5, y: 0.25, z: 0.62 }, w, h });
  for (let i = 0; i < n; i += 1) { s.at(0.238 + (0.095 * i) / (n - 1)); s.draw(); frames.push(s.pixels.slice()); }
} else if (which === 'drag') {
  const n = Number(count || 70);
  delay = 60;
  const s = sky({ f: 0.42, cam: { x: 0.77, y: 0.16, z: 2.6 }, w, h });
  s.draw();
  for (let i = 0; i < n; i += 1) { const u = i / (n - 1); s.look({ x: 0.77 + 0.1 * u * u * (3 - 2 * u), y: 0.16, z: 2.6 }); s.move(60); s.draw(); frames.push(s.pixels.slice()); }
} else {
  const n = Number(count || 90);
  delay = 60;
  const s = sky({ f: 0.13, cam: { x: 0.33, y: 0.27, z: 1.5 }, w, h });
  for (let i = 0; i < n; i += 1) { s.move(60); s.draw(); frames.push(s.pixels.slice()); }
}
const uses = new Map();
for (const f of frames) for (const p of f) uses.set(p & 0xffffff, (uses.get(p & 0xffffff) ?? 0) + 1);
const kept = [...uses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 255).map((e) => e[0]);
const table = kept.map((c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
while (table.length < 256) table.push([255, 0, 255]);
const index = new Map();
for (const c of uses.keys()) { let best = 0; let bd = Infinity; for (let i = 0; i < kept.length; i += 1) { const d = (table[i][0] - (c & 255)) ** 2 + (table[i][1] - ((c >>> 8) & 255)) ** 2 + (table[i][2] - ((c >>> 16) & 255)) ** 2; if (d < bd) { bd = d; best = i; } } index.set(c, best); }
const g = GIFEncoder();
let last = null;
const moved = [];
for (let n = 0; n < frames.length; n += 1) {
  const small = Uint8Array.from(frames[n], (p) => index.get(p & 0xffffff));
  const big = new Uint8Array(w * h * 4);
  let changed = 0;
  for (let y = 0; y < h * 2; y += 1) for (let x = 0; x < w * 2; x += 1) { const i = (y >> 1) * w + (x >> 1); const same = last !== null && last[i] === small[i]; if (!same) changed += 0.25; big[y * w * 2 + x] = same ? 255 : small[i]; }
  if (last !== null) moved.push(changed / (w * h));
  last = small;
  g.writeFrame(big, w * 2, h * 2, { palette: n === 0 ? table : undefined, delay: n === frames.length - 1 ? 1500 : delay, transparent: n > 0, transparentIndex: 255, dispose: 1, repeat: 0 });
}
g.finish();
fs.writeFileSync(`${OUT}${{ passage: '8-clip-the-passage', drag: '9-clip-drifting-past-a-knot', gas: '10-clip-gas-falling-onto-the-clay' }[which]}.gif`, g.bytes());
moved.sort((a, b) => a - b);
console.log(which, frames.length, 'frames', (g.bytes().length / 1e6).toFixed(1), 'MB; share of cells changed a frame: middle', (moved[moved.length >> 1] * 100).toFixed(1), '% most', (moved[moved.length - 1] * 100).toFixed(1), '%');
if (which === 'passage') fs.writeFileSync('Temp/dark-web/pics/moved.txt', moved.join(' '));
