/*
 * GALAXIES THAT LIVE, seen whole: into a galaxy and rolled out of it until it stands there as a galaxy (HEARTH), at several moments of its life, as today (`-off`) and alive (`-on`).
 * Run: node Temp/galaxies-alive/whole.cjs <out folder> [--at 0.29,0.33] [--kind spiral] [--nth 3] [--hour 900] [--more 4: rolls past the first whole one] [--w 600 --h 323] [--by 2]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], kind = opt('--kind', 'spiral'), more = Number(opt('--more', 4)), [w, h, by] = [Number(opt('--w', 600)), Number(opt('--h', 323)), Number(opt('--by', 2))];
fs.mkdirSync(out, { recursive: true });
for (const f of opt('--at', '0.3,0.36,0.45,0.6').split(',').map(Number)) for (const on of [false, true]) {
  const me = side(ROOT, { f, hour: Number(opt('--hour', 900)), w, h, hearth: true });
  me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = on;
  for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
  const dot = dotBy(me, kind, Number(opt('--nth', 3))), L = me.L('starfieldplus/hearth-live.ts');
  const galaxy = into(me, dot);
  let [left, rolls] = [more, 0];
  for (; rolls < 160 && left >= 0 && me.state.rung === 'galaxy'; rolls += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) { me.step(); if (j > 7) me.draw(); } const c = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(galaxy), u = me.L('cyclical/hearth-map.ts').unitOf(kind, galaxy.portrait.radius); if (L.outsideNow(kind, c, u) >= 1) left -= 1; }
  for (let k = 0; k < 60 && me.state.rung === 'galaxy'; k += 1) { me.step(); me.draw(); }
  const F = me.S.formNow(me.state.cosmos, dot);
  png(path.join(out, `whole-${kind}-f${Math.round(f * 100)}-${on ? 'on' : 'off'}.png`), me.px, w, h, by);
  console.log(`f ${f} ${on ? 'on ' : 'off'} rolls ${rolls} rung ${me.state.rung}  size ${F.size.toFixed(2)} rag ${F.rag.toFixed(2)} arms ${F.arms.toFixed(2)} round ${F.round.toFixed(2)}`);
}
