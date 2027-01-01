/* THE APPROACH beside the film: node proof.cjs <cloth folder> <folder of the film's own pictures> <out> [card,kernel] [plant]
 * ('compute' as well as 'card' and 'kernel'.) Five seconds of the film (0, 3, 5.5, 8, 9.5), and five from round the rope, at 384 x 216 in a real browser: at most 4 cells in 100 off by over 16 of 255 and 0.2 by over 48; and no thread lost: by the
 * ruler (../WAY-IN/ruler-a.cjs) the threads of all pictures together within 5 in 100 of the film's. With a plant it must be red:
 * (`try:<from>=><to>||...` swaps words in cloth-card.ts and only says what comes of it.)
 *   thin: what is thinner than a square is left out (the card's) · quarter: a quarter of the film's fineness · cover: nothing covers what lies behind it
 *   of compute's: galaxies: none are drawn · hole: patches a tenth beyond the finer cloth's hole are left out as well */
'use strict';
const path = require('node:path'); const { read, apart } = require('./png.cjs'); const { pictures } = require('./stills.cjs'); const { woven } = require('../WAY-IN/ruler-a.cjs');
const [cloth, film, out, bys = 'card,kernel', plant = ''] = process.argv.slice(2); const SECONDS = ['0', '3', '5.5', '8', '9.5', '0:60', '5.5:60', '5.5:180', '8:-90', '9.5:120'];
const swap = (file, from, to) => (name, text) => { if (name !== file) return text; if (!text.includes(from)) throw new Error('the plant no longer fits'); return text.split(from).join(to); };
const PLANTS = { thin: swap('cloth-card', 'if (L <= SMALL) {', 'if (L <= SMALL || s < L * 1.2) { nothing(); return; } else if (L <= SMALL) {'), cover: swap('cloth-card', 'into = exp(-max(upTo, 0.0));', 'into = vec4(1.0);'), quarter: undefined,
  galaxies: swap('cloth-compute', 'c.draw(this.many[n], 1, 0, n);', 'c.draw(0, 1, 0, n);'), hole: swap('cloth-compute', 'y >= -l.holeY && y + side <= l.holeY && x >= -l.holeX && x + side <= l.holeX', 'y >= -1.1 * l.holeY && y + side <= 1.1 * l.holeY && x >= -1.1 * l.holeX && x + side <= 1.1 * l.holeX') };
(async () => {
  if (plant.startsWith('try:')) { const swaps = plant.slice(4).split('||').map((t) => t.split('=>')); PLANTS[plant] = (name, text) => { if (name === 'cloth-card') for (const [a, b] of swaps) { if (!text.includes(a)) throw new Error(`nothing to try: ${a}`); text = text.split(a).join(b); } return text; }; }
  const got = await pictures(cloth, out, '384x216', bys.split(','), SECONDS, plant === 'quarter' ? 3 : 1.5, PLANTS[plant]); let red = 0;
  for (const by of bys.split(',')) { const sums = [0, 0];
    for (const at of SECONDS) { const t = at.replace(':', 'r'); const f = read(path.join(film, `${t}-film-384.png`)); const p = got[`${t}-${by}-384${plant === 'quarter' ? '-n3' : ''}`]; const d = new Uint8Array(p.w * p.h * 3); for (let i = 0; i < p.w * p.h; i += 1) for (let c = 0; c < 3; c += 1) d[i * 3 + c] = p.px[i * 4 + c];
      const a = apart(d, f.d, p.w * p.h); const ours = woven({ w: p.w, h: p.h, d }); const theirs = woven(f); const r = [ours, theirs].map((q) => (10 * q.threads) / q.across); sums[0] += r[0]; sums[1] += r[1]; const ok = a.over16 <= 4 && a.over48 <= 0.2; red += !ok;
      console.log(`${ok ? 'ok  ' : 'RED '} ${by} at ${at} s: ${a.over16.toFixed(2)} cells in 100 off by over 16, ${a.over48.toFixed(3)} by over 48; light ${a.light.map((v) => v.toFixed(1)).join(' / ')}; threads in ten cells ${r.map((v) => v.toFixed(2)).join(' / ')}, width ${ours.width.toFixed(2)} / ${theirs.width.toFixed(2)}, followed ${ours.along.toFixed(1)} / ${theirs.along.toFixed(1)}`); }
    const ok = Math.abs(sums[0] / sums[1] - 1) <= 0.05; red += !ok; console.log(`${ok ? 'ok  ' : 'RED '} ${by}: threads of all ten ${(100 * sums[0] / sums[1]).toFixed(1)} in 100 of the film's`); }
  if (plant && !plant.startsWith('try:')) { console.log(red ? `ok   the fault '${plant}' was seen (${red} red)` : `FAIL the fault '${plant}' was NOT seen`); process.exit(red ? 0 : 1); } process.exit(red ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
