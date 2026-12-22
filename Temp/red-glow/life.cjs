/**
 * RED GLOW: one galaxy through its life, from outside (the web, closest) and from within (OMEGA's own dive), before or after, at
 * Luke's setup. `node Temp/red-glow/life.cjs <old|now> <folder> <minutes> [kind 0|1|2] [px] [out|in|both] [n]`
 */
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
const { load, ROOT } = require('./kit.cjs');
const [which = 'now', folder = path.join(__dirname, 'pics'), list = '20,28,36,44', kindWanted = '1', px = '2', what = 'both', cycleN = '2520', nth = '0'] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const K = load(which === 'old' ? path.join(__dirname, 'old') : ROOT, which);
const { S, C, D, R, P, palette, ground } = K;
const { OMEGA_DEFAULT } = require(path.join(K.OUT, 'cyclical', 'looks.js'));
const values = { ...OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', twinkle: 0, moments: 0 };
// 'whole' alone (`in` with ONLY=whole) is drawn on a taller canvas and cut to his 323 rows round the galaxy: the camera holds a sun, not the heart.
if (process.env.LAYER) values.layer = process.env.LAYER;
const only = process.env.ONLY || '';
const SHOWN = 323;
const WIDE = 600;
const [w, h] = only === 'whole' ? [2000, 2000] : [WIDE, SHOWN];
const N = Number(cycleN);
const St = require(path.join(K.OUT, 'starfieldplus', 'sim.js'));
let seed = 7;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const save = (pixels, file) => {
  const out = Buffer.alloc(WIDE * SHOWN * 3);
  for (let i = 0; i < WIDE * SHOWN; i += 1) {
    const p = pixels[i] === 0 ? ground : pixels[i];
    out[i * 3] = p & 255; out[i * 3 + 1] = (p >>> 8) & 255; out[i * 3 + 2] = (p >>> 16) & 255;
  }
  return sharp(out, { raw: { width: WIDE, height: SHOWN, channels: 3 } }).resize(WIDE * Number(px), SHOWN * Number(px), { kernel: 'nearest' }).png().toFile(path.join(folder, file));
};
(async () => {
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const places = P.placesOf(cycle);
  // The galaxy followed: of the kind asked, lit about minute 18 and taken after 48, on the outer rail of nothing in particular: the nth.
  const from = kindWanted === '1' ? [0.285, 0.315] : kindWanted === '2' ? [0.25, 0.29] : [0.3, 0.36];
  const fit = [];
  for (let i = 0; i < cycle.matter.n; i += 1) if (places.kind[i] === Number(kindWanted) && places.home[i] === 0 && cycle.ignite[i] >= from[0] && cycle.ignite[i] <= from[1] && cycle.swallow[i] > (kindWanted === '2' ? 0.76 : 0.78)) fit.push(i);
  const dot = kindWanted === 'home' ? S.homeDotOf(cycle) : fit[Math.min(fit.length - 1, Number(nth))];
  console.log(`${fit.length} fit; dot ${dot} lit at minute ${(cycle.ignite[dot] * 60).toFixed(1)}, burn time ${(cycle.tau[dot] * 60).toFixed(1)}, taken at ${(cycle.swallow[dot] * 60).toFixed(1)}`);
  const name = kindWanted === 'home' ? 'home' : ['small', 'spiral', 'giant'][Number(kindWanted)];
  const tag = which === 'old' ? 'before' : 'after';
  for (const m of list.split(',').map(Number)) {
    let now = C.CYCLE_EPOCH + (N + m / 60) * 600_000;
    S.CYCLICAL_CLOCK.now = () => now;
    const env = { w, h, pointer: null, solids: [], random, ground, still: false };
    const pixels = new Uint32Array(w * h);
    if (what !== 'in') {
      const state = S.cyclicalEngine.init(env, values);
      S.cyclicalEngine.step(state, values, env);
      if (which !== 'old') require(path.join(K.OUT, 'cyclical', 'last-blue.js')).makeLastBlue(state.cycle, K.G.meetingsOf(state.cycle));
      const z = 48;
      const cam = S.camForDot(state, dot, z, w / 2, h / 2, env);
      Object.assign(state.root.cam, cam);
      Object.assign(state.root.camTo, cam);
      for (let k = 0; k < 6; k += 1) {
        S.cyclicalEngine.step(state, values, env);
        pixels.fill(0);
        S.cyclicalEngine.render(state, values, pixels, palette, env);
      }
      const near = new Uint32Array(w * h);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) near[y * w + x] = pixels[(((y - h / 2) / 8 + h / 2) | 0) * w + (((x - w / 2) / 8 + w / 2) | 0)];
      await save(near, `${name}-outside-minute-${m}-${tag}.png`);
    }
    if (what !== 'out') {
      seed = 7;
      const state = D.omegaEngine.init(env, values);
      D.omegaEngine.step(state, values, env);
      D.dive(state, dot, values, env);
      const go = (k) => { for (let j = 0; j < k; j += 1) { now += 1; D.omegaEngine.step(state, values, env); } };
      for (let k = 0; k < 300 && (state.rung === 'in' || state.rung === 'out'); k += 1) go(1);
      // A sun half way out, the same one each time: seen from beside it, and the whole galaxy from above it.
      const g = state.galaxy;
      const R0 = g.portrait.radius;
      const suns = g.systems.slice(0, 90);
      // (Well clear of every hole, so the picture is of suns.)
      const clear = (s) => Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
      const score = (s) => Math.abs(Math.hypot(s.x, s.y, s.z) / R0 - 0.55) + Math.max(0, 1 - clear(s) / 60);
      const mid = suns.reduce((b, s, k) => (score(s) < score(suns[b]) ? k : b), 0);
      const laidNow = D.galaxyValues(state, values);
      if (process.env.ZOOMS) console.log('zoom at landing', g.visit.zoom, g.visit.shown);
      for (const [view, zoom] of [['whole', Number(process.env.WHOLE || 0.12)], ['within', 3]].filter(([v]) => only === '' || v === only)) {
        if (view === 'within') {
          St.goTo(g, mid, laidNow);
          go(Number(process.env.ARRIVE || 1200));
          g.visit.zoom = zoom;
        } else {
          g.visit.zoom *= zoom;
        }
        g.visit.pitch = view === 'whole' ? -0.95 : -0.25;
        if (view === 'whole') {
          const s = g.systems[g.visit.system];
          g.visit.yaw = Math.atan2(-s.x, -s.z);
        }
        go(400);
        if (view === 'within') {
          // Looking in at the heart, the same way in every picture.
          for (let t = 0; t < 2; t += 1) {
            const s = g.systems[mid];
            Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.12 });
            go(60);
          }
        }

        // Drawn as the site draws it, frame after frame: some of the glow is worked out over several.
        for (let t = 0; t < Number(process.env.FRAMES || 40); t += 1) {
          go(1);
          pixels.fill(0);
          D.omegaEngine.render(state, values, pixels, palette, env);
        }
        if (view === 'whole') {
          // The galaxy brought to the middle of the picture (the camera holds a sun of it, not its heart).
          // The picture's place on the canvas: where the most lit cells are, by steps of 10.
          const step = 10;
          const sums = new Float64Array((w / step + 1) * (h / step + 1));
          const row = w / step + 1;
          for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0 && pixels[i] !== ground) sums[(((i / w / step) | 0) + 1) * row + (((i % w) / step) | 0) + 1] += 1;
          for (let y = 1; y <= h / step; y += 1) for (let x = 1; x < row; x += 1) sums[y * row + x] += sums[y * row + x - 1] + sums[(y - 1) * row + x] - sums[(y - 1) * row + x - 1];
          let [most, dx, dy] = [-1, 0, 0];
          for (let y = 0; y + 12 <= h / step; y += 1) for (let x = 0; x + 12 < row; x += 1) {
            const n = sums[(y + 12) * row + x + 12] - sums[y * row + x + 12] - sums[(y + 12) * row + x] + sums[y * row + x];
            if (n > most) [most, dx, dy] = [n, (x + 6) * step - WIDE / 2, (y + 6) * step - ((SHOWN / 2) | 0)];
          }
          if (process.env.ZOOMS) console.log('moved by', dx, dy);
          const moved = new Uint32Array(WIDE * SHOWN).fill(ground);
          for (let y = 0; y < SHOWN; y += 1) for (let x = 0; x < WIDE; x += 1) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) moved[y * WIDE + x] = pixels[(y + dy) * w + x + dx];
          pixels.set(moved);
        }
        await save(pixels, `${name}-${view}-minute-${m}-${tag}.png`);
      }
      const laid = D.galaxyValues(state, values);
      const place = state.phase.place;
      console.log(`minute ${m}: ${place.stage}, age ${place.age.toFixed(2)}; systems ${laid.systems} glow ${laid.glow} band ${laid.galaxy} stars ${laid.stars} holes ${laid.holes} ${laid.colours}`);
    }
  }
})();
