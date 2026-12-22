/**
 * RIDING LOW OVER A GAS GIANT: galaxy 1, sun 0, planet 1, its strongest storm ridden (STORM VOREL), 600 x 323, DETAIL HIGH: the slowest view we know.
 *   node Temp/GAS-GIANT/ride.cjs profile [tree]              where the time goes: by function, and the dearest lines
 *   node Temp/GAS-GIANT/ride.cjs time <old tree> [pictures]  old, new, old again, a picture of each in turns (ms)
 *   node Temp/GAS-GIANT/ride.cjs same <old tree>             every cell of old and new, riding, rolling out and by night
 * A tree is a folder that holds `app/lib` (`git archive <sha> app/lib | tar -x -C <folder>`); this one when left out. One process, no browser. Speed: never on SERVER.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const ENV = { w: 600, h: 323, pointer: null, solids: [], random: () => 0.5 };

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
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  return { at, engine: at('cyclical/dive').omegaEngine, values: at('knobs').parseValues(def, { ...def.defaults, detail: 'high', minutes: 60 }), palette, pixels: new Uint32Array(ENV.w * ENV.h) };
}
const SCENE = { galaxy: 1, bodies: [], sky: { web: null, galaxy: { t: 100, along: 0, dot: -1, place: { stage: 'burning', age: 0.4, years: 5e9 }, visit: { system: 0, planet: 1, yaw: 0, pitch: 0, zoom: 1 }, hold: null, systems: [], moving: [], layout: 2 } } };
/** At the planet, three rolls in, on the back of its strongest storm. */
function ride(K) {
  const { engine, values } = K;
  const s = engine.init(ENV, values);
  engine.action(s, `scene-load|${JSON.stringify(SCENE)}`, values, ENV);
  const step = (n) => { for (let k = 0; k < n; k += 1) engine.step(s, values, ENV); };
  step(600);
  for (let k = 0; k < 3; k += 1) { engine.action(s, 'zoom-in', values, ENV); step(40); }
  const strong = [...s.galaxy.storms.list].filter((one) => !one.over && one.light > 0).sort((a, b) => b.top - a.top)[0];
  engine.action(s, `storm:${strong.name}`, values, ENV);
  step(700);
  if (s.galaxy.storms.ride === null) throw new Error('not riding');
  return { s, step, name: strong.name, draw: () => { engine.render(s, values, K.pixels, K.palette, ENV); return K.pixels; }, marks: () => engine.marks?.(s, values, ENV) };
}
module.exports = { sky, ride, ENV, ROOT };
if (require.main !== module) return;

const [mode, tree, count] = process.argv.slice(2);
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
} else if (mode === 'time') {
  const PICTURES = Number(count ?? 400);
  const all = [path.resolve(tree), ROOT, path.resolve(tree)].map((t) => { const K = sky(t); return { K, R: ride(K) }; });
  const took = [[], [], []];
  for (let n = 0; n < PICTURES + 80; n += 1) for (let turn = 0; turn < 3; turn += 1) {
    const k = (n + turn) % 3;
    const a = process.hrtime.bigint();
    all[k].R.step(1); all[k].R.draw(); all[k].R.marks();
    if (n >= 80) took[k].push(Number(process.hrtime.bigint() - a) / 1e6);
  }
  const slow = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.95)];
  const less = (k) => middle(took[k].map((v, n) => v - took[0][n]));
  console.log(`riding ${all[1].R.name} on ${os.cpus()[0].model}, ${PICTURES} pictures: old ${middle(took[0]).toFixed(2)}, NEW ${middle(took[1]).toFixed(2)}, old again ${middle(took[2]).toFixed(2)} ms (one in twenty slower than ${took.map((l) => slow(l).toFixed(2)).join(' / ')}); new less old ${less(1).toFixed(2)}, old less old ${less(2).toFixed(2)}`);
} else if (mode === 'same') {
  const two = [path.resolve(tree), ROOT].map((t) => { const K = sky(t); return { K, R: ride(K) }; });
  let [pictures, off, worst] = [0, 0, 0];
  const compare = (what) => { const [a, b] = two.map((t) => t.R.draw()); let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; pictures += 1; if (n > 0) { off += 1; worst = Math.max(worst, n); if (off <= 12) console.log(`  ${what}: ${n} cells differ`); } };
  const both = (fn) => two.forEach(fn);
  for (let n = 0; n < 90; n += 1) { both((t) => t.R.step(7)); compare(`riding, picture ${n}`); }
  for (const [act, times] of [['zoom-in', 3], ['zoom-out', 9]]) for (let k = 0; k < times; k += 1) { both((t) => t.K.engine.action(t.R.s, act, t.K.values, ENV)); for (let n = 0; n < 6; n += 1) { both((t) => t.R.step(5)); compare(`${act} ${k}, ${n}`); } }
  for (let turn = 0; turn < 14; turn += 1) { both((t) => { const { visit } = t.R.s.galaxy; if (visit !== null) { visit.yaw += 0.45; visit.pitch = Math.max(-1.2, Math.min(1.2, (turn % 5) * 0.4 - 0.8)); } t.R.step(3); }); compare(`turned ${turn}`); }
  console.log(`${pictures} pictures, ${off} differ${off > 0 ? `, by ${worst} cells at the most` : ''}`);
  process.exitCode = off > 0 ? 1 : 0;
}
