/*
 * THE DEVICE's bench: OMEGA's own engine in plain node (Temp/OPENING-INSIDE/bench.cjs), a system protected, its universe ended round it, and on. Each picture is named by its moment.
 *   node Temp/THE-DEVICE/bench.cjs --out <folder> [--size 600x323] [--n 60]
 */
'use strict';
const path = require('node:path');
const { bench, png } = require('../OPENING-INSIDE/bench.cjs');

function story({ plant = null, w = 320, h = 180, N = 60, ...rest } = {}) {
  const b = bench({ plant, w, h, N, ...rest });
  const [L, X, V] = ['device.ts', 'device-switch.ts', 'device-live.ts'].map((name) => b.lib(`cyclical/${name}`));
  // (Each engine has its own copy of every file: asked for now, before another one is loaded.)
  const M = b.lib('starfieldplus/sun-now.ts'), G = b.lib('cyclical/galaxies.ts'), Body = b.lib('starfieldplus/body.ts');
  const { E, values, env, clock, moment } = b;
  let record = null;
  const ask = (state, word) => { E.action(state, word, values, env); const said = E.scene(state); if (said !== undefined && said.device !== null) record = said.device; return said; };
  /** As the page does each second. */
  const tell = (state, held) => { record = held; E.action(state, X.DEVICE_SAYS.held + JSON.stringify(held), values, env); };
  const begin = (f = 0.4, n = N) => { clock.now = moment(n, f); const state = E.init(env, values); b.step(state, 2); return state; };
  /** At a sun worth it, and it sealed. */
  const sealed = (f = 0.4, n = N) => {
    const state = begin(f, n);
    const found = ask(state, X.DEVICE_SAYS.find);
    b.step(state, 30);
    const said = ask(state, X.DEVICE_SAYS.seal);
    return { state, found, said };
  };
  /** (One sheet for every picture, as on a page: one way of seeing passes into the next from what is on it.) */
  const sheet = new Uint32Array(w * h);
  const draw = (state) => { E.render(state, values, sheet, b.palette, env); return sheet.slice(); };
  return { ...b, draw, L, X, V, M, G, Body, ask, tell, begin, sealed, get record() { return record; } };
}
module.exports = { story, png };

if (require.main === module) {
  const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
  const [w, h] = opt('size', '600x323').split('x').map(Number);
  const N = Number(opt('n', '60')), out = opt('out', path.join(__dirname, 'out'));
  const s = story({ w, h, N });
  const save = (name, state) => { let px = null; for (let k = 0; k < 50; k += 1) { s.step(state, 1, 1000 / 60); px = s.draw(state); } png(path.join(out, `${name}.png`), px, w, h, 2, s.ground); const g = state.galaxy; console.log(name, state.rung, `cycle ${state.cosmos.n} at ${state.cosmos.rails.f.toFixed(4)}`, g === null ? 'on the map' : `system ${g.visit?.system} ${g.systems[g.visit?.system ?? 0]?.name}`, `width ${((s.E.meters(state, s.values, s.env).find((each) => each.id === 'ruler-ly')?.value ?? 0) * 63241).toPrecision(3)} AU`, 'lit cells', px.reduce((n, c) => n + (c !== 0 && c !== s.ground ? 1 : 0), 0)); };
  const { state, found, said } = s.sealed(Number(opt('at', '0.4')));
  console.log('found', found?.why, '| sealed', said?.why, said?.device && { name: said.device.name, rate: said.device.rate, own: said.device.own, sun: said.device.sun, worlds: said.device.pattern.worlds.length });
  const held = said.device;
  save('1-sealed', state);
  const at = state.phase?.life?.fate?.[2] ?? 0.85;
  s.go(state, N, Math.min(at, 0.85) - 0.002, 400);
  save('2-just-before-its-galaxy-goes', state);
  s.go(state, N, Math.min(at, 0.85) + 0.004, 100);
  save('3-just-after', state);
  for (const f of [0.86, 0.95, 0.998]) { s.go(state, N, f, 400); save(`4-end-${f}`, state); }
  s.D.pourOf((state.cosmos.next ?? state.cosmos).cycle, Infinity);
  for (const f of [0.001, 0.003, 0.01, 0.03]) { s.go(state, N + 1, f, 100); save(`5-next-${f}`, state); }
  s.makeSoup(state);
  for (const f of [0.055, 0.07, 0.15, 0.3, 0.45]) { s.go(state, N + 1, f, 400); save(`6-next-${f}`, state); }
  const own = s.L.ownAt(held, s.clock.now);
  console.log('own moment', own, 'energy', s.L.energyAt(held, own), 'ends outlasted', s.L.endsOutlasted(held, s.clock.now));
  s.ask(state, s.X.DEVICE_SAYS.outside);
  s.step(state, 200);
  save('7-outside', state);
  const first = s.ask(state, s.X.DEVICE_SAYS.ahead);
  if (first?.at !== undefined) { s.clock.now = s.moment(N + 1, first.at); s.step(state, 2); }
  console.log('ahead:', first?.why, first?.at, first?.at === undefined ? '' : s.ask(state, s.X.DEVICE_SAYS.ahead)?.at);
  s.step(state, 60);
  save('8-ahead', state);
  s.ask(state, s.X.DEVICE_SAYS.inside);
  s.step(state, 30);
  save('9-inside-again', state);
}
