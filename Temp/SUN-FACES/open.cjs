/**
 * The places of `?faces=young` and its like, opened by the site's own code (`sun-face-open.ts`), and looked at now and some seconds on.
 * node Temp/SUN-FACES/open.cjs <out folder>            from places.json: each one's seed, the wheel's place that shows its sun well, and pictures; prints the table for sun-face-switch.ts
 * node Temp/SUN-FACES/open.cjs <out folder> <name>     one of them
 */
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const [folder, name] = process.argv.slice(2), PLACES = JSON.parse(fs.readFileSync(path.join(__dirname, 'places.json'), 'utf8'));
if (name === undefined) {
  const line = Object.keys(PLACES);
  const next = () => { const n = line.shift(); if (n === undefined) return; spawn(process.execPath, [__filename, folder, n], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) { console.log('FAILED', n); process.exitCode = 1; } next(); }); };
  for (let k = 0; k < 4; k += 1) next();
  return;
}
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'new'), { S, C, D, palette, ground } = K, [W, H, N] = [480, 270, 2520];
const SW = K.at('starfieldplus/sun-face-switch'), O = K.at('starfieldplus/sun-face-open'), L = K.at('starfieldplus/draw-lists'), G = K.at('cyclical/galaxies'), NOW = K.at('starfieldplus/sun-now');
SW.SUN_FACE.on = NOW.SUNS_LIVE.on = true;
const [nth, sun, minute, world] = PLACES[name], values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0 };
const begin = C.CYCLE_EPOCH + (N + minute / 60) * 600_000;
let now = begin, seed = 7;
S.CYCLICAL_CLOCK.now = () => now;
const env = { w: W, h: H, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
const { dot } = require('../SPARKLE/sky.cjs').galaxy(K, nth), probe = D.omegaEngine.init(env, values);
D.omegaEngine.step(probe, values, env);
const place = { cycle: N, at: minute / 60, seed: G.galaxySeed(probe.cosmos.u, probe.cosmos.n, probe.cosmos.cycle.matter, dot), sun, world, zoom: world >= 0 ? 0.02 : 0.004, up: 4, tilt: 0.3 };
const pixels = new Uint32Array(W * H);
const open = () => { now = begin; const t = Date.now(), state = D.omegaEngine.init(env, values), there = O.openAtSun(state, place, values, env); return { state, there, ms: Date.now() - t }; };
const draw = (state) => { pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); };
const radius = () => { const q = L.scratch; for (let n = 0; n < q.kind.length; n += 1) if (q.kind[n] === 0 && q.which[n] === sun && q.system[n] === sun && q.rad[n] > 0) return q.rad[n]; return 0; };
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  let here = open();
  if (!here.there) throw new Error(name + ': not opened');
  if (world < 0) {
    for (let k = 0; k < 16; k += 1) { Object.assign(here.state.galaxy.visit, { zoom: place.zoom, shown: place.zoom }); D.omegaEngine.step(here.state, values, env); draw(here.state); const r = radius(); place.zoom = Number((place.zoom * Math.max(0.2, Math.min(5, (r || 200) / (name === 'ember' ? 30 : name === 'pair' ? 46 : 78)))).toPrecision(4)); }
    here = open();
  }
  const say = [];
  let tick = 0;
  for (const at of world >= 0 || name === 'giant' ? [0.5, 2.5, 4.5, 6.5] : [0.5, 4, 12, 24]) {
    for (; tick < at * 60; tick += 1) { now = begin + (tick * 1000) / 60; D.omegaEngine.step(here.state, values, env); if (tick % 2 === 0) draw(here.state); }
    const b = Buffer.alloc(W * H * 3);
    for (let i = 0; i < pixels.length; i += 1) { const c = pixels[i] || ground; b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; }
    await require('sharp')(b, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(folder, `${name}-${String(at).padStart(2, '0')}.png`));
    const u = NOW.sunHere(here.state.galaxy, sun);
    say.push(`${at}s r ${radius().toFixed(0)} ${u?.state} old ${u?.old.toFixed(2)}`);
  }
  console.log(`PLACE  ${name}: { cycle: ${place.cycle}, at: ${place.at.toFixed(5)}, seed: ${place.seed}, sun: ${place.sun}, world: ${place.world}, zoom: ${place.zoom}, up: ${place.up}, tilt: ${place.tilt} }, // ${here.state.galaxy.systems[sun].name}, ${NOW.sunHere(here.state.galaxy, sun)?.weight.toFixed(2)} of ours`);
  console.log(`${name}: opened in ${here.ms} ms; ${say.join('; ')}`);
})().catch((e) => { console.error(e); process.exitCode = 1; });
