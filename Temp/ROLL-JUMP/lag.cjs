/*
 * ROLL JUMP: how far from the middle the world is, picture by picture, on the four flights of same-sky.cjs that go to one from far off.
 *   node Temp/ROLL-JUMP/lag.cjs <a folder holding app/lib> ground|giant|pair|neighbour
 * On main (44751860) it was 100 to 127 degrees off as each arrived; it must say 0.0 now. These are the four scenes same-sky shows as changed.
 */
const { loader, omega, pick, rocky, giant, SIM } = require('../SPLIT-OMEGA/same-sky.cjs');
const root = require('node:path').resolve(process.argv[2]), which = process.argv[3];
const L = loader(root); const WH = L.of('starfieldplus/whereabouts.ts');
let p = which === 'giant' ? omega(L, { skysound: 60, spacesound: 60 }) : omega(L, {});
if (which === 'pair') for (let nth = 0; nth < 8; nth += 1) { p = omega(L, {}, { nth }); if (p.sky().systems.slice(0, 200).some((s) => s.companions?.length > 0 && s.planets.length > 0)) break; }
const g = p.sky();
const k = which === 'ground' ? pick(g, (s) => rocky(s) >= 0) : which === 'giant' ? pick(g, (s) => giant(s) >= 0) : which === 'pair' ? pick(g, (s) => s.companions?.length > 0 && s.planets.length > 0) : pick(g, (s) => rocky(s) >= 0 && s.planets.length > 3);
SIM(L).goTo(g, k, p.gv(), which === 'ground' || which === 'neighbour' ? rocky(g.systems[k]) : which === 'giant' ? giant(g.systems[k]) : 0);
let worst = 0, at = 0, off = 0;
let n = 0; for (; n < 1000; n += 1) { p.skip(1); const v = g.visit, c = g.camera, T = WH.visitTarget(g, v, { x: 0, y: 0, z: 0 }); const d = Math.hypot(T.x - c.x, T.y - c.y, T.z - c.z); off = Math.acos(Math.min(1, ((T.x - c.x) * c.fx + (T.y - c.y) * c.fy + (T.z - c.z) * c.fz) / d)) * 57.3; if (v.arrive > 0.4 && off > worst) [worst, at] = [off, n]; if (v.arrive >= 1) break; }
console.log(which, 'arrives at picture', n, 'off then', off.toFixed(1), 'degrees; most on the way', worst.toFixed(1), 'at', at);
