// Flying to the hole itself: is any of it changed? The law asked along the flight, at arrival and at the nearest; the pictures there, off and on.
const P = require('./pictures.cjs'); const { L } = P; const F = L.of('starfieldplus/faraway.ts').farNow; const S = L.of('starfieldplus/sim.ts');
const kind = process.argv[2] ?? 'home'; const p = P.into({ kind }); const g = p.sky;
P.LAW.on = true; P.stand(p, P.near(g, 0.45), { zoom: 1 }); p.draw(); console.log(kind, 'at a star: along', F.along.toFixed(3));
S.goToHeart(g, 0, p.gv()); const way = [];
for (let n = 0; n < 520; n += 1) { p.skip(1); if (n % 26 === 0) { p.draw(); way.push(F.along.toFixed(3)); } } console.log('on the way:', way.join(' '));
L.of('starfieldplus/grand.ts').CARE.on = false; // (How much of the hole's detail a slow machine has time for: not asked here.)
const same = (what) => { const seen = []; for (const on of [false, true, false]) { P.LAW.on = on; g.visit.yaw = 1; g.visit.swing = 0; p.draw(); p.draw(); p.draw(); seen.push(Uint32Array.from(p.px)); } let [n, control] = [0, 0]; for (let i = 0; i < seen[0].length; i += 1) { if (seen[0][i] !== seen[1][i]) n += 1; if (seen[0][i] !== seen[2][i]) control += 1; } const h = g.holes.find((q) => q.giant), c = S.galaxyCameraOf(g); const d = Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z); const near = Math.min(...g.systems.map((s) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z))); console.log(what, 'along', F.along.toFixed(4), 'cells changed: off to on', n, 'off to off', control, '| from the hole', d.toFixed(0), 'nearest star', near.toFixed(0)); };
same('arrived'); for (let r = 0; r < 24; r += 1) { p.act('wheel-in'); p.skip(8); if (r % 6 === 5) same('rolled in ' + (r + 1)); }
