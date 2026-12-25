/* INTO THE ROPE as the page runs it, in plain node: the page's own door, its steps, its helper (which works here at once, but is heard only after as long as it took; what it made is kept beside, `Temp/WEB-DEPTH/kept`). */
'use strict';
const view = require('../THE-VIEW/load.cjs'), fs = require('node:fs'), v8 = require('node:v8'), path = require('node:path'), crypto = require('node:crypto');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), KEPT = path.join(__dirname, '../WEB-DEPTH/kept');
const FILES = ['web-ripples.ts', 'block-fields.ts', 'web-hull.ts', 'web-cloth.ts', 'web-moment.ts', 'web-hairs.ts', 'web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'under-bend.ts', 'under-cloth.ts', 'under-strands.ts', 'under-hairs.ts', 'toward-pull.ts', 'toward-halo.ts', 'toward-haze.ts', 'toward-draw.ts', 'toward-make.ts', 'web-throw.ts', 'web-weave.ts', 'web-leaves.ts', 'web-weave-kernel.ts'].filter((f) => fs.existsSync(path.join(APP, f)));
/** `n`, `minute`: the moment it begins at; `cycle`: minutes to an hour; `planted`: a fault, (file, source) => source; `slow`: how many times slower the helper is than this machine; `on`: the switch. */
async function page({ n = 480, minute = 27, cycle = 60, w = 600, h = 323, planted = null, slow = 1, seed = 7, still = false, detail = 'high', on = true, skip = 1 } = {}) {
  const e = view.engine(planted), lib = (f) => e.lib(`cyclical/${f}`), T = lib('web-thread.ts'), D = lib('web-door.ts'), words = lib('under-words.ts');
  const sum = crypto.createHash('sha1'); for (const f of FILES) { const at = path.join(APP, f), s = fs.readFileSync(at, 'utf8'); sum.update(planted === null ? s : planted(at, s)); } const key = sum.digest('hex').slice(0, 10), queue = [], helpers = []; let now = 0; fs.mkdirSync(KEPT, { recursive: true });
  T.registerWebThread(() => { const handle = T.makeWebHelper(false), told = []; let done = 0, so = key; const its = { onmessage: null, dead: false, free: 0, postMessage(m) {
    const own = structuredClone(m); told.push(own); so = crypto.createHash('sha1').update(so).update(JSON.stringify({ ...own, id: 0, under: own.under && { ...own.under, map: 0, first: 0 } })).update(own.under?.map ? new Uint8Array(own.under.map.buffer) : '').digest('hex').slice(0, 14); const f = path.join(KEPT, `under-${so}`); let got = null;
    if (fs.existsSync(f)) try { got = v8.deserialize(fs.readFileSync(f)); } catch { got = null; }
    if (got === null) { for (; done < told.length; done += 1) { const t = performance.now(), { reply } = handle(told[done]); got = { reply, took: performance.now() - t }; } const one = `${f}.${process.pid}`; fs.writeFileSync(one, v8.serialize(got)); fs.renameSync(one, f); }
    if (got.reply.type === 'failed') console.log('  the helper failed:', got.reply.message); its.log?.push(got); page.asked.push({ at: now, ...m.under, map: undefined, first: undefined, once: m.once, took: got.took }); its.free = Math.max(its.free, now) + got.took * slow / 1000; queue.push({ at: its.free, its, reply: { ...got.reply, id: m.id } }); }, terminate() { its.dead = true; } }; helpers.push(its); return its; });
  const V = D.webDoor, values = e.values({ detail, minutes: cycle }), env = { w, h, pointer: null, solids: [], random: view.random(seed), ground: 0xff050703, still }; e.clock.now = e.moment(n, minute / 60, cycle);
  const state = V.init(env, values), its = { e, lib, V, words, values, env, state, helpers, w, h, px: new Uint32Array(w * h), get now() { return now; } };
  its.tick = (k = 1, draws = true) => { for (let i = 0; i < k; i += 1) { now += 1 / 60; e.clock.now += 1000 / 60; for (let q = 0; q < queue.length; q += 1) if (queue[q].at <= now) { const [g] = queue.splice(q, 1); q -= 1; if (!g.its.dead) g.its.onmessage?.({ data: g.reply }); } V.step(state, values, env); if (draws && (i === k - 1 || i % skip === skip - 1)) V.render(state, values, its.px, e.palette, env); } return its; };
  its.act = (name) => V.action(state, name, values, env); its.draw = (into = its.px) => { V.render(state, values, into, e.palette, env); return into; };
  its.cam = () => state.cosmos.root.cam; its.k = () => lib('sim.ts').spreadOf(state.cosmos); its.minute = () => state.cosmos.rails.f * 60;
  /** Rolled so many notches with the pointer on a cell. */
  its.roll = (way, x, y, steps = 14) => { env.pointer = { x, y, down: false }; its.act(way > 0 ? 'wheel-in' : 'wheel-out'); its.tick(steps); return its; };
  its.png = (file, by = 1) => view.png(file, its.px, w, h, by, 0xff050703);
  its.say = (yes) => its.act(yes ? words.SAYS.on : words.SAYS.off); its.pane = () => lib('under-pane.ts');
  /** Today's picture for a moment, with the web kept: the door shut or open. */
  its.gate = (open) => { const U = its.pane(); U.PANE.shut = !open; };
  if (on) { its.say(true); await new Promise((go) => setTimeout(go, 0)); await new Promise((go) => setTimeout(go, 0)); } return its;
}
page.asked = [];
module.exports = { page, opt, view };
