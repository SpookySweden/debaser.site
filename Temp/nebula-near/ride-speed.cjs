/*
 * WHAT A PICTURE COSTS THE PAGE on the way into a cloud, in it and out again, today and new in turns (`ride.cjs`, no browser; the helper's work is counted, not timed). A verdict only on the laptop, alone:
 *   node Temp/nebula-near/ride-speed.cjs [size=600x323,384x216] [turns=2] [every=20 | rest=3] [kind=birth|dark] [was=<folder of an older tree>: that one in turn too]
 */
const { spawnSync } = require('node:child_process'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
if (opt.one !== undefined) {
  const { ride } = require('./ride.cjs'), took = [], now = () => Number(process.hrtime.bigint()) / 1e6;
  let off = 99;
  // (`rest=3`: one turn of the wheel at a time and so many seconds of looking after each, in place of rolling on.)
  const p = ride({ told: '0', thin: 4, ...(opt.rest ? { rest: opt.rest, rests: 3 } : { every: opt.every ?? 20 }), stop: 0.2, out: 14, size: opt.size, kind: opt.kind, ...(opt.kind === 'dark' ? { road: opt.one === 'new' ? '1' : '0', stop: 0, past: 5 } : {}), ...(opt.one === 'was' ? { tree: opt.was } : {}), ...(opt.one !== 'today' ? { met: 'near,inside', dark: '1' } : {}), clock: (ms) => { if (off < 3) took.push([ms, off]); } }, (_, i) => { off = i.off; });
  void p; void now;
  console.log(JSON.stringify(took));
  process.exit(0);
}
const at = (l, q) => l[Math.min(l.length - 1, Math.floor(l.length * q))];
for (const size of (opt.size ?? '600x323,384x216').split(',')) {
  const all = { today: [], ...(opt.was ? { was: [] } : {}), new: [] }, names = Object.keys(all);
  for (let n = 0; n < Number(opt.turns ?? 2); n += 1) for (const one of n % 2 === 0 ? names : [...names].reverse()) { const r = spawnSync(process.execPath, [__filename, `one=${one}`, `size=${size}`, ...process.argv.slice(2).filter((a) => !/^(size|turns)=/.test(a))], { encoding: 'utf8', maxBuffer: 1e8 }); if (r.status !== 0) throw new Error(r.stderr); all[one].push(...JSON.parse(r.stdout.trim().split('\n').pop())); }
  for (const [one, l] of Object.entries(all)) { const s = l.map((q) => q[0]).sort((a, b) => a - b), worst = l.reduce((a, b) => (b[0] > a[0] ? b : a)); console.log(`${size} ${one}: ${s.length} pictures, the middle one ${at(s, 0.5).toFixed(1)} ms, one in twenty over ${at(s, 0.95).toFixed(1)}, the slowest ${worst[0].toFixed(1)} (${worst[1].toFixed(2)} of its sizes off)`); }
}
