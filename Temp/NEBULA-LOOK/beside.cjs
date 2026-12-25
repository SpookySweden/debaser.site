/*
 * NEBULA LOOK: where on the BUILT page does one stand in a dark cloud with a bright one beside it? The way of `same-spot.cjs` in pure Node (the same cycle, the same place of the map, the same turns of the wheel), over many cycles and places.
 *   node Temp/NEBULA-LOOK/beside.cjs from=460 to=463 [step=230: how far apart the places of the map are, in the page's own pixels]
 */
const { loader } = require('../NEBULAE/loader.cjs'), { clouds, ROOT } = require('../NEBULAE/fly.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), apart = Number(opt.step ?? 230), [w, h] = [480, 270];
const L = loader(ROOT), E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts'), WH = L.of('starfieldplus/whereabouts.ts'), { livedBy } = L.of('starfieldplus/sun-now.ts');
const engine = O.omegaEngine, v = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 60, cell: 4, colours: 'true' }); S.AUTO.on = false; void dyes;
for (let cycle = Number(opt.from); cycle <= Number(opt.to); cycle += 1) {
  const met = new Set();
  for (let y = 180; y <= 900; y += apart) for (let x = 250; x <= 1650; x += apart) {
    try {
      const clock = { ms: 0 }; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (cycle + 0.4) * 3_600_000 + clock.ms;
      const env = { w, h, pointer: { x: Math.round(x / 4), y: Math.round(y / 4), down: false }, solids: [], random: Math.random, ground: E.pixel(48, 20, 4) }, state = engine.init(env, v);
      const p = { L, P, O, S, state, v, env, clock, sky: () => state.galaxy ?? state, gv: () => O.galaxyValues(state, v), step: (ms = 1000 / 60) => { L.tick(ms); clock.ms += ms; engine.step(state, v, env); } };
      const roll = (n, steps) => { for (let k = 0; k < n; k += 1) { engine.action(state, 'wheel-in', v, env); for (let q = 0; q < steps; q += 1) p.step(); } };
      for (let k = 0; k < 240; k += 1) p.step();
      for (let n = 0; n < 120 && state.rung !== 'galaxy'; n += 1) { roll(1, 8); if (state.dot >= 0 && met.has(state.dot)) break; }
      if (state.rung !== 'galaxy' || met.has(state.dot)) continue;
      met.add(state.dot);
      let at = null;
      for (const [stop, n] of [[2, 25], [3, 6], [4, 6]]) {
        roll(n, 9); for (let k = 0; k < 540; k += 1) p.step();
        const g = p.sky(); if (state.rung !== 'galaxy') break;
        at ??= clouds(p); const lived = livedBy(g), all = at(lived === null ? 0.4 : lived.f), e = WH.galaxyCameraOf(g);
        const near = all.map((c) => ({ kind: c.kind, seed: c.seed, size: c.size, off: Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) / c.size })).filter((c) => c.off < 1.3).sort((a, b) => a.off - b.off);
        const dark = near[0]?.kind === 'dark' ? near[0] : null, bright = near.find((c) => c.kind === 'birth');
        const say = `cycle ${cycle} from ${x},${y} stop ${stop}: system ${g.visit?.system} zoom ${g.visit?.shown?.toFixed(1)}, ${near.map((c) => `${c.kind} ${c.seed} ${c.off.toFixed(2)}`).join(', ')}`;
        if (dark !== null && dark.off < 0.95 && bright !== undefined && bright.off < 1.05) console.log(`BESIDE ${say}`); else if (near.length > 1 && near.some((c) => c.kind === 'dark') && bright !== undefined) console.log(`NEARLY ${say}`);
      }
    } catch (err) { console.log(`(cycle ${cycle} from ${x},${y}: ${String(err.message).slice(0, 90)})`); }
  }
  console.log(`LOOKED cycle ${cycle}: ${met.size} galaxies`);
}
process.exit(0);
