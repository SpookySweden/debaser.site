// THE NEW GROUND: film 4's three flights, drawn and measured by STEADY's meter (from claude/think-paper-steady-853335), old and new in one run. Four at once.
//   node Temp/new-ground/run.cjs outdir [--clips green,sand,evening] [--plants 'old,new'] [--dump] [--small]
// old: paper as it was; new: the net; any other name: a planted fault (PLANTS).
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const CLIPS = {
  green: { kind: 'temperate', nth: 0, seconds: 10, sun: 0.62, at: 0 },
  sand: { kind: 'desert', nth: 4, seconds: 7, sun: 0.62, at: 10 },
  evening: { kind: 'temperate', nth: 0, seconds: 8, sun: 0.2, at: 17 },
};
if (isMainThread) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
  const out = args[0];
  fs.mkdirSync(out, { recursive: true });
  const jobs = opt('clips', 'green,sand,evening').split(',').flatMap((clip) => opt('plants', 'old,new').split(',').map((plant) => ({ clip, plant, out, small: args.includes('--small'), dump: args.includes('--dump'), rev: opt('rev', undefined) })));
  const rows = [];
  let next = 0;
  let left = jobs.length;
  const done = () => { console.table(rows.map((r) => r.row)); fs.writeFileSync(path.join(out, `rows-${opt('name', 'all')}.json`), JSON.stringify(rows)); };
  const go = () => { if (next >= jobs.length) return; const k = next++; new Worker(__filename, { workerData: jobs[k], resourceLimits: { maxOldGenerationSizeMb: 3500 } }).on('message', (m) => { rows[k] = m; }).on('error', (e) => { console.error(jobs[k], e); process.exitCode = 1; }).on('exit', () => { if (--left === 0) done(); go(); }); };
  for (let n = 0; n < 4; n += 1) go();
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const { keep, compare, drawn, walked, painted } = require('./meter.cjs');
  const { clip, plant, out, dump, rev } = workerData;
  const PLANTS = require('./plants.cjs');
  const paint = plant.startsWith('paint ') ? plant.slice(6) : null;
  const old = plant === 'old' || paint !== null;
  const cured = !old;
  const L = load({ plants: PLANTS[plant] ?? [], ...(rev ? { rev } : {}) });

  L.FIN.READ.on = true;
  L.PAPER.on = true;
  if (cured) { L.GROUND.on = true; L.G.NOTED.on = true; }
  const net = () => { const n = W * H, P = new Float32Array(n * 3).fill(NaN), at = [0, 0, 0]; for (let i = 0; i < n; i += 1) if (L.NET.placeOf(i, at)) { P[i * 3] = at[0]; P[i * 3 + 1] = at[1]; P[i * 3 + 2] = at[2]; } return P; };
  const c = CLIPS[clip];
  const [W, H] = workerData.small ? [384, 216] : [480, 270];
  const planetCam = ({ CE, M }) => { const o = new Float64Array(12); for (let k = 0; k < 12; k += 3) { o[k] = M[0] * CE[k] + M[1] * CE[k + 1] + M[2] * CE[k + 2]; o[k + 1] = M[3] * CE[k] + M[4] * CE[k + 1] + M[5] * CE[k + 2]; o[k + 2] = M[6] * CE[k] + M[7] * CE[k + 1] + M[8] * CE[k + 2]; } return o; };
  const all = [];
  /** The longest upright line one cell wide on the ground, that neither side of it shares: a seam, never land. */
  const lineIn = ({ px, P }) => {
    let most = 0;
    const lum = (v) => (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255);
    for (let x = 1; x < W - 1; x += 1) for (let y = 0, run = 0, i = x; y < H; y += 1, i += W) {
      const a = lum(px[i]), b = a - lum(px[i - 1]), c = a - lum(px[i + 1]);
      if (P[i * 3] === P[i * 3] && P[i * 3 - 3] === P[i * 3 - 3] && P[i * 3 + 3] === P[i * 3 + 3] && ((b > 50 && c > 50) || (b < -50 && c < -50))) { run += 1; if (run > most) most = run; } else run = 0;
    }
    return most;
  };
  const last = []; // (The last sixteen pictures.)
  let fd = null, md = null;
  if (dump) { fd = fs.openSync(path.join(out, `${clip}${plant === 'old' ? '' : '-' + plant}.rgba`), 'w'); md = fs.openSync(path.join(out, `${clip}${plant === 'old' ? '' : '-' + plant}.mask`), 'w'); }
  const judge = (next) => {
    const now = last[last.length - 1];
    const was = last[last.length - 2];
    const mask = new Uint8Array(W * H);
    const r = was ? compare(was, now, next, mask) : { ground: 0, pop: 0, blink: 0 };
    const old = last.length >= 16 && (now.n / 2) % 3 === 0 ? compare(last[last.length - 16], now, null, null) : { ground: 0, pop: 0 };
    // (Over a third of a doubling of height, or half a second if that comes first: over more zoom than that any map must draw its detail anew.)
    const up = (p) => Math.hypot(p.C[0], p.C[1], p.C[2]) - 1;
    let back = 1;
    while (back < 15 && back + 1 < last.length && Math.abs(Math.log2(up(last[last.length - 1 - back]) / up(now))) < 0.33) back += 1;
    const went = last.length >= 16 && (now.n / 2) % 3 === 0 ? walked(last[last.length - 1 - back], now) : { gone: 0, of0: 0, come: 0, of1: 0 };
    all.push({ n: now.n / 2, ...went, high: +(Math.hypot(now.C[0], now.C[1], now.C[2]) - 1).toFixed(5), ...r, missed: cured ? now.missed : 0, line: lineIn(now), drift: old.pop, driftOf: old.ground, ...drawn(now) });
    if (md !== null) fs.writeSync(md, mask);
  };
  fly(L, { kind: c.kind, nth: c.nth, path: 'trip', away: 1.006, frames: c.seconds * 60, every: 2, W, H, sunHigh: c.sun, clouds: false, pace: 3 }, (f) => {
    const k = cured ? { n: f.n, px: f.px.slice(), P: net(), C: planetCam(f.probe), at: { ...f.probe.PROBE_AT }, W, H, missed: L.NET.COUNT.missed } : keep(f);
    if (paint) painted(k, paint);
    if (last.length > 0) judge(k);
    last.push(k);
    if (last.length > 16) last.shift();
    if (fd !== null) fs.writeSync(fd, Buffer.from(k.px.buffer));
  });
  judge(null);
  const part = (test) => { const r = all.filter((x) => test(x) && x.ground > 0); const s = (k) => r.reduce((a, x) => a + x[k], 0); const g = Math.max(1, s('ground')); return `${(100 * s('pop') / g).toFixed(2)} / ${(100 * s('blink') / g).toFixed(2)} / ${(100 * s('drift') / Math.max(1, s('driftOf'))).toFixed(1)} / ${(100 * s('edge') / Math.max(1, s('of'))).toFixed(1)}`; };
  const walk = (test) => { const r = all.filter((x) => test(x) && x.of0 > 200 && x.of1 > 200); let a = 0, b = 0; for (const x of r) { const g = x.gone / x.of0, c = x.come / x.of1; a += Math.min(g, c); b += Math.max(g, c) - Math.min(g, c); } return r.length === 0 ? '-' : `${((100 * a) / r.length).toFixed(1)} (+${((100 * b) / r.length).toFixed(1)})`; };
  const slide = (x) => x.n > c.seconds * 30 * 0.44 && x.n < c.seconds * 30 * 0.6;
  parentPort.postMessage({ clip, plant, all, row: { clip, plant, 'orbit to 0.3': part((x) => x.high > 0.3), '0.3 to 0.05': part((x) => x.high <= 0.3 && x.high > 0.05), 'under 0.05, moving down or up': part((x) => x.high <= 0.05 && !slide(x)), 'slide low down': part(slide), 'walked: >0.3': walk((x) => x.high > 0.3), '0.3-0.05': walk((x) => x.high <= 0.3 && x.high > 0.05), '<0.05': walk((x) => x.high <= 0.05 && !slide(x)), 'slide': walk(slide) } });
}
