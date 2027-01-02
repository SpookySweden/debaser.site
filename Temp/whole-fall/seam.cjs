/*
 * WHERE THE WEB'S OWN DRAWING OF A GALAXY GIVES WAY TO ITS STARS (half a second, as its fall begins): the thread alone above, with its whole body below, sixteen pictures a tenth of a second apart, drawn three times as large, the galaxy in the middle. And in words: how much light stands round it in each.
 *   node Temp/whole-fall/seam.cjs <out folder> <universe> <from minute> <to minute> <zoom> [nth hole]
 */
'use strict';
const path = require('node:path'), K = require('./kit.cjs'), [, , out, N, M0, M1, z, nth = 1] = process.argv, [w, h] = [K.w, K.h], [cw, ch, by] = [110, 80, 3];
const hook = (file, text) => (file.replace(/\\/g, '/').endsWith('/whole-fall.ts') ? text.replace('  const sheet = meal.own', '  (globalThis as { FELL?: (m: Meal, h: Hole, now: number, share: number) => void }).FELL?.(meal, hole, now, share);\n  const sheet = meal.own') : text);
const at = (p, m) => { const { rails } = p.state.cosmos, all = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = all[+nth]; return { x: rails.holeX[k], y: rails.holeY[k], z: +z }; };
// The galaxy with the largest body of those whose fall begins on the picture.
const scout = K.open(true, +N, +M0 - 0.2, null, hook); let best = null; const met = new Map();
globalThis.FELL = (meal, hole, now, share) => { const x = hole.x + meal.dx + (meal.mx ?? 0), y = hole.y + meal.dy + (meal.my ?? 0); if (now < meal.at - meal.fall + 1 && !met.has(meal.id)) { met.set(meal.id, 1); const fits = x > 30 && x < w - 30 && y > 25 && y < h - 25, much = share * meal.size; if (fits && (best === null || much > best.much)) best = { much, id: meal.id, from: (meal.at - meal.fall) / 10, size: meal.size, r: hole.r, share, x, y }; } };
for (let m = +M0; m < +M1; m += 0.08) scout.go(m, at(scout, m));
globalThis.FELL = undefined;
if (best === null) { console.log('no galaxy begins its fall there'); process.exit(1); }
console.log(`galaxy ${best.id}: ${best.size.toFixed(1)} cells, its hole ${best.r.toFixed(1)}, ${Math.round(best.share * 100)} in 100 of it whole, from minute ${best.from.toFixed(3)}`);
const m0 = best.from, rows = [false, true].map((body) => { const p = K.open(body, +N, m0 - 0.15), cuts = []; for (let s = 24; s >= 1; s -= 1) p.go(m0 - 0.05 - s / 300, at(p, m0)); for (let n = 0; n < 16; n += 1) { const m = m0 - 0.03 + n / 100; let px; for (let s = 2; s >= 0; s -= 1) px = p.go(m - s / 300, at(p, m)); cuts.push(px.slice()); } return { cuts, ground: p.ground }; });
const [x0, y0] = [Math.round(Math.min(w - cw, Math.max(0, best.x - cw / 2))), Math.round(Math.min(h - ch, Math.max(0, best.y - ch / 2)))];
const light = (px, ground) => { let s = 0; const g = (ground & 255) + ((ground >>> 8) & 255) + ((ground >>> 16) & 255); for (let y = y0; y < y0 + ch; y += 1) for (let x = x0; x < x0 + cw; x += 1) { const v = px[y * w + x]; if (v) s += (v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255) - g; } return Math.round(s / 100); };
rows.forEach(({ cuts, ground }, k) => console.log(k === 0 ? 'light, thread:' : 'light, body:  ', cuts.map((c) => light(c, ground)).join(' ')));
const W = 8 * (cw + 2) * by, H = 4 * (ch + 2) * by, all = new Uint32Array(W * H).fill(0xff707070);
rows.forEach(({ cuts, ground }, k) => cuts.forEach((px, n) => { for (let y = 0; y < ch * by; y += 1) for (let x = 0; x < cw * by; x += 1) all[((k * 2 + Math.floor(n / 8)) * (ch + 2) * by + y) * W + (n % 8) * (cw + 2) * by + x] = px[(y0 + Math.floor(y / by)) * w + x0 + Math.floor(x / by)] || ground; }));
K.png(path.join(out, `seam-cycle-${N}-minute-${m0.toFixed(2)}-zoom-${z}-thread-rows-1-2-body-rows-3-4.png`), all, W, H);
