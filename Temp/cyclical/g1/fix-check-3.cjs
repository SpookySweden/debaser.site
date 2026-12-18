const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("/* ------------------------------------------------------------------ 2. the visited sun near */",
`/** 1b. A press on the open disc, no sun under it: what is followed is the spot there, the gear off's (or the sun nearest it). */
function ground(gear) {
  const galaxy = visitAt(gear, K0, 0.5);
  const shown = Math.min(galaxy.systems.length, Math.round(gv().systems));
  const cells = Array.from({ length: shown }, (_, k) => cellOf(galaxy, sunOf(galaxy, k))).filter((c) => c.depth > 1);
  let press = null;
  for (let y = Math.round(h * 0.3); y < h * 0.7 && press === null; y += 3)
    for (let x = Math.round(w * 0.3); x < w * 0.7 && press === null; x += 3) if (cells.every((c) => Math.hypot(c.x - x, c.y - y) > 16)) press = { x, y };
  if (press === null) return { gear, none: true };
  R.roadIn(galaxy, gv(), press, 0);
  return { gear, press, system: galaxy.visit.system, spot: galaxy.visit.spot === undefined ? null : { ...galaxy.visit.spot } };
}
const g0 = ground(false);
const g1 = ground(true);
say(\`ground: off \${JSON.stringify(g0)}; on \${JSON.stringify(g1)}\`);
ok(g0.none !== true && g0.spot !== null, '1b. a press on the open disc, no sun near it, follows a spot there (the gear off)');
ok(g1.spot !== null && g0.system === g1.system && Math.hypot(g1.spot.x - g0.spot.x, g1.spot.y - g0.spot.y, g1.spot.z - g0.spot.z) < 1e-6 * Math.max(1, Math.hypot(g0.spot.x, g0.spot.z)), \`1b. THE GROUND: with the gear on it is the very spot (\${JSON.stringify(g1.spot)})\`);

/* ------------------------------------------------------------------ 2. the visited sun near */`);
fs.writeFileSync(f, s);
console.log('ok');
