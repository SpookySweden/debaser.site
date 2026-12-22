// How big a galaxy's hole is drawn from the stars nearest it: the star's whole system, the star, its world.   node Temp/NIGHT-SKY/hole-size.cjs [out.png]    HOUR, KIND, NTH
const P = require('./pictures.cjs');
const SIM = P.L.of('starfieldplus/sim.ts'), GR = P.L.of('starfieldplus/grand.ts'), A = P.L.of('starfieldplus/faraway.ts'), B = P.L.of('starfieldplus/draw-behind.ts');
P.LAW.on = true;
const p = P.into({ kind: process.env.KIND ?? 'spiral', hour: Number(process.env.HOUR ?? 24), nth: Number(process.env.NTH ?? 0) });
const g = p.sky, hole = () => g.holes.find((q) => q.giant);
const far = (s) => Math.hypot(s.x - hole().x, s.y - hole().y, s.z - hole().z);
const [k] = g.systems.map((s, n) => [n, far(s)]).filter(([n]) => g.sb.how[n] === 0 && P.worldOf(g.systems[n]) >= 0).sort((a, b) => a[1] - b[1])[0];
console.log(`minute ${process.env.HOUR ?? 24}, age ${g.age}, hole r ${hole().r.toFixed(2)} born ${hole().born ?? '-'}, star ${k} at ${far(g.systems[k]).toFixed(0)} units`);
const pictures = [];
for (const [name, how] of [['system', { zoom: 1 }], ['star', { zoom: 0.05 }], ['world', { planet: P.worldOf(g.systems[k]), zoom: 1 }], ['world near', { planet: P.worldOf(g.systems[k]), zoom: 0.4 }]]) {
  P.stand(p, k, { ...how, turn: 0.12, rise: 0.05 });
  pictures.push(P.shot(p, true, 10));
  const c = SIM.galaxyCameraOf(g), h = hole(), d = far(c);
  let black = [P.W, 0];
  for (let y = 0; y < P.H; y += 1) { let run = 0; for (let x = 0; x < P.W; x += 1) { run = p.px[y * P.W + x] === 0xff000000 ? run + 1 : 0; if (run > black[1]) black = [x, run]; } }
  console.log(`${name.padEnd(11)} along ${A.farNow.along.toFixed(2)}, camera ${d.toFixed(0)} from it, focal ${c.focal.toFixed(0)}, away ${B.holeAway(h, c).toFixed(1)}, dark by the sum ${((2 * GR.grandRadius(h.r) * c.focal) / d / B.holeAway(h, c)).toFixed(1)} cells, longest black run ${black[1]}, grand edge ${GR.grand.edge.toFixed(4)}, zoom ${g.visit.zoom}`);
}
if (process.argv[2]) P.png(process.argv[2], pictures, 2, 1);
