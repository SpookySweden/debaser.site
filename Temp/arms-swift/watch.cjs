/**
 * ARMS SWIFT's stopwatch. Two clocks: WITHIN a picture time runs truly; BETWEEN two pictures it is told (so many ms a picture), so that what goes by the clock (the clouds' coming, the helpers, the governors) goes as it does on the page however slow this
 * machine is. And the parts by name: each function handed over from one file to another, and each kernel's own, is timed by itself, what it calls taken off (`parts`).
 *   const { ride } = require('./watch.cjs')
 */
const REAL = performance.now.bind(performance);
const clock = { told: 1e6, from: 0, runs: false };
const now = () => (clock.runs ? clock.told + (REAL() - clock.from) : clock.told);
performance.now = now; Date.now = () => Math.round(now()); process.hrtime.bigint = () => BigInt(Math.round(now() * 1e6));

/* The parts. */
const NAMES = [], own = new Float64Array(400), calls = new Uint32Array(400), stack = new Int32Array(200); let deep = 0, since = 0, parts = false;
const idOf = (name) => { let k = NAMES.indexOf(name); if (k < 0) k = NAMES.push(name) - 1; return k; };
const timed = (name, fn) => { const id = idOf(name); return function (...a) { if (!parts || !clock.runs) return fn.apply(this, a); let t = REAL(); if (deep > 0) own[stack[deep - 1]] += t - since; stack[deep++] = id; calls[id] += 1; since = REAL(); try { return fn.apply(this, a); } finally { t = REAL(); own[id] += t - since; deep -= 1; since = REAL(); } }; };
/* A kernel is known by what it can do. */
const KERNELS = [['clouds', (e) => 'clouds' in e && 'lay' in e], ['haze', (e) => 'march' in e && 'mend' in e], ['suns', (e) => 'family' in e && 'crowd' in e]], open = {};
const Instance = WebAssembly.Instance, PLANT = { on: false };
WebAssembly.Instance = function (m, i) {
  const it = new Instance(m, i), is = KERNELS.find(([, t]) => t(it.exports)); if (!is) return it; const out = {};
  for (const [k, v] of Object.entries(it.exports)) out[k] = typeof v === 'function' && !['at', 'work', 'listed', 'asked', 'grid'].includes(k) ? timed(`${is[0]}.${k}`, v) : v;
  open[is[0]] = it.exports; return { exports: out };
};
/** What is timed by name, file by file: [file, function, part's name]. */
const WRAP = [
  ['hearth', 'drawDisc', 'disc'], ['hearth-dots', 'drawDots', 'disc suns'], ['hearth-dots', 'sow', 'disc made'], ['hearth-dots', 'sownBetween', 'disc made'], ['hearth-dots', 'lightOf', 'disc made'], ['hearth', 'dress', 'disc made'], ['hearth', 'heartTable', 'disc made'], ['hearth-live', 'hearthNow', 'hearth: rest'],
  ['posts-haze', 'hazeNow', 'haze: page side'], ['arms-clouds', 'drawClouds', 'clouds: page side'], ['arms-suns', 'sunsIn', 'suns: page side'], ['light-stays', 'drawStays', 'stays'], ['light-stays', 'dustRound', 'stays: dust round'], ['light-stays', 'crowdsOf', 'stays: made'], ['hearth-live', 'drawAmong', 'stays'], ['hearth-live', 'amongShare', 'stays: made'],
  ['body', 'drawBody', 'old body'], ['draw-behind', 'drawBehind', 'behind: rest'], ['nightsky', 'drawField', 'night: faint field'], ['nightsky', 'drawSmall', 'night: far galaxies'], ['nightsky', 'drawGlow', 'night: glow'], ['starsky', 'stepSky', 'far stars'], ['jets', 'drawJets', 'jets'], ['grand', 'drawGrand', 'great hole'], ['around', 'drawAround', 'great hole'],
  ['draw-open', 'openFrame', 'rest: open'], ['draw-open', 'openSystems', 'rest: open'], ['draw-holes', 'listHoles', 'great hole'], ['draw-sparkle', 'drawSparkle', 'sparkle'], ['draw-systems', 'drawSystems', 'systems'], ['draw-added', 'addBodies', 'systems'], ['draw-bodies', 'drawBodies', 'bodies'], ['draw-last', 'drawLast', 'last: rest'],
  ['draw-glow', 'keepGlow', 'afterglow'], ['zoomfx', 'exposeBy', 'eye'], ['zoomfx', 'lightOfScreen', 'eye'], ['bloom', 'bloomDraw', 'bloom'], ['draw-dust', 'drawDust', 'near dust'], ['stages', 'hideFar', 'far cells kept'], ['stages', 'showFar', 'far cells kept'],
  ['sky-band', 'bandInto', 'band: light'], ['sky-band', 'heartInto', 'band: light'], ['sky-band', 'bandGrains', 'band: suns'], ['sky-band', 'heartSuns', 'band: suns'], ['sky-band', 'bandStep', 'band: made'], ['sky-band', 'keepLight', 'band: light'], ['sky-band', 'lightKept', 'band: light'], ['one-light', 'passingSuns', 'band: suns gone by'], ['system-dust', 'layFaint', 'band: laid'], ['system-dust', 'faintSheet', 'band: laid'], ['system-dust', 'dustInto', 'system dust'], ['dust-specks', 'dustSpecks', 'system dust'], ['system-dust', 'dustGrains', 'system dust'], ['dust-passing', 'dustPassing', 'system dust'],
  ['nebula/live', 'drawNebulae', 'nebulae'], ['nebulae', 'drawClouds', 'old clouds'], ['nebulae', 'cloudsAt', 'old clouds'], ['nebulae', 'drawWisps', 'wisps'], ['wisps', 'stepWisps', 'wisps'], ['draw-gas', 'drawGas', 'gas: rest'], ['nebula/live', 'dustShares', 'nebulae: dust told'], ['nebula/live', 'dustStands', 'nebulae: dust told'],
];
function dress(at) { const lacks = []; for (const [file, name, part] of WRAP) { let m; try { m = at(`starfieldplus/${file}`); } catch { lacks.push(file); continue; } if (typeof m[name] !== 'function') { lacks.push(`${file}.${name}`); continue; } const was = m[name]; if (was.constructor.name === 'GeneratorFunction') { /* (Done in steps: each step is timed.) */ const step = timed(part, (it, v) => it.next(v)); m[name] = function (...a) { const it = was.apply(this, a); return { [Symbol.iterator]() { return this; }, next: (v) => step(it, v) }; }; continue; } m[name] = timed(part, was); } return lacks; }
/** A module-to-module call is timed only if it goes by the exports: `drawGas` is a generator, so it is timed by what is left of the picture (`rest`). */
const { stand } = require('../the-sky/kit.cjs');
const LY = 50_000, STRETCH = [['far', 9000, 1e9], ['9,000 to 2,500', 2500, 9000], ['2,500 to 1,000', 1000, 2500], ['1,000 to 125', 125, 1000], ['under 125', 0, 125]];
/** The sky with the way in on, at a sun. `root`: another tree. */
function sky(cast, { w = 600, h = 323, root, fixed = false, on = true, plant = null, bare = false } = {}) {
  const T = stand(cast, { w, h, root, near: on, plant, fixed }), at = T.K.at;
  at('starfieldplus/arms').ARMS.on = at('starfieldplus/posts').POSTS.on = on; const { g, who } = T, R = g.portrait.radius, WH = at('starfieldplus/whereabouts');
  T.off = () => { const s = g.systems[who.sun], c = WH.galaxyCameraOf(g); return (Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / R) * LY; };
  // The gas's helper, as the page has it: its maps (two seconds' work, kept on disk) come by themselves; and the folds are made at once.
  const fs = require('node:fs'), path = require('node:path'), KEEP = path.join(require('node:os').tmpdir(), 'arms-swift-gas');
  at('starfieldplus/hearth-helper').hearthThread.start = () => { const it = { onmessage: null, onerror: null, terminate() {}, postMessage({ seed }) { const file = path.join(KEEP, String(seed)); let map; if (fs.existsSync(file)) { const b = fs.readFileSync(file); map = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } else { const work = at('cyclical/hearth-gas').gasSteps(seed); let q; do q = work.next(); while (!q.done); map = q.value; fs.mkdirSync(KEEP, { recursive: true }); fs.writeFileSync(file, Buffer.from(map.buffer)); } T.gas = () => { T.gas = null; it.onmessage?.({ data: { seed, map } }); }; } }; return it; };
  if (on) { const work = at('starfieldplus/posts-haze').readyFolds(); while (work.next().done !== true); }
  // One picture: the time between is told, its own runs truly.
  const engine = T.D.omegaEngine, render = engine.render; let took = 0;
  engine.render = (...a) => { clock.from = REAL(); clock.runs = true; try { return render(...a); } finally { took = REAL() - clock.from; clock.runs = false; } };
  T.picture = () => { T.draw(); return took; };
  T.tick = (n) => { const draw = T.draw; T.draw = () => {}; const t = REAL(); T.go(n, 9999); T.draw = draw; const ms = REAL() - t; T.gas?.(); return ms; };
  if (!bare) T.lacks = dress(at); return T;
}
/** A ride of rolls, `each` pictures a roll at 30 a second, out to `far` light-years and in to `near`. `see({ way, off, ms, k })` a picture. Two steps of the engine a picture, as at 30 pictures a second. */
function ride(T, { rounds = 1, far = 26000, near = 60, each = 5, see, ways = ['wheel-out', 'wheel-in'] }) {
  for (let r = 0; r < rounds; r += 1) for (const way of ways) { T.env.pointer = way === 'wheel-in' ? { x: T.w / 2, y: T.h / 2, down: false } : null;
    for (let n = 0; n < 90 && (way === 'wheel-out' ? T.off() < far : T.off() > near) && T.state.rung === 'galaxy'; n += 1) { T.act(way); const many = typeof each === 'function' ? each(n) : each; for (let k = 0; k < many; k += 1) { clock.told += 1000 / 30; const step = T.tick(2); see({ way, off: T.off(), ms: T.picture(), step, k, r }); } } }
}
module.exports = { dress, sky, ride, clock, REAL, timed, NAMES, own, calls, open, STRETCH, PLANT, idOf, setParts: (v) => { parts = v; }, LY };
