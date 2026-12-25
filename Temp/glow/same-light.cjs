/* DOTS AND GLOW: a galaxy's whole light with more and less glow, all else equal, against that at 0.5. node Temp/glow/same-light.cjs [--of 5979@38,...] [--windows 384x216] [--gain 1] [--away 2] [--only-galaxy] */
'use strict';
const { spawn } = require('node:child_process'), { at, light, force } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, GLOWS = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];
const jobs = opt('of', '5979@38,5977@27,5974@20.5,4261@38,5989@23').split(',').flatMap((o) => opt('windows', '384x216').split(',').flatMap((w) => opt('away', '0').split(',').map((a) => [o, w, Number(a)])));
if (opt('one')) {
  const [o, win, away] = jobs[Number(opt('one'))], [patch, minute] = o.split('@').map(Number), [w, h] = win.split('x').map(Number), me = at(patch, minute, { w, h, up: 38, away: away || null, mist: { gas: 0.15, dust: 0.4, glow: 0.5 } }), H = me.L('starfieldplus/hearth-live.ts'), D = me.L('starfieldplus/hearth-dots.ts');
  if (opt('room')) D.DOTS.room = [0.06, Number(opt('room'))]; if (opt('brightest')) D.DOTS.brightest = Number(opt('brightest'));
  if (opt('packed')) D.DOTS.packed = Number(opt('packed'));
  if (opt('gain')) D.DOTS.over = Number(opt('gain'));
  // (The galaxy alone, on the page's ground: what HEARTH draws of it.)
  const cam = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) }, v = me.O.galaxyValues(me.state, me.v), one = (glow) => { H.forgetHearth(); const px = new Uint32Array(w * h), it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: (me.g.age ?? 0) / 0.85, gas: 1, young: v.youngShare, mist: { gas: 0.15, dust: 0.4, glow } }); it.draw(); return light(px, me.ground) - light(new Uint32Array(1), me.ground); }, all = GLOWS.map(one), mid = all[3];
  const unit = me.L('cyclical/hearth-map.ts').unitOf(me.kind, me.g.portrait.radius);
  console.log(`${o} ${me.kind} ${win} radius ${((cam.focal / Math.hypot(cam.x, cam.y, cam.z)) * unit).toFixed(0)}: ${all.map((l, n) => `${GLOWS[n]}: ${l.toFixed(2)} (${((l / mid - 1) * 100).toFixed(0)}%)`).join('  ')}`);
} else (async () => { const todo = jobs.map((_, n) => n); await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const n = todo.shift(); await new Promise((r) => spawn(process.execPath, [__filename, ...process.argv.slice(2), '--one', String(n)], { stdio: 'inherit' }).on('close', r)); } })); })();
