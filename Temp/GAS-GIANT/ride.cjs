/**
 * RIDING LOW OVER A GAS GIANT: galaxy 1, sun 0, planet 1, STORM VOREL ridden, 600 x 323, DETAIL HIGH: the slowest view we know.
 *   node Temp/GAS-GIANT/ride.cjs profile [tree]              where the time goes: by function, and the dearest lines
 *   node Temp/GAS-GIANT/ride.cjs time <old tree> [pictures]  old, new, old again, a picture of each in turns (ms)
 *   node Temp/GAS-GIANT/ride.cjs table <old tree> [pictures] the same for five views at DOT SIZE 4 and 5 (Luke's 2400 x 1290): this one, and a giant between two suns
 *                                                         (QUODRA YUOS's third world, galaxy 1940073163, cycle 200, 4 minutes after its sun is caught; second suns on while timed)
 *   node Temp/GAS-GIANT/ride.cjs same <old tree>             every cell of old and new, riding, rolling out and by night
 *   node Temp/GAS-GIANT/ride.cjs painters <old tree> [how many]   the two painters (bands, clouds) asked for planets of every kind, cell for cell
 * A tree is a commit (its `app/lib` is taken out of git), or a folder that holds `app/lib`; this one when left out. One process, no browser. Speed: never on SERVER.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
// (`TREE`: another folder than this one as the new.)
const ROOT = process.env.TREE ? path.resolve(process.env.TREE) : path.join(__dirname, '..', '..');
const SIZE = Number(process.env.SIZE ?? 4);
const ENV = { w: Math.ceil(2400 / SIZE), h: Math.ceil(1290 / SIZE), pointer: null, solids: [], random: () => 0.5 };

/** The sky of `tree`, compiled into its own folder (so a profile names its files), with a clock of its own. */
function sky(tree) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gas-ride-'));
  process.on('exit', () => fs.rmSync(out, { recursive: true, force: true }));
  const base = path.join(tree, 'app', 'lib', 'backdrops');
  const done = new Set();
  const found = (p) => [`${p}.ts`, path.join(p, 'index.ts'), p].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  const go = (file) => {
    if (done.has(file)) return;
    done.add(file);
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2022', esModuleInterop: true } }).outputText;
    const to = path.join(out, 'lib', path.relative(path.join(tree, 'app', 'lib'), file)).replace(/\.ts$/, '.js');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) { const next = found(path.resolve(path.dirname(file), m[1])); if (next !== undefined && next.endsWith('.ts')) go(next); }
  };
  for (const f of ['cyclical/dive.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts']) go(path.join(base, f));
  const at = (f) => require(path.join(out, 'lib', 'backdrops', `${f}.js`));
  const def = Object.values(at('cyclical/def')).find((one) => one?.id === 'cyclical' && one.defaults !== undefined);
  const E = at('engine');
  // (The universe's hour stands still, or two runs are not of one sky: minute 24, or `MINUTE`. Early and late its empty sky has a light of its own.)
  const C = at('cyclical/cycle');
  at('cyclical/sim').CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (420 + Number(process.env.MINUTE ?? 24) / 60) * 3_600_000;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  return { out: path.join(out, 'lib'), at, engine: at('cyclical/dive').omegaEngine, values: at('knobs').parseValues(def, { ...def.defaults, detail: 'high', minutes: 60 }), palette, pixels: new Uint32Array(ENV.w * ENV.h) };
}
const SCENE = { galaxy: 1, bodies: [], sky: { web: null, galaxy: { t: 100, along: 0, dot: -1, place: { stage: 'burning', age: 0.4, years: 5e9 }, visit: { system: 0, planet: 1, yaw: 0, pitch: 0, zoom: 1 }, hold: null, systems: [], moving: [], layout: 2 } } };
/** At the planet, three rolls in, on the back of STORM VOREL. */
function ride(K) {
  const { engine, values } = K;
  const s = engine.init(ENV, values);
  engine.action(s, `scene-load|${JSON.stringify(SCENE)}`, values, ENV);
  const step = (n) => { for (let k = 0; k < n; k += 1) engine.step(s, values, ENV); };
  step(600);
  for (let k = 0; k < 3; k += 1) { engine.action(s, 'zoom-in', values, ENV); step(40); }
  const strong = [...s.galaxy.storms.list].find((one) => one.name === 'VOREL') ?? s.galaxy.storms.list[0];
  engine.action(s, `storm:${strong.name}`, values, ENV);
  step(700);
  if (s.galaxy.storms.ride === null) throw new Error('not riding');
  return { s, step, name: strong.name, draw: () => { engine.render(s, values, K.pixels, K.palette, ENV); return K.pixels; }, marks: () => engine.marks?.(s, values, ENV) };
}
/** QUODRA YUOS's third world, its first sun on one side and the caught one on the other. `how`: 'whole' (all of it in view), 'fills' (the screen) or 'low' (over its cloud tops). */
function between(K, how) {
  const T = require('../SECOND-SUNS/stage.cjs');
  const M = T.open(K.out);
  Object.assign(M.F.BRIEF, { pass: true, caught: true });
  const e = M.into(200, 0.3, 55).live.events.find((one) => one.kind === 'caught');
  if (Math.abs(e.at - 0.477) > 0.001) throw new Error(`another sun is caught there now (${e.at})`);
  const from = 240 - 14;
  const g = M.into(200, e.at + from / 3600, 55, ENV.w, ENV.h, { detail: 'high' });
  const { state, env, v, galaxy } = g;
  let t = from;
  const step = (n) => { for (let k = 0; k < n; k += 1) { M.at(200, e.at + (t += 1 / 60) / 3600); M.D.omegaEngine.step(state, v, env); } };
  M.SP.goTo(galaxy, e.system, v, 2);
  step(840);
  const close = K.at('starfieldplus/closeup'), giants = K.at('starfieldplus/giants');
  const { bandedDisc } = close, { cloudTops } = giants;
  let [r, tops, two] = [0, 0, false];
  close.bandedDisc = (...a) => { r = Math.max(r, a[5]); two ||= a[19] !== undefined; bandedDisc(...a); };
  giants.cloudTops = (...a) => { tops += 1; two ||= a[8].two !== undefined; cloudTops(...a); };
  const pixels = new Uint32Array(ENV.w * ENV.h), palette = T.inks(M.E);
  const draw = () => { M.D.omegaEngine.render(state, v, pixels, palette, env); return pixels; };
  const there = () => { [r, tops] = [0, 0]; draw(); return how === 'whole' ? r > 0 : how === 'fills' ? r > ENV.w * 0.62 && r < ENV.w * 1.2 : tops > 0 && r === 0; };
  let rolls = 0;
  while (!there()) { if ((rolls += 1) > 80) throw new Error(`never ${how}: ${r}`); M.D.omegaEngine.action(state, 'zoom-in', v, env); step(20); }
  step(120);
  draw();
  const name = `${how}, radius ${r.toFixed(0)}${tops > 0 ? ', its cloud tops' : ''}${two ? ', two suns' : ', one sun'}`;
  close.bandedDisc = bandedDisc;
  giants.cloudTops = cloudTops;
  return { s: state, step, name, draw, marks: () => {} };
}
module.exports = { sky, ride, between, ENV, ROOT };
if (require.main !== module) return;

const [mode, treeArg, count, placeArg] = process.argv.slice(2);
// (`time <old> <pictures> fills`: the place as a word too, where a queue hands on no environment.)
if (placeArg !== undefined) process.env.PLACE = placeArg;
/** The folder of a tree: a commit's `app/lib`, file by file through git (a worker's queue sends a step only where it knows every program it starts). */
function treeOf(name) {
  if (name === undefined || fs.existsSync(path.join(path.resolve(name), 'app', 'lib'))) return name;
  const { execFileSync } = require('node:child_process');
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'gas-ride-old-'));
  process.on('exit', () => fs.rmSync(to, { recursive: true, force: true }));
  for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', name, '--', 'app/lib'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((one) => /\.ts$/.test(one) || (/\.json$/.test(one) && one.includes('/life/')))) {
    fs.mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
    fs.writeFileSync(path.join(to, file), execFileSync('git', ['show', `${name}:${file}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }));
  }
  return to;
}
const tree = treeOf(treeArg);
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
if (mode === 'profile') {
  const K = sky(path.resolve(tree ?? ROOT));
  const R = ride(K);
  for (let n = 0; n < 80; n += 1) { R.step(1); R.draw(); }
  const inspector = require('node:inspector');
  const session = new inspector.Session();
  session.connect();
  const post = (method, params) => new Promise((yes, no) => session.post(method, params, (error, got) => (error ? no(error) : yes(got))));
  (async () => {
    await post('Profiler.enable');
    await post('Profiler.setSamplingInterval', { interval: 200 });
    await post('Profiler.start');
    const PICTURES = 240, whole = [];
    for (let n = 0; n < PICTURES; n += 1) { const a = process.hrtime.bigint(); R.step(1); R.draw(); R.marks(); whole.push(Number(process.hrtime.bigint() - a) / 1e6); }
    const { profile } = await post('Profiler.stop');
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map(), under = new Map(), lines = new Map();
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const nameOf = (n) => `${n.callFrame.functionName || '(top)'} ${path.basename(n.callFrame.url)}:${n.callFrame.lineNumber + 1}`;
    const total = profile.samples.length;
    profile.samples.forEach((id) => {
      self.set(nameOf(byId.get(id)), (self.get(nameOf(byId.get(id))) ?? 0) + 1);
      const seen = new Set();
      for (let at = id; at !== undefined; at = parent.get(at)) { const name = nameOf(byId.get(at)); if (!seen.has(name)) { seen.add(name); under.set(name, (under.get(name) ?? 0) + 1); } }
    });
    for (const n of profile.nodes) for (const t of n.positionTicks ?? []) { const key = `${n.callFrame.url}|${t.line}`; lines.set(key, (lines.get(key) ?? 0) + t.ticks); }
    const mean = whole.reduce((a, b) => a + b, 0) / whole.length;
    const ms = (n) => ((n / total) * mean).toFixed(2).padStart(6);
    console.log(`riding ${R.name}: ${middle(whole).toFixed(2)} ms a picture in the middle, ${mean.toFixed(2)} on average (${os.cpus()[0].model})`);
    console.log('  itself (ms a picture)'); for (const [name, n] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`  ${ms(n)}  ${name}`);
    console.log('  with all it calls'); for (const [name, n] of [...under].sort((a, b) => b[1] - a[1]).slice(0, 34)) console.log(`  ${ms(n)}  ${name}`);
    console.log('  the dearest lines');
    for (const [key, n] of [...lines].sort((a, b) => b[1] - a[1]).slice(0, 34)) { const [url, line] = key.split('|'); let text = ''; try { text = fs.readFileSync(url.replace(/^file:\/\/\/?/, process.platform === 'win32' ? '' : '/'), 'utf8').split('\n')[Number(line) - 1].trim().slice(0, 150); } catch { /* the engine's own */ } console.log(`  ${ms(n)}  ${path.basename(url)}:${line}  ${text}`); }
  })();
} else if (mode === 'table') {
  const { execFileSync } = require('node:child_process');
  const old = path.resolve(tree);
  for (const size of [4, 5]) for (const place of ['ride', 'whole', 'fills', 'low']) console.log(execFileSync(process.execPath, [__filename, 'time', old, String(count ?? 240)], { encoding: 'utf8', env: { ...process.env, SIZE: String(size), PLACE: place } }).trim().replace(/^/, `DOT SIZE ${size}: `));
} else if (mode === 'time') {
  const PICTURES = Number(count ?? 400);
  const all = [path.resolve(tree), ROOT, path.resolve(tree)].map((t) => { const K = sky(t); const place = process.env.PLACE ?? 'ride'; return { K, R: place === 'ride' ? ride(K) : between(K, place) }; });
  const took = [[], [], []];
  for (let n = 0; n < PICTURES + 80; n += 1) for (let turn = 0; turn < 3; turn += 1) {
    const k = (n + turn) % 3;
    const a = process.hrtime.bigint();
    all[k].R.step(1); all[k].R.draw(); all[k].R.marks();
    if (n >= 80) took[k].push(Number(process.hrtime.bigint() - a) / 1e6);
  }
  const slow = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.95)];
  const less = (k) => middle(took[k].map((v, n) => v - took[0][n]));
  console.log(`${(process.env.PLACE ?? 'ride') === 'ride' ? 'riding ' : ''}${all[1].R.name} on ${os.cpus()[0].model}, ${PICTURES} pictures: old ${middle(took[0]).toFixed(2)}, NEW ${middle(took[1]).toFixed(2)}, old again ${middle(took[2]).toFixed(2)} ms (one in twenty slower than ${took.map((l) => slow(l).toFixed(2)).join(' / ')}); new less old ${less(1).toFixed(2)}, old less old ${less(2).toFixed(2)}`);
} else if (mode === 'same') {
  // (The clock is held, and moves with the steps alone, the same for both: some of the sky does as much as it has time for, and main itself differed from main.)
  let ticks = 0;
  performance.now = () => 1000 + ticks * 16;
  Date.now = () => 1.8e12 + ticks * 16;
  const two = [path.resolve(tree), ROOT].map((t) => {
    ticks = 0;
    const K = sky(t);
    const { step } = K.engine;
    const mine = { ticks: 0 };
    K.engine.step = (...a) => { mine.ticks += 1; ticks = mine.ticks; return step(...a); };
    return { K, R: ride(K) };
  });
  let [pictures, off, worst] = [0, 0, 0];
  const compare = (what) => { const [a, b] = two.map((t) => t.R.draw()); let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; pictures += 1; if (n > 0) { off += 1; worst = Math.max(worst, n); if (off <= 12) console.log(`  ${what}: ${n} cells differ`); } };
  const both = (fn) => two.forEach(fn);
  for (let n = 0; n < 90; n += 1) { both((t) => t.R.step(7)); compare(`riding, picture ${n}`); }
  for (const [act, times] of [['zoom-in', 3], ['zoom-out', 9]]) for (let k = 0; k < times; k += 1) { both((t) => t.K.engine.action(t.R.s, act, t.K.values, ENV)); for (let n = 0; n < 6; n += 1) { both((t) => t.R.step(5)); compare(`${act} ${k}, ${n}`); } }
  for (let turn = 0; turn < 14; turn += 1) { both((t) => { const { visit } = t.R.s.galaxy; if (visit !== null) { visit.yaw += 0.45; visit.pitch = Math.max(-1.2, Math.min(1.2, (turn % 5) * 0.4 - 0.8)); } t.R.step(3); }); compare(`turned ${turn}`); }
  console.log(`${pictures} pictures, ${off} differ${off > 0 ? `, by ${worst} cells at the most` : ''}`);
  process.exitCode = off > 0 ? 1 : 0;
} else if (mode === 'painters') {
  const [A, B] = [path.resolve(tree), ROOT].map((t) => sky(t).at('starfieldplus/closeup'));
  let x = 12345;
  const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const way = () => { const v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]; const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const [w, h] = [160, 90];
  const ink = () => (0xff000000 | (rnd() * 0xffffff)) >>> 0;
  let [off, kinds] = [0, {}];
  const N = Number(count ?? 3000);
  for (let n = 0; n < N; n += 1) {
    const r = rnd() < 0.4 ? 6 + rnd() * 40 : 40 + rnd() * 900;
    const [cx, cy] = [rnd() * w, rnd() < 0.5 ? rnd() * h : r * 0.9 + rnd() * h];
    const [l1, l2, a, b] = [way(), way(), way(), way()];
    // (A true frame: three ways at right angles.)
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const q = b.map((v, i) => v - a[i] * dot), ql = Math.hypot(...q) || 1, u = q.map((v) => v / ql);
    const c = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
    const frame = rnd() < 0.85 ? Float32Array.from([...a, ...u, ...c]) : undefined;
    const cap = rnd() < 0.6 ? 0.05 + rnd() * 1.4 : Math.PI / 2;
    const two = rnd() < 0.25 ? { x: l2[0], y: l2[1], z: l2[2], cut1: rnd() * 0.3, cut2: rnd() * 0.3, lit1: rnd() < 0.5 ? 1 : 0.4 + rnd() * 0.6, lit2: rnd() < 0.3 ? 1 : 0.2 + rnd() * 0.8, ink: ink() } : undefined;
    const bands = rnd() < 0.7 ? Math.floor(rnd() * 14) : 0;
    const air = rnd() < 0.7 ? [0.008, 0.017, 0.03 + rnd() * 0.03][Math.floor(rnd() * 3)] : 0;
    const [colour, night, white, tilt, spin, which] = [ink(), ink(), ink(), rnd() * 3 - 1.5, rnd() * 4000 - 2000, Math.floor(rnd() * 4000)];
    const grid = (many) => Float32Array.from({ length: 32 * 64 }, () => Math.max(0, rnd() * 1.4 - many));
    const [cloud, storm, sunAt] = [grid(0.4), grid(0.9), rnd() * 6.28];
    const under = Uint32Array.from({ length: w * h }, () => (rnd() < 0.1 ? ink() : 0));
    const drawn = [A, B].map((C) => {
      const px = under.slice();
      C.bandedDisc(px, w, h, cx, cy, r, ...l1, colour, night, bands, tilt, spin, which, white, air, cap, frame, two);
      const banded = px.slice();
      C.cloudDisc(px, w, h, cx, cy, r, ...l1, colour, night, white, bands > 0 ? tilt : 0, cap, cloud, storm, 32, 64, sunAt, frame, two);
      return [banded, px];
    });
    const kind = `${frame === undefined ? 'old way' : 'its frame'}, ${bands > 0 ? 'bands' : 'patches'}`;
    kinds[kind] = (kinds[kind] ?? 0) + 1;
    for (const part of [0, 1]) if (drawn[0][part].some((v, i) => v !== drawn[1][part][i])) { off += 1; if (off < 9) console.log(`  planet ${n} (${kind}, r ${r.toFixed(0)}, cap ${cap.toFixed(2)}, air ${air}, two ${two !== undefined}): the ${part === 0 ? 'bands' : 'clouds'} differ in ${drawn[0][part].reduce((m, v, i) => m + (v !== drawn[1][part][i] ? 1 : 0), 0)} cells`); }
  }
  console.log(`${N} planets (${Object.entries(kinds).map(([k, n]) => `${k}: ${n}`).join('; ')}), ${off} differ`);
  process.exitCode = off > 0 ? 1 : 0;
}
