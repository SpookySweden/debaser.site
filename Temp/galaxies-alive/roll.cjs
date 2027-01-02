/*
 * GALAXIES THAT LIVE, rolled in on: from where a dive arrives (the galaxy as the map has it) in by the wheel to a sun, a picture at each roll asked for, as today (`-off`) and alive (`-on`).
 * Run: node Temp/galaxies-alive/roll.cjs <out folder> [--f 0.3] [--kind spiral] [--nth 3] [--rolls 4,8,12,20,40] [--sides on,bare,off] [--w 600 --h 323] [--by 2]
 * It says at each: how much of it HEARTH draws, how wide it is in cells, and what the last thirty pictures took.
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], f = Number(opt('--f', 0.3)), kind = opt('--kind', 'spiral'), asked = opt('--rolls', '3,6,9,12,16,24').split(',').map(Number), [w, h, by] = [Number(opt('--w', 600)), Number(opt('--h', 323)), Number(opt('--by', 2))];
fs.mkdirSync(out, { recursive: true });
for (const which of opt('--sides', 'on,off').split(',')) {
  const me = side(ROOT, { f, hour: Number(opt('--hour', 900)), w, h, hearth: true });
  // (`on`: alive, with the way into it; `bare`: alive, without; `off`: as today.)
  me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = which !== 'off';
  try { me.L('starfieldplus/arms.ts').ARMS.way = which !== 'bare'; if (which === 'bare') me.L('starfieldplus/near-ways.ts').NEAR_WAYS.on = false; } catch { /* a tree with no way into a galaxy */ }
  for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
  const dot = dotBy(me, kind, Number(opt('--nth', 3))), L = me.L('starfieldplus/hearth-live.ts'), galaxy = into(me, dot);
  for (let roll = 1; roll <= Math.max(...asked); roll += 1) {
    me.act('wheel-in');
    for (let j = 0; j < 12; j += 1) { me.step(); if (j > 9) me.draw(); }
    if (!asked.includes(roll)) continue;
    const took = []; for (let j = 0; j < 300; j += 1) { me.step(); const t = performance.now(); me.draw(); took.push(performance.now() - t); }
    const last = took.slice(-30).sort((a, b) => a - b), v = galaxy.visit, to = v ? v.heart ?? v.spot ?? galaxy.systems[v.system] : null, eye = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(galaxy), ly = to ? (Math.hypot(to.x - eye.x, to.y - eye.y, to.z - eye.z) / galaxy.portrait.radius) * 50000 : NaN, c = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(galaxy), u = me.L('cyclical/hearth-map.ts').unitOf(kind, galaxy.portrait.radius), off = Math.hypot(c.x, c.y, c.z);
    png(path.join(out, `roll-${kind}-f${Math.round(f * 100)}-${String(roll).padStart(2, '0')}-${which}.png`), me.px, w, h, by);
    console.log(`${which.padEnd(4)} f ${f} roll ${roll}: rung ${me.state.rung}, whole ${L.outsideNow(kind, c, u).toFixed(2)}, ${Math.round((2 * u * c.focal) / off)} cells wide of ${w}, a picture ${last[15].toFixed(1)} ms, longest of 300 ${Math.max(...took).toFixed(1)}, ${ly.toFixed(0)} light-years from what is gone to, light ${me.px.reduce((s, q) => s + (q ? 0.3 * (q & 255) + 0.5 * ((q >>> 8) & 255) + 0.2 * ((q >>> 16) & 255) : 0), 0) / me.px.length | 0}`);
  }
}
