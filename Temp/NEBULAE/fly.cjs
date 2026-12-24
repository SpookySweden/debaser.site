/*
 * NEBULAE as the page has them: a spiral of OMEGA's, with the helper in a thread of its own (`thread.cjs`), at a real pace.
 *   node Temp/NEBULAE/fly.cjs <out folder> [size=600x322] [place=beside|within|galaxy] [nth=0] [minute=24] [which=0] [cycle=10] [on=1] [shots=0.3,1,3,6]
 * Says how long till each cloud was there, and keeps pictures at so many seconds after arriving.
 */
const path = require('node:path');
const { loader } = require('./loader.cjs');
const { png, dyes } = require('./png.cjs');
const thread = require('./thread.cjs');
const ROOT = path.join(__dirname, '..', '..');
/** A galaxy, reached as a visitor reaches it. `clock`: ms the universe's own clock is on (read each step). */
function home(L, { w, h, minute = 24, cycle = 60, which = 0, changes = {} }) {
  const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts');
  const def = L.of('cyclical/def.ts').CYCLICAL_DEF, engine = O.omegaEngine;
  const clock = { ms: 0 };
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((minute / 60) * cycle * 60_000) + clock.ms;
  S.AUTO.on = false;
  const v = K.parseValues(def, { detail: 'high', minutes: cycle, ...changes });
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(3, 7, 5) };
  const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
  const px = new Uint32Array(w * h);
  const state = engine.init(env, v);
  const p = { L, P, O, S, state, v, env, px, clock, act: (a) => engine.action(state, a, v, env), sky: () => state.galaxy ?? state, gv: () => O.galaxyValues(state, v),
    step: (ms = 16) => { L.tick(ms); clock.ms += ms; engine.step(state, v, env); }, draw: () => engine.render(state, v, px, palette, env), keep: () => Uint32Array.from(px, (c) => ((c & 0xffffff) === 0 ? env.ground : c)) };
  p.draw();
  p.step();
  const G = L.of('cyclical/galaxies.ts'), m = state.cosmos.cycle.matter;
  // An ordinary spiral (the `which`th that is in the middle of its life now), as any visitor may come to.
  const F = L.of('cyclical/fate.ts');
  let dot = -1, left = which;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (state.cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, m, i);
    if (seed === G.HOME_SEED || G.specOfDot(state.cosmos.cycle, m, i, seed).kind !== 'spiral') continue;
    const life = F.stageOf(F.fateOf(F.fateAt(state.cosmos.cycle, i, F.newFate())), minute / 60);
    if (life.stage !== 'burning' || life.age > 0.45) continue;
    if (left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error('no such spiral at this minute');
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) p.step();
  if (state.rung !== 'galaxy') throw new Error('never reached the galaxy: ' + state.rung);
  for (let k = 0; k < 60; k += 1) p.step();
  return p;
}
/** The clouds of a sky now, as the page's own are asked for. */
function clouds(p) {
  const { L } = p, g = p.sky(), SL = L.of('cyclical/sun-lives.ts'), GT = L.of('cyclical/gas-there.ts'), N = L.of('cyclical/nebula-deal.ts');
  const { ignite, tau } = L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field = L.of('cyclical/field.ts').fieldFor(g.portrait.field.kind, g.portrait.field.seed, g.portrait.field.radius, 'young');
  // (SUNS LIVE AND DIE: once its suns' book is written its clouds are its crowds', `cyclical/nebula-hookup.ts`.)
  const { livedBy } = L.of('starfieldplus/sun-now.ts');
  for (let k = 0; k < 400 && livedBy(g) === null && L.of('starfieldplus/sun-now.ts').SUNS_LIVE.on; k += 1) p.step();
  const lived = livedBy(g);
  if (lived !== null) {
    const lives = L.of('cyclical/book.ts').livesOf(lived.book), gas = L.of('cyclical/purse.ts').gasByBook(lived.book, g.systems, L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field), all = N.allOf(g.systems, gas, g.portrait.field.seed, lives);
    return (f) => N.standingAt(all, g.systems, gas, f);
  }
  const lives = SL.standInLives(g.systems, field, ignite, tau);
  return (f) => N.nebulaeAt(g.systems, GT.standInGas(field, lives, g.systems.length), g.portrait.field.seed, lives, f);
}
/** Turns the visit to look at a place. */
function lookAt(p, to, turn = 0, rise = 0) { const g = p.sky(); const s = g.systems[g.visit.system]; const [x, y, z] = [to.x - s.x, to.y - s.y, to.z - s.z]; Object.assign(g.visit, { yaw: Math.atan2(x, z) + turn, pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(y, Math.hypot(x, z)) + rise)) }); delete g.visit.aside; }
module.exports = { home, clouds, lookAt, thread, ROOT };
if (require.main === module) (async () => {
  const out = process.argv[2], opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('=')));
  const [w, h] = (opt.size ?? '600x322').split('x').map(Number), minute = Number(opt.minute ?? 24);
  const L = loader(ROOT), H = L.of('starfieldplus/nebula/helper.ts'), Y = L.of('starfieldplus/nebula/live.ts');
  H.nebulaThread.start = () => thread.start(ROOT, opt.mem === '1');
  Y.NEBULAE.on = opt.on !== '0';
  const p = home(L, { w, h, minute, cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0) }), g = p.sky();
  const all = clouds(p)(minute / 60), of = all.filter((n) => n.kind === (opt.kind ?? 'birth')), it = of[Number(opt.nth ?? 0)];
  if (opt.list === '1') { all.forEach((n) => console.log(n.kind, n.seed, 'age', n.age.toFixed(2), 'size', n.size.toFixed(0), 'suns', n.suns.length)); process.exit(0); }
  const near = g.systems.map((s, k) => [Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z) / it.size, k]).sort((a, b) => a[0] - b[0]);
  const at = opt.at !== undefined ? Number(opt.at) : opt.place === 'within' ? it.sun : near.find(([d, k]) => d > Number(opt.off ?? 1.6) && k !== it.sun)[1];
  console.log(`${it.kind} ${it.seed}, age ${it.age.toFixed(2)}, size ${it.size.toFixed(0)}, from sun ${at}, ${(Math.hypot(g.systems[at].x - it.x, g.systems[at].y - it.y, g.systems[at].z - it.z) / it.size).toFixed(2)} sizes off`);
  p.P.goTo(g, at, p.gv());
  // (The way there, drawn as it is flown: what is asked for on it is asked for.)
  const t0 = thread.now(), said = [];
  let last = t0, frames = 0;
  const shots = (opt.shots ?? '0.3,1,3,6').split(',').map(Number), px = [];
  let arrived = -1, sharp = -1, coarse = -1;
  globalThis.__debaserDriveSeen = {};
  for (;;) {
    const now = thread.now();
    const dt = Math.min(50, now - last);
    last = now;
    p.step(Math.max(1, dt));
    if (g.visit?.arrive >= 1 && arrived < 0) { arrived = now; if (opt.place === 'galaxy') { const Z = L.of('starfieldplus/framing.ts'); g.visit.zoom = g.visit.shown = Z.zoomMost(g, g.visit, p.gv()) ** Number(opt.share ?? 0.85); Object.assign(g.visit, { pitch: -0.9, yaw: 0.6 }); } else { g.visit.zoom = g.visit.shown = Number(opt.zoom ?? 0.05); lookAt(p, it, Number(opt.turn ?? 0), Number(opt.rise ?? 0)); } }
    p.draw();
    frames += 1;
    const m = globalThis.__debaserDriveSeen.nebulae?.most;
    if (arrived >= 0 && m && m.dots > 0 && m.name === `${it.kind} ${it.seed}`) { if (coarse < 0 && m.dots > 0) { coarse = now; console.log(`the cloud flown to: ${m.dots} dots across, made ${m.side} a side, ${((now - arrived) / 1000).toFixed(2)} s after arriving`); } if (sharp < 0 && m.side === 96 && m.dots >= Math.min(m.off < 1.42 ? 120 : 300, 0.8 * (m.off < 1.32 ? 0.6 * 0.55 * w : 2 * m.cells))) { sharp = now; console.log(`  its finest: ${m.dots} dots, ${((now - arrived) / 1000).toFixed(2)} s after arriving`); } }
    if (Y.NEBULAE_SEEN.waited === 0 && Y.NEBULAE_SEEN.clouds > 0 && said.length === 0) { said.push(now - t0); console.log(`every cloud on the screen has a picture ${((now - t0) / 1000).toFixed(2)} s after setting off (${arrived < 0 ? 'on the way' : 'after arriving'})`); }
    if (arrived >= 0 && px.length < shots.length && (now - arrived) / 1000 >= shots[px.length]) { px.push(p.keep()); console.log(`${shots[px.length - 1]} s: ${JSON.stringify(globalThis.__debaserDriveSeen.nebulae)}`); if (px.length === shots.length) break; }
    await new Promise((r) => setTimeout(r, Math.max(0, 16 - (thread.now() - now))));
  }
  console.log(`${frames} pictures in ${((last - t0) / 1000).toFixed(1)} s`);
  png(path.join(out, `${opt.name ?? 'fly'}.png`), px, Number(opt.cols ?? 2), w, h, Number(opt.big ?? 2), p.env.ground);
  process.exit(0);
})();
