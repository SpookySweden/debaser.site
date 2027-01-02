/*
 * WHAT THE PAGE ASKS ITS HELPER FOR on the way into a cloud, stop by stop (the ride of `check-omega-nebula-four.cjs`): with the wheel's glide (`even-wheel.ts`) and without.
 *   node Temp/nebulae-live/asks.cjs [galaxy=0] [size=240x130] [rest=2.6] [long=1 (every line)] [even=0|1 (one of the two alone)]
 */
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), { ride } = require('../nebula-near/ride.cjs'), say = console.log;
for (const even of opt.even === undefined ? ['1', '0'] : [opt.even]) {
  const asked = [], at = [];
  let n = 0, off = 9;
  console.log = (l) => { const m = /^ *([\d.]+) s: asked look(.*)$/.exec(l); if (m !== null) asked.push([n, off, Number(m[1]), m[2].trim()]); };
  ride({ told: '0', size: opt.size ?? '240x130', galaxy: opt.galaxy ?? '0', met: 'near,inside', rest: opt.rest ?? 2.6, rests: 3, thin: 5, stop: 0.75, watch: '1', even }, (_, i) => { at.push([n, i.off]); n = i.n + 1; off = i.off; });
  console.log = say;
  const stops = [...new Set(asked.filter((q) => q[1] < 2.3).map((q) => q[0]))], kind = (k, re) => asked.filter((q) => q[0] === k && re.test(q[3])).length;
  say(`galaxy ${opt.galaxy ?? 0}, the glide ${even === '1' ? 'on' : 'off'}: ${(asked.filter((q) => q[1] < 2.3 && /^stage/.test(q[3])).length / Math.max(1, stops.length)).toFixed(1)} fine pictures a stop, ${(asked.filter((q) => q[1] < 2.3 && /^quick/.test(q[3])).length / Math.max(1, stops.length)).toFixed(1)} quick; ${stops.map((k) => `[${(at.find((q) => q[0] === k) ?? [0, NaN])[1].toFixed(2)}: ${kind(k, /^stage/)} fine ${kind(k, /^quick/)} quick ${kind(k, /^fires/)} fires]`).join(' ')}`);
  if (opt.long === '1') for (const q of asked.filter((a) => a[1] < 2.3)) say(`   stop ${q[0]} ${q[2].toFixed(2)} s ${q[3].slice(0, 90)}`);
}
process.exit(0);
