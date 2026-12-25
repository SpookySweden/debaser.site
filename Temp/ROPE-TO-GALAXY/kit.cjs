/* FROM THE ROPE TO ONE GALAXY, what its benches share: the page's own runs, leaves and thrower (as Temp/WEAVE-PAGE/kit.cjs), a galaxy's pull handed in, three depths deeper. What is gathered is kept beside (`kept/`, never committed). */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto');
const K = require('../WEAVE-PAGE/kit.cjs'), { L, opt } = K, { ripples } = require('../WEB-DEPTH/kit.cjs'), APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), KEPT = path.join(__dirname, 'kept'), N = 456;
/** The map's width as the site has it. */
const widthTold = () => { L('toward-pull.ts').MAP_WIDE.ly = Number(/export const WEB_LY = ([0-9.e]+);/.exec(fs.readFileSync(path.join(APP, 'map-width.ts'), 'utf8'))[1]); }; widthTold();
const FILES = ['web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'web-cloth.ts', 'web-leaves.ts', 'web-weave.ts', 'toward-pull.ts'], CUTS = [['cloth.c', '/* ---- LAID DOWN'], ['weave.c', '/** COLD IS THREAD']];
for (const s of opt('pulls', '').split(',').filter(Boolean)) { const [a, v] = s.split('='); L('toward-pull.ts').PULLS[a] = Number(v); }
const sum = () => { const h = crypto.createHash('sha1'); for (const f of FILES) h.update(fs.readFileSync(path.join(APP, f))); for (const [f, to] of CUTS) h.update(fs.readFileSync(path.join(__dirname, '../../scripts/web-kernel', f), 'utf8').split(to)[0]); return h.update(JSON.stringify(L('toward-pull.ts').PULLS)); };
function kept(name, key, make) { fs.mkdirSync(KEPT, { recursive: true }); const f = path.join(KEPT, `${name}-${sum().update(JSON.stringify(key)).digest('hex').slice(0, 14)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const got = make(); fs.writeFileSync(`${f}.${process.pid}`, v8.serialize(got)); fs.renameSync(`${f}.${process.pid}`, f); return got; }
const wideOf = (k) => 4 ** (1 - k), REACH = (k) => 0.68 * wideOf(k);
let law = null; const wholes = new Map();
/** The chain of runs to a galaxy: { at: map widths, suns, scale (light-years) }; suns 0: no pull. */
function chain(g, deep, minute = 27) {
  const Z = L('web-zoom.ts'), R = L('rails.ts'), T = L('toward-pull.ts'); Z.FLOWS.on = true; const r = ripples(N); law ??= Z.lawOf(r.at.at(-1), r.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, N, k), Z.newRoom(1024));
  const top = L('web-cloth.ts').movesAt(minute), gs = Z.growths(top); law.pull = null; if (!wholes.has(minute)) wholes.set(minute, Z.wholeRun(law, gs, 128, [128, 64, 64])); law.pull = g.suns > 0 ? T.pullOf(g.at, g.suns, g.scale, top) : null;
  const runs = [null, wholes.get(minute)]; for (let k = 2; k <= deep; k += 1) { const t = performance.now(); runs[k] = Z.nearer(law, runs[k - 1], g.at, REACH(k), gs, 900000, [128, 128, 128], true); chain.say?.(`run ${k}: ${runs[k].count} dots, ${((performance.now() - t) / 1000).toFixed(1)} s`); } return { law, gs, runs };
}
let room = null;
/** The leaves of the depths asked for, one way, cut. */
function woven(g, depths, way = 2, minute = 27, say = null) {
  let c = null; return Object.fromEntries(depths.map((k) => [k, kept('woven', [g, k, way, minute], () => { c ??= chain(g, Math.max(...depths), minute); const W = L('web-weave.ts'), V = L('web-leaves.ts'), t = performance.now(); room ??= W.newWeaveRoom(512); const ground = { law: c.law, near: c.runs[k], far: c.runs[k - 1], gs: c.gs, middle: g.at, wide: wideOf(k), depth: k }, list = V.leavesOf(c.runs[k], k, wideOf(k), way), out = list.map((l) => W.partsOf(room, W.gather(room, ground, l), list.length, true)); say?.(`depth ${k}: ${list.length} leaves in ${((performance.now() - t) / 1000).toFixed(1)} s`); return out; })]));
}
/** The run's own dots about the galaxy (light-years) and what one weighs (suns). */
const dots = (g, k, minute = 27) => kept('dots', [g, k, minute], () => { const T = L('toward-pull.ts'), r = chain(g, k, minute).runs[k]; return { at: r.dots.map((v, i) => (i % 4 === 3 ? v : v * T.MAP_WIDE.ly)), one: r.d, suns: (r.d * T.MAP_WIDE.ly) ** 3 * T.EVEN }; });
/** Its matter as the leaves have it, and of that the hot, in squares. */
const matters = new Map(), matter = (g, k, minute = 27) => { const key = JSON.stringify([g, k, minute]); if (!matters.has(key)) matters.set(key, L('toward-haze.ts').matterOf(woven(g, [k], 2, minute)[k])); return matters.get(key); }, haze = (g, k, minute = 27) => L('toward-haze.ts').hazeOf(matter(g, k, minute), wideOf(k));
module.exports = { widthTold, haze, matter, ...K, kept, chain, woven, dots, wideOf, N };
