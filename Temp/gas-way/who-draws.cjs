// What draws the thin circle, the stairs and the second ball on a giant today: the real engine rolled down to one, with each drawer called written down (its radius on the screen).
//   node Temp/gas-way/who-draws.cjs [k p]
setTimeout(() => process.exit(3), 90_000).unref();
const world = require('../gasgiants/world.cjs');
const { kit, ST, engine } = world;
const seen = [];
const wrap = (file, name, of) => { const m = kit.of('starfieldplus', file); const was = m[name]; m[name] = (...a) => { seen.push(`${name}(${of(a)})`); return was(...a); }; };
const n = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);
wrap('closeup.ts', 'bandedDisc', (a) => `r ${n(a[5])}`);
wrap('closeup.ts', 'cloudDisc', (a) => `r ${n(a[5])}`);
wrap('giants.ts', 'cloudTops', (a) => `r ${n(a[5])} part ${n(a[6])}`);
wrap('zoomfx.ts', 'rippleDraw', (a) => `reach ${n(a[5])} part ${n(a[6])} old ${a[7] !== null}`);
wrap('air.ts', 'airSky', (a) => `r ${n(a[5])} d ${n(a[6])} bands ${a[7]}`);
const w = world.open(600, 323);
const list = world.giants(w).filter((g) => g.kind === 'gas');
console.log(list.length, JSON.stringify(list.slice(0, 14).map((g) => [g.k, g.p, +g.radius.toFixed(2), g.ring])));
const want = process.argv.length > 3 ? { k: +process.argv[2], p: +process.argv[3] } : list[0];
const state = world.follow(w, want.k, want.p);
const px = new Uint32Array(600 * 323);
for (let r = 0; r < 60; r += 1) {
  const was = state.visit.zoom;
  engine.action(state, 'zoom-in', w.values, w.env);
  if (state.visit.zoom > was * 0.999) break;
  for (let f = 0; f < 30; f += 1) {
    world.run(w, state, 1); if (f % 10 !== 4) continue;
    seen.length = 0; px.fill(0); engine.render(state, w.values, px, kit.palette, w.env);
    console.log(`zoom ${state.visit.shown.toFixed(3)} away ${(state.visit.deck ?? 0).toFixed(3)} f${f}:`, [...new Set(seen)].join(' | '));
  }
}
