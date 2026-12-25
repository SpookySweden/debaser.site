/* THE WEAVE ON THE PAGE, what its benches share: the site's own files (web-zoom, web-leaves, web-weave) at any place, what they gather kept beside (`kept/`, never committed), and the page's own caster to paint it. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto');
const { lib, png, opt, ripples } = require('../WEB-DEPTH/kit.cjs'), { engine, borrow } = require('../THE-VIEW/load.cjs'), L = (n) => lib(`cyclical/${n}`);
const APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), KEPT = path.join(__dirname, 'kept'), N = 456;
/** `--grow 2`: the growth lanes A, B and C drew at, for comparing with their stills only. The page's is 1. */
const GROW = +opt('grow', 1); if (GROW !== 1) { const t = fs.readFileSync(path.join(APP, 'web-cloth.ts'), 'utf8'), l = 'export const GROW = 1;'; if (!t.includes(l)) throw new Error('GROW has moved'); borrow('cyclical/web-cloth.ts', t.replace(l, `export const GROW = ${GROW};`)); }
const sumOf = (files, more) => { const h = crypto.createHash('sha1'); for (const f of files) h.update(fs.readFileSync(path.join(APP, f))); return h.update(JSON.stringify(GROW === 1 ? more : [more, GROW])).digest('hex').slice(0, 14); };
function kept(name, files, key, make) { fs.mkdirSync(KEPT, { recursive: true }); const f = path.join(KEPT, `${name}-${sumOf(files, key)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const got = make(); fs.writeFileSync(`${f}.${process.pid}`, v8.serialize(got)); fs.renameSync(`${f}.${process.pid}`, f); return got; }
const ZOOM = ['web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'web-cloth.ts'], WOVE = [...ZOOM, 'web-leaves.ts', 'web-weave.ts'];
/** (Of the kernel only what gathers and cuts: how a picture is thrown changes nothing that is kept.) */
const SEWN = crypto.createHash('sha1').update(fs.readFileSync(path.join(__dirname, '../../scripts/web-kernel/cloth.c'), 'utf8').split("/** One cloth's parts thrown")[0]).digest('hex').slice(0, 10);
/** The coarse runs to a place, as `makeHairs` has them. */
function chain(minute = 27) {
  const Z = L('web-zoom.ts'), R = L('rails.ts'), r = ripples(N), law = Z.lawOf(r.at[2], r.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, N, k), Z.newRoom(1024)), gs = Z.growths(L('web-cloth.ts').movesAt(minute)); let whole = null, had = {};
  return { law, gs, runs: (places, deep) => { whole ??= Z.wholeRun(law, gs, 128, [128, 64, 64]); const key = JSON.stringify(places), runs = had.key === key ? had.runs : [null, whole]; had = { key, runs }; for (let k = 2; k <= deep; k += 1) runs[k] ??= Z.nearer(law, runs[k - 1], places[k - 1], 0.68 * 4 ** (1 - k), gs, 900000, [128, 128, 128], true); return runs; }, whole: () => (whole ??= Z.wholeRun(law, gs, 128, [128, 64, 64])) };
}
/** All leaves of one way at a place and depth, woven and cut. `places`: one to a depth, from the first on. */
function woven(places, depth, way, minute = 27, say = null) {
  return kept('woven', WOVE, [places.slice(0, depth), depth, way, minute, SEWN], () => {
    const Z = L('web-zoom.ts'), W = L('web-weave.ts'), V = L('web-leaves.ts'); Z.FLOWS.on = true; const c = chainNow(minute), t0 = performance.now(), key = JSON.stringify([places.slice(0, depth), minute]); if (last.key !== key) last = { key, runs: c.runs(places, depth) }; const { runs } = last, t1 = performance.now(), wide = 4 ** (1 - depth), near = depth === 1 ? unrolledFor(runs[1], places[0]) : runs[depth];
    const ground = { law: c.law, near: runs[depth], far: runs[Math.max(1, depth - 1)], gs: c.gs, wide, depth }, list = V.leavesOf(near, depth, wide, way), room = (rooms.gather ??= W.newWeaveRoom(512)), out = []; let ms = 0, dots = 0;
    if (depth === 1) throw new Error('depth 1: not yet');
    for (const leaf of list) { const s = W.gather(room, ground, leaf); ms += s.ms; dots += s.dots; out.push(W.partsOf(room, s, wide, depth, list.length)); }
    say?.(`depth ${depth}, way ${way}: ${list.length} leaves, ${(dots / 1e6).toFixed(1)} million dots, gathered in ${(ms / 1000).toFixed(1)} s, cut in ${((performance.now() - t1 - ms) / 1000).toFixed(1)}; the runs ${((t1 - t0) / 1000).toFixed(1)} s; ${(out.reduce((a, o) => a + o.count, 0) / 1e6).toFixed(2)} million parts, ${out.reduce((a, o) => a + o.many, 0)} galaxies`);
    return { leaves: out, wide, says: { leaves: list.length, dots, ms } };
  });
}
/** The coarse run's own dots at a place (picture widths), and what one weighs in even matter. */
function runDots(places, depth, minute = 27) { return kept('run', ZOOM, [places.slice(0, depth), depth, minute], () => { const c = chainNow(minute), key = JSON.stringify([places.slice(0, depth), minute]); if (last.key !== key) { L('web-zoom.ts').FLOWS.on = true; last = { key, runs: c.runs(places, depth) }; } const r = last.runs[depth], P = 4 ** (1 - depth); return { at: r.dots.map((v, i) => (i % 4 === 3 ? v : v / P)), mass: (r.d / P) ** 3 }; }); }
const rooms = {}; let last = {}, chains = new Map(); const chainNow = (m) => chains.get(m) ?? chains.set(m, chain(m)).get(m); const unrolledFor = (r) => r;
let caster = null, palette = null;
/** A picture of what was laid, painted by the page's caster in the inks of a depth. */
function paint({ lit, far, w1, h1 }, stand, w, h, depth, minute = 27) {
  const C = L('web-cast.ts'), E = L('web-eye.ts'); caster ??= C.newCaster(); palette ??= engine().palette; const e = E.eyeOf(stand, w, h), px = new Uint32Array(w * h).fill(0xff050703);
  const over = Object.assign([], { depth, rests: [{ lit, far, w: w1, h: h1, much: 1, by: [0, 0, 1, 1, 0, -w / 2, 0, 1, -h / 2, 0, 0, 0, 1, 1, 0], whole: true, woven: true }] });
  caster.paint(px, w, h, 0, e, E.lookOf(stand), { light: 1 }, palette, 0xff050703, minute, 0, over, null); return px;
}
/** The eye at a depth about a patch's own middle. */
const standAt = (depth, turn, tip = 0) => ({ at: [0, 0, 0], turn: (turn * Math.PI) / 180, tip: (tip * Math.PI) / 180, size: L('web-near.ts').sizeAt(depth) });
/** Laid by the site's `layWoven`. `held`: [{ held, ball }], the finest first. */
const facing = (a) => { const v = a.map((x) => Math.abs(x) ** 10), s = v[0] + v[1] + v[2]; return v.map((x) => x / s); };
function laid(held, stand, w, h, depth, shares, eye = null) {
  const W = L('web-throw.ts'), E = L('web-eye.ts'), H = L('web-near.ts'), e = { ...E.eyeOf(stand, w, h), ...eye }, [w1, h1] = [w, h].map((v) => 2 * Math.round((v * H.NEAR.wider) / 2)), lit = new Float32Array(w1 * h1 * 4), far = new Float32Array(w1 * h1), at = e.ahead.map((v) => -v * stand.size), t = performance.now();
  for (const { held: it, ball = 0, off = [0, 0, 0] } of held) W.layWoven(it, { at: at.map((v, c) => v + off[c]), ball }, { right: e.right, down: e.down, ahead: e.ahead, lens: (e.lens * w1) / w, size: stand.size, w: w1, h: h1, depth }, lit, far, (shares ?? facing)(e.ahead));
  const ms = performance.now() - t; for (let i = 0; i < far.length; i += 1) far[i] = lit[i * 4] > 0 ? far[i] / lit[i * 4] : 0.5; return { lit, far, w1, h1, ms };
}
const hold = (list, wide) => { const W = L('web-throw.ts'), it = W.holdNone(wide); for (const l of list) W.holdLeaf(it, l); return it; };
/** Several pictures on one sheet, each `by` dots to a cell. */
function sheet(file, rows, w, h, by = 1) { const W = Math.max(...rows.map((r) => r.length)) * (w + 4) - 4, H = rows.length * (h + 4) - 4, px = new Uint32Array(W * H).fill(0xffffffff); rows.forEach((r, j) => r.forEach((p, i) => { for (let y = 0; y < h; y += 1) px.set(p.subarray(y * w, y * w + w), (j * (h + 4) + y) * W + i * (w + 4)); })); png(file, px, W, H, by); }
module.exports = { L, lib, png, opt, kept, chainNow, runDots, woven, paint, standAt, laid, hold, sheet, ZOOM, WOVE };
