/* HEARTH: the true angles, read off three galaxies: how far out (p), how high one looks down, how far one is from the disc. node Temp/hearth/angles.cjs [out folder for pictures] */
const { side, dotOf, into, png, ROOT } = require('./kit.cjs');
const out = process.argv[2];
for (const [kind, nth] of [['spiral', 0], ['spiral', 3], ['spiral', 6], ['dwarf', 0], ['giant', 0]]) {
  const me = side(ROOT, {}), g = into(me, dotOf(me, kind, nth));
  const R = g.portrait.radius, W = me.L('starfieldplus/whereabouts.ts');
  console.log(`\n${kind} ${nth} seed ${me.state.seed} R ${R} end ${g.portrait.endCells.toFixed(1)} flat ${g.portrait.endFlat.toFixed(2)}`);
  const say = (k) => { const c = W.galaxyCameraOf(g), d = Math.hypot(c.x, c.y, c.z); console.log(`${String(k).padStart(4)} p ${g.outer.p.toFixed(3)} wave ${me.L('starfieldplus/portrait.ts').waveOf(g.outer.p).toFixed(2)} stands over the middle at ${(Math.asin(c.y / d) * 57.3).toFixed(0)} looks down ${(-Math.asin(c.fy) * 57.3).toFixed(0)} dist/R ${(d / R).toFixed(3)} height/R ${(c.y / R).toFixed(3)} rho/R ${(Math.hypot(c.x, c.z) / R).toFixed(3)}`); };
  say('in');
  for (let k = 0; k < 60; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); if (k % 6 === 5) say(`+${k}`); if (g.outer.p <= 0) break; }
  say('low'); for (let j = 0; j < 100; j += 1) me.step();
  for (let k = 0; k < 90; k += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) me.step(); if (me.state.rung !== 'galaxy') { console.log('out at', k); break; } if (k % 2 === 0) say(k); if (out && k % 4 === 0) { me.draw(); png(`${out}/${kind}${nth}-${String(k).padStart(2, '0')}.png`, me.px, 384, 216, 2); } }
}
