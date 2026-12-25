/*
 * NEBULA LOOK: one cloud alone before a plain field of stars, painted and laid as the page does it (`kept.ts` paint, lay, putSheet), in rows by several helpers at once.
 *   NODE_PATH=<node_modules> node Temp/NEBULA-LOOK/still.cjs <out.png> kind=birth seed=3 age=0.5 from=0,0,-1.9 at=0,0,0 lamps=x,y,z,heat,power;... size=480x270 side=96 [layer=natural] [long=1] [dust=] [tree=<folder>] [big=4] [set=look.hollow:20,ink.tones:12]
 */
const path = require('node:path'), { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const opt = Object.fromEntries((isMainThread ? process.argv.slice(3) : workerData.args).map((a) => a.split(/=(.*)/s)));
const { loader } = require('../NEBULAE/loader.cjs'), { png, dyes } = require('../NEBULAE/png.cjs');
const nums = (s) => s.split(',').map(Number);
const [W, H] = (opt.size ?? '480x270').split('x').map(Number);
const lamps = opt.lamps === 'none' ? [] : (opt.lamps ?? '0.1,0.25,0,0.95,1').split(';').map((s) => { const [x, y, z, heat, power = 1] = nums(s); return { x, y, z, heat, power }; });
const eye = nums(opt.from ?? '0,0.1,-1.9'), at = nums(opt.at ?? '0,0,0');
const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
const f = norm(at.map((q, i) => q - eye[i])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
const focal = Number(opt.focal ?? 0.9) * H, off = Math.hypot(...eye);
const L = loader(opt.tree ?? path.join(__dirname, '..', '..')), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), ground = E.pixel(...(opt.ground ?? '3,7,5').split(',').map(Number));
const knobs = { ...(opt.tree === undefined ? { ink: K.INK, alike: K.ALIKE, dusty: K.DUSTY, skylit: L.of('starfieldplus/nebula/march.ts').SKYLIT ?? {} } : {}), look: L.of('starfieldplus/nebula/march.ts').LOOK, wind: L.of('starfieldplus/nebula/volume.ts').WIND ?? {} };
for (const one of (opt.set ?? '').split(',').filter(Boolean)) { const [, set, name, to] = /^(\w+)\.(\w+):(.+)$/.exec(one); if (knobs[set][name] === undefined) throw new Error(one); knobs[set][name] = Number(to); }
/** The picture as the page would ask for it: one tile from outside, those in front of you from within. */
const dots = off > 1.06 ? Math.min(Number(opt.most ?? 640), Math.round((2 * K.BALL * focal) / Math.sqrt(off * off - K.BALL ** 2))) : Number(opt.dots ?? Math.round(focal * 0.62));
const facing = (x, y, z) => x * f[0] + y * f[1] + z * f[2] > Math.cos(Math.atan(Math.hypot(W, H) / 2 / focal) + K.TILE_REACH);
// (Which of the 54 round you a way is in is counted, so all of them are there; only those before you are painted.)
const frames = off > 1.06 ? [K.outside(...eye, dots)] : K.within((x, y, z) => (facing(x, y, z) ? dots : 6));
const pieces = frames.flatMap((t, n) => { if (off <= 1.06 && t.w <= 8) return []; const cuts = off > 1.06 ? 16 : 1; return Array.from({ length: cuts }, (_, k) => { const [a, b] = [Math.floor((t.h * k) / cuts), Math.floor((t.h * (k + 1)) / cuts)]; return { n, a, f: { ...t, low: t.low + (a / t.h) * t.high, high: ((b - a) / t.h) * t.high, h: b - a } }; }); });
if (!isMainThread) {
  const V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts');
  const t0 = Date.now(), making = { kind: opt.kind ?? 'birth', seed: Number(opt.seed ?? 3), along: Number(opt.along ?? 0.5), lamps, waist: Number(opt.waist ?? 0), axis: norm(nums(opt.axis ?? '0.3,1,0.2')), long: Number(opt.stretch ?? 1.5), thick: Number(opt.thick ?? 0.5), dusty: Number(opt.dusty ?? 1), ...(opt.sky === undefined ? {} : { sky: nums(opt.sky) }), side: Number(opt.side ?? 96) };
  const v0 = V.finish(M.makeNebula(making)), v = opt.dust === undefined ? v0 : { ...v0, dust: Number(opt.dust) }, on = lamps.map(() => opt.off !== '1');
  V.finish(V.lightVolume(v, Number(opt.age ?? 0.5), (k) => on[k]));
  const inks = { eye: Y.eyeOf(opt.layer ?? 'natural', palette), ground, expose: Number(opt.expose ?? 1) };
  parentPort.on('message', (k) => { if (k < 0) process.exit(0); const p = pieces[k], began = process.hrtime.bigint(), t = V.finish(K.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], p.f, inks, Number(opt.long ?? 1))); parentPort.postMessage({ k, under: t.under, over: t.over, looked: K.PAINTED === undefined ? 1 : K.PAINTED.looked / K.PAINTED.dots, ms: Number(process.hrtime.bigint() - began) / 1e6 }); });
  parentPort.postMessage({ k: -1 });
} else {
  const hands = Number(opt.hands ?? 4), tiles = frames.map((t) => ({ ...t, near: new Float32Array(4), kw: 2, kh: 2, under: new Int32Array(t.w * t.h), over: new Int32Array(t.w * t.h) }));
  let next = 0, left = pieces.length, ms = 0, share = 1;
  const all = Array.from({ length: Math.min(hands, pieces.length) }, () => { const w = new Worker(__filename, { workerData: { args: process.argv.slice(3) } }); w.on('error', (e) => { console.error(e); process.exit(1); }); w.on('message', (m) => { if (m.k >= 0) { const p = pieces[m.k], t = tiles[p.n]; t.under.set(m.under, p.a * t.w); t.over.set(m.over, p.a * t.w); ms += m.ms; share = m.looked; left -= 1; if (left === 0) done(); } if (next < pieces.length) w.postMessage(next++); else if (left > 0) w.postMessage(-1); }); return w; });
  const done = () => {
    const px = new Uint32Array(W * H), sheet = new Int32Array(W * H);
    // (Stars, so that what hides and what lets through is seen.)
    let s = 12345; const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    // (`stars=glow`: an even glow behind it, as the band of a galaxy's stars, so that all it hides is seen.)
    // (`stars=dots`: the same as the page draws it, a pattern of dots, the thicker the brighter it is there.)
    if (opt.stars === 'dots') for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) if ((j & 3) === 0 ? (i & 1) === 0 : (j & 3) === 2 && (i & 1) === 1) px[j * W + i] = E.pixel(160, 82, 40);
    if (opt.stars === 'glow') px.fill(E.pixel(150, 90, 50)); else if (opt.stars !== '0' && opt.stars !== 'dots') for (let k = 0; k < (W * H) / 170; k += 1) { const at = Math.floor(random() * px.length), much = 60 + 180 * random() ** 4, warm = random(); px[at] = E.pixel(...(warm < 0.6 ? [much, much * 0.6, much * 0.4] : warm < 0.8 ? [much, much, much * 0.95] : [much * 0.5, much * 0.65, much]).map(Math.round)); }
    const c = { x: eye[0], y: eye[1], z: eye[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal };
    K.lay(sheet, W, H, c, tiles, ...eye, 0, 256, 0, 1, { light: 1, hides: Number(opt.hides ?? 1), ground: opt.ground === undefined ? 0 : ground, big: 0, scattered: opt.scattered === '1' });
    K.putSheet(px, sheet);
    if (opt.lampmarks !== '0') for (const l of lamps) { const d = [l.x - eye[0], l.y - eye[1], l.z - eye[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (z <= 0.05) continue; const [x, y] = [W / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z) * focal, H / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z) * focal].map(Math.round); for (let q = -3; q <= 3; q += 1) for (const [a, b] of [[x + q, y], [x, y + q]]) if (a >= 0 && b >= 0 && a < W && b < H && (Math.abs(q) < 2 || l.heat > 0.6)) px[b * W + a] = E.pixel(...(Math.abs(q) < 2 ? [255, 255, 255] : [150, 165, 205])); }
    png(process.argv[2], [Uint32Array.from(px, (q) => ((q & 0xffffff) === 0 ? ground : q))], 1, W, H, Number(opt.big ?? 4), ground);
    console.log(`${path.basename(process.argv[2])}: ${tiles.reduce((q, t) => q + t.w * t.h, 0)} dots, ${ms.toFixed(0)} ms of work, ${((ms * 1000) / tiles.reduce((q, t) => q + t.w * t.h, 0)).toFixed(1)} us each, about ${(share * 100).toFixed(0)}% looked at`);
    process.exit(0);
  };
  void all;
}
