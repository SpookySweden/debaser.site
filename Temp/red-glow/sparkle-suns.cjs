/** How many suns bright enough to compare check-omega-sparkle's claim 7 sees in each spiral its kit could pick: node Temp/red-glow/sparkle-suns.cjs */
const K = require('../SPARKLE/kit.cjs').load(undefined, 'now');
const { galaxy, enter } = require('../SPARKLE/sky.cjs');
const U = K.at('starfieldplus/universe'), Sp = K.at('cyclical/sparkle'), seen = K.at('starfieldplus/draw-sparkle').sparkleSeen;
const [w, h] = [200, 160];
for (let nth = 0; nth < 8; nth += 1) {
  const g = galaxy(K, nth);
  const look = (on) => { Sp.SPARKLE.on = on; const v = enter(K, { dot: g.dot, at: 20.5, w, h, zoom: 0.5, warm: 6 }); let p; for (let k = 0; k < 4; k += 1) p = v.frame(); return { p: Uint32Array.from(p), v, points: seen.points }; };
  const [lit, off] = [look(true), look(false)];
  const camera = K.at('starfieldplus/sim').galaxyCameraOf(lit.v.g), o = { sx: 0, sy: 0, depth: 0 };
  let [suns, changed] = [0, 0];
  for (const s of lit.v.g.systems) { U.project(camera, s.x, s.y, s.z, w, h, o); const i = Math.floor(o.sy) * w + Math.floor(o.sx); if (o.depth < 1 || o.sx < 0 || o.sx >= w || o.sy < 0 || o.sy >= h) continue; const p = off.p[i]; if ((p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255) < 420) continue; suns += 1; if (lit.p[i] !== p) changed += 1; }
  console.log(`SUNS nth ${nth} of ${g.fit}: dot ${g.dot}, lit ${g.ignite.toFixed(1)}, tau ${g.tau.toFixed(1)}: ${suns} bright suns, ${changed} changed, ${lit.points} points`);
}
