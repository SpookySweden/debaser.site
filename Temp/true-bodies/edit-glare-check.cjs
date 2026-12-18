// scratch (TRUE BODIES): moves check-omega-glare.cjs from the shrink design to STARFIELD's G1 frame (gearG, spread). Run once.
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'check-omega-glare.cjs');
let s = fs.readFileSync(file, 'utf8');
const swap = (a, b) => {
  if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 70));
  s = s.replace(a, b);
};
// BASE: nothing now (G1's frame brings what the stand-in did).
const i0 = s.indexOf('/**\n * What G1 brings, stood in for here');
const i1 = s.indexOf('const HOOK = [');
s = s.slice(0, i0) + '/** G1 step 1 (0fac515a) is on main: `RATIOS` is imported and every system but the followed one is drawn `gearG` times farther in the frame, so nothing is stood in for here. */\nconst BASE = [];\n' + s.slice(i1);
swap("loud * (BEACONS.on && state.features.omega && RATIOS.STARS > 1 ? sunTiers(stageR, k, RATIOS.STARS).spark : sparkWeight(stageR, k))", "loud * (BEACONS.on && state.features.omega && spread ? sunTiers(stageR, k, gearG).spark : sparkWeight(stageR, k))");
swap("if (BEACONS.on && state.features.omega && RATIOS.STARS > 1 && sunInFront && how !== DWARF) {", "if (BEACONS.on && state.features.omega && spread && sunInFront && how !== DWARF) {");
swap("const cells = glareFor(stageR, k, RATIOS.STARS, system.radius", "const cells = glareFor(stageR, k, gearG, system.radius");
swap("none at STARS 1, in as the SPARK goes", "none with the gear off, in as the SPARK goes");
swap("['HOOK', 'RATIOS.STARS > 1 && how !== DWARF', 'false && how !== DWARF',", "['HOOK', 'spread && sunInFront && how !== DWARF', 'false && sunInFront && how !== DWARF',");
swap("SR.RATIOS.STARS = stars;", "SR.gearStars(stars > 1);");
swap("      SR.RATIOS.STARS = 1;\n      BC.BEACONS.on = true;", "      SR.gearStars(false);\n      BC.BEACONS.on = true;");
fs.writeFileSync(file, s);
