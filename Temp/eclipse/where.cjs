// WHERE AND WHEN a true eclipse is to be seen: the universe as a visitor's page makes it, no browser. Every rocky world with air and a moon, in the galaxies the page shows first, is asked where its bodies stand, moment by moment.
//   node Temp/eclipse/where.cjs [--pace plain|onetime] [--hours 3] [--galaxies 6] [--count]     (--count: only how long moons take and how long a shadow lies on a world)
const path = require('node:path'), { makeLoader, ROOT } = require('../terrain-bake2/loader.cjs'), get = makeLoader({}), B = path.join(ROOT, 'app', 'lib', 'backdrops'), at = (f) => get(path.join(B, f)), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const S = at('cyclical/sim.ts'), C = at('cyclical/cycle.ts'), D = at('cyclical/dive.ts'), G = at('cyclical/galaxies.ts'), F = at('cyclical/fated.ts'), K = at('knobs.ts'), { CYCLICAL_DEF } = at('cyclical/def.ts'), E = at('starfieldplus/eclipses.ts'), T = at('starfieldplus/terrain/index.ts'), EC = at('starfieldplus/terrain/eclipse.ts'), W = at('starfieldplus/world-pace.ts'), ST = at('starfieldplus/state.ts');
W.ONE_TIME.on = opt('pace', 'onetime') === 'onetime';
const minutes = Number(opt('minutes', 10)), hours = Number(opt('hours', 2)), most = Number(opt('galaxies', 6)), VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high', twinkle: 0, crowd: 0, minutes }, view = { w: 600, h: 323 }, ENV = { ...view, pointer: null, solids: [], random: () => 0.5, ground: 0 }, len = minutes * 60_000;
let by = 0; S.CYCLICAL_CLOCK.now = () => Date.now() + by;
const began = Date.now(), FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: -1, uz: 0, fx: 0, fy: 0, fz: 1 };
function into(ms, dot) {
  by = ms - Date.now(); const env = { ...ENV }, v = K.parseValues(CYCLICAL_DEF, VALUES), state = D.omegaEngine.init(env, v); D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle; if (dot < 0) return { matter, state }; if (state.cosmos.rails.matterIn[dot] === 1 || G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, dot) === G.HOME_SEED) return null;
  D.dive(state, dot, v, env); for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env); D.omegaEngine.step(state, v, env); return state.rung === 'galaxy' ? { galaxy: state.galaxy } : null;
}
/** Every rocky world with air and a moon. */
function worlds(g) { const out = []; g.systems.forEach((s, k) => { if (g.sb.how[k] !== 0 || k >= (g.count ?? g.systems.length)) return; s.planets.forEach((p, n) => { if (p.lost || p.gone || p.moons.length === 0) return; const w = T.terrainWorld(g.terrain, g.systems, k, n); if (w === null) return; out.push({ k, n, w, p, s }); }); }); return out; }
const shift = (g, dt) => { g.t += dt; g.simT += dt; };
const first = Math.floor((began - C.CYCLE_EPOCH) / len), n0 = C.cycleAt(began, minutes).n;
console.log(`pace ${W.ONE_TIME.on ? 'onetime' : 'plain'}; now ${new Date(began).toISOString()}, universe ${n0} (${first})`);
const ms0 = C.CYCLE_EPOCH + (n0 + 0.4) * len < began ? C.CYCLE_EPOCH + (n0 + 1.4) * len : C.CYCLE_EPOCH + (n0 + 0.4) * len, web = into(ms0, -1), places = Array.from({ length: web.matter.n }, (_, d) => (web.state.cosmos.rails.matterIn[d] === 1 ? null : S.dotAt(web.state.cosmos, d, ENV)));
const shown = places.map((_, d) => d).filter((d) => { const p = places[d]; return p !== null && p.x > 120 && p.x < 480 && p.y > 80 && p.y < 226 && places.every((q, e) => e === d || q === null || Math.hypot(p.x - q.x, p.y - q.y) > 6); });
console.log(`${shown.length} galaxies to point at, of ${places.filter((p) => p !== null).length} of ${web.matter.n}; ${JSON.stringify(places.find((p) => p !== null))}`);
let asked = 0; for (const [nth, d] of shown.entries()) { if (nth % Number(opt('of', 1)) !== Number(opt('share', 0))) continue; if (asked >= most || Date.now() - began > 200_000) break; const it = into(ms0, d); if (it === null) continue; asked += 1; const g = it.galaxy, all = worlds(g), rate = (k) => ST.orbitTime(g, k, 1) - ST.orbitTime(g, k, 0);
  const per = all.flatMap(({ k, n, p, s }) => p.moons.filter((m) => !m.lost).map((m) => { const wide = 1 / (m.a * 18 / p.radius); return { round: (2 * Math.PI) / m.n / rate(k), over: (2 * wide) / m.n / rate(k) }; })), mid = (key) => { const l = per.map((o) => o[key]).sort((a, b) => a - b); return l.length === 0 ? '-' : [0.1, 0.5, 0.9].map((q) => l[Math.floor(q * (l.length - 1))].toPrecision(3)).join(' / '); };
  console.log(`GALAXY ${Math.round((100 * places[d].x) / view.w)}% across ${Math.round((100 * places[d].y) / view.h)}% down: ${all.length} rocky worlds with moons, ${per.length} moons; a round takes ${mid('round')} s (tenth, middle, nine tenths); a shadow crosses its world in ${mid('over')} s`);
  if (process.argv.includes('--count')) continue;
  // (Each world each few seconds of the universe's rest of life; a shadow on its day side is looked at closer.)
  const left = Math.max(60, len * 0.55 / 1000), step = W.ONE_TIME.on ? 15 : 0.05, seen = [], t0 = Date.now(); let gone = 0; const live = new Map();
  for (; gone < left && Date.now() - t0 < 40_000; gone += step) { shift(g, step); for (const o of all) { const key = `${o.k}:${o.n}`, e = E.eclipseOf(g, o.k, o.n, g.drawnSize, FACE, 1); if (e === undefined) { const was = live.get(key); if (was !== undefined) { seen.push({ ...was, to: gone }); live.delete(key); } continue; }
    // (The darkest place of its day side, by rings round the shadow's middle.)
    let best = 1, where = null; for (const sun of e) for (const b of sun.before) { const sl = Math.hypot(sun.x, sun.y, sun.z), u = [(sun.x - b.x), (sun.y - b.y), (sun.z - b.z)], ul = Math.hypot(...u), q = u.map((c) => c / ul), dot = b.x * q[0] + b.y * q[1] + b.z * q[2], c = b.x * b.x + b.y * b.y + b.z * b.z - 1, h = dot * dot - c; void sl; const t = h >= 0 ? dot - Math.sqrt(h) : dot, pt = [b.x - t * q[0], b.y - t * q[1], b.z - t * q[2]], l = Math.hypot(...pt), v = EC.leftAt(e, pt[0] / l, pt[1] / l, pt[2] / l); if (EC.LEFT.day > 0.5 && v < best) { best = v; where = pt.map((x) => x / l); } }
    const was = live.get(key); if (best < 0.999) live.set(key, was === undefined ? { o, from: gone, best, at: gone, where } : best < was.best ? { ...was, best, at: gone, where } : was); } }
  for (const v of live.values()) seen.push({ ...v, to: gone });
  const clock = (s) => new Date(ms0 + s * 1000).toISOString().slice(11, 19); console.log(`  looked at ${gone.toFixed(0)} s of it: ${seen.length} eclipses, ${seen.filter((e) => e.best < 0.001).length} of them whole somewhere`);
  for (const e of seen.sort((a, b) => a.best - b.best).slice(0, 5)) console.log(`  WHERE ${clock(e.at)}Z (from ${clock(e.from)} to ${clock(e.to)}) ${F.targetWords?.({ system: e.o.k, planet: e.o.n, kind: 'x' }, g.systems) ?? ''} sun ${e.o.k} world ${e.o.n + 1} ${e.o.w.kind}: ${(100 * e.best).toFixed(2)} in 100 of its sun left at the darkest`);
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`);
