/*
 * WHY another picture is asked for at a stop (the ride of `check-omega-nebula-four.cjs`, its last stop): each time a fine one is asked for, where it is wanted, and of each one that is there how worn it is there, how far turned, and whether it fills the screen there.
 *   node Temp/nebulae-live/why.cjs [galaxy=0] [size=240x130] [rest=2.6] [stop=0.75] [below=0.8 (only from so near on)]
 */
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), { ride } = require('../nebula-near/ride.cjs'), LIVE = 'starfieldplus/nebula/live.ts', say = console.log;
const swaps = [[LIVE, '  let long = 0.1;\n  const near = (p: Ahead)', `  (globalThis as unknown as { __why?: (q: unknown) => void }).__why?.({ t: now.now, nth, stops: stops !== null, outward_, off: Math.hypot(e.x, e.y, e.z), turns: turns_, left: now.left, want: Math.hypot(from.x - e.x, from.y - e.y, from.z - e.z), by: from.by, holds: willHold(Math.hypot(from.x, from.y, from.z)), good: good.map((s) => { const f = turned(look_, from.by); return [Math.hypot(s.x - from.x, s.y - from.y, s.z - from.z), wornAt(s, from.x, from.y, from.z), Math.acos(Math.min(1, s.fx * f.x + s.fy * f.y + s.fz * f.z)), reaches(s, from.x, from.y, from.z, f.x, f.y, f.z) ? 1 : 0, wornAt(s, e.x, e.y, e.z), forNext(s, c) ? 1 : 0, s.fire !== null ? 1 : 0, s.looks[0], [0.02, 0.04, 0.07, 0.1].map((d) => +wornBy(s.tiles, d).toFixed(2)).join('/')]; }) });\n  let long = 0.1;\n  const near = (p: Ahead)`]];
console.log = () => {};
const sums = {};
globalThis.__why = (q) => {
  const at = `${q.off < 0.75 ? '0.67' : q.off < 1.0 ? '0.89' : q.off < 1.3 ? '1.17' : q.off < 2 ? '1.51' : 'farther'}${Math.abs(Math.log(q.left ?? 1)) > 0.02 ? ', rolling' : ''}`, what = `${q.stops ? (q.outward_ ? 'the way back' : q.nth === 1 ? 'here' : 'the next stop') : 'on the way'}${q.good.some((g) => g[0] < 0.02 && g[2] < 0.06) ? ', AGAIN' : ''}`;
  (sums[at] ??= {})[what] = (sums[at][what] ?? 0) + 1;
  if (q.off < Number(opt.below ?? 0)) say(`${q.t.toFixed(2)} s, ${q.off.toFixed(3)} off, turning ${q.turns.toFixed(3)}/s, left ${q.left?.toFixed(3)}: wanted ${q.stops ? `for stop ${q.nth}${q.outward_ ? ' (back)' : ''}` : 'on the way'}, ${q.want.toFixed(3)} from here, turned ${q.by.toFixed(3)}, reckoned to hold ${q.holds.toFixed(2)}\n${q.good.map((g) => `      one ${g[0].toFixed(3)} from there: worn ${g[1].toFixed(2)}, aside ${g[2].toFixed(2)} of ${g[7]}, fills ${g[3]}; worn here ${g[4].toFixed(2)}${g[5] ? ', for the next stop' : ''}${g[6] ? ', fire' : ''}; worn after 0.02/0.04/0.07/0.1: ${g[8]}`).join('\n')}`); };
ride({ told: '0', size: opt.size ?? '240x130', galaxy: opt.galaxy ?? '0', met: 'near,inside', rest: opt.rest ?? 2.6, rests: 3, thin: 5, stop: opt.stop ?? 0.75, swaps }, () => {});
for (const [at, n] of Object.entries(sums)) say(`SUM ${at}: ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')}`);
process.exit(0);
