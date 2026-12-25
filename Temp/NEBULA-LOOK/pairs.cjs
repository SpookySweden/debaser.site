/*
 * NEBULA LOOK: which suns stand in a dark cloud with a bright one right beside it, and which way the bright one lies: galaxies in the middle of the map as it opens, at 0.41 of a cycle (`beside-page.cjs` flies there on the built page).
 *   node Temp/NEBULA-LOOK/pairs.cjs from=460 to=461 [most=30: galaxies a cycle]
 */
const { loader } = require('../NEBULAE/loader.cjs'), { clouds, ROOT } = require('../NEBULAE/fly.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), [w, h] = [480, 270];
const L = loader(ROOT), E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), { livedBy } = L.of('starfieldplus/sun-now.ts');
const engine = O.omegaEngine, v = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 60, cell: 4, colours: 'true' }); S.AUTO.on = false;
for (let cycle = Number(opt.from); cycle <= Number(opt.to); cycle += 1) {
  const fresh = () => { const clock = { ms: 0 }; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (cycle + 0.41) * 3_600_000 + clock.ms; const env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(48, 20, 4) }, state = engine.init(env, v); return { L, P, O, S, state, v, env, clock, sky: () => state.galaxy ?? state, gv: () => O.galaxyValues(state, v), step: (ms = 1000 / 60) => { L.tick(ms); clock.ms += ms; engine.step(state, v, env); } }; };
  const q = fresh(); for (let k = 0; k < 120; k += 1) q.step();
  const m = q.state.cosmos.cycle.matter, dots = [];
  for (let i = 0; i < m.n; i += 1) { if (q.state.cosmos.rails.matterIn[i] === 1) continue; const at = S.dotAt(q.state.cosmos, i, q.env); if (at.x < w * 0.15 || at.x > w * 0.85 || at.y < h * 0.15 || at.y > h * 0.78) continue; const seed = G.galaxySeed(q.state.cosmos.u, q.state.cosmos.n, m, i); if (seed === G.HOME_SEED || G.specOfDot(q.state.cosmos.cycle, m, i, seed).kind !== 'spiral') continue; const life = F.stageOf(F.fateOf(F.fateAt(q.state.cosmos.cycle, i, F.newFate())), 0.41); if (life.stage === 'burning' && life.age < 0.5) dots.push(i); }
  let looked = 0;
  for (const dot of dots.slice(0, Number(opt.most ?? 30))) try {
    const p = fresh(); p.step(); S.centreOnDot(p.state.cosmos, dot, S.ZOOM.most); engine.action(p.state, 'wheel-in', v, p.env); for (let k = 0; k < 900 && p.state.rung !== 'galaxy'; k += 1) p.step(); if (p.state.rung !== 'galaxy') continue;
    looked += 1; const g = p.sky(), at = clouds(p), lived = livedBy(g), all = at(lived === null ? 0.41 : lived.f);
    g.systems.forEach((s, k) => {
      const near = all.map((c) => ({ c, off: Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size })).filter((o) => o.off < 1.3).sort((a, b) => a.off - b.off), [dark] = near, bright = near.find((o) => o.c.kind === 'birth');
      if (dark?.c.kind !== 'dark' || dark.off > 0.66 || bright === undefined || bright.off > 1.12 || (lived !== null && lived.book.born[k] > lived.f * 1200)) return;
      const [x, y, z] = [bright.c.x - s.x, bright.c.y - s.y, bright.c.z - s.z];
      console.log(`PAIR cycle ${cycle} dot ${dot} sun ${k}: dark ${dark.c.seed} ${dark.off.toFixed(2)} (size ${dark.c.size.toFixed(0)}), bright ${bright.c.seed} ${bright.off.toFixed(2)} (size ${bright.c.size.toFixed(0)}), others ${near.length - 2} | yaw=${Math.atan2(x, z).toFixed(3)} pitch=${Math.max(-1.2, Math.min(1.2, Math.atan2(y, Math.hypot(x, z)))).toFixed(3)}`);
    });
  } catch (err) { console.log(`(cycle ${cycle} dot ${dot}: ${String(err.message).slice(0, 100)})`); }
  console.log(`LOOKED cycle ${cycle}: ${looked} of ${dots.length} galaxies`);
}
process.exit(0);
