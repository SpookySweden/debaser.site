// THE NEW GROUND: what the ground costs, whole pictures at DOT SIZE 5 (384 x 216), the lines of BRIEF.md part 0: the net, paper as it was and the readable ground, in turns, in ONE run, with the helper
// threads baking as on the site and the site's own budgets a picture. About a minute and a half. Nothing else should run beside it.
//   node Temp/new-ground/laptop.cjs [--rounds 2] [--views 0,4] [--ways net,paper,readable] [--size 384x216]
// AIM on Luke's laptop: 9 ms in the middle, 13 for one in twenty, on every line.
const { performance } = require('node:perf_hooks');
const { load, worldOf, paletteOf, placeOf } = require('../terrain-readable/lib.cjs');
const { makeShim } = require('../terrain-bake2/shim.cjs');
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const [W, H] = opt('size', '384x216').split('x').map(Number);
const VIEWS = [['green 1.012', 'temperate', 0, 1.012], ['green 1.05', 'temperate', 0, 1.05], ['green 2.2', 'temperate', 0, 2.2], ['sand 1.012', 'desert', 4, 1.012], ['sand 1.5', 'desert', 4, 1.5], ['coming down, green', 'temperate', 0, 1.006, true]];
const WAYS = { net: { ground: true }, paper: { paper: true }, readable: {} };
const ways = opt('ways', 'net,paper,readable').split(','), views = opt('views', '0,1,2,3,4,5').split(',').map(Number);
const at = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length === 0 ? NaN : s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const Shim = makeShim();
function open(way) {
  const L = load({ bare: true });
  L.FIN.READ.on = true;
  L.PAPER.on = WAYS[way].paper === true;
  if (WAYS[way].ground) L.GROUND.on = true;
  globalThis.Worker ??= Shim;
  L.BAKE.registerBakeThreads({ bake: () => new Shim() });
  return L;
}
/** One flight: the times of its pictures (ms), and what the net set down. */
async function flight(L, [, kind, nth, away, down]) {
  const { w, body } = worldOf(L, kind, nth), palette = paletteOf(L), place = placeOf(L, w), focal = Math.max(W, H) * 0.55, fov = Math.atan(H / 2 / focal);
  const cam = L.T.makeCamera(...place.g, ...place.t, down ? 2.35 : away, 0.003), right = cross(place.t, place.g), flat = Math.sqrt(1 - 0.62 * 0.62);
  const sun = fine(place.g.map((v, i) => v * 0.62 + (-right[i] * 0.8 - place.t[i] * 0.6) * flat));
  const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }), px = new Uint32Array(W * H), basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  let clock = 1000;
  const view = () => { L.T.cameraBasis(cam, basis); return { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, now: () => performance.now(), crispStep: 0, weather: null }; };
  const tick = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov);
  for (let n = 0; n < 200; n += 1) { clock += 1 / 60; const s = L.T.terrainDraw(ts, w, px, W, H, view()); if (s.wanted === 0 && n > 24 && !(L.GROUND.on && L.NET.COUNT.baked + L.NET.COUNT.late > 0)) break; await tick(4); }
  const times = [], pieces = [], late = [], nets = [], draws = [], frames = down ? 170 : 100, from = down ? 20 : 40;
  for (let n = 0; n < frames; n += 1) {
    clock += 1 / 60;
    if (down) cam.lhAim = Math.log(1.35) + (Math.log(away - 1) - Math.log(1.35)) * Math.min(1, n / (frames - 1));
    else L.T.cameraPan(cam, 0, 0.0022);
    L.T.cameraStep(cam, 1 / 60, fov);
    cam.idle = -1e9;
    px.fill(0);
    const v = view(), t = performance.now();
    L.T.terrainDraw(ts, w, px, W, H, v);
    const took = performance.now() - t;
    if (n >= from) { times.push(took); if (L.GROUND.on) { pieces.push(L.NET.COUNT.pieces); late.push(L.NET.COUNT.late); nets.push(L.NET.COUNT.bakeMs); draws.push(L.NET.COUNT.ms); } }
    // (The rest of the sixtieth of a second is the helpers'.)
    await tick(Math.max(1, 16 - took));
  }
  return { times, pieces, late, nets, draws };
}
(async () => {
  const lib = Object.fromEntries(ways.map((w) => [w, open(w)])), got = {};
  for (let r = 0; r < Number(opt('rounds', 2)); r += 1) for (const v of views) for (const w of r % 2 ? ways.slice().reverse() : ways) { const f = await flight(lib[w], VIEWS[v]), k = (got[v] ??= {})[w] ??= { times: [], pieces: [], late: [], nets: [], draws: [] }; for (const n of Object.keys(k)) k[n].push(...f[n]); }
  const two = (x) => `${at(x, 0.5).toFixed(1)} / ${at(x, 0.95).toFixed(1)}`;
  console.log(`${require('node:os').cpus()[0].model}; ${W} x ${H}; ms a whole picture, the middle one / one in twenty`);
  console.table(views.map((v) => ({ view: VIEWS[v][0], ...Object.fromEntries(ways.map((w) => [w, two(got[v][w].times)])), ...(got[v].net ? { 'pieces, middle / most': `${at(got[v].net.pieces, 0.5)} / ${at(got[v].net.pieces, 1)}`, 'of it setting the net down': two(got[v].net.draws), 'cutting new tiles': two(got[v].net.nets), 'late tiles': got[v].net.late.reduce((a, b) => a + b, 0), aim: at(got[v].net.times, 0.5) <= 9 && at(got[v].net.times, 0.95) <= 13 ? 'inside' : 'OVER' } : {}) })));
  process.exit(0);
})();
