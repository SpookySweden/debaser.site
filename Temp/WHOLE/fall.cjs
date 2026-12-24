/*
 * THE WHOLE, a bench: the fall. One place of the fabric at eight widths, each from the same run (`nested.cjs`).
 *   node Temp/WHOLE/fall.cjs <out folder> [--n 456] [--minute 27] [--place x:y (in the ripples)] [--M 512] [--deep 3] [--steps 70]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const B = require('./fabric.cjs');
const { gatherAt, middle } = require('./nested.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), minute = Number(opt('minute', 27)), f = minute / 60, w = Number(opt('w', 1152)), h = Math.round((w * 9) / 16);
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`);
const cycle = B.R.makeCycle(0, n), patch0 = Number(opt('patch', -1));
// `--patch`: a galaxy of the map, by its patch: one falls to where the fabric has carried it.
const [x, y] = patch0 >= 0 ? [((patch0 % 190) + 0.5) / 190, ((Math.floor(patch0 / 190) + 0.5) / 95) * 0.5] : opt('place', '0.5:0.25').split(':').map(Number);
const NX = Number(opt('dots', 1024)), M = Number(opt('M', 512)), deep = Number(opt('deep', 3));
gatherAt(cycle, { place: { x, y }, NX, M, deep, share: Number(opt('share', 8)), steps: Number(opt('steps', 60)), when: [Number(opt('gain', 0.2)) * B.C.growthAt(f)], stick: Number(opt('stick', 4)), hairs: { more: Number(opt('more', 1.8)), from: 25 } }, (_, levels) => {
  say('gathered');
  const last = levels[levels.length - 1];
  // The clumps of the finest lattice that hold together: galaxies, each a place and a weight.
  const R0 = middle(last), Q = 1024, half = R0.reach * 1.6, grid = new Float32Array(Q * Q), found = [];
  for (let i = 0; i < last.x.length; i += 1) { const u = Math.floor(((last.x[i] - R0.x) / half / 2 + 0.5) * Q), v = Math.floor(((last.y[i] - R0.y) / half / 2 + 0.5) * Q); if (u >= 0 && v >= 0 && u < Q && v < Q) grid[v * Q + u] += 1; }
  const soft = new Float32Array(Q * Q); for (let v = 2; v < Q - 2; v += 1) for (let u = 2; u < Q - 2; u += 1) { let a = 0; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) a += grid[(v + j) * Q + u + i]; soft[v * Q + u] = a; }
  for (let v = 4; v < Q - 4; v += 1) for (let u = 4; u < Q - 4; u += 1) { const a = soft[v * Q + u]; if (a < 24) continue; let top = true; for (let j = -4; j <= 4 && top; j += 1) for (let i = -4; i <= 4; i += 1) if ((i || j) && (soft[(v + j) * Q + u + i] > a || (soft[(v + j) * Q + u + i] === a && (j < 0 || (j === 0 && i < 0))))) { top = false; break; } if (top) found.push([+(R0.x + ((u + 0.5) / Q - 0.5) * 2 * half).toFixed(7), +(R0.y + ((v + 0.5) / Q - 0.5) * 2 * half).toFixed(7), a]); }
  say(`${found.length} galaxies in the finest lattice`);
  // One falls to the galaxy asked for: the heaviest that holds together near where the patch's own middle has come to.
  const mine = (last.NY / 2) * last.NX + last.NX / 2, from = { x: last.x[mine], y: last.y[mine] };
  const about = 0.00012, best = found.map((g) => [found.reduce((a, o) => a + o[2] * Math.exp(-(((o[0] - g[0]) ** 2 + (o[1] - g[1]) ** 2) / about ** 2)), 0) / (1 + (Math.hypot(g[0] - from.x, g[1] - from.y) / (last.side * 2)) ** 2), g]).sort((p, q) => q[0] - p[0])[0][1], goal = { x: best[0], y: best[1] };
  say(`the place: ${goal.x.toFixed(5)}, ${goal.y.toFixed(5)}`);
  const what = B.carried(cycle, f, NX, NX / 2), patch = (l) => { const N = l.x.length, a = { there: new Float32Array(N).fill(1), light: new Float32Array(N), left: new Float32Array(N) }; for (let i = 0; i < N; i += 1) { const u = Math.floor(B.fold(l.qx0 + (((i % l.NX) + 0.5) / l.NX) * l.side, 1) * NX), v = Math.floor((B.fold(l.qy0 + ((((i / l.NX) | 0) + 0.5) / l.NY) * l.sideY, 0.5) / 0.5) * (NX / 2)), k = Math.min(NX / 2 - 1, v) * NX + Math.min(NX - 1, u); { const c1 = i % l.NX, r1 = (i / l.NX) | 0, e = (r1 + 1) % l.NY, d = (c1 + 1) % l.NX; a.there[i] = l.skip[i] && l.skip[r1 * l.NX + d] && l.skip[e * l.NX + c1] && l.skip[e * l.NX + d] ? 0 : what.there[k]; } a.light[i] = what.light[k]; a.left[i] = what.left[k]; } return a; };
  const spans = opt('spans', '1,0.25,0.0625,0.0156,0.0039,0.00098,0.00049').split(',').map(Number);
  const says = levels.map(patch);
  spans.forEach((span, q) => {
    const hh = span === 1 ? w / 2 : h, at = { w, h: hh, mass: new Float32Array(w * hh), heat: new Float32Array(w * hh), light: new Float32Array(w * hh), left: new Float32Array(w * hh) };
    levels.forEach((l, k) => {
      const dots = { ...l, NX: l.NX, NY: l.NY };
      const one = B.lay(dots, says[k], w, hh, { cx: span === 1 ? 0.5 : goal.x, cy: span === 1 ? 0.25 : goal.y, span, side: l.side, sideY: l.sideY, open: k > 0 });
      for (let i = 0; i < at.mass.length; i += 1) { const a = at.mass[i], b = one.mass[i]; if (b > 0) at.heat[i] = (at.heat[i] * a + one.heat[i] * b) / (a + b); at.mass[i] += b; at.light[i] += one.light[i]; at.left[i] += one.left[i]; }
    });
    const all = Buffer.alloc(8 + w * hh * 8);
    all.writeUInt32LE(w, 0); all.writeUInt32LE(hh, 4);
    ['mass', 'heat', 'light', 'left'].forEach((k, z) => { const a = at[k]; for (let i = 0; i < a.length; i += 1) all.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); });
    fs.writeFileSync(path.join(out, `fall-${q + 1}.map.gz`), zlib.gzipSync(all, { level: 5 }));
    say(`still ${q + 1}: ${span} of the width`);
  });
  // GALAXIES, DEALT ONTO THE SHEET BY WEIGHT: one bright one for every 12 million light-years square of it as it was when even (the real sky's gap between bright ones),
  // each at its own place in its patch of sheet, by a number of its own; so the light of a glow is the light of the crowd it turns out to be.
  const GAP2 = (12 / 93000) ** 2, sees = { spans: [], near: goal };
  spans.forEach((span, q) => {
    if (span > 0.02) return;
    const list = [];
    levels.forEach((l, k) => { const each = l.area / GAP2; for (let r = 0; r < l.NY - (k ? 1 : 0); r += 1) for (let c = 0; c < l.NX - (k ? 1 : 0); c += 1) {
      const a = r * l.NX + c; if (says[k].there[a] <= 0 || l.skip[a]) continue;
      const dx = B.near(l.x[a] - goal.x, 1) / span, dy = B.near(l.y[a] - goal.y, 0.5) / span; if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.2) { const b0 = r * l.NX + ((c + 1) % l.NX); if (Math.abs(B.near(l.x[b0] - l.x[a], 1)) / span < 1) continue; }
      const h1 = B.R.hash(7, k, a), many = Math.floor(each) + ((h1 % 65536) / 65536 < each % 1 ? 1 : 0); if (!many) continue;
      const b = r * l.NX + ((c + 1) % l.NX), d = ((r + 1) % l.NY) * l.NX + c, e = ((r + 1) % l.NY) * l.NX + ((c + 1) % l.NX);
      for (let g = 0; g < many; g += 1) { const h2 = B.R.hash(8, k, a, g), h3 = B.R.hash(9, k, a, g), u = (h2 % 4096) / 4096, v = ((h2 >>> 12) % 4096) / 4096, X = B.near(l.x[b] - l.x[a], 1), Y = B.near(l.y[b] - l.y[a], 0.5), X2 = B.near(l.x[d] - l.x[a], 1), Y2 = B.near(l.y[d] - l.y[a], 0.5), X3 = B.near(l.x[e] - l.x[a], 1), Y3 = B.near(l.y[e] - l.y[a], 0.5);
        const px = dx + (X * u * (1 - v) + X2 * (1 - u) * v + X3 * u * v) / span + 0.5, py = (dy + (Y * u * (1 - v) + Y2 * (1 - u) * v + Y3 * u * v) / span) * (16 / 9) + 0.5;
        if (px < 0 || py < 0 || px >= 1 || py >= 1) continue;
        list.push([+px.toFixed(4), +py.toFixed(4), +((h3 % 65536) / 65536).toFixed(3), +says[k].left[a].toFixed(3), +says[k].light[a].toFixed(3), h3 % 997]); } } });
    sees.spans.push({ still: q + 1, span, list }); say(`still ${q + 1}: ${list.length} galaxies in view`);
  });
  fs.writeFileSync(path.join(out, 'dealt.json'), JSON.stringify(sees));
  fs.writeFileSync(path.join(out, 'galaxies.json'), JSON.stringify(found));
  fs.writeFileSync(path.join(out, 'fall.json'), JSON.stringify({ n, minute, goal, spans }));
});
