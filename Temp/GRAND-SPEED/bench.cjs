/*
 * GRAND SPEED, the bench (not a check: it prints and saves what it measured; the check is check-starfieldplus-grand-speed.cjs).
 * It is section 7 of check-starfieldplus-grand.cjs (a frame at HOME's heart, rolling in by 0/5/5/3/4 notches) with the clock
 * and the frames kept, so a copy of grand.ts from before and one from after can be set side by side.
 *   node Temp/GRAND-SPEED/bench.cjs <compiled folder> <tag> [time|frames|all] [frames per stage]
 * time:   a frame's median and 95th percentile per stage, the way the check times it (CARE on, the real clock).
 * frames: the whole frame at share 1 (CARE off) and at share 0.25 (held there) per stage: sha1 of each, and the pixels, into
 *         Temp/GRAND-SPEED/gs-<tag>-<share>-<stage>.bin (read by Temp/GRAND-SPEED/compare.cjs).
 * (Compile as check-starfieldplus-grand.cjs's header says, to the folder given.)
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const given = path.resolve(process.argv[2]);
const tag = process.argv[3] ?? 'run';
const mode = process.argv[4] ?? 'all';
const FRAMES = Number(process.argv[5] ?? 60);
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const at = (file) => require(path.join(OUT, file));
const ST = at('starfieldplus/sim.js');
const G = at('starfieldplus/grand.js');
const A = at('starfieldplus/around.js');
const D = at('starfieldplus/def.js');
const E = at('engine.js');
const K = at('knobs.js');
const SC = at('cyclical/structure.js');
const P = at('cyclical/places.js');

const [W, H] = [640, 360];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97 + 20) % 180), 60 + ((n * 57 + 140) % 180), 60 + ((n * 151 + 60) % 180))]));
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const home = SC.homeBuilt(P.HOME_HEART);
const court = home.structure.court[0];
const newHome = () => ST.newStars(W, H, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: null });
const step = (state, n) => {
  for (let i = 0; i < n; i += 1) engine.step(state, V, env, 1 / 60);
};
const ROLLS = [0, 5, 5, 3, 4];
const result = { tag, stages: [] };
const sha = (p) => crypto.createHash('sha1').update(Buffer.from(p.buffer, p.byteOffset, p.byteLength)).digest('hex').slice(0, 16);

const timed = newHome();
ST.goToHeart(timed, court, V);
step(timed, 700);
const pixels = new Uint32Array(W * H);
// What grand.ts itself costs a frame (its drawing, its sky, its setting up), apart from the rest of the frame.
let own = 0;
const parts = { drawGrand: 0, skyFrom: 0, setGrand: 0 };
for (const name of ['drawGrand', 'skyFrom', 'setGrand']) {
  const was = G[name];
  G[name] = (...args) => {
    const t = process.hrtime.bigint();
    try {
      return was(...args);
    } finally {
      const took = Number(process.hrtime.bigint() - t) / 1e6;
      own += took;
      parts[name] += took;
    }
  };
}
const real = G.CARE.now;
const bytes = (p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength);
ROLLS.forEach((rolls, stage) => {
  for (let n = 0; n < rolls; n += 1) engine.action(timed, 'wheel-in', V, env);
  step(timed, 200);
  const row = { stage };
  if (mode === 'frames' || mode === 'all') {
    // Share 1, all of it: twice (the second may reuse the first's lines of sight).
    G.CARE.on = false;
    A.AROUND.on = true;
    G.careAfter(timed.care, 0); // (as the engine's frame end does: the next picture's share is known to the sky)
    const p = new Uint32Array(W * H);
    engine.render(timed, V, p, palette, env);
    p.fill(0);
    engine.render(timed, V, p, palette, env);
    row.hash1 = sha(p);
    fs.writeFileSync(path.join(__dirname, `gs-${tag}-1-${stage}.bin`), bytes(p));
    // Share 0.25, held at the floor by a slow clock.
    let clock = 0;
    G.CARE.on = true;
    G.CARE.now = () => (clock += 25);
    timed.care.share = G.CARE.least;
    timed.care.took = 30;
    timed.care.last = 30;
    const q = new Uint32Array(W * H);
    engine.render(timed, V, q, palette, env);
    q.fill(0);
    engine.render(timed, V, q, palette, env);
    row.share = timed.care.share;
    row.hash025 = sha(q);
    fs.writeFileSync(path.join(__dirname, `gs-${tag}-025-${stage}.bin`), bytes(q));
    G.CARE.now = real;
    G.CARE.on = false;
    timed.care.share = 1;
    timed.care.took = 0;
    timed.care.last = 0;
  }
  if (mode === 'time' || mode === 'all') {
    G.CARE.on = true;
    const best = { med: Infinity, p95: Infinity, own: 0, draw: 0, sky: 0 };
    for (let rep = 0; rep < 3; rep += 1) {
      const took = [];
      const mine = [];
      const draws = [];
      const skies = [];
      for (let n = 0; n < FRAMES; n += 1) {
        engine.step(timed, V, env, 1 / 60);
        const t = process.hrtime.bigint();
        own = 0;
        parts.drawGrand = parts.skyFrom = 0;
        engine.render(timed, V, pixels, palette, env);
        took.push(Number(process.hrtime.bigint() - t) / 1e6);
        mine.push(own);
        draws.push(parts.drawGrand);
        skies.push(parts.skyFrom);
      }
      took.sort((a, b) => a - b);
      mine.sort((a, b) => a - b);
      draws.sort((a, b) => a - b);
      skies.sort((a, b) => a - b);
      const med = took[took.length >> 1];
      if (med < best.med) Object.assign(best, { med, p95: took[Math.floor(took.length * 0.95)], own: mine[mine.length >> 1], draw: draws[draws.length >> 1], sky: skies[skies.length >> 1] });
    }
    row.median = +best.med.toFixed(2);
    row.p95 = +best.p95.toFixed(2);
    row.grandMedian = +best.own.toFixed(2);
    row.drawMedian = +best.draw.toFixed(2);
    row.skyMedian = +best.sky.toFixed(2);
    row.careShare = +timed.care.share.toFixed(2);
    G.CARE.on = false;
  }
  result.stages.push(row);
});
fs.writeFileSync(path.join(__dirname, `gs-${tag}.json`), JSON.stringify(result, null, 1));
console.log(`GRAND-BENCH ${tag}:`);
for (const r of result.stages) console.log(' ', JSON.stringify(r));
