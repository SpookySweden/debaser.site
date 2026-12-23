/*
 * NEBULA BODY: what a whole picture costs while you roll into a cloud, rest in it and roll out, at a real pace, the helper in a thread of its own. On the LAPTOP, alone.
 *   node Temp/nebula-body/roll.cjs [size=480x270] [rounds=3]      today's clouds and the new ones by turns, each in a process of its own
 */
const os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const now = () => Number(process.hrtime.bigint()) / 1e6;
const mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))] ?? NaN;
const [w, h] = (opt.size ?? '480x270').split('x').map(Number);
if (!isMainThread) {
  // The helper, as the page's own thread runs it: a little at a time between messages.
  const helper = require('./world.cjs').loader(workerData.root).of('starfieldplus/nebula/helper.ts').makeHelper((m, t) => parentPort.postMessage(m, t), now);
  let going = false;
  const goOn = () => { going = helper.more(); if (!going) return; helper.goOn(); setTimeout(goOn, 8); };
  parentPort.on('message', (m) => { helper.take(m); if (!going) goOn(); });
} else if (opt.one === undefined) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  console.log(`${os.cpus()[0].model.trim()}; ${w} x ${h}; ms a whole picture (one step and one drawing)`);
  // (`mute`: the new clouds, and their helper is asked nothing while the view rolls: what it costs the rest of the picture.)
  const got = { today: [], new: [], mute: [] };
  for (let r = 0; r < Number(opt.rounds ?? 3); r += 1) for (const which of r % 2 ? ['mute', 'new', 'today'] : ['today', 'new', 'mute']) {
    const p = spawnSync(process.execPath, ['--max-old-space-size=2500', __filename, `one=${which}`, `size=${w}x${h}`, ...['every', 'cell', 'parts'].filter((k) => opt[k]).map((k) => `${k}=${opt[k]}`)], { encoding: 'utf8', timeout: 150000 });
    try { got[which].push(JSON.parse(p.stdout.trim().split('\n').pop())); } catch { console.log(`(${which}: ${String(p.stderr).split('\n').filter((l) => /rror/.test(l)).slice(0, 2).join(' ') || 'nothing said'})`); }
  }
  for (const part of ['rolling in', 'resting in it', 'rolling out']) for (const which of ['today', 'new', 'mute']) { const v = got[which].map((g) => g[part]).filter(Boolean); if (v.length > 0) console.log(`${part.padEnd(14)} ${which.padEnd(6)} middle ${mid(v.map((q) => q.mid)).toFixed(1)}  one in 20 ${mid(v.map((q) => q.slow)).toFixed(1)}  worst ${mid(v.map((q) => q.worst)).toFixed(1)}  over 16.7: ${mid(v.map((q) => q.over))} of ${v[0].n}   the clouds alone: ${mid(v.map((q) => q.ours)).toFixed(1)}, one in 20 ${mid(v.map((q) => q.oursSlow)).toFixed(1)}`); }
} else (async () => {
  const { home, loader, lookAt, ROOT } = require('./world.cjs');
  const thread = { now, start: (root) => { const w1 = new Worker(__filename, { workerData: { root } }); const it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m, t) => { if (opt.one === 'mute' && sets !== null && sets.rolls && (m.type === 'look' || m.type === 'make')) return; w1.postMessage(m, t); }, terminate: () => w1.terminate() }; w1.on('message', (data) => it.onmessage?.({ data })); w1.on('error', (e) => { console.error(e); it.onerror?.({ preventDefault() {} }); }); w1.unref(); return it; } };
  const on = opt.one !== 'today', tree = on ? require('./proto.cjs')(opt.parts?.split(',')) : ROOT, L = loader(tree);
  const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), Z = L.of('starfieldplus/framing.ts'), F = L.of('starfieldplus/faraway.ts');
  L.of('starfieldplus/nebula/helper.ts').nebulaThread.start = () => thread.start(tree);
  Y.NEBULAE.on = on;
  let ours = 0;
  for (const [m, name] of [[Y, 'drawNebulae'], [N, 'drawClouds']]) { const was = m[name]; m[name] = (...a) => { const t = thread.now(), r = was(...a); ours += thread.now() - t; return r; }; }
  const p = home(L, { w, h, changes: { cell: Number(opt.cell ?? 4) } }), g = p.sky();
  // The cloud of the slow film, and the star in it.
  const lifeOf = L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field = L.of('cyclical/field.ts').fieldFor(g.portrait.field.kind, g.portrait.field.seed, g.portrait.field.radius, 'young'), lives = L.of('cyclical/sun-lives.ts').standInLives(g.systems, field, lifeOf.ignite, lifeOf.tau);
  const all = L.of('cyclical/nebula-deal.ts').nebulaeAt(g.systems, L.of('cyclical/gas-there.ts').standInGas(field, lives, g.systems.length), g.portrait.field.seed, lives, 24 / 60).filter((n) => n.kind === 'birth').map((n) => ({ x: n.x, y: n.y, z: n.z, r: n.size }));
  const near = (c) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const o = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; if (o < 0.55 && Math.abs(o + 0.225) < best[0]) best = [Math.abs(o + 0.225), k]; }); return best[1]; };
  const c = all.map((q) => ({ q, k: near(q), heart: Math.hypot(q.x, q.z) / q.r })).filter((q) => q.k >= 0 && q.heart > 4).sort((a, b) => b.q.r - a.q.r)[0];
  let last = thread.now(), held = null, sets = null;
  const frame = async () => {
    const t = thread.now(), ms = Math.max(1, Math.min(50, t - last));
    last = t;
    if (held !== null) g.visit.yaw = held;
    ours = 0;
    p.step(ms);
    p.draw();
    const took = thread.now() - t;
    if (sets !== null) { sets.all.push(took); sets.ours.push(ours); }
    await new Promise((done) => (took < 15.5 ? setTimeout(done, 15.5 - took) : setImmediate(done)));
  };
  const said = {};
  const part = async (name, enough) => { sets = { all: [], ours: [], rolls: name !== 'resting in it' }; for (let k = 0; k < 1500 && !enough(k); k += 1) await frame(); const v = sets.all; said[name] = { n: v.length, mid: mid(v), slow: mid(v, 0.95), worst: Math.max(...v), over: v.filter((q) => q > 16.7).length, ours: mid(sets.ours), oursSlow: mid(sets.ours, 0.95) }; sets = null; };
  p.P.goTo(g, c.k, p.gv());
  while (!(g.visit?.arrive >= 1)) await frame();
  const far = () => Z.zoomMost(g, g.visit, p.gv()) ** 0.8, every = Number(opt.every ?? 14);
  g.visit.zoom = g.visit.shown = far();
  lookAt(p, c.q);
  held = g.visit.yaw;
  for (let k = 0; k < 150; k += 1) await frame();
  await part('rolling in', (k) => { if (k % every === 0) p.act('wheel-in'); return F.farNow.along >= 0.97; });
  await part('resting in it', (k) => k >= 120);
  await part('rolling out', (k) => { if (k % every === 0) p.act('wheel-out'); return g.visit.shown >= far() * 0.9; });
  console.log(JSON.stringify(said));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
