/*
 * What the holes cost beside today's page (the switch off), picture by picture by turns in one process: the page as it opens, the same once it has been open for 30 seconds, near a hole at rest, and rolling in to three holes and out. By the real stopwatch.
 * Nothing may run beside it.
 *   node Temp/holes-times.cjs [commit ...] [--w 600 --h 323] [--off 1]        a row for today's page, for each commit, and for this tree; --off: the holes off in all of them, this tree beside the commits
 */
'use strict';
const { execFileSync } = require('node:child_process'), { performance } = require('node:perf_hooks'), { createHash } = require('node:crypto'), L = require('./THE-VIEW/load.cjs');
const args = process.argv.slice(2), num = (n, d) => { const at = args.indexOf(n); return at < 0 ? d : Number(args.splice(at, 2)[1]); }, w = num('--w', 600), h = num('--h', 323), allOff = num('--off', 0) === 1, N = 456, FILES = ['one-hole.ts', 'one-hole-map.ts', 'one-hole-fast.ts', 'sim.ts'];
const page = (on) => {
  const own = L.engine(); own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on; const S = own.lib('cyclical/sim.ts').CYCLICAL_CLOCK; S.perf = () => performance.now(); own.lib('starfieldplus/grand.ts').CARE.now = S.perf; own.lib('cyclical/aim-path.ts').AIM_CLOCK.now = S.perf;
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, 32 / 60, 10); const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos; 
  return { rails, mark: createHash('md5'), go(m, x, y, z) { if (x !== undefined) { root.roamed = true; root.cam = { x, y, z, lift: 0 }; root.camTo = { ...root.cam }; } own.clock.now = own.moment(N, m / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); const t = performance.now(); own.V.surveyEngine.render(state, values, px, own.palette, env); return performance.now() - t; }, px };
};
const pages = allOff ? [['this tree, off', page(false)]] : [['today: the holes off', page(false)], ['this tree', page(true)]];
for (const ref of args) { for (const f of FILES) L.borrow(`cyclical/${f}`, execFileSync('git', ['show', `${ref}:app/lib/backdrops/cyclical/${f}`], { cwd: L.REPO, encoding: 'utf8', maxBuffer: 1 << 26 })); pages.push([ref + (allOff ? ', off' : ''), page(!allOff)]); }
const { rails } = pages[0][1], order = [...rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i), mid = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
const to = (i, z) => { const by = Math.min(1, (Math.log(z * 3) / Math.log(36)) * 2.2); return [0.5 + (rails.holeX[i] - 0.5) * by, 0.25 + (rails.holeY[i] - 0.25) * by, z]; };
let k = 0;
const stretch = (name, many, cam, warm = 0) => {
  const took = pages.map(() => []);
  for (let q = 0; q < many; q += 1, k += 1) { const m = 32 + k / 600, c = cam(q); for (let n = 0; n < pages.length; n += 1) { const o = (n + q) % pages.length, ms = pages[o][1].go(m, ...c); if (q >= warm) took[o].push(ms); if (o > 0 && q % 5 === 0) pages[o][1].mark.update(Buffer.from(pages[o][1].px.buffer)); } }
  pages.forEach(([who], n) => { const t = took[n], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length; console.log(`TIMES ${name.padEnd(16)} ${who.padEnd(22)} middle ${mid(t, 0.5).toFixed(2)}  one in twenty ${mid(t, 0.95).toFixed(2)}  worst ${Math.max(...t).toFixed(1)}  mean ${mean(t).toFixed(2)}${n > 0 ? `   ${allOff ? 'more than this' : 'more than today'}: ${(mid(t, 0.5) - mid(took[0], 0.5)).toFixed(2)} / ${(mid(t, 0.95) - mid(took[0], 0.95)).toFixed(2)}` : ''}`); });
};
stretch('as it opens', 120, () => []); // (The first two seconds.)
stretch('the 30 s after', 1800, () => [], 1400);
if (allOff) process.exit(0);
stretch('near, at rest', 300, () => to(order[0], 6), 60);
stretch('rolling', 720, (q) => { const u = q % 240, v = (u < 120 ? u : 239 - u) / 119; return to(order[Math.floor(q / 240)], (1 / 3) * 36 ** v); });
console.log(`TIMES pictures ${pages.slice(1).map(([who, p]) => `${who} ${p.mark.digest('hex').slice(0, 8)}`).join(', ')}`);
