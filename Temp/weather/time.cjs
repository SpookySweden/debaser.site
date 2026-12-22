/*
 * What the storms cost: old code against new against a second copy of the old, in turns, one picture of each at a time, in one
 * process. `node Temp/weather/time.cjs <old out> <new out> <old again out> [pictures] [gas | rocky]` (each a compiled copy's folder, from:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir <out> --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop ).
 * At Luke's grid (600 x 323), on a gas world and a rocky one: followed close with its rings up, then riding (the old copies' view
 * set to where the new one's ride stands, picture by picture). Nothing else may run beside it.
 */
const path = require('node:path');
const { ENV, loadOf, sceneAt, sky } = require('./place.cjs');
const outs = process.argv.slice(2, 5).map((out) => path.join(path.resolve(out), 'backdrops'));
const PICTURES = Number(process.argv[5] ?? 400);
if (outs.length < 3) throw new Error('three compiled copies: old, new, old again');
const skies = outs.map((out) => {
  const { engine, values } = sky(out);
  const E = require(path.join(out, 'engine.js'));
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  return { engine, values, palette, pixels: new Uint32Array(ENV.w * ENV.h) };
});
/**
 * Riding, all three step from the very same view at the same hour: time runs slow near the ground, and the old copies were not
 * there for the way down.
 */
const viewOf = ({ galaxy: { visit, t, heldT, simT, clock, heldClock, ease } }) => ({ visit: structuredClone(visit), t, heldT, simT, clock, heldClock, ease });
const stand = (state, from) => Object.assign(state.galaxy, from, { visit: structuredClone(from.visit) });
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
for (const [word, seed, system, planet] of [['gas world', 1, 0, 1], ['rocky world', 4, 0, 1]].filter(([one]) => one.includes(process.argv[6] ?? ''))) {
  const states = skies.map(({ engine, values }) => {
    const s = engine.init(ENV, values);
    engine.action(s, loadOf(sceneAt(seed, system, planet)), values, ENV);
    for (let n = 0; n < 600; n += 1) engine.step(s, values, ENV);
    for (let k = 0; k < 3; k += 1) {
      engine.action(s, 'zoom-in', values, ENV);
      for (let n = 0; n < 40; n += 1) engine.step(s, values, ENV);
    }
    return s;
  });
  for (const part of ['followed', 'riding']) {
    if (part === 'riding') {
      const s = states[1];
      const strong = [...s.galaxy.storms.list].filter((one) => !one.over && one.light > 0).sort((a, b) => b.top - a.top)[0];
      skies[1].engine.action(s, `storm:${strong.name}`, skies[1].values, ENV);
      for (let n = 0; n < 700; n += 1) for (let k = 0; k < 3; k += 1) skies[k].engine.step(states[k], skies[k].values, ENV);
    }
    // (The old copies' weather, set to that hour, starts again: till it has caught up, it is no fair race.)
    if (part === 'riding') for (let n = 0; n < 1300; n += 1) {
      const from = viewOf(states[1]);
      for (let k = 0; k < 3; k += 1) {
        stand(states[k], from);
        skies[k].engine.step(states[k], skies[k].values, ENV);
      }
    }
    const [steps, draws] = [[[], [], []], [[], [], []]];
    const [rode, marks] = [[], []];
    for (let n = 0; n < PICTURES + 60; n += 1) {
      const from = part === 'riding' ? viewOf(states[1]) : null;
      for (let turn = 0; turn < 3; turn += 1) {
        const k = (n + turn) % 3;
        const { engine, values, palette, pixels } = skies[k];
        if (from !== null) stand(states[k], from);
        const a = process.hrtime.bigint();
        engine.step(states[k], values, ENV);
        const b = process.hrtime.bigint();
        engine.render(states[k], values, pixels, palette, ENV);
        engine.marks?.(states[k], values, ENV);
        const c = process.hrtime.bigint();
        if (n < 60) continue;
        steps[k].push(Number(b - a) / 1e6);
        draws[k].push(Number(c - b) / 1e6);
      }
      rode.push(states[1].galaxy.storms.ride !== null);
      marks.push(states[1].galaxy.storms.tags.length);
    }
    const whole = steps.map((list, k) => list.map((v, n) => v + draws[k][n]));
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    // (Picture by picture, so what the machine does meanwhile falls on all three.)
    const more = (list, k) => middle(list[k].map((v, n) => v - list[0][n]));
    console.log(`${word}, ${part} (${rode.filter(Boolean).length} of ${rode.length} pictures ridden, up to ${Math.max(...marks)} names): a picture ${whole.map((l) => middle(l).toFixed(2)).join(' / ')} ms (old / new / old again; means ${whole.map((l) => mean(l).toFixed(2)).join(' / ')}); new - old ${more(whole, 1).toFixed(3)} ms (step ${more(steps, 1).toFixed(3)}, draw ${more(draws, 1).toFixed(3)}); old - old ${more(whole, 2).toFixed(3)} ms`);
  }
}
