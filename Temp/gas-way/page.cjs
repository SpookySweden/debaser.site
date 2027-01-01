// THE PAGE ITSELF, in Node: OMEGA's engine with GAS_WAY on (or off), a giant followed and rolled into. Used by the stills, the check and the times.
const K = require('./kit.cjs'), world = require('../gasgiants/world.cjs');
const { kit, ST, engine } = world;
const LIVE = kit.of('starfieldplus', 'gas', 'live.ts'), HELP = kit.of('starfieldplus', 'gas', 'helper.ts'), WAY = kit.of('starfieldplus', 'gas', 'way.ts'), SEE = kit.of('seeing', 'looking.ts');
// (Two helper threads for the near clouds, as a browser has: stand.cjs. --alone: none, the page makes them itself.)
const stand = process.argv.includes('--alone') ? () => {} : require('./stand.cjs')(kit);
const RO = kit.of('cyclical', 'readout.ts');
/** The world's air put where the helper would put it (kept between runs in the temp folder). */
function ready(state, k, p) { const one = LIVE.gasKnown(state.systems, k, p); HELP.keep(one.key, K.S.makeSkin(K.air(one.seed, one.turn), K.curlsOf())); return one; }
function open(w, h, changes = {}) { return world.open(w, h, { colours: 'true', ...changes }); }
function draw(w, state, px = new Uint32Array(w.w * w.h)) { stand(state); SEE.seeThrough(w.values); try { px.fill(0); engine.render(state, w.values, px, kit.palette, w.env); } finally { SEE.seeThrough(null); } return px; }
const act = (w, state, what) => engine.action(state, what, w.values, w.env);
const line = (state) => { const s = LIVE.gasSaid(state); if (s === null) return null; const m = { 'gas-deck': s.deck, 'gas-km': s.km, 'gas-bar': s.bar, 'gas-warm': s.celsius }; return RO.gasLine((id) => m[id] ?? null); };
module.exports = { K, kit, world, ST, engine, LIVE, HELP, WAY, open, ready, draw, act, line };
if (require.main === module) (async () => {
  setTimeout(() => process.exit(3), 100_000).unref();
  const [out, k, p, every = '4'] = process.argv.slice(2);
  WAY.GAS_WAY.on = !process.argv.includes('--off');
  const w = open(600, 323), state = world.follow(w, +k, +p);
  if (WAY.GAS_WAY.on) { const one = ready(state, +k, +p); console.log(one.look.kind, one.look.warm.toFixed(0), 'K, turn', one.turn.toFixed(2)); }
  for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); draw(w, state); }
  const files = [], shot = async () => { for (let n = 0; n < 40; n += 1) { world.run(w, state, 1); draw(w, state); } const f = `${out}.${files.length}.png`; await K.png(draw(w, state), 600, 323, f); files.push(f); console.log(files.length - 1, `zoom ${state.visit.shown.toFixed(4)} height ${(state.visit.under ?? NaN).toFixed(5)}`, line(state) ?? ''); };
  await shot();
  for (let r = 1; r < 60; r += 1) { const was = state.visit.zoom; act(w, state, 'zoom-in'); for (let n = 0; n < 12; n += 1) { world.run(w, state, 1); draw(w, state); } const end = state.visit.zoom > was * 0.999; if (end || r % +every === 0) await shot(); if (end) break; }
  await K.sharp({ create: { width: 1208, height: 331 * Math.ceil(files.length / 2), channels: 3, background: '#111' } }).composite(files.map((f, i) => ({ input: f, left: (i % 2) * 608, top: (i >> 1) * 331 }))).png().toFile(out);
})();
