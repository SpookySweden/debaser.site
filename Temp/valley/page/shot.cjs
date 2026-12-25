// Pictures of the page as it really draws them: node Temp/valley/page/shot.cjs shots.json   (a list of { out, scene, t } or { out, at: "river:1800:2.5" | "x,y", yaw, pitch, up, sun: "azimuth,height" }, and size, looks, mode, k)
// Or a sheet of moments of a scene: --sheet walk out.png. All of one run is one page: what was worked out for one picture is there for the next.
const { serve } = require('./serve.cjs'), png = require('../png.cjs'), { chromium } = require('playwright');
async function openPage(query = 'film=1', size = { width: 1200, height: 700 }) {
  const s = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: size }); let bad = null;
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.error('page:', m.text().slice(0, 1500)); } }); p.on('pageerror', (e) => { bad = e; console.error('page:', String(e.stack ?? e).slice(0, 2500)); });
  await p.goto(`http://localhost:${s.port}/?${query}`, { timeout: 90000 }); for (;;) { if (bad) { await b.close(); s.close(); throw bad; } if (await p.evaluate(() => Boolean(window.valley))) break; await new Promise((r) => setTimeout(r, 50)); }
  return { p, b, close: async () => { await b.close(); s.close(); } };
}
/** In the page: a picture's cells (or, mode 2, its numbers), as text. */
const take = async (p, shot) => p.evaluate(async (q) => {
  const { L, land, S, still, sunTo, C, stats } = window.valley, { SCENES, toSun, by, DEG } = window.V; Object.assign(S, { W: 600, H: 323, looks: 2, rung: 0, mode: 0, calm: true, pop: 0 }, q.set ?? {}); let cam, sun;
  if (q.cam) { cam = q.cam; sun = toSun(...q.sun.split(',').map(Number)); } else
  if (q.scene) { const P = window.valley, all = window.scenes ??= {}; if (q.scene === 'dig') { if (!all.dig) { const p = await P.makePlot(window.V.DITCH); all.dig = SCENES.dig.make(land, p.m); } const p = P.plots[0]; if (q.t * 8 > p.t) await P.onward(p, q.t * 8); } const at = all[q.scene] ??= SCENES[q.scene].make(land); const s = at(q.t); cam = { ...s.cam, t: q.t, mist: q.mist ?? 0 }; sun = q.sun ? toSun(...q.sun.split(',').map(Number)) : s.sun; }
  else { let x, y, way = 0; if (q.at.includes(':')) { const [, k, n] = q.at.split(':').map(Number), R = L.path ?? L.reaches[0].P; [x, y] = by(L, k, n ?? 0); const a = R[k - 1], b = R[k + 1]; way = Math.atan2(b.y - a.y, b.x - a.x) / DEG; } else [x, y] = q.at.split(',').map(Number); cam = { x, y, z: land.ground(x, y).z + (q.up ?? 1.7), yaw: q.to ? (() => { const [a, b] = q.to.split(',').map(Number); return Math.atan2(b - y, a - x); })() : ((q.along ? way : 0) + (q.yaw ?? 0)) * DEG, pitch: (q.pitch ?? -6) * DEG, wide: q.wide ?? 74, t: q.t ?? 0 }; if (q.mist) cam.mist = q.mist; sun = toSun(...(q.sun ?? '200,38').split(',').map(Number)); }
  sunTo(sun); const r = await still(cam); let again = 0; if (q.time) { const t = performance.now(); for (let n = 0; n < 3; n += 1) { window.valley.draw({ ...cam, t: (cam.t ?? 0) + n * 0.1 }); C.cells(); } again = (performance.now() - t) / 3; } const info = { costs: Object.fromEntries(Object.entries(window.valley.costs).map(([k, v]) => [k, v.map(Math.round)])), again: Math.round(again), waited: Math.round(r.waited), tris: C.counts.tris, draws: C.counts.draws, by: C.counts.by, cpu: Math.round(stats.cpu), mb: Math.round(C.bytes / 1e6), cam };
  window.lastCam = cam; if (q.count) info.sums = C.sums();
  const text = (a) => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
  return { info, cells: text(r.px ? new Uint8Array(r.px.buffer) : C.cells()) };
}, shot).then((r) => { const b = Buffer.from(r.cells, 'base64'); return { info: r.info, b, px: new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }; });
module.exports = { openPage, take };
if (require.main === module) (async () => {
  const args = process.argv.slice(2), i = args.indexOf('--place'), place = i < 0 ? 'wet' : args.splice(i, 2)[1], { p, close } = await openPage(`film=1&place=${place}`); console.log(JSON.stringify(await p.evaluate(async () => { await window.valley.ready; return [window.valley.C.name, window.valley.log]; })));
  const list = JSON.parse(require('node:fs').readFileSync(args[0], 'utf8'));
  for (const s of list) { const t = Date.now(), r = await take(p, s), W = s.set?.W ?? 600, H = s.set?.H ?? 323; png(require("node:path").join(args[1] ?? "", s.out), r.px, W, H, s.k ?? 3); console.log(s.out, Date.now() - t, 'ms', JSON.stringify(r.info)); }
  await close();
})().catch((e) => { console.error(String(e).slice(0, 3000)); process.exit(1); });
