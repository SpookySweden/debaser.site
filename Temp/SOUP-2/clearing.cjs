/*
 * The clearing, as numbers.   node Temp/SOUP-2/clearing.cjs [--cycle n] [--plant thread|even]
 * It clears in places; its last fog lies on the web's own threads; it ends in the dark, with no flash.
 */
'use strict';
const { start, minuteOf, luma, CW, CH, N } = require('./sky.cjs');
let bad = 0;
const ok = (good, what) => { console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) bad += 1; };
const run = start(true);
for (let k = 0; k < 150; k += 1) run.frame(0.045);
const { stretchAt } = run.e.lib('cyclical/clearing.ts');
/** Its light, each place where it stands once space has stretched to where today's web is (everything stands closer together before). */
const light = (at) => {
  const p = run.frame(minuteOf(at));
  const by = stretchAt((minuteOf(at) - run.SOUP.clear[0]) / (run.SOUP.clear[1] - run.SOUP.clear[0]));
  return Float32Array.from(p, (_, i) => {
    const [x, y] = [Math.floor(CW / 2 + ((i % CW) + 0.5 - CW / 2) * by), Math.floor(CH / 2 + (Math.floor(i / CW) + 0.5 - CH / 2) * by)];
    return luma(p[y * CW + x]) / 255;
  });
};
/** Its light, softened: a dot is no place. */
const soft = (a, r) => {
  let [from, to] = [a, new Float32Array(a.length)];
  for (const way of [1, CW]) {
    for (let y = 0; y < CH; y += 1) for (let x = 0; x < CW; x += 1) {
      let [sum, n] = [0, 0];
      for (let d = -r; d <= r; d += 1) { const [p, q] = way === 1 ? [x + d, y] : [x, y + d]; if (p >= 0 && p < CW && q >= 0 && q < CH) { sum += from[q * CW + p]; n += 1; } }
      to[y * CW + x] = sum / n;
    }
    [from, to] = [to, new Float32Array(a.length)];
  }
  return from;
};
const alike = (a, b) => { const m = (v) => v.reduce((s, x) => s + x, 0) / v.length; const [p, q] = [m(a), m(b)]; let [u, v, w] = [0, 0, 0]; for (let i = 0; i < a.length; i += 1) { u += (a[i] - p) * (b[i] - q); v += (a[i] - p) ** 2; w += (b[i] - q) ** 2; } return u / Math.sqrt(v * w); };
const web = () => soft(light('5:02'), 4);
const [gold, half, late] = [light('4:38'), light('4:51'), light('4:54')];
const after = web();
const [g, l] = [alike(soft(gold, 4), after), alike(soft(late, 4), after)];
ok(g > 0.25, `cycle ${N}: the gold ridges at 4:38 lie on the threads seen at 5:02 (alike ${g.toFixed(2)}; 0 none, 1 the same)`);
ok(l > 0.45, `cycle ${N}: the last fog at 4:54 lies on them (alike ${l.toFixed(2)})`);
const s = soft(half, 3);
const [dark, lit] = [s.filter((v) => v < 0.14).length / s.length, s.filter((v) => v > 0.35).length / s.length];
ok(dark > 0.2 && lit > 0.2, `cycle ${N}: at 4:51 some of it is clear and some whole fog (${Math.round(dark * 100)}% dark, ${Math.round(lit * 100)}% bright)`);
let [was, up, step] = [NaN, 0, 0];
for (let f = minuteOf('4:36'); f < minuteOf('5:02'); f += 1 / 18000) { const p = run.frame(f); let v = 0; for (const c of p) v += luma(c) / 255 / p.length; if (!Number.isNaN(was)) { up = Math.max(up, v - was); step = Math.max(step, Math.abs(v - was)); } was = v; }
ok(up < 0.004 && step < 0.03, `cycle ${N}: its light only ever goes down, evenly (most up ${up.toFixed(4)}, most in a thirtieth of a second at ten minutes a cycle ${step.toFixed(3)})`);
{
  // Its light reddens as it goes: of what shines in the clear, how much red there is against green.
  const red = (at) => { const p = run.frame(minuteOf(at)); let [a, b] = [0, 0]; for (const c of p) { if ((c & 255) > 90 && (c & 255) > ((c >>> 16) & 255) * 1.3) { a += c & 255; b += (c >>> 8) & 255; } } return a / Math.max(1, b); };
  const [first, mid, end] = ['4:43', '4:50', '4:54'].map(red);
  ok(first < mid && mid < end, `cycle ${N}: its light reddens as it goes (red against green ${first.toFixed(2)}, ${mid.toFixed(2)}, ${end.toFixed(2)})`);
}
process.exitCode = bad > 0 ? 1 : 0;
