// homeDotOf: the dot nearest the middle that HOLDS HOME (its patch isHomePatch), not merely the nearest: at HIGH the two middle
// columns tie and the tie went one patch west of HOME (STARFIELD, 13th: dot 9024, seed 197138108, laid unlit and starless).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app/lib/backdrops/cyclical/sim.ts');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ["import { galaxySeed, HOME_SEED, patchSeed } from './galaxies';", "import { galaxySeed, HOME_SEED, isHomePatch, patchOf, patchSeed } from './galaxies';"],
  [`/** The matter dot that started nearest the universe's middle: home's own, in every cycle at every DETAIL (the cycle's dots are the web's). */
export function homeDotOf(cycle: Cycle): number {
  const kept = HOME_DOTS.get(cycle);
  if (kept !== undefined) return kept;
  const m = cycle.matter;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < m.n; i += 1) {
    const d = Math.hypot(nearOn(m.qx[i] - W / 2, W), nearOn(m.qy[i] - H / 2, H));
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  }
  HOME_DOTS.set(cycle, best);
  return best;
}`, `/**
 * Home's own matter dot, in every cycle at every DETAIL (the cycle's dots are the web's): of the dots that hold HOME (their
 * starting place in a HOME patch, \`galaxies.ts\`), the one that started nearest the universe's middle. Not merely the nearest
 * dot: at HIGH the two middle columns are equally near, and that tie went one patch west of HOME (STARFIELD, 2026-12-13: a
 * dive there was an ordinary, unlit galaxy). With no dot in a HOME patch, the nearest.
 */
export function homeDotOf(cycle: Cycle): number {
  const kept = HOME_DOTS.get(cycle);
  if (kept !== undefined) return kept;
  const m = cycle.matter;
  let best = -1;
  let bestD = Infinity;
  let near = 0;
  let nearD = Infinity;
  for (let i = 0; i < m.n; i += 1) {
    const d = Math.hypot(nearOn(m.qx[i] - W / 2, W), nearOn(m.qy[i] - H / 2, H));
    if (d < nearD) {
      near = i;
      nearD = d;
    }
    if (d < bestD && isHomePatch(...patchOf(m.qx[i], m.qy[i]))) {
      best = i;
      bestD = d;
    }
  }
  const home = best >= 0 ? best : near;
  HOME_DOTS.set(cycle, home);
  return home;
}`],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('anchor ' + a.slice(0, 60));
  s = s.replace(a, b);
}
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
