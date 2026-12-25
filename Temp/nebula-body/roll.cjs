/*
 * NEBULA BODY: what a whole picture costs while you roll into a cloud, rest in it and roll out, at a real pace, the helper in a thread of its own. On the LAPTOP, alone.
 *   node Temp/nebula-body/roll.cjs [size=480x270] [rounds=3] [which=today,live,new,mute,spin,small,big] [path=stars [stars=69,62,175,11]] (SHIPPER's roll: standing at a star in a cloud, a notch every 12 pictures out, then in)      today's clouds and the new ones by turns, each in a process of its own
 */
const os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
/** The limit slow pictures are counted by (`bar=`): on a quicker machine that stands in for the laptop, 16.7 over its factor. `pc=1`: such a machine is allowed. */
const BAR = Number(opt.bar ?? 16.7);
/** The clouds of a sky now, as the page has them (NEBULAE/fly.cjs, copied: the laptop lane follows no file named by a sum). */
function cloudsOf(p) {
  const { L } = p, g = p.sky(), SL = L.of('cyclical/sun-lives.ts'), GT = L.of('cyclical/gas-there.ts'), N = L.of('cyclical/nebula-deal.ts');
  const { ignite, tau } = L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field = L.of('cyclical/field.ts').fieldFor(g.portrait.field.kind, g.portrait.field.seed, g.portrait.field.radius, 'young');
  // (SUNS LIVE AND DIE: once its suns' book is written its clouds are its crowds', `cyclical/nebula-hookup.ts`.)
  const { livedBy } = L.of('starfieldplus/sun-now.ts');
  for (let k = 0; k < 400 && livedBy(g) === null && L.of('starfieldplus/sun-now.ts').SUNS_LIVE.on; k += 1) p.step();
  const lived = livedBy(g);
  if (lived !== null) {
    const lives = L.of('cyclical/book.ts').livesOf(lived.book), gas = L.of('cyclical/purse.ts').gasByBook(lived.book, g.systems, L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field), all = N.allOf(g.systems, gas, g.portrait.field.seed, lives);
    return (f) => N.standingAt(all, g.systems, gas, f);
  }
  const lives = SL.standInLives(g.systems, field, ignite, tau);
  return (f) => N.nebulaeAt(g.systems, GT.standInGas(field, lives, g.systems.length), g.portrait.field.seed, lives, f);
}
const now = () => Number(process.hrtime.bigint()) / 1e6;
const mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))] ?? NaN;
const [w, h] = (opt.size ?? '480x270').split('x').map(Number);
/** Made-up helpers, beside a roll whose own helper is silent: `spin` only sums (no memory), `small` walks 256 KB, `big` walks 16 MB. All work without a break. */
const LOADS = { spin: 0, small: 1 << 16, big: 1 << 22 };
if (!isMainThread && workerData.load !== undefined) {
  const n = LOADS[workerData.load], v = new Float32Array(Math.max(1, n)).fill(0.5);
  let q = 1, sum = 0;
  const go = () => { const until = now() + 12; while (now() < until) for (let k = 0; k < 20000; k += 1) { q = (Math.imul(q, 1664525) + 1013904223) | 0; if (n > 0) { const at = (q >>> 8) & (n - 1); sum += v[at]; v[at] = sum * 1e-9; } else sum = Math.sqrt(sum * 0.999 + (q >>> 8) * 1e-9); } setImmediate(go); };
  go();
} else if (!isMainThread) {
  // The helper, as the page's own thread runs it: a little at a time between messages.
  const L = require('./world.cjs').loader(workerData.root), helper = L.of('starfieldplus/nebula/helper.ts').makeHelper((m, t) => parentPort.postMessage(m, t), now);
  // How long it works (ms), told to the page: looks, of those the lighting, making, its garbage.
  const told = workerData.told, V = L.of('starfieldplus/nebula/volume.ts'), lights = V.lightVolume;
  V.lightVolume = function* (...a) { const t = now(); yield* lights(...a); told[1] += now() - t; };
  new (require('node:perf_hooks').PerformanceObserver)((l) => { for (const e of l.getEntries()) told[3] += e.duration; }).observe({ entryTypes: ['gc'] });
  const timed = (k, work) => { const t = now(); work(); told[k] += now() - t; };
  let going = false;
  const goOn = () => { going = helper.more(); if (!going) return; timed(2, () => helper.goOn()); setTimeout(goOn, 8); };
  // (Every look, told on the way: how long it took, and how much was asked.)
  parentPort.on('message', (m) => { const t = now(), lit = told[1]; timed(0, () => helper.take(m)); if (m.type === 'look') require('node:fs').writeSync(2, `LOOKED ${(now() - t).toFixed(0)} ms light ${(told[1] - lit).toFixed(0)} ${m.frames.length > 1 ? 'sky' : 'cloud'} dots ${m.frames.reduce((s, f) => s + f.w * f.h, 0)} clouds ${m.parts.length} sides ${m.parts.map((q) => q.block.side).join('+')} from ${Math.hypot(m.parts[0].x, m.parts[0].y, m.parts[0].z).toFixed(1)}\n`); if (!going) goOn(); });
} else if (opt.one === undefined) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  if (process.platform === 'win32' && !/3500U/.test(os.cpus()[0].model) && opt.pc !== '1') { console.log('NOT THE LAPTOP: nothing timed'); process.exit(3); }
  console.log(`${os.cpus()[0].model.trim()}; ${w} x ${h}; ms a whole picture (one step and one drawing)`);
  // (`mute`: the new clouds, and their helper is asked nothing while the view rolls: what it costs the rest of the picture.)
  const names = (opt.which ?? 'today,new,mute').split(','), got = Object.fromEntries(names.map((q) => [q, []]));
  for (let r = 0; r < Number(opt.rounds ?? 3); r += 1) for (const which of r % 2 ? [...names].reverse() : names) {
    const engine = opt.engine === '1', p = spawnSync(engine ? 'stdbuf' : process.execPath, [...(engine ? ['-oL', process.execPath, '--trace-deopt'] : []), '--max-old-space-size=2500', __filename, `one=${which}`, `size=${w}x${h}`, ...['every', 'cell', 'parts', 'path', 'stars', 'why', 'stand', 'rest', 'galaxy', 'cloud', 'by', 'star', 'bar', 'split', 'longest', 'around', 'cycle', 'part', 'practice', 'ways', 'engine'].filter((k) => opt[k]).map((k) => `${k}=${opt[k]}`)], { encoding: 'utf8', timeout: 400000, maxBuffer: 1 << 28 });
    // (`engine=1`: what of its quick code the engine threw away in each long picture, and in how many of the others.)
    if (engine) { const pics = new Map(); let at = null; for (const l of String(p.stdout).split('\n')) { const m = /^PIC (.*)$/.exec(l); if (m) { at = m[1] === 'end' ? null : m[1]; continue; } const d = /bailout \(kind: ([^,]+), reason: ([^)]*)\).*?<JSFunction ([^ >(]+)/.exec(l); if (d && at !== null) pics.set(at, [...(pics.get(at) ?? []), `${d[3]} (${d[2]})`]); } for (const l of String(p.stderr).split('\n')) { const m = /^LONG \S+ (.*) picture (\d+): ([0-9.]+) ms/.exec(l); if (m) console.log(`THROWN ${which} ${m[1]} ${m[2]}, ${m[3]} ms: ${(pics.get(`${m[1]} ${m[2]}`) ?? ['nothing']).join(', ')}`); } const all = {}; for (const [k, v] of pics) for (const q of v) (all[q] ??= []).push(k); for (const [q, v] of Object.entries(all).filter(([q]) => /^(lay|placed|placedWithin|run|nearAt|tileAt|hiddenAt|steady|drawnOut|crossOver|putSheet|drawNebulae|layPair)\b/.test(q))) console.log(`CLOUDS' OWN ${which} ${q}: ${v.length} times, in ${v.slice(0, 8).join('; ')}`); }
    if (opt.path === 'stars' && r === 0) console.log(`(${which}: ${String(p.stderr).split('\n').filter((l) => l.startsWith('star ')).join(', ')})`);
    for (const l of String(p.stderr).split('\n')) if (/^(BARE|FLIES|LESS|SPLIT|LONG)/.test(l)) console.log(`${which}: ${l}`);
    if (opt.why) for (const l of String(p.stderr).split('\n')) if (/^(WHY|PART|LOOKED)/.test(l)) console.log(l.slice(0, 330));
    if (r === 0 && which === 'new') { let part = 'before'; const by = {}; for (const l of String(p.stderr).split('\n')) { if (l.startsWith('PART ')) part = l.slice(5); const q = /^LOOKED (\d+) ms light (\d+) (\w+) dots (\d+) clouds (\d+) sides (\S+)(?: from (\S+))?/.exec(l); if (q) { const k = `${part.padEnd(14)} ${q[3]} of ${q[5]}, sides ${q[6].split('+').sort().join('+')}`; const b = (by[k] ??= { n: 0, ms: 0, light: 0, dots: 0, from: [] }); b.n += 1; b.ms += +q[1]; b.light += +q[2]; b.dots += +q[4]; b.from.push(q[7]); } } for (const [k, b] of Object.entries(by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 26)) console.log(`JOBS ${k}: ${b.n}, ${b.ms} ms, of it light ${b.light}, ${Math.round(b.dots / b.n)} dots each, from ${b.from.slice(0, 6).join(' ')}`); }
    try { got[which].push(JSON.parse(p.stdout.trim().split('\n').pop())); for (const [part, q] of Object.entries(got[which].at(-1))) if (q.free !== undefined) console.log(`ROUND ${r + 1} ${which.padEnd(5)} ${part.padEnd(13)} over ${BAR}: ${String(q.over).padStart(3)} of ${q.n} (${q.overOwn} of them by the untouched parts alone)   whole ${q.mid.toFixed(1)} / ${q.slow.toFixed(1)}   clouds ${q.ours.toFixed(1)} / ${q.oursSlow.toFixed(1)}   untouched ${q.rest.toFixed(1)} / ${q.restSlow.toFixed(1)}   free memory ${q.free.toFixed(1)} GB   processor: us ${(100 * q.own).toFixed(0)}%, others ${(100 * q.others).toFixed(0)}%`); } catch { console.log(`(${which}: ${String(p.stderr).split('\n').filter((l) => /rror/.test(l)).slice(0, 2).join(' ') || 'nothing said'})`); }
  }
  for (const part of opt.path === 'stars' ? ['standing', 'rolling'] : ['rolling in', 'resting in it', 'rolling out']) for (const which of names) { const v = got[which].map((g) => g[part]).filter(Boolean); if (v.length > 0) console.log(`${part.padEnd(14)} ${which.padEnd(6)} middle ${mid(v.map((q) => q.mid)).toFixed(1)}  one in 20 ${mid(v.map((q) => q.slow)).toFixed(1)}  worst ${mid(v.map((q) => q.worst)).toFixed(1)}  over ${BAR}: ${mid(v.map((q) => q.over))} of ${v[0].n}   the clouds alone: ${mid(v.map((q) => q.ours)).toFixed(1)}, one in 20 ${mid(v.map((q) => q.oursSlow)).toFixed(1)}   the rest: ${mid(v.map((q) => q.rest)).toFixed(1)}   the helper works ${v[0].works.map((_, k) => `${['looks', 'of it light', 'making', 'garbage'][k]} ${(100 * mid(v.map((q) => q.works[k]))).toFixed(0)}%`).join(', ')}; the page's garbage ${(100 * mid(v.map((q) => q.garbage))).toFixed(0)}%`); }
} else (async () => {
  /** SHIPPER's roll (omega-fast-cloud-roll.cjs), at a real pace, so that the helper's answers can come. */
  async function stars(p, g, Y, N, thread, ours, fresh, setSets, told, garbage) {
    const got = { standing: { all: [], ours: [], long: 0, works: [0, 0, 0, 0], garbage: 0 }, rolling: { all: [], ours: [], long: 0, works: [0, 0, 0, 0], garbage: 0 } };
    let looks = 0;
    const frame = async (to) => { const t = now(); fresh(); p.step(16); p.draw(); const took = now() - t; if (to) { to.all.push(took); to.ours.push(ours()); } await new Promise((done) => (took < 15.5 ? setTimeout(done, 15.5 - took) : setImmediate(done))); };
    const part = async (name, n, act) => { setSets({ all: [], ours: [], rolls: name === 'rolling' }); const q = got[name], t = now(), had = [...told], dirt = garbage(); for (let k = 0; k < n; k += 1) { act?.(k); await frame(q); } q.long += now() - t; had.forEach((v, k) => { q.works[k] += told[k] - v; }); q.garbage += garbage() - dirt; };
    for (const k of (opt.stars ?? '69,62,175,11').split(',').map(Number)) {
      p.P.goTo(g, k, p.gv());
      for (let n = 0; n < 700; n += 1) p.step(16);
      setSets(null);
      for (let n = 0; n < 240; n += 1) await frame(null);
      looks = Y.NEBULAE_SEEN.within;
      if (opt.one !== 'today' && opt.one !== 'live') console.error(`star ${k}: in ${looks} clouds, ${Y.NEBULAE_SEEN.drawn} drawn`);
      await part('standing', 150);
      await part('rolling', 300, (n) => { if (n % 12 === 0) p.act(n < 150 ? 'wheel-out' : 'wheel-in'); });
    }
    const said = {};
    for (const [name, { all, ours, long, works, garbage }] of Object.entries(got)) said[name] = { n: all.length, mid: mid(all), slow: mid(all, 0.95), worst: Math.max(...all), over: all.filter((q) => q > BAR).length, ours: mid(ours), oursSlow: mid(ours, 0.95), rest: mid(all.map((q, k) => q - ours[k])), works: works.map((q) => q / long), garbage: garbage / long };
    console.log(JSON.stringify(said));
    process.exit(0);
  }
  const { home, loader, lookAt, ROOT } = require('./world.cjs');
  let sets = null;
  const told = new Float64Array(new SharedArrayBuffer(32)), silent = opt.one === 'mute' || opt.one in LOADS;
  let garbage = 0;
  new (require('node:perf_hooks').PerformanceObserver)((l) => { for (const e of l.getEntries()) garbage += e.duration; }).observe({ entryTypes: ['gc'] });
  const thread = { now, start: (root) => { const w1 = new Worker(__filename, { workerData: { root, told } }); const it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m, t) => { if (silent && sets !== null && sets.rolls && (m.type === 'look' || m.type === 'make')) return; w1.postMessage(m, t); }, terminate: () => w1.terminate() }; w1.on('message', (data) => it.onmessage?.({ data })); w1.on('error', (e) => { console.error(e); it.onerror?.({ preventDefault() {} }); }); w1.unref(); return it; } };
  const on = opt.one !== 'today' && opt.one !== 'live', tree = opt.one === 'live' ? require('./fixtree.cjs')() : ROOT;
  // (`why=1`: for each picture made ready, what was wrong with the one there was.)
  globalThis.__say = (t) => require('node:fs').writeSync(2, t + '\n');
  const WHY = [['starfieldplus/nebula/live.ts', '  const kept = why >= NEAR ? why - NEAR : -1;\n', "  const kept = why >= NEAR ? why - NEAR : -1;\n  if (kept >= 0) { const o = v.ready[kept]; (globalThis as any).__say(`WHY ${c.stood.name} ${kept} at ${c.off.toFixed(2)} ${rolling(now) ? 'rolling' : 'standing'} star in it ${holdsGoal(c)}: ${o === null ? 'none there' : `word ${o.word === wordOf(v, now)} fine ${o.fine} face ${faces(c, o)} ticks ${Math.abs(o.tick - now.tick).toFixed(1)} ${o.word === wordOf(v, now) ? '' : o.word + ' / ' + wordOf(v, now)}`}`); }\n"]];
  // (How far off the cloud your star is in is, for BARE.)
  const DEEP = [['starfieldplus/nebula/live.ts', '  takeHome(clouds, round, now);\n', '  takeHome(clouds, round, now);\n  (globalThis as any).__deep = Math.min(9, ...clouds.filter(holdsGoal).map((c) => c.off));\n']];
  const L = loader(tree, (opt.why ? WHY : []).concat(opt.one === 'live' ? [] : DEEP).concat(opt.one === 'none' ? [['starfieldplus/nebula/live.ts', 'const FIRST_SKY = true;', 'const FIRST_SKY = false;']] : []));
  const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), Z = L.of('starfieldplus/framing.ts'), F = L.of('starfieldplus/faraway.ts');
  L.of('starfieldplus/nebula/helper.ts').nebulaThread.start = () => thread.start(tree);
  Y.NEBULAE.on = on;
  let ours = 0;
  for (const [m, name] of [[Y, 'drawNebulae'], [N, 'drawClouds']]) { const was = m[name]; m[name] = (...a) => { const t = thread.now(), r = was(...a); ours += thread.now() - t; return r; }; }
  const SPLIT = { on: opt.split === '1', stack: [], at: 0, now: new Map(), calls: new Map(), all: [] };
  const tick = () => { const t = thread.now(), top = SPLIT.stack[SPLIT.stack.length - 1]; if (top !== undefined) SPLIT.now.set(top, (SPLIT.now.get(top) ?? 0) + t - SPLIT.at); SPLIT.at = t; };
  const push = (name) => { tick(); SPLIT.stack.push(name); }, pop = () => { tick(); SPLIT.stack.pop(); };
  if (SPLIT.on) {
    const dir = require('node:path').join(tree, 'app', 'lib', 'backdrops', 'starfieldplus'), files = require('node:fs').readdirSync(dir).filter((f) => /^(draw-.*|grand|nightsky|starsky|galaxy|heart|heartveil|portrait|shellnear|nebulae|new-stars|jets|inside|around|quiet|moments|lensing|bloom|hearth|hearth-(coming|hand|lens|live|ways)|ways-ahead|body|packed|sun-now|universe)\.ts$/.test(f));
    for (const f of files) {
      const m = L.of('starfieldplus/' + f);
      for (const name of Object.keys(m)) {
        const was = m[name];
        if (typeof was !== 'function' || /^class/.test(Function.prototype.toString.call(was))) continue;
        const label = f.replace('.ts', '') + '.' + name;
        try {
          m[name] = function (...a) {
            SPLIT.calls.set(label, (SPLIT.calls.get(label) ?? 0) + 1);
            push(label);
            let r;
            try { r = was.apply(this, a); } finally { pop(); }
            if (r === null || typeof r !== 'object' || typeof r['next'] !== 'function' || typeof r[Symbol.iterator] !== 'function') return r;
            return (function* () { for (;;) { push(label); let q; try { q = r['next'](); } finally { pop(); } if (q.done) return q.value; yield q.value; } })();
          };
          Object.defineProperty(m[name], 'was', { value: was });
          m[name].back = () => { m[name] = was; };
        } catch { /* (a name that can't be set is left as it is) */ }
      }
      SPLIT.modules = (SPLIT.modules ?? []).concat([[f.replace('.ts', ''), m]]);
    }
  }
  const p = home(L, { w, h, which: Number(opt.galaxy ?? 0), cycle: Number(opt.cycle ?? 60), practice: Number(opt.practice ?? 0), changes: { cell: Number(opt.cell ?? 4) }, ...(opt.path === 'stars' ? { minute: 18, first: true } : {}) }), g = p.sky();
  if (opt.path === 'stars') return void (await stars(p, g, Y, N, thread, () => ours, () => { ours = 0; }, (v) => { sets = v; }, told, () => garbage));
  // The cloud of the slow film, and the star in it.
  // (As the page has them: from the suns' book where there is one. Worked out here by the old recipe they were other clouds, and the flight went by a star in none: 2026-12-24.)
  const all = cloudsOf(p)(24 / 60).filter((n) => n.kind === 'birth' || String(n.seed) === opt.cloud).map((n) => ({ x: n.x, y: n.y, z: n.z, r: n.size, seed: n.seed }));
  const near = (c) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const o = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; if (o < 0.55 && Math.abs(o + 0.225) < best[0]) best = [Math.abs(o + 0.225), k]; }); return best[1]; };
  /** `by=hole`: a star close by the galaxy's great hole, with a cloud not far, the view toward the hole: in, a stand, and the way out beside it (docs/STATE.md: to be timed before NEBULAE goes on). */
  const beside = () => {
    const hole = g.holes.find((q) => q.giant);
    if (hole === undefined) throw new Error('this galaxy has no great hole');
    const off = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), list = g.systems.map((q, k) => ({ k, far: off(q, hole) / hole.r, cloud: all.map((n) => ({ n, off: off(q, n) / n.r })).sort((a, b) => a.off - b.off)[0] })).filter((q) => q.far > 3 && q.cloud !== undefined && q.cloud.off < 6).sort((a, b) => a.far - b.far);
    if (list.length === 0) throw new Error('no star by the great hole with a cloud near');
    const best = list[0];
    require('node:fs').writeSync(2, `FLIES BESIDE THE GREAT HOLE: star ${best.k}, ${best.far.toFixed(1)} of the hole's radii off; the nearest cloud ${best.cloud.n.seed} ${best.cloud.off.toFixed(1)} of its sizes off; ${all.length} star-birth clouds\n`);
    return { q: { x: hole.x, y: hole.y, z: hole.z, r: best.cloud.n.r, seed: best.cloud.n.seed }, k: best.k };
  };
  // (`star=`: that very star, for a cloud whose star stands at its edge or just beside it.)
  const chosen = () => { const q = all.find((n) => String(n.seed) === opt.cloud), k = Number(opt.star), s = g.systems[k]; if (q === undefined || s === undefined) throw new Error(`no such cloud or star: ${all.map((n) => n.seed).join(' ')}`); require('node:fs').writeSync(2, `FLIES to that star: ${(Math.hypot(s.x - q.x, s.y - q.y, s.z - q.z) / q.r).toFixed(2)} of the cloud's sizes from its middle\n`); return { q, k }; };
  const c = opt.star !== undefined ? chosen() : opt.by === 'hole' ? beside() : all.map((q) => ({ q, k: near(q), heart: Math.hypot(q.x, q.z) / q.r })).filter((q) => q.k >= 0 && (opt.cloud === undefined ? q.heart > 4 : q.q.seed === Number(opt.cloud))).sort((a, b) => b.q.r - a.q.r)[0];
  if (c === undefined) throw new Error(`no such cloud with a star in it: ${all.map((q) => q.seed).join(' ')}`);
  require('node:fs').writeSync(2, `FLIES TO cloud ${c.q.seed}, size ${c.q.r.toFixed(0)}, star ${c.k}\n`);
  /**
   * `marks=<file>`: a line a second, into that file (among the engine's own lines on the way out some were cut in two and lost: the gaming PC, 2026-12-24). THE YARDSTICK: every fifteen pictures the same sum (no memory), and the same walk over 4 MB, neither of them any part of the page: slower too, and it is the machine that is slower, not the page.
   */
  const YARD = { v: new Float32Array(1 << 20).fill(0.5), q: 1, sums: [], walks: [], all: [], ours: [], from: now(), n: 0, dirt: 0, told: [0, 0, 0, 0] };
  const yard = () => {
    let s = 0.5, t = now();
    for (let k = 0; k < 60000; k += 1) s = Math.sqrt(s * 0.999 + k * 1e-9);
    const sum = now() - t; t = now();
    let q = YARD.q;
    for (let k = 0; k < 20000; k += 1) { q = (Math.imul(q, 1664525) + 1013904223) | 0; s += YARD.v[(q >>> 8) & (YARD.v.length - 1)]; }
    YARD.q = q; YARD.v[0] = s * 1e-9;
    return [sum, now() - t];
  };
  const second = (took, own) => {
    YARD.all.push(took); YARD.ours.push(own); YARD.n += 1;
    if (YARD.n % 15 === 0) { const [a, b] = yard(); YARD.sums.push(a); YARD.walks.push(b); }
    const long = now() - YARD.from;
    if (long < 1000) return;
    const rest = YARD.all.map((q, k) => q - YARD.ours[k]);
    require('node:fs').appendFileSync(opt.marks, `SECOND at ${(process.uptime()).toFixed(1)} untouched ${mid(rest).toFixed(2)} ${mid(rest, 0.95).toFixed(2)} clouds ${mid(YARD.ours).toFixed(2)} yard ${mid(YARD.sums).toFixed(3)} walk ${mid(YARD.walks).toFixed(3)} tidying ${((garbage - YARD.dirt) / long * 1000).toFixed(1)} helper ${((told[0] + told[2] - YARD.told[0] - YARD.told[2]) / long * 100).toFixed(0)}% ${sets === null ? 'before' : 'flight'}\n`);
    Object.assign(YARD, { sums: [], walks: [], all: [], ours: [], from: now(), dirt: garbage, told: [...told] });
  };
  const LONGEST = [], TIDY = [];
  // (What of the clouds' own drawing: each of `kept.ts`' hands, how often and how long.)
  const HANDS = {}, KP = L.of('starfieldplus/nebula/kept.ts');
  if (opt.longest) for (const name of ['lay', 'crossOver', 'putSheet', 'turnInto', 'hiddenAt']) { const was = KP[name]; KP[name] = (...a) => { const t = performance.now(), r = was(...a), q = (HANDS[name] ??= [0, 0]); q[0] += 1; q[1] += performance.now() - t; return r; }; }
  let partNow = '';
  new (require('node:perf_hooks').PerformanceObserver)((l) => { for (const e of l.getEntries()) TIDY.push([e.startTime, e.duration, e.detail?.kind]); }).observe({ entryTypes: ['gc'] });
  let last = thread.now(), held = null;
  const frame = async () => {
    const t = thread.now(), ms = Math.max(1, Math.min(50, t - last));
    last = t;
    if (held !== null) g.visit.yaw = held;
    ours = 0;
    for (const k of Object.keys(HANDS)) delete HANDS[k];
    if (opt.engine === '1' && sets !== null) require('node:fs').writeSync(1, `\nPIC ${partNow} ${sets.all.length + 1}\n`);
    const began = performance.now(), looksWere = Y.NEBULAE_SEEN.looks ?? 0;
    if (SPLIT.on) { SPLIT.now = new Map(); SPLIT.n = (SPLIT.n ?? 0) + 1; push('the step'); }
    p.step(ms);
    const stepped = performance.now() - began;
    if (SPLIT.on) { pop(); push('the rest of the drawing'); }
    p.draw();
    if (SPLIT.on) { pop(); if (SPLIT.n % 5 === 0) { for (const [f, m] of SPLIT.modules) for (const name of Object.keys(m)) if ((SPLIT.calls.get(f + '.' + name) ?? 0) > 5 * 40 && m[name].back) { m[name].back(); (SPLIT.off ??= new Set()).add(f + '.' + name); } SPLIT.calls.clear(); } }
    const took = thread.now() - t;
    if (opt.engine === '1' && sets !== null) require('node:fs').writeSync(1, '\nPIC end\n');
    if (SPLIT.on && sets !== null) SPLIT.all.push([took, SPLIT.now]);
    if (sets !== null) { sets.all.push(took); sets.ours.push(ours); }
    if (opt.marks) second(took, ours);
    // (`longest=8`: the longest pictures, one by one: what of each was the step, the clouds, tidying memory, and what the clouds did in it.)
    if (opt.longest && sets !== null) LONGEST.push({ hands: Object.entries(HANDS).map(([k, [n, ms]]) => `${k} ${n}x ${ms.toFixed(1)}`).join(', '), n: sets.all.length, part: partNow, began, took, stepped, ours, looks: (Y.NEBULAE_SEEN.looks ?? 0) - looksWere, seen: { ...Y.NEBULAE_SEEN }, split: SPLIT.on ? [...SPLIT.now].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ') : '' });
    deepest = Math.min(deepest, globalThis.__deep ?? 9);
    least = Math.min(least, Y.NEBULAE_SEEN.less ?? 1);
    if (Y.NEBULAE_SEEN.why) whys.add(Y.NEBULAE_SEEN.why);
    if (on && sets !== null && (globalThis.__deep ?? 9) < 0.85 && !Y.NEBULAE_SEEN.sky) bare += 1 / 60;
    await new Promise((done) => (took < 15.5 ? setTimeout(done, 15.5 - took) : setImmediate(done)));
  };
  const said = {};
  // (Whether what you should see is there: how long you stood in the cloud with no picture from within, seconds.)
  let bare = 0, deepest = 9, least = 1;
  const whys = new Set();
  const busy = () => { const all = os.cpus().reduce((n, q) => n + q.times.user + q.times.sys + q.times.irq + q.times.nice, 0), own = process.cpuUsage(); return { all, own: (own.user + own.system) / 1000 }; };
  const part = async (name, enough) => { const b0 = busy(), t0 = now(), free0 = os.freemem(); require('node:fs').writeSync(2, `PART ${name}\n`); if (opt.marks) { require('node:fs').writeSync(1, `\nMARK ${name}\n`); require('node:fs').appendFileSync(opt.marks, `MARK ${name}\n`); } SPLIT.all = []; partNow = name; sets = { all: [], ours: [], rolls: name !== 'resting in it' }; const began = now(), had = [...told], dirt = garbage; for (let k = 0; k < 1500 && !enough(k); k += 1) await frame(); const v = sets.all; said[name] = { n: v.length, mid: mid(v), slow: mid(v, 0.95), worst: Math.max(...v), over: v.filter((q) => q > BAR).length, ours: mid(sets.ours), oursSlow: mid(sets.ours, 0.95), rest: mid(sets.all.map((q, k) => q - sets.ours[k])), works: had.map((q, k) => (told[k] - q) / (now() - began)), garbage: (garbage - dirt) / (now() - began) }; const b1 = busy(), can = (now() - t0) * os.cpus().length; Object.assign(said[name], { restSlow: mid(sets.all.map((q, k) => q - sets.ours[k]), 0.95), overOwn: sets.all.filter((q, k) => q > BAR && q - sets.ours[k] > BAR).length, free: Math.min(free0, os.freemem()) / 1e9, others: Math.max(0, (b1.all - b0.all - (b1.own - b0.own)) / can), own: (b1.own - b0.own) / can }); sets = null; };
  p.P.goTo(g, c.k, p.gv());
  while (!(g.visit?.arrive >= 1)) await frame();
  const tell = (name) => {
    if (!SPLIT.on) return;
    const v = [...SPLIT.all].sort((a, b) => a[0] - b[0]), slow = v.slice(Math.floor(v.length * 0.9)), usual = v.slice(Math.floor(v.length * 0.3), Math.floor(v.length * 0.7));
    const mean = (l) => { const by = new Map(); for (const [, m] of l) for (const [k, x] of m) by.set(k, (by.get(k) ?? 0) + x / l.length); return by; };
    const [u, d] = [mean(usual), mean(slow)], sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
    if (name === 'rolling out') require('node:fs').writeSync(2, `SPLIT (called for every cell, so counted with their callers: ${[...(SPLIT.off ?? [])].join(' ')})\n`);
    require('node:fs').writeSync(2, `SPLIT ${name}: a usual picture ${sum(u).toFixed(1)} ms, one of the slowest tenth ${sum(d).toFixed(1)}\n`);
    for (const [k] of [...new Map([...d, ...u])].sort((a, b) => (d.get(b[0]) ?? 0) + (u.get(b[0]) ?? 0) - (d.get(a[0]) ?? 0) - (u.get(a[0]) ?? 0)).slice(0, 16)) require('node:fs').writeSync(2, `SPLIT    ${k.padEnd(34)} ${(u.get(k) ?? 0).toFixed(2).padStart(6)}  ${(d.get(k) ?? 0).toFixed(2).padStart(6)}\n`);
  };
  const far = () => Z.zoomMost(g, g.visit, p.gv()) ** 0.8, every = Number(opt.every ?? 14);
  g.visit.zoom = g.visit.shown = far();
  lookAt(p, c.q);
  held = g.visit.yaw;
  for (let k = 0; k < Number(opt.stand ?? 2.5) * 60; k += 1) await frame();
  if (opt.one in LOADS) new Worker(__filename, { workerData: { load: opt.one } }).unref();
  await part('rolling in', (k) => { if (k % every === 0) p.act('wheel-in'); return F.farNow.along >= 0.97; });
  tell('rolling in');
  await part('resting in it', (k) => k >= Number(opt.rest ?? 2) * 60);
  tell('resting in it');
  await part('rolling out', (k) => { if (k % every === 0) p.act('wheel-out'); return g.visit.shown >= far() * 0.9; });
  tell('rolling out');
  // (`ways=2`: in, a rest and out once more, on the same load: what is slow only the first time.)
  for (let way = 2; way <= Number(opt.ways ?? 1); way += 1) {
    for (let k = 0; k < 120; k += 1) await frame();
    await part(`rolling in, way ${way}`, (k) => { if (k % every === 0) p.act('wheel-in'); return F.farNow.along >= 0.97; });
    await part(`resting, way ${way}`, (k) => k >= Number(opt.rest ?? 2) * 60);
    await part(`rolling out, way ${way}`, (k) => { if (k % every === 0) p.act('wheel-out'); return g.visit.shown >= far() * 0.9; });
  }
  if (globalThis.__looks) { const by = {}; for (const q of globalThis.__looks) { const k = `${q.flies ? 'rolling' : 'standing'} need ${q.need} ${q.all ? 'sky' : 'cloud'} ${q.rough ? 'rough' : 'fine'} side ${q.side}`; (by[k] ??= { n: 0, dots: 0, off: 0, cells: 0, out: 0 }).n += 1; for (const f of ['dots', 'off', 'cells', 'out']) by[k][f] += q[f]; } console.error('TALLY ' + Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([k, q]) => `${k}: ${q.n} (dots ${Math.round(q.dots / q.n)}, off ${(q.off / q.n).toFixed(1)}, cells ${Math.round(q.cells / q.n)}, out ${Math.round(q.out / q.n)})`).join(' | ')); }
  if (on && opt.by !== 'hole' && opt.star === undefined && deepest > 0.6) throw new Error(`the flight never went into the cloud its star is in: ${deepest.toFixed(2)} at the nearest`);
  if (on) require('node:fs').writeSync(2, `LESS the least asked of the helper: ${least} (1 is all of it)${whys.size > 0 ? '; it said: ' + [...whys].join(' / ') : ''}\n`);
  require('node:fs').writeSync(2, `BARE ${bare.toFixed(1)} s well within your star's cloud (0.85) with no picture from within\n`);
  if (opt.marks) require('node:fs').appendFileSync(opt.marks, `SAID ${JSON.stringify(said)}\n`);
  if (opt.longest) { await new Promise((d) => setTimeout(d, 200)); for (const q of [...[...LONGEST].sort((a, b) => b.took - a.took).slice(0, Number(opt.longest)), ...LONGEST.filter((q) => opt.around && q.part === (opt.part ?? 'rolling in').replace('_', ' ') && Math.abs(q.n - Number(opt.around)) <= 5)]) console.error(`LONG ${opt.one} ${q.part} picture ${q.n}: ${q.took.toFixed(1)} ms, step ${q.stepped.toFixed(1)}, clouds ${q.ours.toFixed(1)}, tidying ${TIDY.filter(([s, d]) => s < q.began + q.took && s + d > q.began).reduce((a, [, d]) => a + d, 0).toFixed(1)}; looks come ${q.looks}, drawn ${q.seen.drawn}, within ${q.seen.within}, sky ${q.seen.sky}, cells ${q.seen.cells} | ${q.hands} ${q.split}`); }
  console.log(JSON.stringify(said));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
