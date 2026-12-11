// Measures (asserts nothing): what a galaxy seen from outside costs (R12 PORTRAIT, GALAXY-VIEW.md V4: at most 1 ms more at 12,000
// grains, the frame inside 8 ms, 12 at worst). Run alone, on SERVER, through heavy-step: node Temp/omega-crowd/bench-portrait.cjs
const os = require('node:os');
const kit = require('./portrait-kit.cjs');
const { PO, ST } = kit;
setTimeout(() => process.exit(3), 5 * 60_000).unref();

const values = kit.VALUES();
const now = () => Number(process.hrtime.bigint()) / 1e6;
const stats = (t) => {
  t.sort((a, b) => a - b);
  return { mid: t[t.length >> 1], high: t[Math.floor(t.length * 0.95)] };
};
console.log(`${os.hostname()} ${os.cpus()[0].model}`);
for (const [w, h] of [[455, 256], [640, 360], [853, 480]]) {
  for (const [kind, seed, sun] of [['giant', 815, 40], ['spiral', 4711, 40]]) {
    const { world } = kit.galaxy(kind, seed, { tilt: 0.6 });
    // The same galaxy, the same view, no grains in it.
    const none = { ...world.portrait.grains };
    const bare = { ...world.portrait, grains: none };
    PO.thickOf(bare);
    none.n = 0;
    for (const p of [0.1, 0.5, 0.6, 0.7, 1]) {
      const both = [world, { ...world, portrait: bare }].map((wd) => kit.stateAt(wd, w, h, values, sun, p));
      const pixels = new Uint32Array(w * h);
      const times = [[], []];
      for (let n = 0; n < 260; n += 1) {
        // Turn about, so neither has the warmer cache or the quieter moment.
        for (const k of n % 2 === 0 ? [0, 1] : [1, 0]) {
          const { state, e } = both[k];
          const t0 = now();
          ST.starfieldplusEngine.step(state, values, e);
          pixels.fill(0);
          ST.starfieldplusEngine.render(state, values, pixels, kit.palette, e);
          if (n >= 60) times[k].push(now() - t0);
        }
      }
      const [a, b] = times.map(stats);
      console.log(`${w}x${h} ${kind.padEnd(6)} p ${p.toFixed(2)}: a frame ${a.mid.toFixed(2)} ms (95th ${a.high.toFixed(2)}); without grains ${b.mid.toFixed(2)}; the grains ${(a.mid - b.mid).toFixed(2)} ms`);
    }
  }
}
