/* THE POSTS, hour one: the true numbers of three galaxies, roll by roll, from the post down to a sun among the arms: how far (radii), how high over the disc, how steep, how wide the picture is (light-years). node Temp/posts/numbers.cjs [--on] [--out folder] */
'use strict';
const { open, png } = require('./kit.cjs'), out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null, list = (process.argv.includes('--nth') ? process.argv[process.argv.indexOf('--nth') + 1] : '0,3,6').split(',').map(Number);
for (const nth of list) {
  const me = open({ on: process.argv.includes('--on'), nth, at: [0.6, 0.55] }), LY = me.L('cyclical/layout.ts').LY_PER_UNIT, H = me.L('starfieldplus/hearth-live.ts'), { seed } = me.g.portrait.field; console.log(`\nspiral ${nth}, seed ${seed}, radius ${Math.round(me.R * LY)} light-years, focal ${me.g.camera.focal}`);
  const say = (k) => { const c = me.cam(), d = Math.hypot(c.x, c.y, c.z), v = me.g.visit, to = v.spot ?? me.g.systems[v.system], away = Math.hypot(to.x - c.x, to.y - c.y, to.z - c.z); console.log(`${String(k).padStart(3)} p ${me.g.outer.p.toFixed(3)} middle ${(d / me.R).toFixed(3)} followed ${(away / me.R).toFixed(3)} height ${(c.y / me.R).toFixed(4)} own pitch ${(v.pitch * 57.3).toFixed(1)} looks down ${(-Math.asin(c.fy) * 57.3).toFixed(1)} wide ${Math.round((away * LY * me.w) / me.g.camera.focal)} HEARTH ${H.outsideNow('spiral', c, me.R).toFixed(2)} ${v.spot ? 'spot' : 'sun ' + v.system}`); };
  say(0); for (let k = 1; k <= 13; k += 1) { me.roll(1, 30); say(k); if (out) { me.draw(); png(`${out}/n${nth}-in${String(k).padStart(2, '0')}.png`, me.px, me.w, me.h, 2); } }
  for (let k = 1; k <= 13; k += 1) { me.roll(-1, 30); if (k % 4 === 1) say(-k); }
}
