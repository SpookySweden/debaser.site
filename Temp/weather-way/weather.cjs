// The weather of the bench's world, out of the site's own climate, stepped as the page steps it: the world is a planet of the universe, so its conditions are its own.
const path = require('node:path'), { makeLoader, ROOT } = require('../terrain-bake2/loader.cjs'), load = makeLoader(), SF = path.join(ROOT, 'app/lib/backdrops/starfieldplus');
const C = load(path.join(SF, 'climate.ts')), L = load(path.join(SF, 'layers.ts')), U = load(path.join(SF, 'universe.ts')), T = load(path.join(SF, 'terrain/index.ts'));
const systems = U.makeUniverse(), bodies = L.bodiesOf(systems);
/** `temperate:3`: the world of that kind, counted as the ladder counts them. */
function planetOf(name) { const [kind, nth] = name.split(':'); let left = +nth; for (let k = 0; k < bodies.length; k += 1) for (const b of bodies[k].bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; const w = T.makeWorld(b, bodies[k].suns[0]); if (w.kind !== kind || left-- > 0) continue; return { k, p: b.planet, body: b, world: w }; } throw new Error(`no world ${name}`); }
/** Its grids at a list of clocks, each warmed up as a visit warms it. */
function gridAt(P, clock) { const c = C.conditionsOf(systems, P.k, P.p), off = C.offsetOf(P.p), to = C.tickAt(clock, off), g = C.startClimate(c, to, off); while (g.tick < to) C.stepClimate(g, c, off); return { rows: C.LAT, cols: C.LON, sunAt: g.sunAt, cloud: g.cloud.slice(), storm: g.storm.slice(), heat: g.heat.slice(), wet: g.wet.slice() }; }
module.exports = { planetOf, gridAt, systems, bodies, T, C, load, SF };
