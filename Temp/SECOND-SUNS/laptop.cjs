/*
 * SECOND SUNS 6: what a picture of the evening sky costs beside main's, in the same run, the two picture by picture in turns, so that a busy machine slows both.
 *   node Temp/SECOND-SUNS/laptop.cjs                      builds main's and this tree's code (12 s), then times the three places at both sizes, moving and at rest (about two minutes; nothing beside it)
 *   ... --kept            the builds of last time          --read    with the readable ground on (visitors have it off)
 *   ... --also part5      part 5's sky beside them, or any commit     --main origin/main   which one main is
 *   ... --also was       the evening's sky as it was on main (e6fb2f76), switched on too: this one's cost beside it
 *   ... --size 480x270    one size                         --place 0  one place        --rounds 3  --frames 40
 *   ... --both            the second sun given to the air with READ off too (visitors have only the first: globe.ts's `second` goes by READ), to know what it will cost the day it is
 *   ... --parts           where the time goes: this tree with one thing after another left out (`--list two`: of what a second sun costs)
 *   ... --sky-off         without a second sun in visitors' sky (`SECOND_SKY`, on here in all but main's)
 *   ... --shots           one picture of each place, each code's, into Temp/second-suns-shots
 * One run swings by some four parts in a hundred, one process against another: run it three times and take the middle.
 * The three places (cycle 200, galaxy 131268107): EN DANKOR's second world from 1.006 of its size, both suns low; the same under many clouds; EN RHEEN's second world, its one sun 5 degrees up in deep air.
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { execFileSync, spawn } = require('node:child_process');
const T = require('./stage.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes(`--${k}`);
const TMP = path.join(T.ROOT, 'Temp');

/** Part 5's sky: its files, in this branch's own last commit (its bare commit has an older `main` in it, whose suns were another age). */
const PART5 = { rev: 'b4df3223', files: ['globe.ts', 'sunair.ts'].map((f) => `app/lib/backdrops/starfieldplus/terrain/${f}`) };
/** The engine compiled from a commit (null: this tree; `part5`: PART5) into its own folder. */
function build(rev, out) {
  let cwd = T.ROOT;
  if (rev !== null) {
    cwd = path.join(TMP, `second-suns-src-${path.basename(out)}`);
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.mkdirSync(cwd, { recursive: true });
    // (Through an index of its own, so that this tree's is left alone. git alone: a worker has nothing else.)
    execFileSync('git', [`--work-tree=${cwd}`, 'checkout', rev === 'part5' ? 'HEAD' : rev === 'was' ? 'e6fb2f76' : rev, '--', 'app', 'tsconfig.json', 'package.json'], { cwd: T.ROOT, env: { ...process.env, GIT_INDEX_FILE: path.join(cwd, 'index') } });
    if (rev === 'part5') for (const f of PART5.files) fs.writeFileSync(path.join(cwd, f), execFileSync('git', ['show', `${PART5.rev}:${f}`], { cwd: T.ROOT, maxBuffer: 1e8 }));
    fs.symlinkSync(path.join(T.ROOT, 'node_modules'), path.join(cwd, 'node_modules'), 'junction');
  }
  fs.rmSync(out, { recursive: true, force: true });
  return new Promise((done, bad) => spawn(process.execPath, [require.resolve('typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', out, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd, stdio: 'inherit' })
    .on('close', (code) => { if (cwd !== T.ROOT) fs.rmSync(cwd, { recursive: true, force: true }); if (code === 0) done(); else bad(new Error(`${rev} does not compile`)); }));
}

/** One of them, loaded afresh; `patches` [[file, from, to], ...] put into its compiled code in memory. */
function open(out, patches = []) {
  for (const k of Object.keys(require.cache)) if (k.startsWith(out)) delete require.cache[k];
  const own = require.extensions['.js'];
  if (patches.length > 0) require.extensions['.js'] = (m, file) => {
    const mine = patches.filter(([f]) => file.endsWith(path.sep + f));
    if (mine.length === 0 || !file.startsWith(out)) return own(m, file);
    let text = fs.readFileSync(file, 'utf8');
    for (const [f, from, to] of mine) { if (!text.includes(from)) throw new Error(`${f} has no ${from}`); text = text.split(from).join(to); }
    return m._compile(text, file);
  };
  const M = T.open(out);
  M.at0 = (f) => require(`${out}/backdrops/starfieldplus/${f}.js`);
  M.TE = M.at0('terrain/index'); M.GR = M.at0('step-ground'); M.FIN = M.at0('terrain/finish'); M.G1 = M.at0('terrain/globe'); M.AIR = M.at0('terrain/sunair');
  require.extensions['.js'] = own;
  return M;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const PLACES = [
  { name: 'both suns low', sys: 180, world: 1, spot: 3224, way: 10, sec: 54.1 },
  { name: 'the same, many clouds', sys: 180, world: 1, spot: 3224, way: 10, sec: 54.1, clouds: 0.8 },
  { name: 'one sun, deep air', sys: 264, world: 1, up: 5, sec: 0 },
];
/** A place of a code, stood in: `frame(n, moving)` draws its nth picture and gives its milliseconds. */
function stand(M, p, W, H, read, whole = false) {
  M.FIN.READ.on = read;
  const g = M.into(200, 0.3, 11, W, H, { detail: 'high' });
  const { state, env, v, galaxy } = g;
  const system = galaxy.systems[p.sys];
  const step = () => M.D.omegaEngine.step(state, v, env);
  M.SP.goTo(galaxy, p.sys, v, p.world);
  for (let n = 0; n < 3000 && !galaxy.visit?.terrain; n += 1) { step(); if (galaxy.visit?.arrive >= 1) galaxy.visit.zoom *= 0.98; }
  const terrain = galaxy.visit.terrain;
  const t0 = M.SP.simTime(galaxy), day0 = galaxy.clock - galaxy.heldClock, air0 = galaxy.t + galaxy.heldT - galaxy.heldAir;
  // (The world time so many seconds from when it was come to, as ground.cjs has it.)
  // (`went`: the seconds of the site's gone by since: the air keeps its own pace, the suns go at a tenth of it down here, `slow` in step.ts.)
  const hour = (sec, went = 0) => {
    galaxy.heldT += galaxy.t - (t0 + sec);
    galaxy.t = t0 + sec;
    if (galaxy.simRate !== undefined) galaxy.simT = t0 + sec;
    galaxy.heldClock = galaxy.clock - (day0 + sec);
    galaxy.heldAir = galaxy.t + galaxy.heldT - air0 - p.sec - went;
  };
  const suns = () => {
    const now = M.SP.simTime(galaxy);
    const a = M.U.placeOnOrbit(system.planets[p.world], now, { x: 0, y: 0, z: 0 });
    const turn = M.GR.planetTurn(terrain.face, galaxy, p.sys, p.world);
    return [{ x: 0, y: 0, z: 0 }, ...(system.companions ?? []).map((c) => M.U.placeOnOrbit(c.orbit, now, { x: 0, y: 0, z: 0 }))].map((s) => M.GR.toPlanet(turn, ...unit([s.x - a.x, s.y - a.y, s.z - a.z])));
  };
  hour(p.sec);
  const pts = M.TE.fibonacci(6000);
  let at;
  if (p.spot !== undefined) {
    const q = [pts[p.spot * 3], pts[p.spot * 3 + 1], pts[p.spot * 3 + 2]];
    const e = unit(cross([0, 1, 0], q)), u = cross(q, e), a = (p.way / 24) * Math.PI * 2;
    at = { g: q, t: e.map((x, i) => x * Math.cos(a) + u[i] * Math.sin(a)) };
  } else {
    // (The place where its sun stands so high, the nearest to its equator; the view toward it.)
    const s = suns()[0];
    let best = 9;
    for (let n = 0; n < 6000; n += 1) {
      const q = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      const off = Math.abs((Math.asin(dot(s, q)) * 180) / Math.PI - p.up);
      if (off < 0.6 && off + Math.abs(q[1]) * 3 < best) { best = off + Math.abs(q[1]) * 3; const h = dot(s, q); at = { g: q, t: unit(s.map((x, i) => x - q[i] * h)) }; }
    }
  }
  const c = terrain.c;
  const right = cross(at.t, at.g);
  const pose = (n) => {
    // (Moving: the view turned and the land gone over, half a cell or so a picture each.)
    const a = n * 0.0016;
    const t = at.t.map((x, i) => x * Math.cos(a) + right[i] * Math.sin(a));
    const q = unit(at.g.map((x, i) => x + t[i] * n * 6e-6));
    const f = unit(t.map((x, i) => x - dot(t, q) * q[i]));
    c.g.set(q); c.gAim.set(q); c.t.set(f); c.tAim.set(f);
    c.lh = c.lhAim = Math.log(0.006); c.user = c.userAim = 0.12;
    c.gVel.fill(0); c.tVel.fill(0); c.lhVel = c.userVel = 0; c.idle = -1e9; c.held = null;
    terrain.sun = null; terrain.late = 0;
  };
  const pixels = new Uint32Array(W * H);
  const palette = T.inks(M.E);
  let ground = 0, handed = null;
  const own = M.G1.terrainDraw.own ?? M.G1.terrainDraw;
  M.G1.terrainDraw = (...a) => {
    if (p.clouds !== undefined && a[5].weather !== null) a[5] = { ...a[5], weather: { ...a[5].weather, cloud: a[5].weather.cloud.map((x) => Math.min(1, x * 0.6 + p.clouds)) } };
    // (`whole`: the ground baked by count, not by the clock: two codes' pictures to be laid beside each other.)
    if (whole) a[5] = { ...a[5], bakeMs: 1e6, now: () => 0 };
    handed = a[5];
    const was = performance.now();
    const out = own(...a);
    ground += performance.now() - was;
    return out;
  };
  M.G1.terrainDraw.own = own;
  const mine = M.G1.terrainDraw;
  const frame = (n, moving, sec = p.sec + n / 600, went = n) => {
    M.G1.terrainDraw = mine;
    M.FIN.READ.on = read;
    const k = moving ? n : 0;
    hour(sec, went / 60); pose(k); step(); pose(k); hour(sec, went / 60);
    ground = 0;
    const was = performance.now();
    M.D.omegaEngine.render(state, v, pixels, palette, env);
    return [performance.now() - was, ground];
  };
  for (let n = 0; n < 90; n += 1) frame(n / 90, false);
  const words = () => suns().map((s) => { const [u, r] = [dot(s, at.g), Math.atan2(dot(s, right), dot(s, at.t))]; return `${((Math.asin(u) * 180) / Math.PI).toFixed(1)} up ${((r * 180) / Math.PI).toFixed(0)} right`; }).join(', ');
  /** Left to itself for `n` pictures: how many seconds of the world's time and of its air go by in one second of the site's, and how far its suns go in that (degrees). */
  const free = (n) => {
    const [a, b, d] = [M.SP.simTime(galaxy), galaxy.t + galaxy.heldT - galaxy.heldAir, suns()];
    for (let k = 0; k < n; k += 1) { step(); pose(0); }
    const by = 60 / n;
    return { world: (M.SP.simTime(galaxy) - a) * by, air: (galaxy.t + galaxy.heldT - galaxy.heldAir - b) * by, suns: suns().map((s, i) => (Math.acos(Math.min(1, dot(s, d[i]))) * 180 * by) / Math.PI) };
  };
  return { free, frame, pixels, words, W, H, name: `${system.name} world ${p.world}`, handed: () => handed, M, terrain };
}
module.exports = { build, open, stand, PLACES, TMP };
if (require.main === module) (async () => {
  const codes = [['main', opt('main', 'origin/main')], ...(opt('also', '') === '' ? [] : [['also', opt('also', '')]]), ['now', null]].map(([name, rev]) => ({ name, rev, out: path.join(TMP, rev === null ? 'second-suns-out' : `second-suns-${name}`), patches: [] }));
  if (!has('kept')) { const was = Date.now(); await Promise.all(codes.map((c) => build(c.rev, c.out))); console.log(`built in ${((Date.now() - was) / 1000).toFixed(0)} s`); }
  if (has('parts')) for (const [name, ...patches] of require('./parts.cjs')[opt('list', opt('of', 'now'))]) codes.push({ name, out: codes.find((c) => c.name === (opt('of', 'now'))).out, patches });
  if (has('both')) for (const c of codes) if (c.name !== 'main') c.patches = [...c.patches, ['terrain/globe.js'.split('/').join(path.sep), 'if (second !== undefined) {\n            // (Each', 'const theirs = second ?? v.second; if (theirs !== undefined) { const second = { ...theirs, lit2: (0, two_1.eyeOf)(theirs.lit2) };\n            // (Each']];
  const mid = (v, k = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * k))];
  const sizes = opt('size', '384x216,480x270').split(',').map((s) => s.split('x').map(Number));
  const [rounds, frames] = [Number(opt('rounds', '4')), Number(opt('frames', '40'))];
  let over = 0;
  // (The evening's sky is on for visitors since 2026-12-24, so in main's own too. `--main-off`: off there, as this tool had it till 2026-12-25.)
  for (const c of codes) { c.M = open(c.out, c.patches); if (c.M.AIR.EVENING !== undefined) c.M.AIR.EVENING.on = c.name !== 'main' || !has('main-off'); if (c.M.AIR.SECOND_SKY !== undefined) c.M.AIR.SECOND_SKY.on = c.name !== 'main' && !has('sky-off'); }
  for (const [i, p] of PLACES.entries()) {
    if (opt('place', '') !== '' && !opt('place', '').split(',').map(Number).includes(i)) continue;
    for (const [W, H] of sizes) {
      const all = codes.map((c) => ({ ...c, s: stand(c.M, p, W, H, has('read')), moving: [], rest: [], groundM: [], groundR: [] }));
      if (has('shots')) {
        fs.mkdirSync(path.join(TMP, 'second-suns-shots'), { recursive: true });
        for (const c of all) { c.s.frame(0, false); T.png(path.join(TMP, 'second-suns-shots', `place-${i}-${c.name}.png`), T.rgb(c.s.pixels, W, H, 2), W * 2, H * 2); }
        console.log(i, all[0].s.name, all[0].s.words());
        continue;
      }
      // (Picture by picture in turns: whatever else the machine does slows them all alike.)
      for (const moving of [true, false]) for (let n = 0; n < rounds * frames + 30; n += 1) for (const c of n % 2 === 0 ? all : [...all].reverse()) {
        const t = c.s.frame(n % 240, moving, undefined, n);
        if (n < 30) continue;
        c[moving ? 'moving' : 'rest'].push(t[0]);
        c[moving ? 'groundM' : 'groundR'].push(t[1]);
      }
      const base = all[0];
      console.log(`${all[0].s.name}, ${p.name}, ${W}x${H}${has('read') ? ', READ on' : ''}`);
      for (const c of all) {
        const say = (key, g) => `${mid(c[key]).toFixed(1).padStart(5)} ms (${(100 * (mid(c[key]) / mid(base[key]) - 1)).toFixed(0).padStart(3)}%; ground alone ${mid(c[g]).toFixed(1)}; one in 20 over ${mid(c[key], 0.95).toFixed(1)}, ${c[key].filter((x) => x > 2 * mid(c[key])).length} of ${c[key].length} over twice it, the most ${Math.max(...c[key]).toFixed(1)})`;
        console.log(`   ${c.name.padEnd(22)} moving ${say('moving', 'groundM')}   at rest ${say('rest', 'groundR')}`);
        if (c.name === 'now') for (const key of ['moving', 'rest']) {
          // (A picture over twice the middle one that main's own same picture is not nearly as dear as: the sky's doing, not new land being made ready or the machine's.)
          const own = c[key].filter((x, n) => x > 2 * mid(c[key]) && base[key][n] < 1.5 * mid(base[key])).length;
          if (own > 0) console.log(`   (${own} of them, ${key}, where main's same picture was not dear)`);
          if (mid(c[key]) > 1.15 * mid(base[key])) over += 1;
        }
      }
    }
  }
  if (!has('shots')) console.log(over === 0 ? 'laptop: every place within 15% of main’s' : `laptop: ${over} over the bar (15% over main’s middle one)`);
})();
