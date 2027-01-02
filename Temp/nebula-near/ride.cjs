/*
 * THE RIDE, WITHOUT A BROWSER: the page's own engine, rolled into a cloud by the wheel with the pointer on it, a still for every roll; the same moment, galaxy, cloud and sun as `Temp/WAYS/ride.cjs` (claude/the-ways-survey) `nebula-birth` and `nebula`. The helper's work is counted at the laptop's pace, by a counted clock, so two versions are met by the same pictures.
 *   node Temp/nebula-near/ride.cjs <out folder> name=today|new [met=near,inside] [kind=birth|dark] [cloud=<seed>|nth] [galaxy=0] [size=600x323] [rolls=60] [aim=sun|cloud] [rest=1.4] [rests=20 (only from so near on)] [stop=0.35 (ends once so near)] [every=8 (no rests: a roll every so many pictures)] [cure=<file with swaps>] [slow=1] [road=1 (the wheel's aim at a cloud on)] [dark=1] [hold=1 (from 8 of its sizes on the pointer rests on it)] [blind=1 (no cloud is looked at: only the way)] [from=3] [to=0]
 *   (`cure`: a file that gives `[file ending, text, text instead]`, `world.cjs`: a planted fault.)
 *   (`watch_: true`, for times: `NEBULAE/stopwatch.cjs`: the true one; `clock(ms, its)`: what each picture took, and what the page's own clock says it took.)
 * `truth=30,31`: beside those rolls what they should be.
 * Writes <name>.ride.json (each still: how far off, what the clouds did) and <name>.ride.rgb; `ride-look.cjs` lays several side by side and counts.
 */
const fs = require('node:fs'), path = require('node:path');
const { ROOT, loader } = require('../nebula-body/world.cjs');
const CLOCK = { cycle: 253, minutes: 180, f: 0.38 };

/** `opt` as on the command line; `see(p, info)` for every still, `each(p)` for every picture drawn. */
function ride(opt, see, each = null) {
  const [w, h] = (opt.size ?? '600x323').split('x').map(Number), kind = opt.kind ?? 'birth', slow = Number(opt.slow ?? 1);
  if (opt.watch_ === true) globalThis.__timing = true;
  // (A tree from before the near clouds says nowhere which clouds stand: told here, and nothing else of it touched.)
  const root = path.resolve(opt.tree ?? ROOT), LIVE = 'starfieldplus/nebula/live.ts', lacks = !fs.readFileSync(path.join(root, 'app/lib/backdrops', LIVE), 'utf8').includes('export const standingNow'), held_ = 'let held: Held | null = null;';
  const L = loader(root, [...(opt.swaps ?? []), ...(lacks ? [[LIVE, held_, `${held_} export const standingNow = (): Stood[] => (held === null ? [] : [...held.clouds.values()].filter((c) => c.view.here).map((c) => c.stood));`]] : [])]);
  // (`even=0`: the wheel without its glide.)
  if (opt.even === '0') L.of('even-wheel.ts').EVEN_WHEEL.on = false;
  const Y = L.of('starfieldplus/nebula/live.ts'), H = L.of('starfieldplus/nebula/helper.ts');
  for (const k of (opt.met ?? '').split(',').filter(Boolean)) Y.MET[k] = true;
  const R = L.of('cyclical/road.ts');
  if (opt.road === '1') R.CLOUD_ROAD.on = true;
  if (opt.dark === '1') Y.MET.dark = true;
  // (What the laptop's helper takes, as `nebula-body/film.cjs` `lag=laptop`.)
  const line = [];
  let hand = null;
  // (One from outside kept in depths takes five times what a flat one does: measured with `look-at.cjs`, 2026-12-25; till then the bench gave it for the flat one's price, and it stood there sooner than it can.)
  // (`pace=plain`: a helper with no kernel, as measured till 2026-12-26. With one (`look-times.cjs`, on the dearest of the four clouds, a laptop being a fifth quicker than a rented computer here): a picture in depths 1.0e-5 s a dot for 3.2e-5, the fine fire 1.7e-5 for 6.8e-5, a sky and an air a quarter to a third.)
  const plain = opt.pace === 'plain' || (() => { try { return L.of('starfieldplus/nebula/looking.ts'); } catch { return null; } })()?.LOOKS.kernel !== true;
  const [aDot, fiery, sky_, airy, flat_, begun] = plain ? [3.2e-5, 6.8e-5, 1, 1, 1, 0.03] : [1.0e-5, 1.7e-5, 0.25, 0.38, 0.36, 0.01];
  const lagOf = (m) => slow * (m.fires !== undefined ? m.fires.at.length * m.fires.k ** 2 * fiery : m.quick === true ? begun + m.frames[0].w * m.frames[0].h * aDot : m.stage === true ? m.frames[0].w * m.frames[0].h * aDot * (m.gives === true ? 1.1 : 1) : m.parts.length === 0 ? 0.1 : m.air === 'soft' ? 1.8 * airy : m.air === true ? 3 * airy : m.frames.length > 1 ? (m.law === undefined ? 1 : sky_) * (Math.max(...m.frames.map((f) => f.w)) > 100 ? 6 : 3.7) : m.deep === true ? m.frames[0].w * m.frames[0].h * 1.5e-5 * flat_ : (m.law === undefined ? 1 : flat_) * (0.2 + (m.frames[0].w / 480) ** 2));
  H.nebulaThread.start = () => {
    let ticks = 0;
    const answers = [], helper = H.makeHelper((m) => answers.push(m), () => (ticks += 0.02));
    const tell = () => { while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); };
    hand = () => { for (let k = 0; k < 40 && helper.more(); k += 1) helper.goOn(); tell(); };
    const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => {
      if (m.type === 'drop') { for (let k = line.length - 1; k >= 0; k -= 1) if (line[k].patient) line.splice(k, 1); helper.take(m); return; }
      if (m.type === 'hush') { helper.take(m); return; }
      if (m.type === 'look') p.inks = m.inks;
      if (opt.blind === '1' && m.type !== 'deal') return;
      if (opt.watch !== undefined) console.log(`   ${(clock.ms / 1000).toFixed(2)} s: asked ${m.type}${m.fires ? ` fires ${m.fires.at.length}` : m.quick ? ' quick' : m.stage ? ' stage' : ''}${m.air ? ` air ${m.air}` : ''}${m.frames?.length > 1 ? ` sky ${m.frames.length}` : ''} ${m.frames?.[0]?.w ?? ''}${m.patient ? ' patient' : ''} ${m.parts?.[0]?.block.name ?? ''}, ${m.type === 'look' ? lagOf(m).toFixed(1) : 0} s; ${line.length} before it`);
      line.push({ patient: m.patient === true, fires: m.fires !== undefined, quick: m.quick === true, left: m.type === 'look' ? lagOf(m) : m.type === 'make' ? 0 : 0.1, go: () => { helper.take(m); tell(); } });
    } };
    return it;
  };
  const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts');
  const clock = { ms: 0 }, hour = Number(opt.f ?? CLOCK.f);
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (CLOCK.cycle + hour) * CLOCK.minutes * 60_000 + clock.ms;
  S.AUTO.on = false;
  const v = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: CLOCK.minutes, cell: 4 });
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(3, 7, 5) }, D = require('../NEBULAE/png.cjs').dyes();
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), px = new Uint32Array(w * h), state = O.omegaEngine.init(env, v);
  const step = (dt = 1000 / 60) => { L.tick(dt); clock.ms += dt; O.omegaEngine.step(state, v, env); };
  const draw = () => O.omegaEngine.render(state, v, px, palette, env);
  let count = 0;
  const frame = () => {
    step();
    const began = process.hrtime.bigint();
    L.aside(() => {
    for (let time = 1 / 60; line.length > 0; ) {
      const job = line.find((q) => q.quick) ?? line.find((q) => !q.patient) ?? line.find((q) => q.fires) ?? line[0], spent = Math.min(time, job.left);
      job.left -= spent;
      time -= spent;
      if (job.left > 1e-9) break;
      line.splice(line.indexOf(job), 1);
      job.go();
    }
    hand?.();
    });
    p.helped = Number(process.hrtime.bigint() - began) / 1e6;
    // (`thin=5`: farther off than so many of its sizes only every sixth picture is drawn: the way is the same, and the ride three times as quick.)
    const far = opt.thin !== undefined && (p.it === undefined || p.cell(p.it).off > p.it.size * Number(opt.thin));
    if ((opt.blind !== '1' && !far) || (count += 1) % (opt.blind === '1' ? 12 : 6) === 0) {
      const its = L.now(), from = process.hrtime.bigint();
      draw();
      const took = Number(process.hrtime.bigint() - from) / 1e6;
      opt.clock?.(took, L.now() - its);
    }
    each?.(p);
  };
  const p = { dark: opt.dark === '1', L, Y, R, env, px, palette, state, frame, sky: () => state.galaxy ?? state };
  draw(); step(); draw();
  const m = state.cosmos.cycle.matter, dots = [];
  for (let i = 0; i < m.n; i += 1) {
    if (state.cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, m, i);
    if (seed === G.HOME_SEED || G.specOfDot(state.cosmos.cycle, m, i, seed).kind !== 'spiral') continue;
    const fate = F.fateAt(state.cosmos.cycle, i, F.newFate());
    if (F.stageOf(F.fateOf(fate), hour).stage !== 'burning' || !(fate[F.SWALLOW_AT ?? 0] > hour + 0.12 || F.SWALLOW_AT === undefined)) continue;
    const at = S.dotAt(state.cosmos, i, env);
    if (at.x > 0.1 * w && at.x < 0.9 * w && at.y > 0.12 * h && at.y < 0.88 * h) dots.push([Math.hypot(at.x - w / 2, (at.y - h / 2) * 1.6), i]);
  }
  dots.sort((a, b) => a[0] - b[0]);
  const dot = opt.dot !== undefined ? Number(opt.dot) : dots[Number(opt.galaxy ?? 0)][1];
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  O.omegaEngine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) step();
  if (state.rung !== 'galaxy') throw new Error('never in a galaxy');
  const g = p.sky(), sun = L.of('starfieldplus/sun-now.ts');
  for (let k = 0; k < 500 && sun.livedBy(g) === null; k += 1) frame();
  for (let k = 0; k < 200; k += 1) frame();
  const all = Y.standingNow(), GC = L.of('starfieldplus/universe.ts').newCamera(), cam = () => L.of('starfieldplus/sim.ts').galaxyCameraOf(g, GC);
  const cell = (q, c = cam()) => { const [dx, dy, dz] = [q.x - c.x, q.y - c.y, q.z - c.z], a = dx * c.fx + dy * c.fy + dz * c.fz; return { x: w / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) / a) * c.focal, y: h / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) / a) * c.focal, ahead: a, off: Math.hypot(dx, dy, dz) }; };
  const inView = (c) => { const q = cell(c); return q.ahead > 0 && q.x > 20 && q.x < w - 20 && q.y > 12 && q.y < h - 12; };
  const of = all.filter((c) => c.name.startsWith(kind)).sort((a, b) => b.size / cell(b).off - a.size / cell(a).off);
  if (opt.list === '1') return { p, all: of.map((c) => ({ ...c, seen: inView(c), ...cell(c) })), dots, dot };
  const it = opt.cloud === undefined || Number(opt.cloud) < 100 ? of.filter(inView)[Number(opt.cloud ?? 0)] : of.find((c) => c.name.endsWith(` ${opt.cloud}`));
  if (it === undefined) throw new Error(`no such cloud: ${of.map((c) => c.name).join(', ')}`);
  const place = (k) => { const s = g.systems[k], { off } = g.sb; return { x: s.x + off[k * 3], y: s.y + off[k * 3 + 1], z: s.z + off[k * 3 + 2] }; };
  const heart = g.systems.map((_, k) => { const s = place(k); return [Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z) / it.size, k]; }).sort((a, b) => a[0] - b[0])[0][1];
  const aim = () => (opt.aim ?? (kind === 'birth' ? 'sun' : 'cloud')) === 'sun' ? place(heart) : it;
  const info = (n) => { const m = p.meant && cell(p.meant), c = cell(it), s = cell(place(heart)), t = Y.NEBULAE_SEEN; return { n, stages: Y.stagesNow?.(it.name) ?? '', meant: m && [m.x, m.y, m.ahead / it.size], off: c.off / it.size, x: c.x, y: c.y, ahead: c.ahead / it.size, sunX: s.x, sunY: s.y, follows: g.visit?.spot !== undefined ? -1 : g.visit?.system, shown: g.visit?.shown, seen: { ...t, why: undefined }, say: Y.SAY?.() }; };
  if (opt.told !== '0') console.log(`${opt.name ?? ''} galaxy ${dot}, ${it.name}, size ${it.size.toFixed(0)}, ${(cell(it).off / it.size).toFixed(1)} of its sizes off; sun ${heart}, ${(Math.hypot(place(heart).x - it.x, place(heart).y - it.y, place(heart).z - it.z) / it.size).toFixed(2)} from its middle`);
  p.eyeAt = () => { const c = cam(); return { x: (c.x - it.x) / it.size, y: (c.y - it.y) / it.size, z: (c.z - it.z) / it.size, fx: c.fx, fy: c.fy, fz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, focal: c.focal }; };
  p.hour = () => hour + clock.ms / (CLOCK.minutes * 60_000);
  p.it = it; p.heart = heart; p.cell = cell; p.info = info;
  if (opt.setup) opt.setup(p);
  const point = (a) => { const q = cell(a); if (q.ahead > 0 && q.x > 1 && q.x < w - 1 && q.y > 1 && q.y < h - 1) { env.pointer = { x: q.x, y: q.y, down: false, vx: 0, vy: 0 }; return true; } return false; };
  const [every, rest] = [opt.every === undefined ? 0 : Number(opt.every), Number(opt.rest ?? 1.4)];
  point(aim());
  if (opt.wait !== undefined) for (let k = 0; k < Number(opt.wait) * 60; k += 1) frame();
  see(p, info(0));
  let least = Infinity, past = 0;
  for (let n = 1; n <= Number(opt.rolls ?? 60); n += 1) {
    const v0 = g.visit, c = cell(it);
    if (kind === 'birth' && opt.aim !== 'cloud' && v0?.system === heart && v0.spot === undefined && v0.shown < 1.2) break;
    if (c.off < it.size * Number(opt.stop ?? 0.35)) break;
    if (c.off < least) least = c.off; else if ((past += 1) > Number(opt.past ?? 10)) break;
    // (`hold=1`: from 8 of its sizes on the pointer rests, on a place of its round with no sun by it; the point meant there is watched.)
    if (opt.hold === '1' && p.meant === undefined && c.off < it.size * 8) {
      const q = cell(it), r = (cam().focal * it.size) / c.off, bare = (x, y) => g.systems.every((_, k) => { const s = cell(place(k)); return s.ahead <= 0 || Math.hypot(s.x - x, s.y - y) > 8; });
      const spots = [0, 0.25, 0.45, 0.6].flatMap((s) => [0, 1, 2, 3, 4, 5].map((n) => [q.x + s * r * Math.cos(n * 1.05), q.y + s * r * Math.sin(n * 1.05)])), [x, y] = (spots.find(([a, b]) => bare(a, b) && Math.hypot(a - env.pointer.x, b - env.pointer.y) > 3) ?? spots[1]).map(Math.round), e = cam(), a = (x - w / 2) / e.focal, b = (h / 2 - y) / e.focal, l = Math.sqrt(1 + a * a + b * b);
      p.meant = { x: e.x + ((e.fx + e.rx * a + e.ux * b) / l) * c.off, y: e.y + ((e.fy + e.ry * a + e.uy * b) / l) * c.off, z: e.z + ((e.fz + e.rz * a + e.uz * b) / l) * c.off };
      env.pointer = { x, y, down: false, vx: 0, vy: 0 };
    }
    if (p.meant === undefined && (kind === 'birth' && opt.aim !== 'cloud' ? v0?.system !== heart || v0.shown > 3 : c.off > it.size * 0.35)) point(aim());
    O.omegaEngine.action(state, 'wheel-in', v, env);
    if (every > 0) for (let k = 0; k < every; k += 1) frame();
    else { for (let k = 0; k < 156 && (k < 13 || (g.visit !== null && (Math.abs(Math.log(g.visit.shown / g.visit.zoom)) >= 0.02 || g.visit.arrive < 1))); k += 1) frame(); for (let k = 0; k < (c.off > it.size * Number(opt.rests ?? 20) ? 0 : rest * 60); k += 1) frame(); }
    see(p, info(n));
  }
  if (opt.out !== undefined) for (let n = 1; n <= Number(opt.out); n += 1) { O.omegaEngine.action(state, 'wheel-out', v, env); for (let k = 0; k < (every || 60); k += 1) frame(); see(p, { ...info(n + 100), way: 'out' }); }
  return p;
}
/** What a still should be: every cell of the cloud looked at from where the eye is, by the law with both ways on (no stars, no galaxy). Some seconds each. */
function truthOf(p) {
  const { L, it, env: { w, h } } = p, H = L.of('starfieldplus/nebula/helper.ts'), K = L.of('starfieldplus/nebula/kept.ts'), A = L.of('starfieldplus/nebula/air.ts'), M = L.of('starfieldplus/nebula/march.ts'), c = p.eyeAt();
  let tile = null;
  const f = c.focal, helper = H.makeHelper((m) => { if (m.type === 'seen') [tile] = m.tiles; }, () => 0);
  helper.take({ type: 'look', id: 1, parts: [{ block: { name: 'true', side: 96, making: it.making }, age: it.ageAt(p.hour()), on: [...it.on], x: c.x, y: c.y, z: c.z }], frames: [{ nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0, left: -w / 2 / f, low: -h / 2 / f, wide: w / f, high: h / f, w, h }], inks: p.inks, long: 1, law: { near: true, inside: true, dark: p.dark, cell: 1 / f } });
  const sheet = new Int32Array(w * h), stack = new Int32Array(w * h), off = Math.hypot(c.x, c.y, c.z);
  // (How much it hides of what is behind it, by blocks of 6 cells: `four.cjs`.)
  truthOf.hides = () => { const out = []; for (let j = 0; j + 6 <= h; j += 6) for (let i = 0; i + 6 <= w; i += 6) { let s = 0; for (let y = 0; y < 6; y += 1) for (let x = 0; x < 6; x += 1) s += (tile.over[(h - 1 - j - y) * w + i + x] >>> 24) / 255; out.push(+(s / 36).toFixed(3)); } return out; };
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const at = (h - 1 - j) * w + i; stack[j * w + i] = tile.under[at] | ((tile.over[at] >>> 24) << 24); }
  const V = L.of('starfieldplus/nebula/volume.ts'), on = [...it.on], birth = it.making.kind === 'birth', vol = birth ? V.finish(L.of('starfieldplus/nebula/makers.ts').makeNebula({ ...it.making, side: 96 })) : null;
  if (birth) V.finish(V.lightVolume(vol, it.ageAt(p.hour()), (k) => on[k]));
  A.layAir(sheet, stack, w, h, c, null, 0, 1, { tones: K.tonesFor(off, M.insideAt(off), p.inks.expose, it.making.kind === 'dark', birth ? M.eyeSets(M.brightRound(vol, on), c.x, c.y, c.z) : 1), ground: p.env.ground & 0xffffff, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 16, scatter: K.WHICH, veil: 0x01000000, reds: 0x02000000 });
  return Uint32Array.from(sheet, (q) => ((q & 0xffffff) === 0 ? p.env.ground : (q & 0xffffff) | 0xff000000) >>> 0);
}
module.exports = { ride, truthOf };
if (require.main === module) {
  const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
  if (opt.cure !== undefined) opt.swaps = require(path.resolve(opt.cure));
  if (opt.list === '1') { const { all, dots, dot } = ride(opt); console.log('galaxies', dots.slice(0, 6).map((d) => d[1]).join(' '), '| in', dot); for (const c of all) console.log(c.name, 'size', c.size.toFixed(0), 'off', (c.off / c.size).toFixed(1), 'y', (c.y0 ?? c.at?.y ?? NaN), c.seen ? 'in view' : ''); process.exit(0); }
  fs.mkdirSync(out, { recursive: true });
  const film = fs.openSync(path.join(out, `${opt.name}.ride.rgb`), 'w'), stills = [], [w, h] = (opt.size ?? '600x323').split('x').map(Number), row = Buffer.alloc(w * h * 3), from = Date.now();
  // (`truth=30,31`: beside those rolls what they should be, as a ride of its own, <name>-true.)
  const wants = (opt.truth ?? '').split(',').filter(Boolean).map(Number), trues = [];
  const put = (to, px, p) => { px.forEach((q, k) => { const c = (q & 0xffffff) === 0 ? p.env.ground : q; row[k * 3] = c & 255; row[k * 3 + 1] = (c >>> 8) & 255; row[k * 3 + 2] = (c >>> 16) & 255; }); fs.writeSync(to, row); };
  const beside = wants.length > 0 ? fs.openSync(path.join(out, `${opt.name}-true.ride.rgb`), 'w') : null;
  ride(opt, (p, i) => {
    if (wants.includes(i.n)) { put(beside, truthOf(p), p); trues.push(i); }
    if (i.off > Number(opt.from ?? 6) || i.off < Number(opt.to ?? 0)) return;
    put(film, p.px, p);
    stills.push(i);
    console.log(`${opt.name} ${i.n}: ${i.off.toFixed(2)} off, stages ${i.stages}, at ${i.x.toFixed(0)},${i.y.toFixed(0)}, follows ${i.follows}, within ${i.seen.within} sky ${i.seen.sky} open ${i.seen.open} looks ${i.seen.looks}`);
  });
  if (beside !== null) fs.writeFileSync(path.join(out, `${opt.name}-true.ride.json`), JSON.stringify({ w, h, stills: trues }));
  fs.writeFileSync(path.join(out, `${opt.name}.ride.json`), JSON.stringify({ w, h, stills }));
  console.log(`${opt.name}: ${stills.length} stills in ${((Date.now() - from) / 1000).toFixed(0)} s`);
  process.exit(0);
}
