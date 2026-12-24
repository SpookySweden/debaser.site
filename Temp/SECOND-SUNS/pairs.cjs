/*
 * SECOND SUNS 4: the worlds BORN with two suns that have ground, air and a sea, best evenings first: two colours far apart, a second sun bright enough, the two some way apart in the sky.
 *   node Temp/SECOND-SUNS/pairs.cjs <from> <to> [share of the cycle, 0.3]     (the dots of cycle 200, from .. to; after stage.cjs's build)
 */
'use strict';
const T = require('./stage.cjs');
const M = T.open();
const at = (f) => require(`${T.OUT}/backdrops/starfieldplus/${f}.js`);
const [TE, V, CL, BE, SC] = [at('terrain/index'), require(`${T.OUT}/backdrops/cyclical/variety.js`), at('closeup'), at('beacons'), at('terrain/skycover')];
const share = Number(process.argv[4] ?? 0.3);
const deg = (r) => (r * 180) / Math.PI;
for (const { dot, seed } of M.dots(200, share).slice(Number(process.argv[2]), Number(process.argv[3]))) {
  const g = M.into(200, share, dot);
  // (Only where the suns burn then: a galaxy's suns have a life.)
  if (g === null || !(g.live.lives[0] < share && g.live.lives[1] > share + 0.02)) continue;
  const now = M.SP.simTime(g.galaxy);
  g.galaxy.systems.forEach((s, k) => {
    if (!s.companions?.length || g.galaxy.sb.how[k] !== 0) return;
    s.planets.forEach((p, i) => {
      const w = TE.terrainWorld(g.galaxy.terrain, g.galaxy.systems, k, i);
      if (w === null || w.thick <= 0 || !w.hasSea || p.locked) return;
      const a = M.U.placeOnOrbit(p, now, { x: 0, y: 0, z: 0 });
      const l1 = BE.lightOfSun(s.radius, V.kelvinOf(s.heat)) / (a.x ** 2 + a.y ** 2 + a.z ** 2);
      for (const c of s.companions) {
        const b = M.U.placeOnOrbit(c.orbit, now, { x: 0, y: 0, z: 0 });
        const d = [b.x - a.x, b.y - a.y, b.z - a.z];
        const far = Math.hypot(...d);
        const l2 = BE.lightOfSun(c.radius, V.kelvinOf(c.heat)) / far ** 2;
        const angle = deg(Math.acos((-a.x * d[0] - a.y * d[1] - a.z * d[2]) / Math.hypot(a.x, a.y, a.z) / far));
        const dim = CL.litShare(Math.min(l1, l2) / Math.max(l1, l2));
        const score = Math.abs(s.heat - c.heat) * Math.min(1, dim / 0.5) * (angle > 8 && angle < 60 ? 1 : 0.3) * (w.kind === 'ice' ? 0.5 : 1);
        console.log(`${score.toFixed(3)} dot ${dot} seed ${seed} sys ${k} ${s.name} world ${i} ${w.kind} heats ${s.heat.toFixed(2)} ${c.heat.toFixed(2)} ${c.role} dim ${dim.toFixed(2)} apart ${angle.toFixed(0)} depth ${SC.airDepth(w).toFixed(2)} suns ${s.companions.length + 1}`);
      }
    });
  });
}
