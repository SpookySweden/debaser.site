/**
 * SUNS UP CLOSE in the real engine: suns of a real spiral of OMEGA's, found by what they are, gone to as a visitor goes, drawn as the site draws them (HIGH, CYCLE 10).
 * node Temp/SUN-FACES/real.cjs <out folder> sheet            all of CAST side by side, and today's beside them (children, each some suns)
 * node Temp/SUN-FACES/real.cjs <out folder> film             three suns moving: FILM's, 30 pictures a second, as raw pictures in .gz
 * node Temp/SUN-FACES/real.cjs <out folder> one <name> <still|film> <new|today>
 */
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const [folder, mode, name, what, like] = process.argv.slice(2);
const FOUND = path.join(__dirname, 'cast.json');
const [W, H, CYCLE, N] = [480, 270, 10, 2520];
/** Each: the minute of the hour, how heavy it was born, how far on in its life, and what else it must be. */
const CAST = {
  'small-young': { at: 21, mass: [0.1, 0.34], old: [0, 0.3] }, 'small-old': { at: 50, mass: [0.1, 0.34], old: [0.8, 1] }, 'orange-young': { at: 21, mass: [0.55, 0.8], old: [0, 0.3] }, 'orange-old': { at: 44, mass: [0.55, 0.85], old: [0.7, 1] },
  'ours-young': { at: 20.5, mass: [0.95, 1.15], old: [0, 0.2] }, 'ours-middle': { at: 24, mass: [0.9, 1.1], old: [0.3, 0.7] }, 'yellow-white': { at: 21, mass: [1.2, 1.4], old: [0, 0.5] }, white: { at: 20.5, mass: [1.7, 2.6], old: [0, 0.5], face: (f) => !f.patches && f.flat > 0.5 },
  patches: { at: 20.5, mass: [1.7, 9], old: [0, 1], face: (f) => f.patches }, thrown: { at: 20, mass: [2.6, 18], old: [0, 1], face: (f) => f.thrown }, blue: { at: 20, mass: [6, 60], old: [0, 1] }, giant: { at: 27, state: 'swelling', size: [40, 400] }, ember: { at: 34, state: 'ember', size: [0, 0.31] }, pulled: { at: 24, mass: [0.5, 1.4], pair: true }, 'rainbow-bands': { at: 24, mass: [0.2, 1.3], strange: 1 }, 'rainbow-lands': { at: 24, mass: [0.2, 1.3], strange: 2 }, 'rainbow-old': { at: 42, mass: [0.1, 1.3], old: [0.6, 1], strange: 0 },
};
const FILM = ['ours-young', 'ours-middle', 'giant'];
const SECS = Number(process.env.SECS || 5);
if (mode === 'sheet' || mode === 'film' || mode === 'find') {
  const jobs = mode === 'find' ? Array.from({ length: 12 }, (_, n) => [String(n), 'find', 'new']) : mode === 'film' ? FILM.flatMap((n) => [[n, 'film', 'new']]) : Object.keys(CAST).flatMap((n) => [[n, 'still', 'new'], [n, 'still', 'today']]);
  const only = (process.env.ONLY ?? process.argv[4])?.split(',');
  const line = jobs.filter(([n]) => !only || only.includes(n));
  const next = () => { const j = line.shift(); if (j === undefined) return; const t = Date.now(); spawn(process.execPath, [__filename, folder, 'one', ...j], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) { console.log('FAILED', ...j); process.exitCode = 1; } else console.log(`${j.join(' ')}: ${((Date.now() - t) / 1000).toFixed(0)} s`); next(); }); };
  for (let k = 0; k < Number(process.env.SIDE || 6); k += 1) next();
  return;
}
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'new');
const { S, C, D, palette, ground } = K;
const NOW = K.at('starfieldplus/sun-now'), St = K.at('starfieldplus/sim'), F = K.at('starfieldplus/sun-face'), L = K.at('starfieldplus/draw-lists');
K.at('starfieldplus/sun-face-switch').SUN_FACE.on = like !== 'today';
NOW.SUNS_LIVE.on = true;
const want = CAST[name];
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (minute) => C.CYCLE_EPOCH + (N + minute / 60) * CYCLE * 60_000;
const { OMEGA_DEFAULT } = K.at('cyclical/looks');
const values = { ...OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
const { galaxy } = require('../SPARKLE/sky.cjs');
const held = fs.existsSync(FOUND) ? JSON.parse(fs.readFileSync(FOUND, 'utf8'))[name] : undefined;
const { dot } = galaxy(K, what === 'find' ? Number(name) * 23 : (held?.nth ?? 0));
now = moment(what === 'find' ? 24 : held?.minute ?? want.at);
let seed = 7;
const env = { w: W, h: H, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
const state = D.omegaEngine.init(env, values);
const go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
go(1);
D.dive(state, dot, values, env);
for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
const g = state.galaxy;
const book = NOW.livedBy(g).book;
const faceOf = (k, s) => F.faceOf((Math.imul(k + 77, 0x9e3779b1) ^ Math.round(g.systems[0].x * 64)) >>> 0, s.weight, s.old, s.state === 'ember');
const within = (v, [a, b]) => v >= a && v <= b;
const M = K.at('starfieldplus/mix');
const pairOf = (k) => g.systems[k].companions?.find((c) => c.role === 'close' && c.shows === undefined);
const fits = (want, u, k) => (want.strange === undefined ? !M.wildAt(g, g.systems[k]) : M.wildAt(g, g.systems[k]) && (want.strange === 0 || F.faceOf((Math.imul(k + 77, 0x9e3779b1) ^ Math.round(g.systems[0].x * 64)) >>> 0, u.weight, u.old, false, true).strange === want.strange)) && (!want.pair || (pairOf(k) !== undefined && F.pulledBy(g.systems[k].mass, g.systems[k].radius, pairOf(k).mass, pairOf(k).apart) > 0.7)) && !(u.state !== (want.state ?? 'shining') || (u.state === 'shining' && (u.clears > 0.02 || u.light < 1)) || (want.mass && !within(u.weight, want.mass)) || (want.old && !within(u.old, want.old)) || (want.size && !within(u.size, want.size)) || (want.face && !want.face(faceOf(k, u))));
if (what === 'find') {
  // (For each kind: the sun of this galaxy that stays so the longest, and the middle of that while. In the book's steps.)
  const out = {};
  let shine = 0, hot = 0;
  for (const [n, w] of Object.entries(CAST)) {
    let top = null;
    g.systems.forEach((s, k) => {
      const hole = Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
      if (hole < 20 || s.planets.length === 0 || ((s.companions?.length ?? 0) > 0) !== (w.pair === true)) return;
      let run = 0;
      for (let step = 330; step < 1140; step += 1) {
        if (fits(w, NOW.sunNow(book, k, step / 1200), k)) { run += 1; if (top === null || run > top.run) top = { nth: Number(name) * 23, sun: k, name: s.name, run, minute: (step - run / 2) / 20 }; } else run = 0;
      }
    });
    if (top !== null) out[n] = top;
  }
  for (let step = 360; step < 1140; step += 60) g.systems.forEach((s, k) => { const u = NOW.sunNow(book, k, step / 1200); if (u.state === 'shining') { shine += 1; if (u.weight > 1.4) hot += 1; } });
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, `find-${name}.json`), JSON.stringify(out));
  console.log(`${name}: ${Object.entries(out).map(([n, t]) => `${n} ${t.run}@${t.minute.toFixed(1)}`).join(', ')}; over 1.4 of ours: ${hot} of ${shine} shining`);
  process.exit(0);
}
// (Is there none at the minute asked for, the nearest minute there is one; and if in none of them, the next galaxy is for the caller to try: NTH.)
let best = null;
let when = held?.minute ?? want.at;
const look = () => g.systems.forEach((s, k) => {
  if (held !== undefined && held.sun !== k) return;
  const u = { ...NOW.sunNow(book, k, when / 60) };
  if (!fits(want, u, k)) return;
  const hole = Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
  const score = (hole > 30 ? 2 : 0) + (s.companions ? 0 : 1) + Math.min(1, s.planets.length / 4);
  if (best === null || score > best.score) best = { k, score, u };
});
for (let d = 0; best === null && d <= 24; d += 0.25) for (const side of [1, -1]) if (best === null && want.at + side * d > 18 && want.at + side * d < 57) { when = want.at + side * d; look(); }
if (best === null) { console.log(`NONE: ${name} at minute ${want.at} (suns: ${g.systems.length})`); process.exit(0); }
const k = best.k, s = g.systems[k];
now = moment(when);
go(8);
St.goTo(g, k, D.galaxyValues(state, values));
let zoom = 0.005;
const hold = () => { if (g.visit !== null) Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5, pitch: -0.32 }); };
for (let j = 0; j < 300; j += 1) { hold(); go(4); }
if (g.visit === null || g.visit.arrive < 1) throw new Error('not there yet');
const pixels = new Uint32Array(W * H);
const took = [];
const draw = () => { pixels.fill(0); const t = process.hrtime.bigint(); D.omegaEngine.render(state, values, pixels, palette, env); took.push(Number(process.hrtime.bigint() - t) / 1e6); };
const radius = () => { const q = L.scratch; for (let n = 0; n < q.kind.length; n += 1) if (q.kind[n] === 0 && q.which[n] === k && q.system[n] === k && q.rad[n] > 0) return q.rad[n]; return 0; };
for (let j = 0; j < 24; j += 1) { hold(); go(2); draw(); const r = radius(); if (r > 0) zoom *= Math.max(0.3, Math.min(3, r / (name === 'ember' ? 22 : want.pair ? 52 : want.state ? 84 : 74))); }
// (The clock runs from here, 60 steps a second; its skin is whole before the first picture that counts.)
const begin = moment(when);
let tick = -130;
const run = (steps) => { for (let j = 0; j < steps; j += 1) { tick += 1; now = begin + (tick * 1000) / 60; hold(); go(1); } draw(); };
for (let j = 0; j < 130; j += 1) run(1);
const bytes = () => { const b = Buffer.alloc(W * H * 3); for (let i = 0; i < pixels.length; i += 1) { const c = pixels[i] || ground; b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; } return b; };
fs.mkdirSync(folder, { recursive: true });
const u = NOW.sunHere(g, k), r = radius();
const said = { name, sun: s.name, number: k, weight: u.weight, old: u.old, state: u.state, size: u.size, minute: when, cycle: N, seed: state.seed, zoom, r, away: K.at('starfieldplus/whereabouts').galaxyCameraOf(g).focal / r, across: W / (2 * r), planets: s.planets.length, mates: s.companions?.length ?? 0 };
(async () => {
  const file = path.join(folder, `${name}-${like}`);
  if (what === 'still') await require('sharp')(bytes(), { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${file}.png`);
  else {
    took.length = 0;
    const gz = require('node:zlib').createGzip({ level: 3 }), to = fs.createWriteStream(`${file}.gz`);
    gz.pipe(to);
    for (let j = 0; j < SECS * 30; j += 1) { run(2); if (!gz.write(bytes())) await new Promise((q) => gz.once('drain', q)); }
    gz.end();
    await new Promise((q) => to.on('close', q));
  }
  const t = took.slice(-60).sort((a, b) => a - b);
  fs.writeFileSync(`${file}.json`, JSON.stringify({ ...said, ms: t[t.length >> 1] }));
  console.log(JSON.stringify({ ...said, ms: t[t.length >> 1] }, (q, v) => (typeof v === 'number' ? Number(v.toFixed(3)) : v)));
})();
