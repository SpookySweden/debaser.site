/*
 * SECOND SUNS 6: the evening's pictures beside part 5's: 12 moments of it, from two suns well up to both long set, over EN DANKOR's second world; then the same under many clouds, and one sun in deep air.
 *   node Temp/SECOND-SUNS/beside.cjs [--read] [--place 0]      after `laptop.cjs --also b4df3223` has built both
 *   ... --main       where no sun has a glow, main's own picture to the bit: airless worlds, from orbit; and the ground by day beside part 5's (its cells, none of the sky's; main's it is not since part 4: the far haze takes the day's glow)
 * For each: how many cells differ, the largest step in any of their colours and in their light, and how much the pictures differ once nine cells are taken together (what an eye sees of a dither).
 * The worst moment of all goes into Temp/second-suns-shots as beside-*.png: part 5's left, this one right.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const T = require('./stage.cjs');
const { open, stand, PLACES, TMP } = require('./laptop.cjs');
const read = process.argv.includes('--read');
const one = process.argv.indexOf('--place');
const [W, H] = [480, 270];
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const EVENING = { 0: [53.2, 55.9], 1: [53.2, 55.9], 2: [-0.9, 1.3] };
/** The largest difference of the two pictures' means over 3 x 3 cells, in any colour. */
const seen = (a, b) => {
  let most = 0;
  for (const at of [0, 8, 16]) for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) {
    let sum = 0;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const k = (y + j) * W + x + i; sum += ((a[k] >>> at) & 255) - ((b[k] >>> at) & 255); }
    most = Math.max(most, Math.abs(sum) / 9);
  }
  return most;
};
if (process.argv.includes('--main')) {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const L = [load({ rev: 'origin/main' }), load(), load({ rev: 'b4df3223' })];
  let bad = 0;
  for (const on of [false, true]) for (const [name, conf, high] of [['airless, noon', { kind: 'airless', away: 1.006 }, 0.6], ['airless, low sun', { kind: 'airless', away: 1.006 }, 0.06], ['from orbit', { kind: 'temperate', away: 2.2 }, 0.5], ['from orbit, low sun', { kind: 'ocean', away: 1.6 }, 0.05], ['the ground by day', { kind: 'temperate', away: 1.006 }, 0.75], ['the ground by day, open sea', { kind: 'ocean', away: 1.006 }, 0.75]]) {
    const px = L.map((l) => { l.FIN.READ.on = on; let out = null; fly(l, { path: 'still', frames: 3, W, H, ...conf, suns: (n, { g, t }) => ({ first: g.map((v, i) => v * high + t[i] * Math.sqrt(1 - high * high)) }) }, (f) => { const { GW, SN } = f.probe.PROBE_AT; const sky = new Uint8Array(W * H); for (let i = 0; i < sky.length; i += 1) { const s = Math.floor(Math.floor(i / W) / SN) * GW + Math.floor((i % W) / SN); sky[i] = [s, s + 1, s + GW, s + GW + 1].some((n) => f.probe.sBiome[n] === 255) ? 1 : 0; } out = { px: f.px.slice(), sky }; }); return out; });
    const ground = name.startsWith('the ground');
    let [off, all, most, five] = [0, 0, 0, 0];
    px[0].px.forEach((c, i) => { if (ground && px[1].sky[i] === 1) return; all += 1; const d = px[1].px[i]; if (d !== px[2].px[i]) five += 1; if (c === d) return; off += 1; for (const at of [0, 8, 16]) most = Math.max(most, Math.abs(((c >>> at) & 255) - ((d >>> at) & 255))); });
    if (five > 1 || (off > 0 && !on && !ground)) bad += 1;
    console.log(`READ ${on ? 'on ' : 'off'} ${name}: ${off} of ${all} cells other than main's${off > 0 ? `, by ${most} at most` : ''}; ${five} other than part 5's`);
  }
  process.exit(bad === 0 ? 0 : 1);
}
const codes = ['second-suns-also', 'second-suns-out'].map((d) => open(path.join(TMP, d)));
let worst = { score: -1 };
for (const [i, p] of PLACES.entries()) {
  if (one > 0 && Number(process.argv[one + 1]) !== i) continue;
  const [from, to] = EVENING[i];
  const s = codes.map((M) => stand(M, p, W, H, read, true));
  for (let k = 0; k < 12; k += 1) {
    const sec = from + ((to - from) * k) / 11;
    const [a, b] = s.map((x) => { for (let n = 0; n < 3; n += 1) x.frame(0, false, sec); return Uint32Array.from(x.pixels); });
    let [off, step, light] = [0, 0, 0];
    a.forEach((c, n) => { if (c === b[n]) return; off += 1; light = Math.max(light, Math.abs(lum(c) - lum(b[n]))); for (const at of [0, 8, 16]) step = Math.max(step, Math.abs(((c >>> at) & 255) - ((b[n] >>> at) & 255))); });
    const eye = seen(a, b);
    if (eye > worst.score) worst = { score: eye, a, b, i, k };
    console.log(`${p.name}${read ? ', READ on' : ''}, suns ${s[1].words()}: ${((100 * off) / a.length).toFixed(2)}% of cells differ, by ${step} of 255 at most (light ${light.toFixed(0)}); nine cells together by ${eye.toFixed(1)}`);
  }
}
const both = new Uint32Array(W * 2 * H);
for (let y = 0; y < H; y += 1) { both.set(worst.a.subarray(y * W, (y + 1) * W), y * W * 2); both.set(worst.b.subarray(y * W, (y + 1) * W), y * W * 2 + W); }
fs.mkdirSync(path.join(TMP, 'second-suns-shots'), { recursive: true });
T.png(path.join(TMP, 'second-suns-shots', `beside-${one > 0 ? process.argv[one + 1] : 'all'}${read ? '-read' : ''}.png`), T.rgb(both, W * 2, H, 2), W * 4, H * 2);
