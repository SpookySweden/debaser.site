#!/usr/bin/env node
/*
 * GALAXIES MEET ON THE MAP: what it costs, for the laptop to say (docs/lanes/galaxies-meet-map/BRIEF.md). In pure Node (a browser adds its own drawing).
 *   node Temp/galaxies-meet-map/laptop.cjs                    this tree with the switch on, against `main` (its app/lib/backdrops taken out of git; origin/main)
 *       --against <commit or folder>    --sizes 4,5    --screen 1920x1080    --frames 240    --only one-near,three-far
 * The map with one pair near and far, with three near and far, ridden (`ride`), and near while a pair's grains are being made (`making`). Old and new take turns, 30 pictures each,
 * each picture one minute-by-minute second of the page (two steps, one picture). Says the middle picture and the slow one (1 in 20 is slower), ms. It judges nothing.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv[i + 1]; };
const PLACES = {
  // hour, minute's share of it, which of its meetings, zoom of the host
  'one-near': [412, 0.4353, 8, 38],
  'one-far': [412, 0.4353, 8, 4],
  'three-near': [387, 0.49, 7, 17],
  'three-far': [387, 0.49, 7, 5],
  // Ridden, as near as the ride goes, as the two fall together; `main` looks at the same place from its own nearest.
  ride: [414, 0.445, 5, 30],
  making: [412, 0.4353, 8, 38],
};
const [sw, sh] = opt('--screen', '1920x1080').split('x').map(Number);
const frames = Math.max(60, Number(opt('--frames', 240)) || 240);

function loader(root) {
  const ts = require('typescript');
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); return load([`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f))); };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  return (rel) => load(path.join(root, 'app', 'lib', 'backdrops', ...rel.split('/')));
}

function side(root, on, place, size) {
  const L = loader(root);
  const [E, S, O, C] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts'].map(L);
  const M = on ? L('cyclical/pair-map.ts') : null;
  if (M) M.MEET.on = true;
  S.AUTO.on = false;
  const [hour, f, pick, zoom] = PLACES[place];
  const start = C.CYCLE_EPOCH + hour * 3_600_000;
  let now = start + f * 3_600_000;
  S.CYCLICAL_CLOCK.now = () => now;
  const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { cell: size, detail: 'high', readout: 'off' });
  const [w, h] = [Math.ceil(sw / size), Math.ceil(sh / size)];
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(26, 21, 37) };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const px = new Uint32Array(w * h);
  const state = O.omegaEngine.init(env, v);
  const c = state.cosmos;
  O.omegaEngine.step(state, v, env);
  const me = {
    M, state, c,
    host: () => { const was = now; now = start + 0.85 * 3_600_000; O.omegaEngine.step(state, v, env); const m = M.pairsAt(c).list[pick]; now = was; O.omegaEngine.step(state, v, env); return m; },
    look: (cam) => { c.root.cam = { ...cam }; c.root.camTo = { ...cam }; },
    camera: (dot) => S.camForDot(c, dot, zoom, w / 2, h / 2, env),
    ride: (meet) => { M.rideArm(c, meet); M.rideTake(c, true, env); for (let q = 0; q < 200; q += 1) { now += 1000 / 120; O.omegaEngine.step(state, v, env); } },
    picture: () => { const t = performance.now(); for (let q = 0; q < 2; q += 1) { now += 1000 / 120; O.omegaEngine.step(state, v, env); } O.omegaEngine.render(state, v, px, palette, env); return performance.now() - t; },
  };
  return me;
}

function one(place, size, main) {
  const fresh = side(ROOT, true, place, size);
  const old = side(main, false, place, size);
  const meet = fresh.host();
  const cam = fresh.camera(meet.host);
  fresh.look(cam);
  old.look(cam);
  if (place === 'ride') fresh.ride(meet);
  const ready = () => fresh.M.pairsAt(fresh.c).list.filter((m) => m.come === 1).length;
  if (place !== 'making') for (let k = 0; k < 900 && ready() < (place === 'three-near' ? 3 : place === 'one-near' || place === 'ride' ? 1 : 0); k += 1) fresh.picture();
  for (let k = 0; k < 60; k += 1) { if (place !== 'making') fresh.picture(); old.picture(); }
  const took = { fresh: [], old: [] };
  while (took.fresh.length < frames) {
    for (let k = 0; k < 30; k += 1) {
      if (place === 'making' && meet.pair !== null) { meet.pair = null; meet.come = 0; meet.wait = 0; }
      took.fresh.push(fresh.picture());
    }
    for (let k = 0; k < 30; k += 1) took.old.push(old.picture());
  }
  const said = (list) => { const s = [...list].sort((a, b) => a - b); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)]].map((x) => x.toFixed(1).padStart(5)); };
  const [a, b] = [said(took.fresh), said(took.old)];
  console.log(`${place.padEnd(11)} DOT SIZE ${size}   new ${a[0]} (slow ${a[1]})   main ${b[0]} (slow ${b[1]})   ${ready()} in grains`);
}

if (argv[0] === '--one') one(argv[1], Number(argv[2]), argv[3]);
else {
  let main = opt('--against', 'origin/main');
  let made = null;
  if (!fs.existsSync(path.join(main, 'app', 'lib'))) {
    made = fs.mkdtempSync(path.join(os.tmpdir(), 'meet-main-'));
    execFileSync('tar', ['-x', '-C', made], { input: execFileSync('git', ['archive', main, 'app/lib'], { cwd: ROOT, maxBuffer: 1 << 30 }) });
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(made, 'node_modules'), 'junction');
    main = made;
  }
  try {
    for (const size of opt('--sizes', '4,5').split(',')) for (const place of opt('--only', Object.keys(PLACES).join(',')).split(',')) {
      const r = spawnSync(process.execPath, [__filename, '--one', place, size, path.resolve(main), ...argv], { encoding: 'utf8' });
      process.stdout.write(r.status === 0 ? r.stdout : `${place} ${size}: failed\n${r.stderr.slice(0, 800)}\n`);
    }
  } finally {
    // (Only the folder it made itself.)
    if (made !== null) { fs.unlinkSync(path.join(made, 'node_modules')); fs.rmSync(made, { recursive: true, force: true }); }
  }
}
