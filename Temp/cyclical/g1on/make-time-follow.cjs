// Builds time-follow.cjs from check-cyclical-spread's head (it compiles the engine itself): what THE FOLLOW costs a frame at rest
// on the web (the far light is kept while the camera is still). Same scene, blocks of frames followed and not, taken in turn.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'check-cyclical-spread.cjs'), 'utf8').replace(/\r\n/g, '\n');
const head = src.slice(0, src.indexOf('// 1. The number.')).replace("const ROOT = path.join(__dirname, '..');", "const ROOT = path.join(__dirname, '..', '..', '..');").replace("'cyclical-spread-out'", "'cyclical-time-out'");
fs.writeFileSync(path.join(__dirname, 'time-follow.cjs'), head + `
const LEN = 60 * 60_000;
const [w, h] = [640, 360];
const pct = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
for (const zoom of [4, 35]) {
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round(0.3 * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const v = K.parseValues(CYCLICAL_DEF, {});
  const P = { x: 96, y: 72 };
  const env = { w, h, pointer: { ...P, down: false }, solids: [], random: () => 0.5, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  const px = new Uint32Array(w * h);
  e.step(s, v, env);
  const root = s.cosmos.root;
  const times = { followed: [], not: [] };
  let wrong = 0;
  for (let block = 0; block < 20; block += 1) {
    const on = block % 2 === 0;
    const cam = S.camForDot(s.cosmos, 6389, zoom, P.x, P.y, env);
    root.cam = { ...cam };
    root.camTo = { ...cam };
    root.aim = on ? { dot: 6389, px: P.x, py: P.y, at: T, dx: 0, dy: 0 } : null;
    for (let n = 0; n < 70; n += 1) {
      T += 1000 / 60;
      const t0 = performance.now();
      e.step(s, v, env);
      e.render(s, v, px, palette, env);
      const ms = performance.now() - t0;
      if (n >= 10) times[on ? 'followed' : 'not'].push(ms);
      if ((root.aim !== null && root.aim.follow === true) !== on) wrong += 1;
    }
  }
  console.log('TIME zoom ' + zoom + ': followed median ' + pct(times.followed, 0.5).toFixed(2) + ' ms, 95th ' + pct(times.followed, 0.95).toFixed(2) + '; not followed median ' + pct(times.not, 0.5).toFixed(2) + ', 95th ' + pct(times.not, 0.95).toFixed(2) + ' (' + times.not.length + ' frames each; ' + wrong + ' frames in the wrong state; rung ' + s.rung + ')');
}
`);
console.log('written');
