/* THE WEAVE ON THE PAGE, what its benches share: the site's own files (web-zoom, web-leaves, web-weave) at any place, what they gather kept beside (`kept/`, never committed), and the page's own caster to paint it. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto');
const { lib, png, opt, ripples } = require('../WEB-DEPTH/kit.cjs'), { engine, borrow } = require('../THE-VIEW/load.cjs'), L = (n) => lib(`cyclical/${n}`);
const APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), KEPT = path.join(__dirname, 'kept'), N = +opt('cycle', 456);
/** `--grow 1`: what the page held until 09:23Z on 25 December, for comparing only. */
const GROW = +opt('grow', 2); if (GROW !== 2) { const t = fs.readFileSync(path.join(APP, 'web-cloth.ts'), 'utf8'), l = 'export const GROW = 2;'; if (!t.includes(l)) throw new Error('GROW has moved'); borrow('cyclical/web-cloth.ts', t.replace(l, `export const GROW = ${GROW};`)); }
/** `--set WEAVE.parts=1,WEAVE.clots=4`: numbers of the weaving set by hand, for comparing only. */
const SET = opt('set', ''); for (const s of SET.split(',').filter(Boolean)) { const [a, v] = s.split('='), [o, f] = a.split('.'), its = L('web-weave.ts')[o]; if (!(f in its)) throw new Error(`no ${a}`); its[f] = Number(v); }
const sumOf = (files, more) => { const h = crypto.createHash('sha1'); for (const f of files) h.update(fs.readFileSync(path.join(APP, f))); if (N !== 456) h.update(`cycle ${N}`); return h.update(JSON.stringify(SET ? [more, GROW, SET] : [more, GROW])).digest('hex').slice(0, 14); };
function kept(name, files, key, make) { fs.mkdirSync(KEPT, { recursive: true }); const f = path.join(KEPT, `${name}-${sumOf(files, key)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const got = make(); fs.writeFileSync(`${f}.${process.pid}`, v8.serialize(got)); fs.renameSync(`${f}.${process.pid}`, f); return got; }
const ZOOM = ['web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'web-cloth.ts'], WOVE = [...ZOOM, 'web-leaves.ts', 'web-weave.ts', 'web-strands.ts'];
/** (Of the kernel only what gathers and cuts: how a picture is thrown changes nothing that is kept.) */
const textOf = (f) => fs.readFileSync(path.join(__dirname, '../../scripts/web-kernel', f), 'utf8'), SEWN = crypto.createHash('sha1').update(textOf('cloth.c').split("/* ---- LAID DOWN")[0]).digest('hex').slice(0, 10), CUT = crypto.createHash('sha1').update(textOf('weave.c').split("/** One leaf's parts thrown")[0]).digest('hex').slice(0, 10), WEAVE_TS = fs.readFileSync(path.join(APP, 'web-weave.ts'), 'utf8').split('/** WHERE A FINER LEAF COMES FROM')[0];
/** The coarse runs to a place, as `makeHairs` has them. */
function chain(minute = 27) {
  const Z = L('web-zoom.ts'), R = L('rails.ts'), r = ripples(N), law = Z.lawOf(r.at.at(-1), r.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, N, k), Z.newRoom(1024)), gs = Z.growths(L('web-cloth.ts').movesAt(minute)); let whole = null, had = {};
  return { law, gs, runs: (places, deep) => { whole ??= Z.wholeRun(law, gs, 128, [128, 64, 64]); const key = JSON.stringify(places), runs = had.key === key ? had.runs : [null, whole]; had = { key, runs }; for (let k = 2; k <= deep; k += 1) runs[k] ??= Z.nearer(law, runs[k - 1], places[k - 1], 0.68 * 4 ** (1 - k), gs, 900000, [128, 128, 128], true); return runs; }, whole: () => (whole ??= Z.wholeRun(law, gs, 128, [128, 64, 64])) };
}
/** All leaves of one way at a place and depth, gathered. `places`: one to a depth, from the first on. */
function sheets(places, depth, way, minute = 27, say = null) {
  return kept('sheets', [...ZOOM, 'web-leaves.ts'], [places.slice(0, depth), depth, way, minute, SEWN, depth === 1 ? 2 : 0, crypto.createHash('sha1').update(WEAVE_TS).digest('hex')], () => {
    const Z = L('web-zoom.ts'), W = L('web-weave.ts'), V = L('web-leaves.ts'); Z.FLOWS.on = true; const c = chainNow(minute), t0 = performance.now(), runs = c.runs(places, depth), t1 = performance.now(), wide = 4 ** (1 - depth), middle = places[depth - 1];
    const ground = groundOf(c, runs, middle, wide, depth), list = V.leavesOf(depth === 1 ? L('web-hairs.ts').unrolled(runs[1], middle, 0.7) : runs[depth], depth, wide, way), room = (rooms.gather ??= W.newWeaveRoom(512)), out = []; for (let i = 0; i < list.length; i += 5) W.gathered(room, ground, list.slice(i, i + 5), (sheet) => out.push({ ...sheet, at: sheet.at.slice(), go: sheet.go.slice(), lent: false }));
    const ms = out.reduce((a, o) => a + o.ms, 0), dots = out.reduce((a, o) => a + o.dots, 0); say?.(`depth ${depth}, way ${way}: ${list.length} leaves, ${(dots / 1e6).toFixed(1)} million dots, gathered in ${(ms / 1000).toFixed(1)} s; the runs ${((t1 - t0) / 1000).toFixed(1)} s`); return { sheets: out, wide, says: { leaves: list.length, dots, ms } };
  });
}
/** What a sheet is gathered on, and cut by (`web-strands.ts`). */
const groundOf = (c, runs, middle, wide, depth) => ({ law: c.law, near: runs[depth], far: runs[Math.max(1, depth - 1)], gs: c.gs, middle, wide, depth });
let grounds = {}; function groundAt(places, depth, minute) { const key = JSON.stringify([places.slice(0, depth), depth, minute]); if (grounds.key !== key) { L('web-zoom.ts').FLOWS.on = true; const c = chainNow(minute); grounds = { key, it: groundOf(c, c.runs(places, depth), places[depth - 1], 4 ** (1 - depth), depth) }; } return grounds.it; }
/** And cut. */
function woven(places, depth, way, minute = 27, say = null) {
  return kept('woven', WOVE, [places.slice(0, depth), depth, way, minute, SEWN, CUT, 'afresh', ...(depth === 1 ? [2] : [])], () => {
    const W = L('web-weave.ts'), g = sheets(places, depth, way, minute, say), room = (rooms.gather ??= W.newWeaveRoom(512)), t = performance.now(), out = g.sheets.map((s) => W.partsOf(room, s, g.sheets.length, false, { ground: groundAt(places, depth, minute) }));
    say?.(`  cut in ${((performance.now() - t) / 1000).toFixed(2)} s: ${(out.reduce((a, o) => a + o.count, 0) / 1e6).toFixed(2)} million parts, ${out.reduce((a, o) => a + o.stars.length / 8, 0)} galaxies`); return { leaves: out, wide: g.wide, says: g.says };
  });
}
/** The coarse run's own dots at a place (picture widths), and what one weighs in even matter. */
function runDots(places, depth, minute = 27) { return kept('run', ZOOM, [places.slice(0, depth), depth, minute], () => { const c = chainNow(minute), key = JSON.stringify([places.slice(0, depth), minute]); if (last.key !== key) { L('web-zoom.ts').FLOWS.on = true; last = { key, runs: c.runs(places, depth) }; } const r = last.runs[depth], P = 4 ** (1 - depth); return { at: r.dots.map((v, i) => (i % 4 === 3 ? v : v / P)), mass: (r.d / P) ** 3 }; }); }
const rooms = {}; let last = {}, chains = new Map(); const chainNow = (m) => chains.get(m) ?? chains.set(m, chain(m)).get(m); const unrolledFor = (r) => r;
let caster = null, palette = null;
/** A picture of what was laid, painted by the page's caster in the inks of a depth. */
function paint({ lit, far, w1, h1 }, stand, w, h, depth, minute = 27) {
  const C = L('web-cast.ts'), E = L('web-eye.ts'); caster = C.newCaster(); palette ??= engine().palette; const e = E.eyeOf(stand, w, h), px = new Uint32Array(w * h).fill(0xff050703);
  const over = Object.assign([], { depth, rests: [{ lit, far, w: w1, h: h1, much: 1, by: [0, 0, 1, 1, 0, -w / 2, 0, 1, -h / 2, 0, 0, 0, 1, 1, 0], whole: true, woven: true, least: L('web-still.ts').thinnest(lit) }] });
  caster.paint(px, w, h, 0, e, E.lookOf(stand), { light: 1 }, palette, 0xff050703, minute, 0, over, null); return px;
}
/** The eye at a depth about a patch's own middle. */
const standAt = (depth, turn, tip = 0) => ({ at: [0, 0, 0], turn: (turn * Math.PI) / 180, tip: (tip * Math.PI) / 180, size: L('web-near.ts').sizeAt(depth) });
/** Laid by the site's own thrower. `held`: [{ held, ball, off, gone }], the finest first. */
function laid(held, stand, w, h, depth, shares, eye = null) {
  const W = L('web-throw.ts'), E = L('web-eye.ts'), H = L('web-near.ts'), e = { ...E.eyeOf(stand, w, h), ...eye }, [w1, h1] = [w, h].map((v) => 2 * Math.round((v * H.NEAR.wider) / 2)), lit = new Float32Array(w1 * h1 * 4), far = new Float32Array(w1 * h1), at = e.ahead.map((v) => -v * stand.size), t = performance.now(), into = W.slicesOf((rooms.lay ??= L('web-weave.ts').newWeaveRoom(256)), w1, h1), view = { right: e.right, down: e.down, ahead: e.ahead, lens: (e.lens * w1) / w, size: stand.size, w: w1, h: h1, depth, fine: 1 };
  for (const { held: it, ball = 0, off = [0, 0, 0], gone = 1, cold = 0, rim = 0 } of held) W.throwWoven(it, into, { at: at.map((v, c) => v + off[c]), ball, middle: [0, 0, 0], cold, rim }, view, gone, (shares ?? ((a) => W.sharesOf(a, undefined, depth)))(e.ahead)); into.put(lit, far);
  const ms = performance.now() - t; for (let i = 0; i < far.length; i += 1) far[i] = lit[i * 4] > 0 ? far[i] / lit[i * 4] : 0.5; return { lit, far, w1, h1, ms };
}
const hold = (list, wide) => { const W = L('web-throw.ts'), it = W.holdNone(wide); for (const l of list) W.holdLeaf(it, l); for (const l of list) it.stage[l.way] = 2; return it; };
/** Several pictures on one sheet, each `by` dots to a cell. */
function sheet(file, rows, w, h, by = 1) { const W = Math.max(...rows.map((r) => r.length)) * (w + 4) - 4, H = rows.length * (h + 4) - 4, px = new Uint32Array(W * H).fill(0xffffffff); rows.forEach((r, j) => r.forEach((p, i) => { for (let y = 0; y < h; y += 1) px.set(p.subarray(y * w, y * w + w), (j * (h + 4) + y) * W + i * (w + 4)); })); png(file, px, W, H, by); }
module.exports = { L, lib, png, opt, kept, chainNow, runDots, sheets, woven, paint, standAt, laid, hold, sheet, ZOOM, WOVE };
