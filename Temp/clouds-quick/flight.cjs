/* eslint-disable */
/*
 * WHOLE FLIGHTS OF TODAY'S PAGE IN REAL TIME: OMEGA's engine at sixty pictures a second, its helper on a real thread, no browser. Into a cloud by single turns of the wheel, by its star, fifteen seconds of standing still, out again.
 *   node Temp/clouds-quick/flight.cjs one=<main|new> tree=<folder> [today=1|0] [way=birth|dark|dead] [size=600x323] [rest=1.4] [stay=15] [stills=<file.rgb>] to=<file.json>
 * Written: every look asked for and when it was answered (ms, by the true watch), and of every picture drawn how fine what lies on it is. `flight-told.cjs` sets them beside each other.
 */
const fs = require('node:fs'), path = require('node:path'), { Worker } = require('node:worker_threads'), { performance: real } = require('node:perf_hooks'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
globalThis.__timing = true;
const tree = path.resolve(opt.tree ?? path.join(__dirname, '..', '..')), { loader } = require(path.join(tree, 'Temp', 'nebula-body', 'world.cjs')), L = loader(tree), [w, h] = (opt.size ?? '600x323').split('x').map(Number), way = opt.way ?? 'birth';
const H = L.of('starfieldplus/nebula/helper.ts'), T = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('starfieldplus/nebula/live.ts');
if (opt.today !== undefined && fs.existsSync(path.join(tree, 'app/lib/backdrops/starfieldplus/nebula/looking.ts'))) L.of('starfieldplus/nebula/looking.ts').LOOKS.today = opt.today === '1';
const began = real.now(), looks = [], frames = []; const memory = []; let thread = null, now = { stop: 0, off: 99 };
const kindOf = (m) => (m.type !== 'look' ? m.type : `${m.frames.length > 1 ? 'sky' : 'outside'} ${Math.max(...m.frames.map((f) => f.w))}${m.patient ? ' patient' : ''}`);
H.nebulaThread.start = () => {
  thread = new Worker(path.join(__dirname, 'helper-thread.cjs'), { workerData: { tree, today: opt.today === undefined ? undefined : opt.today === '1' } });
  const it = { onmessage: null, onerror: null, terminate() { thread.terminate(); }, postMessage(m) { if (m.type === 'look' || m.type === 'deal') looks.push({ id: m.id, of: m.parts?.map((p) => p.block.name.split(' ')[1]?.slice(-3)).join('+'), from: m.parts?.length === 1 ? +Math.hypot(m.parts[0].x, m.parts[0].y, m.parts[0].z).toFixed(2) : undefined, kind: kindOf(m), dots: m.type === 'look' ? m.frames.reduce((s, f) => s + f.w * f.h, 0) : 0, clouds: m.parts?.length, sides: m.parts?.map((p) => p.block.side), at: real.now() - began, stop: now.stop, off: now.off, way: now.way }); else if (m.type === 'drop') for (const l of looks) if (l.took === undefined && l.kind.endsWith('patient')) l.dropped = true; thread.postMessage(m); } };
  thread.on('message', (m) => { if (m.type === 'memory') { memory.push(m); return; } const l = m.id === undefined ? undefined : looks.find((q) => q.id === m.id); if (l !== undefined) l.took = real.now() - began - l.at; it.onmessage?.({ data: m }); });
  thread.on('error', (e) => { console.error('the helper died:', e); process.exit(3); });
  return it;
};
let laid = []; const was = T.lay;
T.lay = (sheet, w_, h_, c, tiles, ex, ey, ez, least, most, ...more) => { const round = tiles.length === 54, far = Math.hypot(c.x, c.y, c.z), t = round ? tiles.reduce((a, b) => (b.w > a.w ? b : a)) : tiles[0], cells = t.wide * c.focal * (round ? 1 : Math.hypot(ex, ey, ez) / Math.max(0.2, far));
  // (How sharp: its dots for every cell of the screen they lie on, one and no more.)
  laid.push([round ? 1 : 0, Math.min(1, t.w / cells), (most - least) / 256, far, t.w, +Math.hypot(ex, ey, ez).toFixed(2)]); return was(sheet, w_, h_, c, tiles, ex, ey, ez, least, most, ...more); };

const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), W = L.of('starfieldplus/whereabouts.ts'), NOW = L.of('starfieldplus/sun-now.ts');
const CLOCK = way === 'dead' ? null : { cycle: 253, minutes: 180, f: 0.38 };
(async () => {
  let clock, state, v, env, px, palette, g;
  const D = require(path.join(tree, 'Temp', 'NEBULAE', 'png.cjs')).dyes(), eye = () => W.galaxyCameraOf(g);
  let it, sunAt, act, hold = () => {}, step, draw;
  if (way === 'dead') {
    // (`NEBULA-LOOK/dead-flight.cjs`: a real sun of galaxy 2 at a cycle of an hour, dead in a real dark cloud.)
    const { home, clouds } = require(path.join(tree, 'Temp', 'NEBULAE', 'fly.cjs')), sun = 20, seed = 1167491264, p = home(L, { w, h, minute: 24, cycle: 60, which: 2, changes: { cell: 4 } });
    g = p.sky(); for (let k = 0; k < 400 && NOW.livedBy(g) === null; k += 1) p.step();
    const { book } = NOW.livedBy(g), s = g.systems[sun];
    p.clock.ms += ((book.dies[sun] + 22) / 1200 - NOW.livedBy(g).f) * 3_600_000; p.step(16);
    it = clouds(p)(NOW.livedBy(g).f).find((n) => n.seed === seed); if (it === undefined) throw new Error('that cloud does not stand then');
    sunAt = () => s; act = (a) => p.act(a); step = () => p.step(1000 / 60); draw = () => p.draw(); px = p.px; env = p.env;
    L.of('starfieldplus/sim.ts').goTo(g, sun, p.gv(), -1);
    for (let k = 0; k < 900 && (g.visit === null || g.visit.arrive < 1); k += 1) p.step(1000 / 60);
    const back = [s.x - it.x, s.y - it.y, s.z - it.z], long = Math.hypot(...back) || 1, yaw = Math.atan2(-back[0] / long, -back[2] / long) + 0.9;
    hold = () => { if (g.visit !== null) Object.assign(g.visit, { yaw, pitch: -0.35 }); };
    const from = () => { const e = eye(); return Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) / it.size; };
    for (let k = 0, zoom = 300; k < 60; k += 1) { hold(); Object.assign(g.visit, { zoom, shown: zoom }); p.step(1); zoom *= Math.min(4, Math.max(0.25, 4 / from())); }
  } else {
    clock = { ms: 0 }; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (CLOCK.cycle + CLOCK.f) * CLOCK.minutes * 60_000 + clock.ms; S.AUTO.on = false;
    v = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: CLOCK.minutes, cell: 4 }); env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(3, 7, 5) };
    palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])); px = new Uint32Array(w * h); state = O.omegaEngine.init(env, v);
    step = () => { L.tick(1000 / 60); clock.ms += 1000 / 60; O.omegaEngine.step(state, v, env); }; draw = () => O.omegaEngine.render(state, v, px, palette, env); act = (a) => O.omegaEngine.action(state, a, v, env);
    draw(); step(); draw();
    const m = state.cosmos.cycle.matter, dots = [];
    for (let i = 0; i < m.n; i += 1) { if (state.cosmos.rails.matterIn[i] === 1) continue; const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, m, i); if (seed === G.HOME_SEED || G.specOfDot(state.cosmos.cycle, m, i, seed).kind !== 'spiral') continue; const fate = F.fateAt(state.cosmos.cycle, i, F.newFate()); if (F.stageOf(F.fateOf(fate), CLOCK.f).stage !== 'burning') continue; const at = S.dotAt(state.cosmos, i, env); if (at.x > 0.1 * w && at.x < 0.9 * w && at.y > 0.12 * h && at.y < 0.88 * h) dots.push([Math.hypot(at.x - w / 2, (at.y - h / 2) * 1.6), i]); }
    dots.sort((a, b) => a[0] - b[0]); S.centreOnDot(state.cosmos, dots[Number(opt.galaxy ?? 0)][1], S.ZOOM.most); act('wheel-in');
    for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) step();
    g = state.galaxy ?? state;
  }
  const off = () => { const e = eye(); return Math.hypot(e.x - it.x, e.y - it.y, e.z - it.z) / it.size; }, start0 = real.now(); let start = start0, count = 0, late = 0;
  // (Farther off than thirty of its sizes, where hardly anything is asked for, the way is flown as quickly as it can be reckoned.)
  const paint = async () => {
    if (it && now.off > 30 && way !== 'dead') { step(); now.off = off(); return; }
    hold(); step(); laid = []; const from = real.now(); draw(); const ms = real.now() - from; count += 1;
    if (it) now.off = off();
    // (Of the sky round you and of the cloud flown to from outside, each by how far up it is.)
    const its = laid.filter((q) => q[0] === 1 || Math.abs(q[3] / now.off - 1) < 0.02), much = its.reduce((s, q) => s + q[2], 0), sharp = its.reduce((s, q) => s + q[1] * q[2], 0) / Math.max(1, much);
    frames.push([+(real.now() - began).toFixed(1), +ms.toFixed(2), now.stop, +now.off.toFixed(3), +sharp.toFixed(3), +much.toFixed(2), laid.length, now.still ? 1 : 0, its.map((q) => `${q[0] ? 'sky ' : ''}${q[4]}@${q[5]}x${q[2].toFixed(1)}`).join('+')]);
    const next = start + ((count + late) * 1000) / 60, wait = next - real.now(); if (wait < -100) late += Math.ceil((-wait * 60) / 1000);
    await new Promise((r) => (wait > 1 ? setTimeout(r, wait) : setImmediate(r)));
  };
  for (let k = 0; k < 500 && NOW.livedBy(g) === null; k += 1) await paint();
  for (let k = 0; k < (way === 'dead' ? 240 : 200); k += 1) await paint();
  let heart = 0, point = () => {};
  if (way !== 'dead') {
    const place = (k) => { const s = g.systems[k], { off: o } = g.sb; return { x: s.x + o[k * 3], y: s.y + o[k * 3 + 1], z: s.z + o[k * 3 + 2] }; }, cell = (q) => { const c = eye(), [dx, dy, dz] = [q.x - c.x, q.y - c.y, q.z - c.z], a = dx * c.fx + dy * c.fy + dz * c.fz; return { x: w / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) / a) * c.focal, y: h / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) / a) * c.focal, ahead: a, off: Math.hypot(dx, dy, dz) }; };
    it = require(path.join(tree, 'Temp', 'NEBULAE', 'fly.cjs')).clouds({ L, state, v, env, sky: () => g, gv: () => O.galaxyValues(state, v) })(NOW.livedBy(g).f).filter((c) => c.kind === way).sort((a, b) => b.size / cell(b).off - a.size / cell(a).off).find((c) => { const q = cell(c); return q.ahead > 0 && q.x > 20 && q.x < w - 20 && q.y > 12 && q.y < h - 12; });
    if (it === undefined) throw new Error('no such cloud in view');
    heart = g.systems.map((_, k) => { const s = place(k); return [Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z) / it.size, k]; }).sort((a, b) => a[0] - b[0])[0][1]; sunAt = () => place(heart);
    point = () => { const q = cell(way === 'birth' ? sunAt() : it); if (q.ahead > 0 && q.x > 1 && q.x < w - 1 && q.y > 1 && q.y < h - 1) env.pointer = { x: q.x, y: q.y, down: false, vx: 0, vy: 0 }; }; point();
  }
  console.log(`${opt.one} ${way}: cloud ${it.seed}, ${off().toFixed(1)} of its sizes off`);
  const stills = opt.stills === undefined ? null : fs.openSync(opt.stills, 'w'), row = Buffer.alloc(w * h * 3), names = [];
  const keep = (name) => { if (stills === null) return; px.forEach((q, k) => { const c = (q & 0xffffff) === 0 ? env.ground : q; row[k * 3] = c & 255; row[k * 3 + 1] = (c >>> 8) & 255; row[k * 3 + 2] = (c >>> 16) & 255; }); fs.writeSync(stills, row); names.push(name); };
  const settled = () => g.visit === null || (Math.abs(Math.log(g.visit.shown / g.visit.zoom)) < 0.02 && g.visit.arrive >= 1), rest = Number(opt.rest ?? 1.4) * 60;
  const turn = async (action, name) => { now.stop += 1; now.still = false; now.way = name; if (now.off > 30) { start = real.now(); count = late = 0; } act(action); for (let k = 0; k < (now.off > 30 ? 40 : 150) && (k < 13 || !settled()); k += 1) await paint(); now.still = true; if (now.off < 6) { for (let k = 0; k < rest; k += 1) await paint(); keep(`${name} ${now.off.toFixed(2)}`); } };
  const nearEnough = () => { const e = eye(), s = sunAt(); return way === 'dead' ? Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) / it.size < 0.12 : way === 'birth' ? Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) / it.size < 0.12 : now.off < 0.35; };
  for (let n = 0, least = Infinity, past = 0; n < 60 && !nearEnough(); n += 1) { if (now.off < least) least = now.off; else if ((past += 1) > 10) break; if (way !== 'dead' && (way === 'birth' ? g.visit?.system !== heart || g.visit.shown > 3 : now.off > 0.35)) point(); await turn('wheel-in', 'in'); }
  now.stop += 1; now.way = 'stay'; for (let k = 0; k < Number(opt.stay ?? 15) * 60; k += 1) { await paint(); if (k === 120) keep('two seconds by it'); } keep('fifteen seconds by it'); thread.postMessage('memory'); await paint(); await paint();
  for (let n = 0; n < 40 && now.off < 5; n += 1) await turn('wheel-out', 'out');
  thread.postMessage('memory'); for (let k = 0; k < 30 && memory.length < 2; k += 1) await paint();
  fs.writeFileSync(opt.to, JSON.stringify({ one: opt.one, way, looks, frames, names, memory, seen: Y.NEBULAE_SEEN }));
  console.log(`offs ${[...new Map(frames.map((f) => [f[2], f[3]])).values()].map((q) => q.toFixed(2)).join(' ')}`); console.log(`${opt.one} ${way}: ${now.stop} stops, ${frames.length} pictures in ${((real.now() - start0) / 1000).toFixed(0)} s, ${looks.length} asked, the helper holds after fifteen seconds by the star, and at the end: ${memory.map((m) => `${m.blocks} blocks ${m.arrays.toFixed(1)} + light lists ${m.lists.toFixed(1)} + kernel ${m.own.toFixed(1)} = ${(m.arrays + m.lists + m.own).toFixed(1)} MB`).join('; ')}, ${looks.filter((l) => l.took === undefined && !l.dropped).length} never answered; helper: ${JSON.stringify(Y.NEBULAE_SEEN.why)}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
