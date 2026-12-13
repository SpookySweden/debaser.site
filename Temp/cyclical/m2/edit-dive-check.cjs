// check-cyclical-dive: M2 at engine level: the visited sun's own `lonely` (a real loner and a real cluster member in one galaxy),
// and the ruler's reading from THE one number.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-dive.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const a = "  spiral.galaxy.visit.planet = 0;\n  const au = meterOf(spiral, 'sun-au');\n";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, `  {
    // SCALE-STRETCH M2: the sun visited reads its own quiet: the loneliest and the most crowded of the suns shown each read theirs.
    const sys = spiral.galaxy.systems;
    const shownN = Math.min(sys.length, Math.round(O.galaxyValues(spiral, v).systems ?? sys.length));
    const mean3 = (k) => {
      const d = [];
      for (let j = 0; j < shownN; j += 1) if (j !== k) d.push(Math.hypot(sys[j].x - sys[k].x, sys[j].y - sys[k].y, sys[j].z - sys[k].z));
      d.sort((p, q) => p - q);
      return (d[0] + d[1] + d[2]) / 3;
    };
    let [loner, member] = [0, 0];
    for (let k = 1; k < shownN; k += 1) {
      if (mean3(k) > mean3(loner)) loner = k;
      if (mean3(k) < mean3(member)) member = k;
    }
    const keptVisit = { ...spiral.galaxy.visit };
    const readAt = (k) => {
      spiral.galaxy.visit = { ...keptVisit, system: k, planet: -1 };
      return [meterOf(spiral, 'lonely'), meterOf(spiral, 'near3-ly')];
    };
    const [lonelyL, thirdL] = readAt(loner);
    const [lonelyM, thirdM] = readAt(member);
    const want = (k) => Math.min(1, Math.max(0, (mean3(k) - 250) / (1750 - 250)));
    ok(Math.abs(lonelyL - want(loner)) < 1e-9 && Math.abs(lonelyM - want(member)) < 1e-9 && lonelyL > lonelyM, \`M2: each sun reads its own quiet (the loner \${lonelyL.toFixed(2)}, a cluster member \${lonelyM.toFixed(2)})\`);
    ok(thirdL > thirdM && thirdM > 0, \`M2: the third nearest sun is farther for the loner (\${Math.round(thirdL)} LY vs \${Math.round(thirdM)} LY)\`);
    spiral.galaxy.visit = keptVisit;
    // THE RULER: the view's width from THE one number, inside the galaxy narrower than the cosmos.
    const ruler = meterOf(spiral, 'ruler-ly');
    ok(Math.abs(ruler - 93e9 / O.depthOf(spiral, v)) <= 1e-9 * ruler && ruler < 93e9, \`M2: the ruler's reading from depthOf (\${Math.round(ruler)} LY across)\`);
  }
` + a);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
