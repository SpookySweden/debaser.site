/*
 * WHAT LAYING TWO SKIES COSTS (SUNS, 2026-12-26): NEBULA LOOK's flight by a dead sun (`dead-flight.cjs`), and of every picture how long the clouds took, and in that each sky's laying (round, own), the crossing over and the rest.
 *   node Temp/SHELL-LIGHT/mix-cost.cjs - name=<x> [near=0.33 (how near the star it goes)] [turn=0] [stay=12]     COST lines: middle / one in twenty, ms
 */
const fs = require('node:fs'), path = require('node:path'), { home, clouds, ROOT } = require('../NEBULAE/fly.cjs'), { loader } = require('../NEBULAE/loader.cjs'), { png } = require('../NEBULAE/png.cjs'), { shape } = require('../NEBULA-LOOK/whole.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [W, H] = [600, 323], late = Number(opt.late ?? 1), sun = Number(opt.sun ?? 20), seed = Number(opt.cloud ?? 1167491264), beat = Math.round(Number(opt.rests ?? 2.7) * 60);
const L = loader(ROOT), Y = L.of('starfieldplus/nebula/live.ts'), HP = L.of('starfieldplus/nebula/helper.ts'), T = L.of('starfieldplus/nebula/kept.ts'), DL = L.of('cyclical/dead-lamps.ts');
DL.DEAD_LAMPS.on = opt.lamp !== 'no'; if (opt.finer !== undefined) { if (T.COARSE === undefined) throw new Error('no such switch here'); T.COARSE.finer = Number(opt.finer); }
// The helper, answering as late as the laptop's own does (`nebula-body/film.cjs` `lag=laptop`), by a counted clock.
const line = []; let hand = null;
const lagOf = (m) => (m.type === 'make' ? 0 : m.type !== 'look' || m.parts.length === 0 ? 0.1 : late * (m.frames.length > 1 ? (Math.max(...m.frames.map((f) => f.w)) > 100 ? 6 : 3.7) : 0.2 + (m.frames[0].w * m.frames[0].h) / 60000));
HP.nebulaThread.start = () => {
  let ticks = 0; const said = [], helper = HP.makeHelper((m) => said.push(m), () => (ticks += 0.02)), it = { onmessage: null, onerror: null, onmessageerror: null, terminate() {}, postMessage: (m) => {
    if (m.type === 'drop') { for (let k = line.length - 1; k >= 0; k -= 1) if (line[k].patient) line.splice(k, 1); helper.take(m); return; }
    if (m.type === 'hush') { helper.take(m); return; }
    const copy = structuredClone(m); line.push({ patient: m.patient === true, left: lagOf(m), go: () => { helper.take(copy); tell(); } });
  } };
  const tell = () => { while (said.length > 0) it.onmessage?.({ data: said.shift() }); };
  hand = () => { for (let k = 0; k < 40 && helper.more(); k += 1) helper.goOn(); tell(); };
  return it;
};
const serve = (all) => { for (let time = all ? 1e9 : 1 / 60; line.length > 0; ) { const job = line.find((q) => !q.patient) ?? line[0], spent = Math.min(time, job.left); job.left -= spent; time -= spent; if (job.left > 1e-9) break; line.splice(line.indexOf(job), 1); job.go(); } hand?.(); };
const now_ = () => Number(process.hrtime.bigint()) / 1e6, took = { round: 0, own: 0, cross: 0, all: 0, turn: 0, n: 0 }, costs = {}; for (const [k, name] of [['cross', 'crossOver'], ['turn', 'turnSlowly']]) { const f = T[name]; T[name] = (...a) => { const b = now_(); const r = f(...a); took[k] += now_() - b; return r; }; }
{ const f = T.lay; T.lay = (...a) => { const b = now_(), r = f(...a); took[a[4].length === 54 && a[4][0].plane === 0 ? 'round' : 'own'] += now_() - b; took.n += 1; return r; }; const d = Y.drawNebulae; Y.drawNebulae = (...a) => { const b = now_(), r = d(...a); took.all += now_() - b; return r; }; }
let laid = null, skies = []; const was = T.lay;

const p = home(L, { w: W, h: H, minute: 24, cycle: 60, which: Number(opt.galaxy ?? 2), changes: { cell: 4 } }), g = p.sky(), NOW = L.of('starfieldplus/sun-now.ts'), St = L.of('starfieldplus/sim.ts'), WH = L.of('starfieldplus/whereabouts.ts');
for (let k = 0; k < 400 && NOW.livedBy(g) === null; k += 1) p.step();
const { book } = NOW.livedBy(g), s = g.systems[sun];
p.clock.ms += ((book.dies[sun] + Number(opt.begins ?? 22)) / 1200 - NOW.livedBy(g).f) * 3_600_000; p.step(16);
const all = clouds(p)(NOW.livedBy(g).f).find((n) => n.seed === seed); if (all === undefined) throw new Error('that cloud does not stand then');
const off = () => { const e = WH.galaxyCameraOf(g); return Math.hypot(e.x - all.x, e.y - all.y, e.z - all.z) / all.size; }, fromSun = () => { const e = WH.galaxyCameraOf(g); return Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) / all.size; };
const tick = () => NOW.livedBy(g).f * 1200, power = () => { const at = Y.standingNow?.(g)?.find((n) => String(n.name).includes(String(seed))) ?? null; return (at?.guestsAt?.(NOW.livedBy(g).f) ?? []).reduce((q, l) => q + l.power, 0); };
St.goTo(g, sun, p.gv(), -1);
for (let k = 0; k < 900 && (g.visit === null || g.visit.arrive < 1); k += 1) p.step(1000 / 60);
const back = [s.x - all.x, s.y - all.y, s.z - all.z], long = Math.hypot(...back) || 1; let yaw = Math.atan2(-back[0] / long, -back[2] / long) + 0.9;
let pitch = -0.35; const hold = () => { if (g.visit !== null) Object.assign(g.visit, { yaw, pitch }); };
for (let k = 0, zoom = 300; k < 60; k += 1) { hold(); Object.assign(g.visit, { zoom, shown: zoom }); p.step(1); zoom *= Math.min(4, Math.max(0.25, 4 / fromSun())); }
const light_ = () => { let q = 0; for (const c of p.px) q += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); return q / (3 * p.px.length); };
const redOf_ = () => { let q = 0; for (const c of p.px) q += Math.max(0, (c & 255) - ((c >>> 8) & 255)); return q / p.px.length; };
const levelOf_ = () => {
  const [bw, bh] = [W >> 2, H >> 2], a = new Float64Array(bw * bh); let [down, side] = [0, 0];
  for (let y = 0; y < bh * 4; y += 1) for (let x = 0; x < bw * 4; x += 1) { const c = p.px[y * W + x]; a[(y >> 2) * bw + (x >> 2)] += ((c & 255) - ((c >>> 8) & 255)) / 16; }
  for (let y = 0; y < bh - 2; y += 1) for (let x = 0; x < bw - 2; x += 1) { const v = a[y * bw + x]; if (v < 8) continue; down += Math.abs(a[(y + 2) * bw + x] - v); side += Math.abs(a[y * bw + x + 2] - v); }
  return side > 0 ? down / side : 0;
};
const steps = {}; let redBefore = null;
const tw = { was: null, last: new Float32Array(W * H), when: new Int32Array(W * H).fill(-999), top: new Float32Array(W * H), n: 0, over: [0, 0, 0], back: 0, worst: 0 }, twinkle = (still) => {
  if (!still) { tw.was = null; return; }
  const now = new Float32Array(W * H); for (let i = 0; i < now.length; i += 1) { const c = p.px[i]; now[i] = 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); }
  if (tw.was !== null) { tw.n += 1; let here = 0; for (let i = 0; i < now.length; i += 1) { const d = now[i] - tw.was[i], a = Math.abs(d); if (a > 4) { tw.over[0] += 1; here += 1; } if (a > 8) tw.over[1] += 1; if (a > 16) tw.over[2] += 1; if (a > tw.top[i]) tw.top[i] = a; if (a > 3) { if (d * tw.last[i] < 0 && tw.n - tw.when[i] <= 30) tw.back += 1; tw.last[i] = d; tw.when[i] = tw.n; } } tw.worst = Math.max(tw.worst, here); }
  tw.was = now; };
const pairsOf = [], truthOf = (eye) => {
  const of = (q) => L.of(q), V = of('starfieldplus/nebula/volume.ts'), M = of('starfieldplus/nebula/makers.ts'), HK = of('cyclical/nebula-hookup.ts'), f = NOW.livedBy(g).f, step = f * 1200, n = clouds(p)(f).find((q) => q.seed === seed), burns = n.suns.map((k) => book.born[k] <= step && book.dies[k] > step);
  const D = require('../NEBULAE/png.cjs').dyes(), E = of('engine.ts'), palette = Object.fromEntries(E.DYES.map((q) => [q, E.pixel(...D(q).map((c) => Math.round(c * 255)))])), inks = { eye: of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
  const v = V.finish(M.makeNebula({ kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps: n.suns.map((k) => HK.lampOf(g.systems[k], n)), sky: HK.skyLightOn(n, g.systems, g.portrait.field.radius), side: 96 })); V.finish(V.lightVolume(v, HK.frontAt(n.age), (k) => burns[k], [DL.guestLamp(s, n, DL.heartNow(book, sun, f) * HK.wideOf(n))]));
  const q = [(eye.x - n.x) / n.size, (eye.y - n.y) / n.size, (eye.z - n.z) / n.size], tiles = T.joined(T.within((x, y, z) => (x * eye.fx + y * eye.fy + z * eye.fz > 0.2 ? 150 : 6)).map((fr) => V.finish(T.paint([{ v, on: burns, x: q[0], y: q[1], z: q[2] }], fr, inks, 1.4)))), sheet = new Int32Array(W * H), px = new Uint32Array(W * H).fill(inks.ground);
  was(sheet, W, H, { ...eye, x: q[0], y: q[1], z: q[2] }, tiles, q[0], q[1], q[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: true }); T.putSheet(px, sheet); return px;
};
let before = null, rolls = 0; const leaps = [], cards = [], told = [];
const frame = (way, stop) => { hold(); p.step(1000 / 60); serve(false); laid = null; skies = []; for (const k of Object.keys(took)) took[k] = 0; p.draw(); { const where = way === 'resting' ? (fromSun() < 0.6 ? 'resting' : 'stood') : way, list = (costs[where] ??= []); list.push({ ...took, d: fromSun(), k: list.length, seen: Y.NEBULAE_SEEN.cells }); } const now = 0, red = 0, top = (steps[way] ??= { light: [0], red: [0] }); if (before !== null && Math.abs(now - before) > top.light[0]) top.light = [Math.abs(now - before), before, now, stop, off()]; if (redBefore !== null && Math.abs(red - redBefore) > top.red[0]) top.red = [Math.abs(red - redBefore), redBefore, red, stop, off()]; redBefore = red; if (opt.twinkle === '1') twinkle(rolls === 0 && Math.abs(g.visit.shown / g.visit.zoom - 1) < 0.002 && fromSun() < 0.3); rolls = Math.max(0, rolls - 1); if (before !== null && rolls === 0 && Math.abs(g.visit.shown / g.visit.zoom - 1) < 0.002) leaps.push({ way, stop, much: Math.abs(now - before) / Math.max(1, before), from: before, to: now, off: off() }); before = now; };
for (let k = 0; k < 60 * 12; k += 1) frame('standing', 0);
const go = (way, act, enough) => { for (let n = 1; n <= 40; n += 1) { p.act(act); rolls = 40; for (let k = 0; k < beat; k += 1) { frame(way, n); if (k === beat - 20) { cards.push(p.keep()); for (const [k2, q2] of [...new Map(skies.map((z) => [z.made.join(), z])).values()].entries()) console.log(`SKY ${opt.name} ${way} ${n} (${off().toFixed(2)} off, ${fromSun().toFixed(3)} from the star) sky ${k2 + 1}: made ${(Math.hypot(q2.c.x - q2.made[0], q2.c.y - q2.made[1], q2.c.z - q2.made[2]) / all.size).toFixed(3)} from you, ${(Math.hypot(s.x - q2.made[0], s.y - q2.made[1], s.z - q2.made[2]) / all.size).toFixed(3)} from the star, ${q2.dots} dots`); if (opt.truth === '1' && way === 'in' && fromSun() < 0.3 && skies.length > 0) pairsOf.push(p.keep(), truthOf(skies[0].c)); const q = laid, bad = q === null ? null : shape({ lay: was }, W, H, q.c, q.tiles, q.made, q.full); told.push({ way, n, off: off(), tick: tick(), power: power(), light: 0, red: 0, level: 0, bad }); } } if (enough()) return; } };
go('in', 'wheel-in', () => fromSun() < Number(opt.near ?? 0.12));
const inside = cards.length;
for (let k = 0; k < 60 * Number(opt.first ?? 0); k += 1) frame('before the turn', 0);
for (let k = 0; k < 60 * Number(opt.stay ?? 6); k += 1) { if (k < 30 * Number(opt.stay ?? 6)) { yaw += (Number(opt.turn ?? 0) * Math.PI) / 180 / (30 * Number(opt.stay ?? 6)); pitch += (Number(opt.tilt ?? 0) * Math.PI) / 180 / (30 * Number(opt.stay ?? 6)); } frame('resting', 0); }
go('out', 'wheel-out', () => fromSun() > (opt.again === '1' ? 1.6 : 4));
const gone = cards.length;
if (opt.again === '1') go('again', 'wheel-in', () => fromSun() < Number(opt.near ?? 0.12));
const mid = (l, at) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * at))]; };
for (const [where, all] of Object.entries(costs)) for (const [said, list] of [['', all], [' (0.20 to 0.50 from the star)', all.filter((q) => q.d > 0.2 && q.d < 0.5)]]) if (list.length > 5) console.log(`COST ${opt.name} ${where}${said}: clouds ${mid(list.map((q) => q.all), 0.5).toFixed(2)} / ${mid(list.map((q) => q.all), 0.95).toFixed(2)} | round ${mid(list.map((q) => q.round), 0.5).toFixed(2)} / ${mid(list.map((q) => q.round), 0.95).toFixed(2)} | own ${mid(list.map((q) => q.own), 0.5).toFixed(2)} / ${mid(list.map((q) => q.own), 0.95).toFixed(2)} | cross ${mid(list.map((q) => q.cross), 0.5).toFixed(2)} / ${mid(list.map((q) => q.cross), 0.95).toFixed(2)} | turning ${mid(list.map((q) => q.turn), 0.5).toFixed(2)} | ${list.length} pictures, ${mid(list.map((q) => q.n), 0.5)} layings`);
if (opt.top !== undefined) for (const [where, all] of Object.entries(costs)) if (where !== 'standing') for (const q of [...all].sort((a, b) => b.all - a.all).slice(0, Number(opt.top))) console.log(`TOP ${opt.name} ${where} picture ${q.k} at ${q.d.toFixed(2)}: ${q.all.toFixed(1)} ms | round ${q.round.toFixed(1)} own ${q.own.toFixed(1)} cross ${q.cross.toFixed(1)} turning ${q.turn.toFixed(1)} rest ${(q.all - q.round - q.own - q.cross - q.turn).toFixed(1)} | ${q.n} layings, ${(q.seen / 1000).toFixed(0)} thousand cells`);
