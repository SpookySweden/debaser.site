/*
 * What the soup adds to a frame: the same moments with it off and on, in turns, in one process (pure Node: no browser).
 *   node Temp/SOUP-2/cost.cjs [--dots 4,6] [--frames 60]
 * A window of 1920 by 1080 at each DOT SIZE. Says the middle frame (step and picture) in ms, off, on, and off again (the control).
 */
'use strict';
const { engine, random } = require('./load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const frames = Number(opt('frames', '60'));
const e = engine();
const { SOUP } = e.lib('cyclical/soup.ts');
const ground = e.lib('theme.ts').themeGround('signal', true);
const values = e.values({ detail: opt('detail', 'high') });
const middle = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const slow = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
console.log(`${require('node:os').cpus()[0].model}, node ${process.version}, ${frames} frames each`);
const till = Date.now() + 9 * 60_000;
for (const dot of opt('dots', '4,6').split(',').map(Number)) {
  const [w, h] = [Math.round(1920 / dot), Math.round(1080 / dot)];
  const skies = [0, 1, 2].map(() => {
    e.clock.now = e.moment(40, 0.045);
    const env = { w, h, pointer: null, solids: [], random: random(7), ground };
    const state = e.O.omegaEngine.init(env, values);
    e.D.pourOf(state.cosmos.cycle, 60_000);
    return { env, state, pixels: new Uint32Array(w * h) };
  });
  for (const [name, from] of [['the colours come loose', 0.0525], ['bubbles', 0.0595], ['first elements', 0.0655], ['sound', 0.0725], ['clearing', 0.0805]]) {
    const took = [[], [], []];
    for (let k = -20; k < frames; k += 1) {
      const f = from + Math.max(0, k) / 60 / 600;
      for (const n of k % 2 === 0 ? [0, 1, 2] : [2, 1, 0]) {
        const one = skies[n];
        SOUP.on = n === 1;
        e.clock.now = e.moment(40, f);
        one.pixels.fill(0);
        const t = performance.now();
        e.O.omegaEngine.step(one.state, values, one.env);
        e.O.omegaEngine.render(one.state, values, one.pixels, e.palette, one.env);
        if (k >= 0) took[n].push(performance.now() - t);
      }
      if (Date.now() > till) throw new Error('over nine minutes');
    }
    const [off, on, again] = took.map(middle);
    console.log(`DOT ${dot} ${name.padEnd(24)} off ${off.toFixed(1)}  on ${on.toFixed(1)}  off again ${again.toFixed(1)} ms   adds ${(on - (off + again) / 2).toFixed(1)}   (slow frame: off ${slow(took[0]).toFixed(1)}, on ${slow(took[1]).toFixed(1)})`);
  }
}
