/* eslint-disable */
/* HOW LARGE ARE THE HOLLOWS? Counted as astronomers count the real ones (the largest empty balls between the galaxies of the walls): every galaxy of the whole at one minute, by the road's own laws; those that stand alone are left out
   (the third nearest farther than the middle of all such distances and one and a half times their spread); then the largest balls with none of the rest in them, the greatest first, each with its middle outside all the greater ones and sharing under a tenth of its width.
   node --max-old-space-size=14000 Temp/WHOLE-UNIVERSE/hollows.cjs --file x.whole [--minute 24] [--side 384]. All lengths in map widths and in middle distances between galaxies. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { site, opt, say } = require('../TRUE-WEB/kit.cjs');
const P = site('whole-points'), M = site('whole-matter'), L = site('whole-laws'), G = site('whole-grains'), R = site('rails'), WW = site('width-words');
const minute = Number(opt('minute', 24)), N = Number(opt('side', 384)), BOX = 2, CELL = BOX / N;
const raw = zlib.gunzipSync(fs.readFileSync(opt('file', path.join(__dirname, 'shelf/4/674.whole')))), table = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const matter = M.matterOf(table), { n, side, gap, step, grow, count, home, which, dots, pieces } = matter;
const part = L.partOf ?? ((place, c) => (place >>> (c * 8)) & 255), low = (v) => (v << 16) >> 16, wrap = (d) => d - BOX * Math.round(d / BOX);
const { k, f } = G.betweenOf(grow, 2 * R.movesAt(n, minute / 60));
const where = new Float32Array(count * 3);
for (let i = 0; i < count; i++) { const [a, b] = [(k * count + i) * 2, ((k + 1) * count + i) * 2], one = [low(dots[a]), dots[a] >> 16, low(dots[a + 1])], two = [low(dots[b]), dots[b] >> 16, low(dots[b + 1])]; for (let c = 0; c < 3; c++) where[i * 3 + c] = (part(home[i], c) + 0.25) * gap - 1 + (one[c] + (two[c] - one[c]) * f) * step; }
// Every galaxy, by its address (whole-near.ts has the same lines).
const mass = L.massOf(gap), at = [];
for (const piece of pieces) {
  const [X, Y, Z] = [part(piece, 0), part(piece, 1), part(piece, 2)], key = L.keyOf(X, Y, Z, n), mine = L.galaxiesIn(key, 255, mass);
  for (let g = 0; g < mine; g++) {
    const u = [0, 1, 2].map((c) => L.shareOf(L.mixed(key, L.ASKS.galaxies + g * L.ASKS.each + c))), q = [0, 0, 0];
    let first = -1;
    for (let c = 0; c < 8; c++) { const i = which[(((Z + (c >> 2)) % side) * side + ((Y + ((c >> 1) & 1)) % side)) * side + ((X + (c & 1)) % side)]; if (c === 0) first = i; const by = (c & 1 ? u[0] : 1 - u[0]) * (c & 2 ? u[1] : 1 - u[1]) * (c & 4 ? u[2] : 1 - u[2]); for (let j = 0; j < 3; j++) q[j] += wrap(where[i * 3 + j] - where[first * 3 + j]) * by; }
    for (let j = 0; j < 3; j++) { const v = where[first * 3 + j] + q[j] + 1; at.push(v - BOX * Math.floor(v / BOX)); }
  }
}
const all = at.length / 3, apart = (BOX ** 3 / all) ** (1 / 3);
say(`${all} galaxies in the whole; one to ${apart.toFixed(5)} of a map width each way`);
const grid = (size) => { const m = Math.floor(BOX / size), head = new Int32Array(m ** 3).fill(-1), next = new Int32Array(all); const cell = (i) => { const [x, y, z] = [0, 1, 2].map((c) => Math.min(m - 1, Math.floor((at[i * 3 + c] / BOX) * m))); return [x, y, z]; }; for (let i = 0; i < all; i++) { const [x, y, z] = cell(i), o = (z * m + y) * m + x; next[i] = head[o]; head[o] = i; } return { m, head, next, cell }; };
const off = (i, j) => Math.hypot(wrap(at[i * 3] - at[j * 3]), wrap(at[i * 3 + 1] - at[j * 3 + 1]), wrap(at[i * 3 + 2] - at[j * 3 + 2]));
/** The third nearest of some of them, for the middle and the spread. */
const wide = grid(apart * 1.5), some = [];
for (let s = 0; s < 6000; s++) { const i = Math.floor((s / 6000) * all), [x, y, z] = wide.cell(i); let best = []; for (let r = 1; r <= 8; r++) { best = []; for (let c = -r; c <= r; c++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) for (let j = wide.head[(((z + c + wide.m * 9) % wide.m) * wide.m + ((y + b + wide.m * 9) % wide.m)) * wide.m + ((x + a + wide.m * 9) % wide.m)]; j >= 0; j = wide.next[j]) if (j !== i) best.push(off(i, j)); best.sort((a, b) => a - b); if (best.length > 2 && best[2] < r * (BOX / wide.m)) break; } some.push(best[2] ?? 8 * apart); }
const mean = some.reduce((a, b) => a + b) / some.length, spread = Math.sqrt(some.reduce((a, b) => a + (b - mean) ** 2, 0) / some.length), far = mean + 1.5 * spread;
say(`the third nearest stands ${mean.toFixed(5)} off, give or take ${spread.toFixed(5)}: alone is who has it farther than ${far.toFixed(5)}`);
const near = grid(far), full = new Uint8Array(N ** 3); let walls = 0;
for (let i = 0; i < all; i++) { const [x, y, z] = near.cell(i); let found = 0; look: for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (let j = near.head[(((z + c + near.m) % near.m) * near.m + ((y + b + near.m) % near.m)) * near.m + ((x + a + near.m) % near.m)]; j >= 0; j = near.next[j]) if (j !== i && off(i, j) < far && ++found > 2) break look; if (found < 3) continue; walls++; const [X, Y, Z] = [0, 1, 2].map((c) => Math.min(N - 1, Math.floor(at[i * 3 + c] / CELL))); full[(Z * N + Y) * N + X] = 1; }
say(`${walls} of them in the walls, ${((100 * (all - walls)) / all).toFixed(1)} in 100 alone`);
// How far every cell is from the nearest full one (squared, in cells), round the box: one way after another, the least of parabolas.
const D = new Float32Array(N ** 3); for (let i = 0; i < D.length; i++) D[i] = full[i] ? 0 : 1e9;
{ const W = 3 * N, line = new Float64Array(W), v = new Int32Array(W), z = new Float64Array(W + 1);
  for (const s of [1, N, N * N]) for (let i = 0; i < D.length; i++) { if (Math.floor(i / s) % N !== 0) continue; for (let q = 0; q < W; q++) line[q] = D[i + (q % N) * s]; let j = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity; for (let q = 1; q < W; q++) { let cut; do { cut = (line[q] + q * q - line[v[j]] - v[j] * v[j]) / (2 * q - 2 * v[j]); } while (cut <= z[j] && --j >= 0); j++; v[j] = q; z[j] = cut; z[j + 1] = Infinity; } j = 0; for (let q = 0; q < 2 * N; q++) { while (z[j + 1] < q) j++; if (q >= N) D[i + (q - N) * s] = (q - v[j]) ** 2 + line[v[j]]; } } }
say('how far each place is from a wall: done');
const tops = []; const id = (x, y, z) => (((z + N) % N) * N + ((y + N) % N)) * N + ((x + N) % N), least = (1.8 * apart) / CELL;
for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = D[id(x, y, z)]; if (d < least * least) continue; let top = true; for (let c = -1; c <= 1 && top; c++) for (let b = -1; b <= 1 && top; b++) for (let a = -1; a <= 1; a++) if (D[id(x + a, y + b, z + c)] > d) { top = false; break; } if (top) tops.push([Math.sqrt(d), x, y, z]); }
tops.sort((a, b) => b[0] - a[0]);
const kept = []; const gone = (a, b) => { const d = Math.abs(a - b) % N; return Math.min(d, N - d); };
for (const t of tops) { let free = true; for (const o of kept) { const d = Math.hypot(gone(t[1], o[1]), gone(t[2], o[2]), gone(t[3], o[3])); if (d < o[0] + 0.8 * t[0]) { free = false; break; } } if (free) kept.push(t); }
const across = kept.map((t) => 2 * t[0] * CELL), q = (s) => across[Math.floor(across.length * s)], ly = WW.widthLy(minute / 60);
say(`${kept.length} hollows over ${(2 * 1.8 * apart).toFixed(4)} across`);
for (const [name, v] of [['the greatest', across[0]], ['one in ten is wider than', q(0.1)], ['the middle one', q(0.5)], ['one in ten is under', q(0.9)]]) console.log(`HOLLOW  cycle ${n}, minute ${minute}:00 · ${name}: ${v.toFixed(4)} of a map · ${(v / apart).toFixed(2)} galaxy distances · by the map's ruler ${((v * ly) / 1e9).toFixed(2)} billion light-years`);
console.log(`GALAXIES  one to ${apart.toFixed(5)} of a map · by the map's ruler ${((apart * ly) / 1e6).toFixed(0)} million light-years`);
