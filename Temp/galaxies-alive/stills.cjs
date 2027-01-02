/*
 * GALAXIES THAT LIVE, seen: one galaxy and those round it at several moments of its life, as today (`-off`) and alive (`-on`), on the map, cell for cell what the page draws.
 * Run: node Temp/galaxies-alive/stills.cjs <out folder> [--at 0.29,0.33,0.38] [--zoom 24] [--kind spiral] [--nth 3] [--hour 900] [--w 600 --h 323] [--by 2] [--one: close up, this galaxy alone, all moments in one row]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, png } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], at = opt('--at', '0.29,0.33,0.38,0.46,0.56,0.68').split(',').map(Number), zoom = Number(opt('--zoom', 24)), kind = opt('--kind', 'spiral'), nth = Number(opt('--nth', 3)), hour = Number(opt('--hour', 900));
const [w, h, by] = [Number(opt('--w', 600)), Number(opt('--h', 323)), Number(opt('--by', 2))];
/** The same galaxy at every moment: the nth of its kind that lights by 0.3 and is still there at 0.7. */
function dotBy(me, kind, nth) {
  const { cycle } = me.state.cosmos, t = me.S.traitsOf(cycle), k = { dwarf: 0, spiral: 1, giant: 2 }[kind]; let left = nth;
  for (let i = Math.floor(cycle.matter.n / 5); i < cycle.matter.n; i += 1) if ((t[i] & 3) === k && cycle.ignite[i] < 0.285 && cycle.swallow[i] > 0.72 && (left -= 1) < 0) return i;
  throw new Error('none');
}
module.exports = { dotBy };
if (require.main === module) for (const f of at) for (const on of [false, true]) {
  fs.mkdirSync(out, { recursive: true });
  const me = side(ROOT, { f, hour, w, h, hearth: true });
  me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = on;
  for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
  const dot = dotBy(me, kind, nth), { cosmos } = me.state;
  me.S.centreOnDot(cosmos, dot, zoom);
  for (let k = 0; k < 40; k += 1) { me.step(); me.draw(); }
  png(path.join(out, `map-${kind}-z${zoom}-f${Math.round(f * 100)}-${on ? 'on' : 'off'}.png`), me.px, w, h, by);
  const form = me.S.formNow(cosmos, dot);
  if (on) console.log(`f ${f}  dot ${dot}  size ${form.size.toFixed(2)} rag ${form.rag.toFixed(2)} arms ${form.arms.toFixed(2)} round ${form.round.toFixed(2)}  rung ${me.state.rung} zoom ${cosmos.root.cam.z.toFixed(1)}`);
}
