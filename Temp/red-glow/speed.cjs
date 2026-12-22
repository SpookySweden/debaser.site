/** RED GLOW: a frame of the web, main against this branch, in turns on one computer, with main against main beside it (the noise). For the fleet. */
const path = require('node:path');
const { load, ROOT } = require('./kit.cjs');
const made = [['main', path.join(__dirname, 'old'), 'old'], ['branch', ROOT, 'now'], ['main again', path.join(__dirname, 'old'), 'old2']].map(([name, root, out]) => {
  const K = load(root, out);
  const { S, C, palette, ground } = K;
  const values = { ...require(path.join(K.OUT, 'cyclical', 'looks.js')).OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore' };
  const env = { w: 600, h: 323, pointer: null, solids: [], random: Math.random, ground, still: false };
  let now = C.CYCLE_EPOCH + (2520 + 36 / 60) * 600_000;
  S.CYCLICAL_CLOCK.now = () => now;
  const state = S.cyclicalEngine.init(env, values);
  if (out === 'now') require(path.join(K.OUT, 'cyclical', 'last-blue.js')).makeLastBlue(state.cycle, K.G.meetingsOf(state.cycle));
  const pixels = new Uint32Array(600 * 323);
  const frame = () => { now += 16; S.cyclicalEngine.step(state, values, env); pixels.fill(0); S.cyclicalEngine.render(state, values, pixels, palette, env); };
  return { name, frame, ms: [] };
});
for (let turn = 0; turn < 60; turn += 1) for (const m of made) for (let k = 0; k < 20; k += 1) {
  const from = performance.now();
  m.frame();
  if (turn >= 10) m.ms.push(performance.now() - from);
}
for (const m of made) { const s = m.ms.sort((a, b) => a - b); console.log(`${m.name}: median ${s[s.length >> 1].toFixed(3)} ms, 95th ${s[Math.floor(s.length * 0.95)].toFixed(3)} ms`); }
