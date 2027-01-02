/*
 * NO HITCH (docs/lanes/no-hitch/BRIEF.md): OMEGA in pure Node, flown as he flies it, every picture timed. Shared by the scripts beside it.
 *   side(root, { meet, plant })   the engine of the tree at `root`, `MEET.on` set; `plant`: [file under app/lib/backdrops, from, to], put in as it is read
 *   ROADS                         the flights: each a list of legs { name, do, for: pictures }
 * A picture is one step (a sixtieth of a second) and one drawing. The clock is ours; what is made in slices reads the real one, as on the page.
 */
const fs = require('node:fs');
const path = require('node:path');

const { execFileSync } = require('node:child_process');

const HOUR = 414;
const MINUTES = 10;

/** The files under app/lib/backdrops (and what they import) of a folder, or of a commit of this repository, read out of git at once: nothing is unpacked, nothing fetched. */
const TREES = new Map();
function treeOf(root) {
  if (fs.existsSync(path.join(root, 'app', 'lib'))) return { at: path.resolve(root), has: (f) => fs.existsSync(f), read: (f) => fs.readFileSync(f, 'utf8') };
  if (TREES.has(root)) return TREES.get(root);
  const git = (args, input) => execFileSync('git', args, { cwd: path.join(__dirname, '..', '..'), input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'inherit'] });
  const names = git(['ls-tree', '-r', '--name-only', root, 'app/lib']).toString().split('\n').filter((n) => n.endsWith('.ts'));
  const out = git(['cat-file', '--batch'], names.map((n) => `${root}:${n}\n`).join(''));
  const [at, files] = [path.resolve(path.sep, 'old', root.replace(/\W/g, '-')), new Map()];
  let o = 0;
  for (const name of names) {
    const end = out.indexOf(10, o);
    const size = Number(out.subarray(o, end).toString().split(' ')[2]);
    files.set(path.join(at, ...name.split('/')), out.subarray(end + 1, end + 1 + size).toString('utf8'));
    o = end + 2 + size;
  }
  const tree = { at, has: (f) => files.has(f), read: (f) => files.get(f) };
  TREES.set(root, tree);
  return tree;
}

/** TypeScript made JavaScript, kept by what it says (in the computer's own scratch folder): a check that starts ten engines makes each file once. */
const COMPILED = path.join(require('node:os').tmpdir(), 'omega-compiled');
function compiled(ts, code, how) {
  const file = path.join(COMPILED, require('node:crypto').createHash('sha1').update(`${ts.version} ${JSON.stringify(how)} ${code}`).digest('hex'));
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const js = ts.transpileModule(code, how).outputText;
  fs.mkdirSync(COMPILED, { recursive: true });
  // (Whole or not at all: others may be reading.)
  fs.writeFileSync(`${file}.${process.pid}`, js);
  fs.renameSync(`${file}.${process.pid}`, file);
  return js;
}

function loader(root, plants = []) {
  const tree = treeOf(root);
  const ts = require(path.join(__dirname, '..', '..', 'node_modules', 'typescript'));
  const lib = path.join(tree.at, 'app', 'lib', 'backdrops');
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let text = tree.read(file).replace(/\r\n/g, '\n');
    for (const plant of plants) {
      if (path.resolve(lib, plant[0]) !== path.resolve(file)) continue;
      if (text.split(plant[1]).length !== 2) throw new Error(`a plant's line is not in ${plant[0]} exactly once: ${plant[1]}`);
      text = text.replace(plant[1], () => plant[2]);
      plant.put = true;
    }
    const js = compiled(ts, text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      return load([`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => tree.has(f)));
    };
    new Function('module', 'exports', 'require', `${js}\n//# sourceURL=${path.relative(lib, file).replace(/\\/g, '/')}`)(mod, mod.exports, req);
    return mod.exports;
  };
  return (rel) => load(path.join(lib, ...rel.split('/')));
}

function side(root, { meet = false, plants = [], f = 0.43, w = 384, h = 216, detail = 'high', before = () => {} } = {}) {
  const L = loader(root, plants);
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
  // (The one the page runs: OMEGA with WHOLE laid over it.)
  const { surveyEngine: engine } = L('cyclical/survey.ts');
  const state = engine.init(env, v);
  const me = {
    L, S, O, M, C, E, env, v, px, palette, state, cosmos: state.cosmos,
    get now() { return now; },
    set now(to) { now = to; },
    picture: () => { now += 1000 / 60; const t = performance.now(); engine.step(state, v, env); engine.render(state, v, px, palette, env); return performance.now() - t; },
    act: (name) => engine.action(state, name, v, env),
    point: (x, y, down = false) => { env.pointer = x === null ? null : { x, y, down, shift: false }; },
    /** A quick click: down now, let go after two pictures. */
    down: (x, y) => { me.point(x, y, true); engine.press(state, x, y, v, env, false); },
    click: (x, y) => me.down(x, y),
    up: () => { if (env.pointer?.down) env.pointer = { ...env.pointer, down: false }; },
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

/**
 * The roads: legs of [name, pictures (or a test of when it is over, and the most), what is done as it begins, what is done each picture]. `mark`: where he clicks.
 * `whole`: the W key, there and back, from the map and from inside a galaxy. `meeting`: the brief's four. `galaxy`: a galaxy clicked, clicked again (in), a star, another, out by ESC to the web, and home. `wheel`: in by the wheel and out by it.
 */
const ROADS = {
  meeting: (me, mark) => [
    ['the map at rest', 240],
    ['the click on a meeting and the flight', 360, () => me.click(mark.x, mark.y)],
    ['ESC, the ride lets go', 120, () => me.act('wide')],
    ['ESC again, home', 240, () => me.act('wide')],
  ],
  galaxy: (me, mark) => [
    ['the click on a galaxy, the glide', 130, () => me.click(mark.x, mark.y)],
    ['a second click, into it', [400, () => me.state.rung === 'galaxy'], () => me.click(mark.x, mark.y)],
    ['inside, coming to its star', 200],
    ['to the next star', 260, () => me.act('next')],
    ['to a far star', 260, () => me.act('unseen')],
    ['ESC, out to the web', [500, () => me.state.rung === 'cosmos'], () => me.act('wide'), (k) => { if (k > 0 && k % 90 === 0) me.act('wide'); }],
    ['ESC, home', 200, () => me.act('wide')],
  ],
  whole: (me, mark) => [
    ['WHOLE, from the map', 110, () => me.act('survey')],
    ['WHOLE again, back to the map', 110, () => me.act('survey')],
    ['a galaxy clicked, in to it', [500, () => me.state.rung === 'galaxy'], () => me.click(mark.x, mark.y), (k) => { if (k === 60) me.click(mark.x, mark.y); if (k === 62) me.up(); }],
    ['WHOLE, from inside the galaxy', 130, () => me.act('survey')],
    ['WHOLE again, back into it', 130, () => me.act('survey')],
  ],
  wheel: (me, mark) => [
    ['in by the wheel, to a galaxy', [420, () => me.state.rung === 'galaxy'], () => me.point(me.env.w / 2, me.env.h / 2), (k) => { if (k % 7 === 0) me.act('wheel-in'); }],
    ['in by the wheel, to its star', 160, () => {}, (k) => { if (k % 7 === 0 && k < 100) me.act('wheel-in'); }],
    ['out by the wheel, to the whole map', 420, () => {}, (k) => { if (k % 6 === 0) me.act('wheel-out'); }],
  ],
};
/** Flies a road; each leg's times to `took(leg, ms, k)`. A generator, a picture at a time, so that two can take turns. */
function* fly(me, road, mark, took) {
  for (const [name, pictures, begin = () => {}, each = () => {}] of ROADS[road](me, mark)) {
    const [most, over] = Array.isArray(pictures) ? pictures : [pictures, () => false];
    begin();
    for (let k = 0; k < most && !(k > 0 && over()); k += 1) {
      if (k === 2) me.up();
      each(k);
      took(name, me.picture(), k);
      yield;
    }
  }
}

/** Middle, one in twenty, worst. */
function said(list) {
  const s = [...list].sort((a, b) => a - b);
  return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]];
}
/** EVEN WHEEL off, in a tree that has it: for a claim that holds pictures along a rolled way to those of a commit from before the wheel was even (2026-12-26). It says nothing about the wheel: `check-even-wheel.cjs` does. */
const wheelOff = (L) => { try { L('even-wheel.ts').EVEN_WHEEL.on = false; } catch { /* code from before it */ } };
/** ONE BLACK HOLE (on since 1 January 2027) off: for a picture held to a commit from before it, where what is asked is of another switch. Its own pictures are `check-omega-one-hole.cjs`'s and `check-omega-black-holes.cjs`'s. */
/** What is held to main's pictures in a check of another switch: today's black holes, and today's sky inside a galaxy (EVERY SPECK A SUN off). */
const holesOff = (L) => { for (const [file, name] of [['one-hole', 'ONE_HOLE'], ['suns-switch', 'SUNS']]) try { L(`cyclical/${file}.ts`)[name].on = false; } catch { /* code from before it */ } };
/** ONE GRID FOR EVERYBODY off (`darkmatter.ts` LADDER, 2 January 2027): what is asked to be as it was before it. */
const gridOff = (L) => { try { L('cyclical/darkmatter.ts').LADDER.on = false; } catch { /* code from before it */ } };
module.exports = { ROADS, fly, loader, side, markAt, said, wheelOff, holesOff, gridOff, HOUR, MINUTES };
