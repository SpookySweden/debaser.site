/**
 * RED GLOW 2: somebody stays in one galaxy (HOME, or the nth spiral) through the hour, at Luke's setup, on this copy: what its age,
 * stage and picture do each second, how many cells change at a stroke when the age is read (against the second's other pictures), that it is
 * taken, that the universe turns over with them inside, and that they can leave. `node Temp/red-glow/stay.cjs [home|spiral] [cycle] [from] [to] [seconds a reading] [pictures dir]`
 */
const path = require('node:path');
const sharp = require('sharp');
const { load } = require('./kit.cjs');
const [who = 'home', cycleN = '2520', from = '14', to = '62', stepS = '4', dir = ''] = process.argv.slice(2);
const K = load(undefined, 'now');
const { S, C, D, R, P, palette, ground } = K;
const values = { ...require(path.join(K.OUT, 'cyclical', 'looks.js')).OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', twinkle: 0, moments: 0, time: 0 };
const [w, h] = [600, 323];
const N = Number(cycleN);
let seed = 7;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const env = { w, h, pointer: null, solids: [], random, ground, still: false };
if (process.env.LAYER) values.layer = process.env.LAYER;
let now = C.CYCLE_EPOCH + (N + Number(from) / 60) * 600_000;
S.CYCLICAL_CLOCK.now = () => now;
const minute = () => (((now - C.CYCLE_EPOCH) / 600_000) - N) * 60;
(async () => {
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const places = P.placesOf(cycle);
  const fit = [];
  for (let i = 0; i < cycle.matter.n; i += 1) if (places.kind[i] === 1 && places.home[i] === 0 && cycle.ignite[i] > 0.285 && cycle.ignite[i] < 0.315 && cycle.swallow[i] > 0.6) fit.push(i);
  const dot = who === 'home' ? S.homeDotOf(cycle) : fit[0];
  console.log(`${who}: dot ${dot} lit at ${(cycle.ignite[dot] * 60).toFixed(1)}, burn time ${(cycle.tau[dot] * 60).toFixed(1)}, taken at ${(cycle.swallow[dot] * 60).toFixed(1)}`);
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) { now += 1; D.omegaEngine.step(state, values, env); }
  const g = state.galaxy;
  if (process.env.ZOOM) g.visit.zoom = Number(process.env.ZOOM);
  const a = new Uint32Array(w * h);
  const b = new Uint32Array(w * h);
  const diff = () => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
  const draw = (p) => { p.fill(0); D.omegaEngine.render(state, values, p, palette, env); };
  /** The change the eye sees: the mean light of each 8 x 8 patch, a against b: the mean over the picture and the most (of 255). */
  const seen = () => { let [sum, most, k] = [0, 0, 0]; for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) { const t = [0, 0, 0]; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { const [p, q] = [a[(y + j) * w + x + i], b[(y + j) * w + x + i]]; for (let c = 0; c < 3; c += 1) t[c] += ((p >>> (8 * c)) & 255) - ((q >>> (8 * c)) & 255); } const d = (Math.abs(t[0]) + Math.abs(t[1]) + Math.abs(t[2])) / 192; sum += d; k += 1; if (d > most) most = d; } return `${(sum / k).toFixed(2)} (most ${most.toFixed(0)})`; };
  let shot = -1;
  let was = '';
  while (minute() < Number(to)) {
    for (let k = 0; k < 57; k += 1) D.omegaEngine.step(state, values, env);
    draw(a);
    D.omegaEngine.step(state, values, env);
    draw(b);
    const calm = diff();
    const calmSeen = seen();
    const seenBefore = state.phase.age;
    now += Number(stepS) * 1000;
    D.omegaEngine.step(state, values, env); draw(a); const d1 = (() => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; })();
    D.omegaEngine.step(state, values, env); draw(b);
    const d2 = diff();
    const agedSeen = seen();
    const at = state.phase.place;
    const gv = D.galaxyValues(state, values);
    const line = `minute ${minute().toFixed(1)} ${at.stage} age ${at.age.toFixed(2)} systems ${gv.systems} stars ${gv.stars} glow ${gv.glow} band ${gv.galaxy} holes ${gv.holes} ${gv.colours}; cells changed ${calm} / ${d1} / ${d2}; light ${calmSeen} / ${agedSeen}${seenBefore !== state.phase.age ? ' AGED' : ''}`;
    if (at.stage !== was || Math.max(d1, d2) > 3 * calm + 3000) console.log(line);
    was = at.stage;
    if (dir !== '' && Math.floor(minute() / 4) !== shot) {
      shot = Math.floor(minute() / 4);
      const out = Buffer.alloc(w * h * 3);
      for (let i = 0; i < b.length; i += 1) { const p = b[i] === 0 ? ground : b[i]; out[i * 3] = p & 255; out[i * 3 + 1] = (p >>> 8) & 255; out[i * 3 + 2] = (p >>> 16) & 255; }
      require('node:fs').mkdirSync(dir, { recursive: true });
      await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile(path.join(dir, `stay-${who}-${String(Math.round(minute())).padStart(2, '0')}.png`));
    }
  }
  const words = require(path.join(K.OUT, 'cyclical', 'readout.js')).galaxyLines(D.omegaEngine.meters(state, values, env));
  console.log(`still inside at minute ${minute().toFixed(1)}: ${state.rung}; the corner says "${words.scale}", "${words.galaxy}"`);
  D.climb(state, values, env);
  for (let k = 0; k < 90; k += 1) { now += 16; D.omegaEngine.step(state, values, env); }
  draw(a);
  let lit = 0; for (const p of a) if (p !== 0 && p !== ground) lit += 1;
  console.log(`left: ${state.rung}, cycle ${state.cosmos.n}, ${lit} cells of web`);
})();
