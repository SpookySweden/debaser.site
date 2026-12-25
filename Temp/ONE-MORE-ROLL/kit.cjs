/* ONE MORE ROLL OUT as the page runs it, in plain node: its engine, its steps, its helper (which works here at once, but is heard only after as long as it took; what it made is kept beside, `Temp/WEB-DEPTH/kept`). */
'use strict';
const view = require('../THE-VIEW/load.cjs'), fs = require('node:fs'), v8 = require('node:v8'), path = require('node:path'), crypto = require('node:crypto');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), KEPT = path.join(__dirname, '../WEB-DEPTH/kept');
const FILES = ['web-ripples.ts', 'block-fields.ts', 'web-hull.ts', 'web-cloth.ts', 'web-points.ts', 'web-points-fast.ts', 'web-points-kernel.ts', 'web-gather.ts', 'web-gather-kernel.ts', 'web-helper-kernels.ts', 'out-bend.ts', 'under-bend.ts', 'web-moment.ts', 'web-places.ts', 'web-births.ts', 'web-galaxies.ts'];
/** `n`, `minute`: the moment it begins at; `cycle`: minutes to an hour; `planted`: a fault, (file, source) => source; `slow`: how many times slower the helper is than this machine; `door`: through the page's own door (`web-door.ts`), files fetched and all. */
function page({ n = 480, minute = 27, cycle = 60, w = 480, h = 270, planted = null, slow = 1, seed = 7, still = false, detail = 'high' } = {}) {
  const e = view.engine(planted), lib = (f) => e.lib(`cyclical/${f}`), T = lib('web-thread.ts'), J = lib('out-journey.ts'), words = lib('web-words.ts');
  const sum = crypto.createHash('sha1'); for (const f of FILES) { const at = path.join(APP, f), s = fs.readFileSync(at, 'utf8'); sum.update(planted === null ? s : planted(at, s)); } const key = sum.digest('hex').slice(0, 10), queue = [], helpers = []; let now = 0; fs.mkdirSync(KEPT, { recursive: true });
  const answer = (handle, m, first) => { const f = path.join(KEPT, `out-${key}-${crypto.createHash('sha1').update(JSON.stringify([m.u, m.n, m.spread, m.minute, m.once ?? false, ...(m.first || m.made?.first ? ['first'] : []), m.out ?? false, m.places?.id ?? 0, m.map === undefined ? 0 : crypto.createHash('sha1').update(m.map).digest('hex')])).digest('hex').slice(0, 12)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const t = performance.now(), { reply } = handle(structuredClone(m)), got = { reply, took: performance.now() - t };
    // (What is made once a cycle was made for the first one, though that lay ready here: it isn't counted again.)
    if (!first && m.made === undefined && reply.type === 'moment') { got.took -= reply.moment.ms[0]; reply.moment.ms[0] = 0; } const one = `${f}.${process.pid}`; fs.writeFileSync(one, v8.serialize(got)); fs.renameSync(one, f); return got; };
  T.registerWebThread(() => { const handle = T.makeWebHelper(false), its = { onmessage: null, dead: false, free: 0, asked: 0, postMessage(m) { its.asked += 1; const { reply, took } = answer(handle, m, its.asked === 1); its.free = Math.max(its.free, now) + took * slow / 1000; queue.push({ at: its.free, its, reply: { ...reply, id: m.id } }); }, terminate() { its.dead = true; } }; helpers.push(its); return its; });
  const V = J.outEngine, values = e.values({ detail, minutes: cycle }), env = { w, h, pointer: null, solids: [], random: view.random(seed), ground: 0xff050703, still }; e.clock.now = e.moment(n, minute / 60, cycle);
  const state = V.init(env, values), its = { e, lib, V, J, words, values, env, state, helpers, w, h, px: new Uint32Array(w * h), cx: new Uint32Array(w * h), get now() { return now; } };
  its.tick = (k = 1) => { for (let i = 0; i < k; i += 1) { now += 1 / 60; e.clock.now += 1000 / 60; for (let q = 0; q < queue.length; q += 1) if (queue[q].at <= now) { const [g] = queue.splice(q, 1); q -= 1; if (!g.its.dead) g.its.onmessage?.({ data: g.reply }); } V.step(state, values, env); } };
  its.act = (name) => V.action(state, name, values, env); its.draw = (into = its.px) => { V.render(state, values, into, e.palette, env); return into; };
  /** What the chart alone would show now. */
  its.chart = (into = its.cx) => { lib('block-door.ts').omegaDoor.render(state, values, into, e.palette, { ...env, pointer: null }); return into; };
  its.out = () => J.outOf(state); its.minute = () => state.cosmos.rails.f * 60;
  /** The whole map standing, and the web ready: the fine one, or (`first`) already the first cloth. */
  its.stand = (most = 90, first = false) => { its.act('survey'); its.tick(100); const from = now; while (!(its.out()?.web?.before) || (!first && its.out().web.before.first === true)) { its.tick(); if (now - from > most) throw new Error('the web never came'); } its.tick(5); return its; };
  /** Straight to so many map widths (the view stands there). */
  its.at = (q) => { const o = its.out(); if (o.pose.k <= 0) its.act('wheel-out'); const far = lib('out-view.ts').farOf(lib('out-map.ts').chartOf(state, env).per, w, h); o.to = q === 'shape' ? far : Math.min(far, Math.log(q)); for (let i = 0; i < 400 && Math.abs(o.pose.k - o.to) > 1e-4; i += 1) its.tick(); its.tick(2); /* (In the next pictures the chart is drawn and taken apart, or a moment taken in, and the last one stands: they are past.) */ for (let i = 0; i < 4; i += 1) its.draw(); return its; };
  its.png = (file, by = 2, px = its.px) => view.png(file, px, w, h, by, 0xff050703); return its;
}
module.exports = { page, opt, view };
