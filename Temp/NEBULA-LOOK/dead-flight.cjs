/*
 * NEBULA LOOK: A DEAD SUN SHINING IN THE CLOUD, by single turns of the wheel, in and out again, with a helper as slow as a laptop's (the coordinator, 2026-12-25).
 *   node Temp/NEBULA-LOOK/dead-flight.cjs <out folder> name=<x> [late=1] [lamp=yes|no] [begins=22 (ticks after its end)] [galaxy=2] [sun=20] [cloud=1167491264] [rests=2.7] [stay=6 (seconds by the star)] [again=1 (in a second time)] [turn=0 (degrees the view is turned by, slowly, in the first half of the stay by the star; it stays so)] [tilt=0 (degrees upward, with the turn)] [moving=1 (each card in the middle of the roll, not at rest)] [truth=1] [finer=1 (0: a coarse picture's dots in level runs, as till 2026-12-25)]
 * `truth=1`: of every stop on the way in nearer than 0.3 to the star a pair on a second sheet: the page, and the cloud alone as it truly is from that very place at that hour (a fine block, fine dots, made where you stand).
 * `twinkle=1`: IN MOTION, while nothing rolls and one is nearer than 0.3 to the star: how many cells change from a picture to the next by more than 4, 8 and 16 of 255 (their light), and how many go up and come down again (or down and up) by more than 3 within half a second: that is a twinkle. And a map of each cell's greatest single step, ten times as bright, before the last picture.
 * SKY: which skies round you were laid at a stop, how far from you and from the star each was made (the cloud's sizes), and how fine.
 * A real sun of galaxy 2 at CYCLE 60, dead in a real dark cloud (SUNS' own, `SHELL-LIGHT/way-in.cjs`). Every stop of the wheel is a card on the sheet, and a line: how far off, the lamp's power, the picture's light, the worst corner of the picture from outside (`whole.cjs` `shape`).
 * And of every picture drawn while nothing rolls: the greatest leap of the light from one to the next, in hundredths of what it is: a flare or a drop. `red`: how much more red than green the picture has, the glow itself.
 * STEP: the greatest change of that red and of the light from ANY picture to the next, rolling too. It does NOT see a glow that goes out in one click: one sky gives way to the next over some fifty pictures (2026-12-25: 0.47 with the fault and without). For that set `red` beside itself from STOP to STOP. (`standing`: the flight's own beginning, no fault.)
 * `level`: how much more the gas changes downward than sideways. It does NOT tell streaks from gas (1.07 to 1.17 where they were seen, up to 1.24 where there were none): look at the sheet.
 */
const fs = require('node:fs'), path = require('node:path'), { home, clouds, ROOT } = require('../NEBULAE/fly.cjs'), { loader } = require('../NEBULAE/loader.cjs'), { png } = require('../NEBULAE/png.cjs'), { shape } = require('./whole.cjs');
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
let laid = null, skies = []; const was = T.lay;
T.lay = (sheet, w, h, c, tiles, ex, ey, ez, least, most, ...more) => { if (tiles.length === 54 && tiles[0].plane === 0) skies.push({ c: { x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, focal: c.focal }, made: [ex, ey, ez], dots: Math.max(...tiles.map((t) => t.w)) }); if (tiles.length === 1 && tiles[0].plane > 0 && tiles[0].w >= 40 && (laid === null || (most - least) * tiles[0].w >= laid.much)) laid = { much: (most - least) * tiles[0].w, c: { ...c }, tiles, made: [ex, ey, ez], full: more[2]?.full === true }; return was(sheet, w, h, c, tiles, ex, ey, ez, least, most, ...more); };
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
const light = () => { let q = 0; for (const c of p.px) q += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); return q / (3 * p.px.length); };
const redOf = () => { let q = 0; for (const c of p.px) q += Math.max(0, (c & 255) - ((c >>> 8) & 255)); return q / p.px.length; };
const levelOf = () => {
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
const frame = (way, stop) => { hold(); p.step(1000 / 60); serve(false); laid = null; skies = []; p.draw(); const now = light(), red = redOf(), top = (steps[way] ??= { light: [0], red: [0] }); if (before !== null && Math.abs(now - before) > top.light[0]) top.light = [Math.abs(now - before), before, now, stop, off()]; if (redBefore !== null && Math.abs(red - redBefore) > top.red[0]) top.red = [Math.abs(red - redBefore), redBefore, red, stop, off()]; redBefore = red; if (opt.twinkle === '1') twinkle(rolls === 0 && Math.abs(g.visit.shown / g.visit.zoom - 1) < 0.002 && fromSun() < 0.3); rolls = Math.max(0, rolls - 1); if (before !== null && rolls === 0 && Math.abs(g.visit.shown / g.visit.zoom - 1) < 0.002) leaps.push({ way, stop, much: Math.abs(now - before) / Math.max(1, before), from: before, to: now, off: off() }); before = now; };
for (let k = 0; k < 60 * 12; k += 1) frame('standing', 0);
const bursts = (opt.burst ?? '').split(',').filter(Boolean), rowsOf = [], shots = []; let rowNow = null, lastOf = null;
const go = (way, act, enough) => { for (let n = 1; n <= 40; n += 1) { p.act(act); rolls = 40; for (let k = 0; k < beat; k += 1) { frame(way, n); if (bursts.includes(`${way}:${n}`)) { const px = p.keep(), l = Float32Array.from(px, (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)); if (k === 0) { rowNow = { way, n, off: off(), all: [] }; rowsOf.push(rowNow); lastOf = null; } let d = 0, up = 0, comb = 0, comb2 = 0; if (lastOf !== null) for (let i = 0; i < l.length; i += 1) { d += Math.abs(l[i] - lastOf[i]); up += l[i] - lastOf[i]; } for (let i = 0; i < l.length - 4 * W - 4; i += 1) { comb += Math.abs(l[i] - l[i + 2 * W]); comb2 += Math.abs(l[i] - l[i + 2]); } rowNow.all.push({ k, off: off(), d: d / l.length, up: up / l.length, level: comb / comb2 }); if (k % 4 === 0 && k <= 44) shots.push(px); lastOf = l; } if (k === (opt.moving === "1" ? 6 : beat - 20)) { cards.push(p.keep()); for (const [k2, q2] of [...new Map(skies.map((z) => [z.made.join(), z])).values()].entries()) console.log(`SKY ${opt.name} ${way} ${n} (${off().toFixed(2)} off, ${fromSun().toFixed(3)} from the star) sky ${k2 + 1}: made ${(Math.hypot(q2.c.x - q2.made[0], q2.c.y - q2.made[1], q2.c.z - q2.made[2]) / all.size).toFixed(3)} from you, ${(Math.hypot(s.x - q2.made[0], s.y - q2.made[1], s.z - q2.made[2]) / all.size).toFixed(3)} from the star, ${q2.dots} dots`); if (opt.truth === '1' && way === 'in' && fromSun() < 0.3 && skies.length > 0) pairsOf.push(p.keep(), truthOf(skies[0].c)); const q = laid, bad = q === null ? null : shape({ lay: was }, W, H, q.c, q.tiles, q.made, q.full); told.push({ way, n, off: off(), tick: tick(), power: power(), light: light(), red: redOf(), level: levelOf(), bad }); } } if (enough()) return; } };
go('in', 'wheel-in', () => fromSun() < 0.12);
const inside = cards.length;
/* `times=0,1,2,5`: while one stays by the star, a still at each of those seconds and the red every half second (TIMES). */
const at = (opt.times ?? '').split(',').filter(Boolean).map(Number), timed = [], series = [];
for (let k = 0; k < 60 * Number(opt.stay ?? 6); k += 1) { if (k < 30 * Number(opt.stay ?? 6)) { yaw += (Number(opt.turn ?? 0) * Math.PI) / 180 / (30 * Number(opt.stay ?? 6)); pitch += (Number(opt.tilt ?? 0) * Math.PI) / 180 / (30 * Number(opt.stay ?? 6)); } frame('resting', 0); if (opt.times !== undefined) { if (k % 30 === 0) series.push(redOf()); if (at.includes(k / 60)) timed.push(p.keep()); } }
go('out', 'wheel-out', () => fromSun() > (opt.again === '1' ? 1.6 : 4));
const gone = cards.length;
if (opt.again === '1') go('again', 'wheel-in', () => fromSun() < 0.12);
for (const q of told) console.log(`STOP ${opt.name} ${q.way.padEnd(3)} ${String(q.n).padStart(2)}: ${q.off.toFixed(2)} off, tick ${q.tick.toFixed(1)}, lamp ${q.power.toFixed(3)}, light ${q.light.toFixed(1)}, red ${q.red.toFixed(1)}, level ${q.level.toFixed(2)}, ${q.bad === null ? 'no picture from outside' : `worst corner ${(100 * q.bad).toFixed(0)}%`}`);
for (const way of ['in', 'resting', 'out', 'again']) { const l = leaps.filter((q) => q.way === way).sort((a, b) => b.much - a.much); if (l.length > 0) console.log(`LEAP ${opt.name} ${way}: the greatest at rest ${(100 * l[0].much).toFixed(1)}% in one picture (${l[0].from.toFixed(1)} to ${l[0].to.toFixed(1)}, stop ${l[0].stop}, ${l[0].off.toFixed(2)} off), then ${l.slice(1, 4).map((q) => (100 * q.much).toFixed(1)).join(', ')}; of ${l.length}`); }
if (tw.n > 0) { console.log(`TWINKLE ${opt.name}: ${tw.n} pictures at rest near the star; cells a picture that change by over 4: ${(tw.over[0] / tw.n).toFixed(1)}, over 8: ${(tw.over[1] / tw.n).toFixed(2)}, over 16: ${(tw.over[2] / tw.n).toFixed(2)}; most in one ${tw.worst}; there and back ${(tw.back / tw.n).toFixed(2)} a picture`); const map = new Uint32Array(W * H); tw.top.forEach((v, i) => { const q = Math.min(255, Math.round(v * 10)); map[i] = (0xff000000 | (q << 16) | (q << 8) | q) >>> 0; }); fs.mkdirSync(out, { recursive: true }); png(path.join(out, `twinkle-${opt.name}.png`), [map, p.keep()], 2, W, H, 1, 0xff404040); }
for (const [way, q] of Object.entries(steps)) for (const what of ['light', 'red']) { const [much, a, b, stop, o] = q[what]; if (a !== undefined) console.log(`STEP ${opt.name} ${way} ${what}: ${much.toFixed(2)} in one picture (${a.toFixed(1)} to ${b.toFixed(1)}, stop ${stop}, ${o.toFixed(2)} off)`); }
console.log(`SEEN ${opt.name}: ${inside} stops in, ${gone - inside} out, ${cards.length - gone} in again; ${JSON.stringify(Y.NEBULAE_SEEN)}`);
fs.mkdirSync(out, { recursive: true }); png(path.join(out, `dead-${opt.name}.png`), cards, 5, W, H, 1, 0xff404040); if (pairsOf.length > 0) png(path.join(out, `truth-${opt.name}.png`), pairsOf, 2, W, H, 1, 0xff404040);
for (const r of rowsOf) { console.log(`BURST ${opt.name} ${r.way} ${r.n}, ends ${r.off.toFixed(2)} to ${r.all.at(-1).off.toFixed(2)}: change a picture ${r.all.slice(1, 60).map((q) => q.d.toFixed(2)).join(' ')}`); console.log(`BURSTUP ${opt.name} ${r.way} ${r.n}: light up or down ${r.all.slice(1, 60).map((q) => q.up.toFixed(2)).join(' ')}`); console.log(`BURSTCOMB ${opt.name} ${r.way} ${r.n}: down against across ${r.all.filter((q) => q.k % 4 === 0 && q.k <= 56).map((q) => q.level.toFixed(2)).join(' ')}`); } if (shots.length > 0) png(path.join(out, `burst-${opt.name}.png`), shots, 12, W, H, 1, 0xff404040);
if (series.length > 0) { console.log(`TIMES ${opt.name}: red every half second by the star ${series.map((q) => q.toFixed(1)).join(' ')}`); if (timed.length > 0) png(path.join(out, `times-${opt.name}.png`), timed, 4, W, H, 1, 0xff404040); }
process.exit(0);
