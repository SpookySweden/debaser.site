// THE SKY OF A UNIVERSE BEFOREHAND (docs/lanes/land-for-all/BRIEF.md, step 1): its galaxies, their suns' lives and their worlds, by the site's own files. Nothing here is a law of its own: every number is asked of the file the page asks.
// A universe follows from its number `n` alone (`cycleAt`); how many minutes it lives only says how fast it is run through, and how far its worlds have turned meanwhile (`sunAt`).
const path = require('node:path'), { makeLoader, ROOT } = require('../terrain-bake2/loader.cjs'), LIB = path.join(ROOT, 'app/lib/backdrops'), get = makeLoader(), of = (n) => get(path.join(LIB, `${n}.ts`));
const Y = of('cyclical/cycle'), R = of('cyclical/rails'), G = of('cyclical/galaxies'), P = of('cyclical/places'), F = of('cyclical/fate'), B = of('cyclical/book'), H = of('cyclical/book-held'), S = of('starfieldplus/sun-now'), D = of('starfieldplus/skydial'), L = of('starfieldplus/layers'), N = of('starfieldplus/terrain/planet'), E = of('starfieldplus/step-ground'), DEF = of('cyclical/def').CYCLICAL_DEF.defaults;
const DETAILS = ['low', 'medium', 'high'], LIVING = new Set(['temperate', 'ocean', 'desert']), STILL = Y.STILL_FROM, spread = DEF.pbh === 'narrow' ? 0 : DEF.pbh === 'wide' ? 1 : 0.5;
const cycles = new Map();
/** Universe `n` as the page makes it, at a DETAIL. */
const cycle = (n, detail = 'high') => { const k = `${n}/${detail}`; if (!cycles.has(k)) cycles.set(k, R.makeCycle(0, n, { detail, spread })); return cycles.get(k); };
/** The first dot of a patch at a DETAIL that a page would find there, or -1. */
const dots = new Map(), dotsOf = (n, detail) => { const k = `${n}/${detail}`; if (!dots.has(k)) { const m = cycle(n, detail).matter, a = new Int32Array(P.PATCHES_HIGH[0] * P.PATCHES_HIGH[1]).fill(-1); for (let i = m.n - 1; i >= 0; i -= 1) a[P.patchIndexOf(m.qx[i], m.qy[i])] = i; dots.set(k, a); } return dots.get(k); };
const near = (d) => Math.abs(d - Math.round(d));
/** The galaxies nearest to where the page opens (the middle of the web, all of it in sight: `sim.ts` openCam), each with a dot at every DETAIL, that shine and aren't taken before `until` of the universe. The nearest first. */
function galaxiesOf(n, many = 20, until = 0.6) {
  const c = cycle(n), rails = R.patchRailsOf(c), [cols] = P.PATCHES_HIGH, at = [0.35, 0.5, 0.65].map((f) => R.patchesAt(c, rails, f)), list = [];
  for (let i = 0; i < rails.n; i += 1) { if (!(rails.ignite[i] <= 0.4) || !(rails.swallow[i] >= until)) continue; if (DETAILS.some((d) => dotsOf(n, d)[i] < 0)) continue; const far = at.reduce((s, p) => s + Math.hypot(near((p.x[i] - R.W / 2) / R.W) * R.W, near((p.y[i] - R.H / 2) / R.H) * R.H), 0) / at.length; list.push({ i, far }); }
  list.sort((a, b) => a.far - b.far || a.i - b.i); return list.slice(0, many).map(({ i, far }) => Object.assign(galaxyAt(n, [i % cols, Math.floor(i / cols)]), { patch: [i % cols, Math.floor(i / cols)], far }));
}
/** The galaxy of a patch: its seed, its fate and (asked for) its systems. `detail`: by which dot it is found. */
function galaxyAt(n, [c, r], detail = 'high') {
  const cyc = cycle(n, detail), i = dotsOf(n, detail)[r * P.PATCHES_HIGH[0] + c]; if (i < 0) return null; const seed = G.galaxySeed(0, n, cyc.matter, i), spec = G.specOfDot(cyc, cyc.matter, i, seed), fate = F.fateOf(F.fateAt(cyc, i, F.newFate()));
  let made = null; return { seed, spec, fate, get its() { if (made) return made; G.rememberGalaxy(seed, spec); const g = G.enterGalaxy(seed); made = g; G.leaveGalaxy(seed); return made; } };
}
/** How many of its systems the page shows, as it comes. */
const shownOf = (g) => D.sunsShown(g.spec.kind, D.coreOf(g.its.systems), g.its.systems.length, Number(DEF.systems), Number(DEF.sky ?? 50));
/** The book its suns live by (`book-held.ts`). */
const books = new Map(), bookOf = (g) => { const k = `${g.seed}/${g.fate.ignite}`; if (!books.has(k)) { const w = B.writing(H.bookInput(g.its.systems, g.its.portrait.field, g.seed, g.fate)); for (;;) { const s = w.next(); if (s.done) { books.set(k, s.value); break; } } } return books.get(k); };
/** From when till when (shares of the universe) sun `k` shines, its galaxy in the sky; null: never. As the page tells it: `shining`, all its light there. */
const STEP = 1 / 400; function shines(g, k) { const book = bookOf(g); let from = null, to = null; const end = Math.min(STILL, g.fate.swallow); for (let f = Math.max(0, g.fate.ignite); f < end; f += STEP) { const s = S.sunNow(book, k, f); if (s.state === 'shining' && s.light >= 0.99) { from ??= f; to = f + STEP; } else if (from !== null) break; } return from === null ? null : [from, Math.min(end, to)]; }
/** The living worlds of a galaxy with one sun, that is seen, and shines at all (`days` false: never asked, which costs its whole book). */
function worldsOf(g, days = true) {
  const all = L.bodiesOf(g.its.systems), shown = Math.min(shownOf(g), g.its.systems.length), list = [], most = Number(DEF.planets ?? 7);
  for (let k = 0; k < shown; k += 1) { if (all[k].suns.length !== 1) continue; let day = undefined; for (const b of all[k].bodies) { if (b.moon !== -1 || b.planet < 0 || b.planet >= most || b.kind === 'gas' || b.kind === 'anomaly' || !b.drawn || b.locked) continue; const w = N.worldBasics(b, all[k].suns[0]); if (!LIVING.has(w.kind) || !(w.water > 0)) continue; if (day === undefined) day = days ? shines(g, k) : [0, 1]; if (day === null) break; list.push({ system: k, planet: b.planet, body: b, sun: all[k].suns[0], kind: w.kind, thick: w.thick, water: w.water, seed: w.seed, day }); } }
  return list;
}
/** What the World of a body is made from: exactly what the page hands `makeWorld` (globe.ts `newWorld`: the body, its first sun, and nothing more). */
const PARTS = ['id', 'kind', 'radius', 'air', 'spin', 'axis', 'starDistance', 'locked'], madeOf = (w) => ({ body: Object.fromEntries(PARTS.filter((k) => w.body[k] !== undefined).map((k) => [k, w.body[k]])), sun: { heat: w.sun.heat }, seed: of('starfieldplus/universe').UNIVERSE_SEED, age: 0.5 });
/** The way to its sun in the world's own frame, `t` seconds into its universe (world-clock.ts: a second is a second, however long the universe lives). */
const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
const sunAt = (g, w, t) => E.sunOver({ features: { omega: true }, systems: g.its.systems, clock: t, heldClock: 0, t }, { system: w.system, planet: w.planet, face: FACE });
module.exports = { of, get, Y, R, G, P, S, DEF, DETAILS, cycle, dotsOf, galaxiesOf, galaxyAt, shownOf, bookOf, shines, worldsOf, madeOf, sunAt, STILL, LIB };
if (require.main === module) { const n = +(process.argv[2] ?? 500), t0 = Date.now(), at = () => Date.now() - t0; console.log('spread', spread, 'systems', DEF.systems, 'planets', DEF.planets, DEF.sky); const list = galaxiesOf(n); console.log(list.length, 'galaxies', at()); for (const g of list) { const w = worldsOf(g); console.log(g.patch.join(), g.spec.kind, g.seed, g.far.toFixed(3), g.fate.ignite.toFixed(2), g.fate.swallow.toFixed(2), 'shown', shownOf(g), 'worlds', w.length, w.map((x) => `${x.kind[0]}${(x.day[1] - x.day[0]).toFixed(2)}`).join(' ').slice(0, 200), at()); } console.log(DETAILS.map((d) => dotsOf(n, d).filter((v) => v >= 0).length)); }
