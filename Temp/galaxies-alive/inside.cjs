/*
 * GALAXIES THAT LIVE, from among its suns: into a galaxy and resting at a star, looking toward its middle, at several moments of its life, as today (`-off`) and alive (`-on`).
 * Run: node Temp/galaxies-alive/inside.cjs <out folder> [--at 0.3,0.36] [--kind spiral] [--nth 3] [--rolls 0: rolls out from the star] [--w 600 --h 323] [--by 2]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], kind = opt('--kind', 'spiral'), rolls = Number(opt('--rolls', 0)), [w, h, by] = [Number(opt('--w', 600)), Number(opt('--h', 323)), Number(opt('--by', 2))];
fs.mkdirSync(out, { recursive: true });
for (const f of opt('--at', '0.3,0.36').split(',').map(Number)) for (const on of [false, true]) {
  const me = side(ROOT, { f, hour: Number(opt('--hour', 900)), w, h, hearth: true });
  me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = on;
  for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
  const dot = dotBy(me, kind, Number(opt('--nth', 3)));
  const galaxy = into(me, dot);
  for (let k = 0; k < rolls; k += 1) { me.act('wheel-out'); for (let j = 0; j < 8; j += 1) me.step(); }
  // (The camera's own turn is the page's; the same on both sides.)
  const times = []; for (let k = 0; k < 260; k += 1) { me.step(); const t = performance.now(); me.draw(); times.push(performance.now() - t); }
  times.sort((a, b) => a - b);
  png(path.join(out, `inside-${kind}-r${rolls}-f${Math.round(f * 100)}-${on ? 'on' : 'off'}.png`), me.px, w, h, by);
  console.log(`f ${f} ${on ? 'on ' : 'off'} sun ${galaxy.visit?.system} rung ${me.state.rung}  a picture: middle ${times[130].toFixed(1)} ms, longest ${times[259].toFixed(1)} ms`);
}
