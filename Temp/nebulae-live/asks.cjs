/*
 * WHAT THE PAGE ASKS ITS HELPER FOR on the way into a cloud, stop by stop (the ride of `check-omega-nebula-four.cjs`), and what stands there meanwhile: in how many of the pictures of a stop the fine fire is up, and how often one gives way to another.
 *   node Temp/nebulae-live/asks.cjs [galaxy=0] [size=240x130] [rest=2.6] [stop=0.75] [long=1 (every line)] [even=0|1 (the wheel's glide, `even-wheel.ts`: one of the two alone)] [set=rests:0.35,leadsBy:1.6 (numbers of `STAGES` in `live.ts`, tried)]
 */
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), { ride } = require('../nebula-near/ride.cjs'), say = console.log, LIVE = 'starfieldplus/nebula/live.ts';
const swaps = [[LIVE, 'export const stagesNow = ', 'export const standsNow = (name: string): unknown => { const s = held?.clouds.get(name)?.stands.on ?? null; return s === null ? null : { s, fire: s.fire !== null, quick: s.quick }; };\nexport const stagesNow = ']];
const was_ = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../app/lib/backdrops', LIVE), 'utf8').replace(/\r\n/g, '\n').split('\n').find((l) => l.startsWith('const STAGES = '));
if (opt.set !== undefined) swaps.push([LIVE, was_, opt.set.split(',').reduce((l, q) => { const [k, v] = q.split(':'), re = new RegExp(`([ {/]${k}: )[\\d.]+`); if (!re.test(l)) throw new Error(`no ${k}`); return l.replace(re, `$1${v}`); }, was_)]);
for (const even of opt.even === undefined ? ['1', '0'] : [opt.even]) {
  const asked = [], at = [], stood = [];
  let n = 0, off = 9, was = null;
  console.log = (l) => { const m = /^ *([\d.]+) s: asked look(.*)$/.exec(l); if (m !== null) asked.push([n, off, Number(m[1]), m[2].trim()]); };
  ride({ told: '0', size: opt.size ?? '240x130', galaxy: opt.galaxy ?? '0', met: 'near,inside', rest: opt.rest ?? 2.6, rests: 3, thin: 5, stop: opt.stop ?? 0.75, watch: '1', even, swaps }, (_, i) => { at.push([n, i.off]); n = i.n + 1; off = i.off; }, (p) => {
    if (p.it === undefined || off > 2.3) return;
    const s = p.Y.standsNow(p.it.name);
    stood.push([n, s?.fire === true, s !== null && was !== null && s.s !== was, s === null || s.quick]);
    was = s?.s ?? null;
  });
  console.log = say;
  const stops = [...new Set(asked.filter((q) => q[1] < 2.3).map((q) => q[0]))], kind = (k, re) => asked.filter((q) => q[0] === k && re.test(q[3])).length, share = (k, c) => { const l = stood.filter((q) => q[0] === k); return Math.round((100 * l.filter((q) => q[c]).length) / Math.max(1, l.length)); };
  say(`galaxy ${opt.galaxy ?? 0}, the glide ${even === '1' ? 'on' : 'off'}, ${opt.set ?? 'as built'}: ${(asked.filter((q) => q[1] < 2.3 && /^stage/.test(q[3])).length / Math.max(1, stops.length)).toFixed(1)} fine pictures a stop`);
  for (const k of stops) say(`   ${(at.find((q) => q[0] === k) ?? [0, NaN])[1].toFixed(2)}: ${kind(k, /^stage/)} fine, ${kind(k, /^quick/)} quick, ${kind(k, /^fires/)} fires; fine fire up in ${share(k, 1)}% of its pictures, a quick one or none in ${share(k, 3)}%; one gives way to another ${stood.filter((q) => q[0] === k && q[2]).length} times`);
  if (opt.long === '1') for (const q of asked.filter((a) => a[1] < 2.3)) say(`   stop ${q[0]} ${q[2].toFixed(2)} s ${q[3].slice(0, 90)}`);
}
process.exit(0);
