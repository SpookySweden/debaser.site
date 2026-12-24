// THE NEW GROUND: what the ground costs, whole pictures at DOT SIZE 5 (384 x 216), the lines of BRIEF.md part 0: the net as it is, the net of piece B (A: --ways A), and the readable ground (paper as it was: --ways paper), in turns, in ONE run, with the helper
// threads baking as on the site and the site's own budgets a picture. About a minute and a half. Nothing else should run beside it.
//   node Temp/new-ground/laptop.cjs [--parts] [--rounds 2] [--views 0,4] [--ways net,C,B,A,paper,readable] [--size 384x216]
// AIM on Luke's laptop: 9 ms in the middle, 13 for one in twenty, on every line.
const { performance } = require('node:perf_hooks');
const { load, worldOf, paletteOf, placeOf } = require('../terrain-readable/lib.cjs');
const { makeShim } = require('../terrain-bake2/shim.cjs');
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const [W, H] = opt('size', '384x216').split('x').map(Number);
const VIEWS = [['green 1.012', 'temperate', 0, 1.012], ['green 1.05', 'temperate', 0, 1.05], ['green 2.2', 'temperate', 0, 2.2], ['sand 1.012', 'desert', 4, 1.012], ['sand 1.5', 'desert', 4, 1.5], ['coming down, green', 'temperate', 0, 1.006, true]];
const WAYS = { net: { ground: true }, D: { ground: true, tree: process.env.D_TREE }, B: { ground: true, off: ['great', 'folds', 'inks'] }, C: { ground: true, off: ['inks'] }, A: { ground: true, light: false, off: ['great', 'folds', 'inks'] }, paper: { paper: true }, readable: {} };
const ways = opt('ways', process.env.D_TREE ? 'net,D' : 'net,B,readable').split(','), views = opt('views', '0,1,2,3,4,5').split(',').map(Number);
const at = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length === 0 ? NaN : s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const Shim = makeShim();
// --parts: where a picture's time goes, by clocks put in in memory only (they cost it a few tenths of a millisecond).
const PARTS = process.argv.includes('--parts'), T = (globalThis.PARTS_OF = {}), CLOCK = '(globalThis as any).performance.now()', AT = (n) => `(globalThis as any).PARTS_OF[${JSON.stringify(n)}]`;
const G = 'globe.ts', N = 'ground-net.ts';
const MARKED = [
  [G, '  const turning = warming ? 0 : turnSome(', `  const tA = ${CLOCK};\n  const turning = warming ? 0 : turnSome(`],
  [G, '  const rest = restStep(ts, seen,', `  const tB = ${CLOCK}; ${AT('tiles landing, or baked here')} = tB - tA;\n  const rest = restStep(ts, seen,`],
  [G, '    netAhead(paper, net, warming ? 0 : (now.bakeMs ?? 1));', `    const tC = ${CLOCK}; ${AT("the engine's own samples")} = tC - tB;\n    netAhead(paper, net, warming ? 0 : (now.bakeMs ?? 1));\n    const tD = ${CLOCK}; ${AT('shadows')} = tD - tC;`],
  [G, '    netDraw(paper, net);', `    const tE = ${CLOCK}; ${AT('the sky and its rim')} = tE - tD;\n    netDraw(paper, net);\n    ${AT('all the net')} = ${CLOCK} - tE;`],
  [N, '    CUT.to = b.pool;\n', `    const tF = ${CLOCK};\n    CUT.to = b.pool;\n`],
  [N, '    b.fill = CUT.at;\n', `    b.fill = CUT.at;\n    ${AT('snipping patches')} += ${CLOCK} - tF;\n`],
  [N, '  const began = c.now();', `  ${AT('snipping patches')} = 0;\n  const began = c.now();`],
];
function open(way) {
  // (The helper threads are kept: while a world's list is made they had nothing to do and ended, and to start one here is to compile TypeScript beside the picture that is being timed, which no browser does.)
  // (D: the ground as it was, from a checkout of b54dd7c8 beside this one: D_TREE.)
  const at = WAYS[way].tree, own = at ? { ...require(`${at}/Temp/terrain-readable/lib.cjs`), Shim: require(`${at}/Temp/terrain-bake2/shim.cjs`).makeShim() } : { load, Shim };
  const L = own.load({ bare: true, plants: [['bake-thread.ts', 'const IDLE_MS = 2500;', 'const IDLE_MS = 600000;'], ...(way === 'net' && PARTS ? MARKED : []), ...(WAYS[way].plant ? require('./plants.cjs')[WAYS[way].plant] : []), ...(way === 'net' ? [...(require('./plants.cjs')[opt('plant', '')] ?? []), ...JSON.parse(process.env.PLANT ?? '[]')] : [])] });
  L.FIN.READ.on = true;
  L.PAPER.on = WAYS[way].paper === true;
  if (WAYS[way].ground) L.GROUND.on = true;
  for (const n of WAYS[way].off ?? []) L.GROUND[n] = false; // (The pieces as they were before.)
  if (WAYS[way].light === false) L.GROUND.light = false; // (The net as it was before the three lights: piece A.)
  globalThis.Worker ??= Shim;
  L.BAKE.registerBakeThreads({ bake: () => new own.Shim() });
  return L;
}
/** Whether the world's list (ground-kinds.ts) is still being made: by a helper thread some seconds, once for a world (D3: and a second more, till the ground has gone over to it). */
const listing = (ts, clock) => { for (const { tiles: t } of ts.seen.values()) if (t.listing !== undefined && t.listing.list === null && !(t.listing.since < clock - 1.2)) return true; return false; };
/** One flight: the times of its pictures (ms), and what the net set down. */
async function flight(L, [, kind, nth, away, down], each = null, before = null, own = null) {
  const { w, body } = worldOf(L, kind, nth), palette = paletteOf(L), place = placeOf(L, w), focal = Math.max(W, H) * 0.55, fov = Math.atan(H / 2 / focal);
  const cam = L.T.makeCamera(...place.g, ...place.t, down ? 2.35 : away, 0.003), right = cross(place.t, place.g), up = own?.sun ?? 0.62, flat = Math.sqrt(1 - up * up);
  const sun = fine(place.g.map((v, i) => v * up + (-right[i] * 0.8 - place.t[i] * 0.6) * flat));
  const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }), px = new Uint32Array(W * H), basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  let clock = 1000;
  const view = () => { L.T.cameraBasis(cam, basis); return { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, now: () => performance.now(), crispStep: 0, weather: null }; };
  const tick = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov);
  // (`own`: a flight of real.cjs's: how high and how fast along, picture by picture; `cold`: from the first picture there is.)
  if (!own?.cold) for (let n = 0; n < 6000; n += 1) { clock += 1 / 60; const s = L.T.terrainDraw(ts, w, px, W, H, view()); if (s.wanted === 0 && n > 24 && !(L.GROUND.on && listing(ts, clock)) && !(L.GROUND.on && L.NET.COUNT.baked + L.NET.COUNT.late > 0)) break; await tick(4); }
  const shares = [], times = [], cpu = [], pieces = [], late = [], nets = [], draws = [], frames = own?.frames ?? (down ? 170 : 100), from = down ? 20 : 40;
  for (let n = 0; n < frames; n += 1) {
    clock += 1 / 60;
    if (own !== null) { const [a, b, t] = own.high(n); cam.lhAim = Math.log(a) + (Math.log(b) - Math.log(a)) * t; if (own.slide(n) > 0) L.T.cameraPan(cam, 0, own.slide(n)); }
    else if (down) cam.lhAim = Math.log(1.35) + (Math.log(away - 1) - Math.log(1.35)) * Math.min(1, n / (frames - 1));
    else L.T.cameraPan(cam, 0, 0.0022);
    L.T.cameraStep(cam, 1 / 60, fov);
    cam.idle = -1e9;
    px.fill(0);
    const v = view(), c0 = process.threadCpuUsage();
    if (before !== null) before();
    const t = performance.now();
    L.T.terrainDraw(ts, w, px, W, H, v);
    const took = performance.now() - t, c1 = process.threadCpuUsage();
    if (each !== null) each(n, took, Math.exp(cam.lh ?? 0), px);
    if (n >= from) { times.push(took); cpu.push((c1.user + c1.system - c0.user - c0.system) / 1000); if (PARTS && L.GROUND.on) shares.push({ all: took, ...T, 'new tiles\' nets': L.NET.COUNT.bakeMs, 'laying the pieces': L.NET.COUNT.ms - T['snipping patches'], cut: L.NET.COUNT.cut, pieces: L.NET.COUNT.pieces, baked: L.NET.COUNT.baked, behind: L.NET.COUNT.behind }); if (L.GROUND.on) { pieces.push(L.NET.COUNT.pieces); late.push(L.NET.COUNT.late); nets.push(L.NET.COUNT.bakeMs); draws.push(L.NET.COUNT.ms); } }
    // (The rest of the sixtieth of a second is the helpers'.)
    await tick(Math.max(1, 16 - took));
  }
  if (PARTS && L.GROUND.on) say(shares);
  return { times, cpu, pieces, late, nets, draws };
}
function say(rows) {
  const names = Object.keys(rows[0]), slow = rows.slice().sort((a, b) => b.all - a.all).slice(0, Math.ceil(rows.length / 10)), mean = (r, n) => r.reduce((a, x) => a + x[n], 0) / r.length;
  console.table(names.map((n) => ({ part: n, middle: +at(rows.map((r) => r[n]), 0.5).toFixed(2), 'the mean': +mean(rows, n).toFixed(2), 'mean of the slowest tenth': +mean(slow, n).toFixed(2) })));
}
if (require.main !== module) module.exports = { open, flight };
else (async () => {
  const lib = Object.fromEntries(ways.map((w) => [w, open(w)])), got = {};
  for (let r = 0; r < Number(opt('rounds', 2)); r += 1) for (const v of views) for (const w of r % 2 ? ways.slice().reverse() : ways) { const f = await flight(lib[w], VIEWS[v]), k = (got[v] ??= {})[w] ??= { times: [], cpu: [], pieces: [], late: [], nets: [], draws: [] }; for (const n of Object.keys(k)) k[n].push(...f[n]); }
  const two = (x) => `${at(x, 0.5).toFixed(1)} / ${at(x, 0.95).toFixed(1)}`;
  console.log(`${require('node:os').cpus()[0].model}; ${W} x ${H}; ms a whole picture, the middle one / one in twenty`);
  for (const w of ways) if (process.argv.includes('--late')) console.log(w, views.map((v) => `${VIEWS[v][0]}: late ${got[v][w].late.reduce((a, b) => a + b, 0)}, setting down ${two(got[v][w].draws)}, cutting ${two(got[v][w].nets)}, pieces ${at(got[v][w].pieces, 0.5)}`).join('; '));
  // (The page's own work: what its thread computed, whatever else the machine did meanwhile. With helpers busy on a small machine the clock counts their crowding too.)
  console.table(views.map((v) => ({ view: VIEWS[v][0], ...Object.fromEntries(ways.flatMap((w) => [[w, `${two(got[v][w].times)} (most ${at(got[v][w].times, 1).toFixed(0)})`], [`${w}, own work`, `${two(got[v][w].cpu)} (most ${at(got[v][w].cpu, 1).toFixed(0)})`]])), ...(got[v].net ? { 'pieces, middle / most': `${at(got[v].net.pieces, 0.5)} / ${at(got[v].net.pieces, 1)}`, 'of it setting the net down': two(got[v].net.draws), 'cutting new tiles': two(got[v].net.nets), 'late tiles': got[v].net.late.reduce((a, b) => a + b, 0), aim: at(got[v].net.times, 0.5) <= 9 && at(got[v].net.times, 0.95) <= 13 ? 'inside' : 'OVER' } : {}) })));
  process.exit(0);
})();
