/*
 * How many nebulae of each kind a galaxy has at moments of the cycle, from the real deal, and the sum against the real Milky Way.
 *   node Temp/NEBULAE/count.cjs [tree]
 */
const path = require('node:path');
const ROOT = process.argv[2] ?? path.join(__dirname, '..', '..');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const L = loader(ROOT);
const S = L.of('cyclical/structure.ts'), P = L.of('cyclical/places.ts'), N = L.of('cyclical/nebula-deal.ts'), M = L.of('starfieldplus/nebula/makers.ts'), V = L.of('cyclical/sun-lives.ts');
const KINDS = ['birth', 'reflection', 'dark', 'planetary', 'remnant'];
const HOURS = [10, 15.5, 18, 24, 30, 36, 42, 48, 51];
const row = (name, systems, field, seed, born, lasts, count) => {
  console.log(`\n${name}: ${count} suns, hot ${systems.filter((s) => s.heat >= M.HOT).length}, hot in gas ${systems.filter((s) => s.heat >= M.HOT && field.at(s.x, s.y, s.z).gas >= 0.08).length}; lit from minute ${(born * 60).toFixed(1)}, lasts ${(lasts * 60).toFixed(0)}`);
  const own = systems.slice(0, count), lives = V.standInLives(own, field, born, lasts), gas = L.of('cyclical/gas-there.ts').standInGas(field, lives, count);
  for (const h of HOURS) { const l = N.nebulaeAt(own, gas, seed, lives, h / 60); const within = (list) => new Set(list.flatMap((n) => systems.slice(0, count).map((s, k) => k).filter((k) => k === n.sun || Math.hypot(systems[k].x - n.x, systems[k].y - n.y, systems[k].z - n.z) < n.size * 0.6))); const inside = within(l.filter((n) => n.kind === 'birth')), any = within(l.filter((n) => n.kind === 'birth' || n.kind === 'dark' || n.kind === 'reflection')); console.log(`  ${String(h).padStart(5)}  ` + KINDS.map((k) => `${k} ${String(l.filter((n) => n.kind === k).length).padStart(2)}`).join('  ') + `  suns inside a star-birth one ${inside.size}, any cloud ${any.size} of ${count}`); }
};
const home = S.homeBuilt(P.HOME_HEART);
row('HOME', home.systems, home.portrait.field, 1998, 0.25, 0.42, home.systems.length);
for (const [kind, seed] of [['spiral', 7], ['spiral', 12], ['giant', 7], ['dwarf', 7]]) { const g = S.buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) }); const n = { dwarf: 96, spiral: 224, giant: 320 }[kind]; row(`${kind} ${seed}`, g.systems.slice(0, n), g.portrait.field, seed, 0.26, 0.4, n); }
