/*
 * NO HITCH (docs/lanes/no-hitch/BRIEF.md): OMEGA in pure Node, flown as he flies it, every picture timed. Shared by the scripts beside it.
 *   side(root, { meet, plant })   the engine of the tree at `root`, `MEET.on` set; `plant`: [file under app/lib/backdrops, from, to], put in as it is read
 *   ROADS                         the flights: each a list of legs { name, do, for: pictures }
 * A picture is one step (a sixtieth of a second) and one drawing. The clock is ours; what is made in slices reads the real one, as on the page.
 */
const fs = require('node:fs');
const path = require('node:path');

const HOUR = 414;
const MINUTES = 10;

function loader(root, plants = []) {
  const ts = require(path.join(__dirname, '..', '..', 'node_modules', 'typescript'));
  const lib = path.join(root, 'app', 'lib', 'backdrops');
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const plant of plants) {
      if (path.resolve(lib, plant[0]) !== path.resolve(file)) continue;
      if (text.split(plant[1]).length !== 2) throw new Error(`a plant's line is not in ${plant[0]} exactly once: ${plant[1]}`);
      text = text.replace(plant[1], () => plant[2]);
      plant.put = true;
    }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      return load([`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f)));
    };
    new Function('module', 'exports', 'require', `${js}\n//# sourceURL=${path.relative(lib, file).replace(/\\/g, '/')}`)(mod, mod.exports, req);
    return mod.exports;
  };
  return (rel) => load(path.join(lib, ...rel.split('/')));
}

function side(root, { meet = false, plants = [], f = 0.43, w = 384, h = 216, detail = 'high', before = () => {} } = {}) {
  const L = loader(path.resolve(root), plants);
  const [E, S, O, C, M] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'cyclical/pair-map.ts'].map(L);
  M.MEET.on = meet;
  S.AUTO.on = false;
  let now = C.CYCLE_EPOCH + (HOUR + f) * MINUTES * 60_000;
  S.CYCLICAL_CLOCK.now = () => now;
  const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { cell: 5, detail, readout: 'off', minutes: MINUTES });
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(26, 21, 37) };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const px = new Uint32Array(w * h);
  before(L);
  const state = O.omegaEngine.init(env, v);
  const me = {
    L, S, O, M, C, E, env, v, px, palette, state, cosmos: state.cosmos,
    get now() { return now; },
    set now(to) { now = to; },
    picture: () => { now += 1000 / 60; const t = performance.now(); O.omegaEngine.step(state, v, env); O.omegaEngine.render(state, v, px, palette, env); return performance.now() - t; },
    act: (name) => O.omegaEngine.action(state, name, v, env),
    point: (x, y, down = false) => { env.pointer = x === null ? null : { x, y, down, shift: false }; },
    /** A quick click: down now, let go after two pictures. */
    down: (x, y) => { me.point(x, y, true); O.omegaEngine.press(state, x, y, v, env, false); },
    up: () => { env.pointer = { ...env.pointer, down: false }; },
  };
  return me;
}

/** The meeting he clicks: the mark nearest the middle of the home map (told by an engine of its own, so that all sides click the same cell). */
function markAt(root, f, size = {}) {
  const me = side(root, { meet: true, f, ...size });
  for (let k = 0; k < 400 && me.M.marksShown(me.cosmos).length === 0; k += 1) me.picture();
  for (let k = 0; k < 30; k += 1) me.picture();
  const [mark] = [...me.M.marksShown(me.cosmos)].sort((a, b) => Math.hypot(a.x - me.env.w / 2, a.y - me.env.h / 2) - Math.hypot(b.x - me.env.w / 2, b.y - me.env.h / 2));
  if (mark === undefined) throw new Error('no meeting is marked at this moment');
  return { x: mark.x, y: mark.y, host: mark.meet.host, r: mark.r };
}

/** Middle, one in twenty, worst. */
function said(list) {
  const s = [...list].sort((a, b) => a - b);
  return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]];
}
module.exports = { loader, side, markAt, said, HOUR, MINUTES };
