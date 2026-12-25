/* TRUE SIZES 2: out from a world by the wheel, then in again the same way: the ruler and what is followed, a line a roll. node out.cjs <switches> [rolls] */
const B = require('./bench.cjs'), { arrive } = require('./world.cjs');
const [on, rolls = '60'] = process.argv.slice(2), p = B.start(B.ROOT, { on: on === '-' ? [] : on.split(',') }).open(24), it = arrive(p), g = p.sky, O = p.L.of('cyclical/dive.ts');
const ruler = () => O.omegaEngine.meters(p.st, p.v, p.env).find((m) => m.id === 'ruler-ly')?.value * 63241;
const V = p.L.of('starfieldplus/whereabouts.ts'), U = p.L.of('starfieldplus/universe.ts');
let was = ruler(), last = null; p.draw();
const roll = (way) => { p.act(way); let jump = 0; for (let k = 0; k < 40; k += 1) { p.skip(1); if (k % 4 === 0) p.draw(); const c = g.camera; if (last) jump = Math.max(jump, Math.acos(Math.min(1, c.fx * last[0] + c.fy * last[1] + c.fz * last[2])) * 57.3); last = [c.fx, c.fy, c.fz]; } const r = ruler(); const w = V.planetPlace(g, it.k, it.n, { x: 0, y: 0, z: 0 }), o = U.project(g.camera, w.x, w.y, w.z, B.W, B.H, { sx: 0, sy: 0, depth: 0 }); const line = `${way} ${g.visit ? `${g.visit.planet} zoom ${g.visit.shown.toPrecision(3)}` : 'none'} ruler ${r.toPrecision(3)} AU x${(r / was).toFixed(2)} turn ${jump.toFixed(1)} world at ${o.depth > 0 ? `${o.sx.toFixed(0)},${o.sy.toFixed(0)}` : 'behind'}`; was = r; return line; };
for (let k = 0; k < Number(rolls); k += 1) console.log(roll('wheel-out'));
for (let k = 0; k < 6; k += 1) console.log(roll('wheel-in'));
process.exit(0);
