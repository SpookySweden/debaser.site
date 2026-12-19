// Builds probe-rolls.cjs: check-omega-rolls with the gear on (gearStars(true) after its loads), seed 6 only, and at every crossing
// in it prints where the web dot was, where middleCell puts the galaxy, the ruler, the aim, the visit and the two cameras.
const fs = require('fs');
const path = require('path');
let s = fs.readFileSync(path.join(__dirname, '..', '..', 'check-omega-rolls.cjs'), 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep("const OUT = path.join(process.env.OMEGA_ROLLS_OUT || path.join(__dirname, 'omega-rolls-out'), 'backdrops');", "const OUT = path.join(process.env.OMEGA_ROLLS_OUT || path.join(__dirname, '..', '..', 'omega-rolls-out'), 'backdrops');");
rep("const R = require(path.join(OUT, 'cyclical/road.js'));", "const R = require(path.join(OUT, 'cyclical/road.js'));\nif (process.env.GEAR !== 'off') require(path.join(OUT, 'starfieldplus/stretch.js')).gearStars(true);\nconst STP = require(path.join(OUT, 'starfieldplus/sim.js'));");
rep('for (let seed = 1; seed <= SEEDS; seed += 1) {', 'for (let seed = Number(process.env.SEED || 6); seed <= Number(process.env.SEED || 6); seed += 1) {');
rep(
  '        if (gap > 6) fail(',
  "        if (inside) { const gc = STP.galaxyCameraOf(g); console.log(`CROSS in frame ${frames} gap ${gap.toFixed(1)} at ${JSON.stringify(at)} was ${JSON.stringify(was.at)} ruler ${JSON.stringify(g.ruler)} aim ${g.aim.x.toFixed(1)},${g.aim.y.toFixed(1)} portrait ${g.portrait !== null} arrive ${g.visit?.arrive?.toFixed(3)} sys ${g.visit?.system} cam ${[g.camera.x, g.camera.y, g.camera.z].map((n) => n.toFixed(3))} gcam ${[gc.x, gc.y, gc.z].map((n) => n.toFixed(3))}`); }\n        if (gap > 6) fail(",
);
fs.writeFileSync(path.join(__dirname, 'probe-rolls.cjs'), s);
console.log('written');
