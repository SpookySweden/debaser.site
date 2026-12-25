// @serial: measures speed. GAS_WAY off (today's) beside on, in turns, one window: ms a picture (step and drawing), the middle / one in twenty / the worst. node Temp/gas-way/times.cjs 600x323 [k p]
setTimeout(() => process.exit(3), 100_000).unref();
const P = require('./page.cjs');
const [size = '600x323', k = '7', p = '3'] = process.argv.slice(2), [w0, h0] = size.split('x').map(Number);
const sides = [false, true].map((on) => { P.WAY.GAS_WAY.on = on; const w = P.open(w0, h0), state = P.world.follow(w, +k, +p); if (on) P.ready(state, +k, +p); return { on, w, state, px: new Uint32Array(w0 * h0) }; });
const pic = (s) => { P.WAY.GAS_WAY.on = s.on; const t = performance.now(); P.world.run(s.w, s.state, 1); P.draw(s.w, s.state, s.px); return performance.now() - t; };
const say = (a) => { a.sort((x, y) => x - y); return [a[a.length >> 1], a[Math.floor(a.length * 0.95)], a[a.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /'); };
console.log(size.padEnd(26), "today".padEnd(24), 'the way');
for (let leg = 0; leg < 9; leg += 1) {
  const took = [[], []], roll = [[], []];
  for (let turn = 0; turn < 3; turn += 1) for (const [n, s] of sides.entries()) for (let i = 0; i < 14; i += 1) (turn === 0 && i < 4 ? [] : took[n]).push(pic(s));
  const at = sides[1].state.visit;
  console.log(`rest: zoom ${at.shown.toFixed(4)}`.padEnd(26), say(took[0]).padEnd(24), say(took[1]));
  for (let r = 0; r < 3; r += 1) for (const [n, s] of sides.entries()) { P.WAY.GAS_WAY.on = s.on; P.act(s.w, s.state, 'zoom-in'); for (let i = 0; i < 12; i += 1) roll[n].push(pic(s)); }
  console.log('   rolling on'.padEnd(26), say(roll[0]).padEnd(24), say(roll[1]));
}
