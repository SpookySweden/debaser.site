/*
 * INSIDE A STAR-BIRTH CLOUD: black space, walls of gas light goes through, no mist, never rock (docs/lanes/nebula-near/FEEDBACK.md, 26 December), each by the site's own code at the places it was found (`nebula-near/places.json`).
 *   node Temp/check-omega-nebula-folds.cjs [--plant lump|skin|cuts|eye|flat|smeared|waits|mist]     each plant must turn it red
 *        [--law lit:2.2,shine:0.3]     another law tried (`march.ts` NEARER)
 */
const { ROOT, loader, inksOf } = require('./nebula-near/cloud.cjs'), P = require('./nebula-near/places.json');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const M = 'starfieldplus/nebula/march.ts', H = 'starfieldplus/nebula/helper.ts', K = 'starfieldplus/nebula/kept.ts', PLANTS = {
  lump: [[M, '  share: 0.4,', '  share: 99,']],
  skin: [[M, '  rims: 1,', '  rims: 0,']],
  cuts: [[M, 'cold === 0 && (inside > 0 || age - f > 0.25) ? short * (inside > 0 ? 1 + 0.6 * smooth(0.1, 0.5, age - f) : 1.6)', 'cold === 0 && age - f > 0.25 ? short * 1.6'], [M, 'if (cold > 0 || inside <= 0) ds =', 'ds =']],
  eye: [[M, 'least: 0.34 };', 'least: 1 };']],
  flat: [[M, '  relief: 6,', '  relief: 0,'], [M, '  turned: 18,', '  turned: 0,'], [M, '  lifts: 1.2,', '  lifts: 0,'], [M, '  thins: 3,', '  thins: 0,']],
  smeared: [[H, 'SMOOTH = { on: false }', 'SMOOTH = { on: true }']],
  waits: [[H, ' || msg.gives === true)) {', ')) {']],
  mist: [[M, '  between: 0.06,', '  between: 0.85,'], [M, '  least: 0.008,', '  least: 0.08,']],
};
if (plant !== null && !(plant in PLANTS)) throw new Error(`no plant ${plant}`);
const L = loader(ROOT, plant === null ? [] : PLANTS[plant]), of = (f) => L.of(`starfieldplus/nebula/${f}.ts`), MR = of('march'), KP = of('kept'), A = of('air'), V = of('volume'), MK = of('makers'), HP = of('helper'), inks = inksOf(L), lines = [], blocks = {};
// (Planted in the plain text of the look, so judged by it: the helper's kernel has its own, held to that by `check-omega-nebula-looking.cjs`.)
if (plant === 'cuts') of('looking').LOOKS.kernel = false;
if (process.argv.includes('--law')) for (const q of process.argv[process.argv.indexOf('--law') + 1].split(',')) { const [name, n] = q.split(':'); if (!(name in MR.NEARER)) throw new Error(`no law ${name}`); MR.NEARER[name] = Number(n); }
const CRACKS = 0.006;
const blockOf = (name) => { const s = P[name], word = JSON.stringify([s.making, s.age]); return (blocks[word] ??= (() => { const v = V.finish(MK.makeNebula({ ...s.making, side: 96 })); V.finish(V.lightVolume(v, s.age, (k) => s.on[k])); return v; })()); };
/** A patch of the page's own cells (of 600 x 323) from one of those places, every `step`th: how bright (of 255) and how red, cell by cell. */
function patch(name, x0, y0, w, h, step = 1) {
  const { eye: c, on } = P[name], v = blockOf(name), f = c.focal, [W, h_] = [Math.floor(w / step), Math.floor(h / step)], off = Math.hypot(c.x, c.y, c.z);
  const frame = { nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0, left: (x0 - 300) / f, low: (161.5 - y0 - h) / f, wide: w / f, high: h / f, w: W, h: h_ };
  const t = V.finish(KP.paint([{ v, on, x: c.x, y: c.y, z: c.z }], frame, inks, 1, { near: true, inside: true, cell: 1 / f })), sheet = new Int32Array(W * h_), stack = new Int32Array(W * h_);
  for (let j = 0; j < h_; j += 1) for (let i = 0; i < W; i += 1) { const at = (h_ - 1 - j) * W + i; stack[j * W + i] = t.under[at] | ((t.over[at] >>> 24) << 24); }
  A.layAir(sheet, stack, W, h_, c, null, 0, 1, { tones: KP.tonesFor(off, MR.insideAt(off), 1, false, MR.eyeSets(MR.brightRound(v, on), c.x, c.y, c.z)), ground: inks.ground & 0xffffff, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 250, scatter: KP.WHICH, veil: 0x01000000, reds: 0x02000000 });
  return { W, h: h_, light: Array.from(sheet, (q) => { const p = (q & 0xffffff) === 0 ? inks.ground : q; return 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255); }) };
}
const fifths = ({ light }) => { const l = [...light].sort((a, b) => a - b), n = Math.floor(l.length / 5), mean = (q) => q.reduce((a, b) => a + b, 0) / q.length; return [mean(l.slice(0, n)), mean(l.slice(-n)), mean(l)]; };
// 1. Black space, and an eye that sets itself: a bright cloud is no fog, a faint one is there.
{
  const [bright, faint, pillar] = ['bright', 'faint', 'pillar'].map((n) => fifths(patch(n, 0, 0, 600, 323, 6)));
  lines.push({ ok: faint[0] < 8 && pillar[0] < 9, say: `black space between the walls: the darkest fifth of the picture ${faint[0].toFixed(1)} and ${pillar[0].toFixed(1)} of 255 (8 and 9 allowed; the empty page 5.6)` });
  lines.push({ ok: bright[1] < 115 && faint[1] > 20 && bright[1] / faint[1] > 3, say: `an eye sets itself by the place: by the star of a bright cloud the brightest fifth is ${bright[1].toFixed(0)} (115 allowed), by that of a faint one ${faint[1].toFixed(0)} (20 wanted), and that one stays the faint one` });
}
// 2. A rim is thin against its own wall: the small dark lump stands.
{
  const [dark, , mean] = fifths(patch('lump', 330, 160, 90, 60, 3));
  lines.push({ ok: mean < 42 && dark < 28, say: `the dark lump under the blue light stands: ${mean.toFixed(0)} of 255 on the whole and ${dark.toFixed(0)} in its darkest fifth (42 and 28 allowed)` });
}
// 3. ...and a wall is gas and no rock: its face is not cut up by dark cracks.
{
  const p = patch('rock', 0, 20, 110, 120);
  let [cracks, all] = [0, 0];
  for (let j = 2; j < p.h - 2; j += 1) for (let i = 2; i < p.W - 2; i += 1) { const at = j * p.W + i, q = p.light[at]; for (const d of [2, 2 * p.W]) { const both = Math.min(p.light[at - d], p.light[at + d]); if (both < 40) continue; all += 1; if (q < 0.75 * both) cracks += 1; } }
  lines.push({ ok: all > 3000 && cracks / all < CRACKS, say: `a wall is gas and no rock: ${(100 * cracks / all).toFixed(2)}% of its face is a dark crack between two bright cells (${100 * CRACKS} allowed)` });
}
// 4. No straight cuts: nowhere in thin gas is a cell all at once much brighter than the one beside it, but where threads are.
{
  const p = patch('cuts', 330, 110, 130, 100);
  let n = 0;
  for (let j = 2; j < p.h - 2; j += 1) for (let i = 2; i < p.W - 2; i += 1) for (const d of [1, p.W]) { const at = j * p.W + i, [a, b, c, e] = [p.light[at - d], p.light[at], p.light[at + d], p.light[at + 2 * d]]; if (Math.abs(c - b) > 9 && Math.abs(b - a) < 0.35 * Math.abs(c - b) && Math.abs(e - c) < 0.35 * Math.abs(c - b)) n += 1; }
  lines.push({ ok: n < 60, say: `no broken glass: ${n} cells in a patch of 130 by 100 where thin gas leaps and is even on both sides of it (60 allowed)` });
}
// 5. A wall of dust right before you has folds of its own.
{
  const p = patch('wall', 0, 60, 180, 180, 4), mean = p.light.reduce((a, b) => a + b, 0) / p.light.length, sway = Math.sqrt(p.light.reduce((s, q) => s + (q - mean) ** 2, 0) / p.light.length);
  lines.push({ ok: sway > 3.5 && mean < 20, say: `a wall of dust a hand's breadth away is dark and not flat: ${mean.toFixed(1)} of 255 on the whole (20 allowed), and it sways by ${sway.toFixed(1)} (3.5 wanted)` });
}
// 6. A quick picture is as crisp as it was looked at, and waits for no fine one.
{
  const ground = inks.ground, s = P.pillar, c = s.eye, f = c.focal, said = [], order = [];
  const helper = HP.makeHelper((m) => { if (m.type === 'seen') { order.push(m.id); if (m.id === 2) said.push(m.tiles); } }, (() => { let t = 0; return () => (t += 5); })());
  const ask = (id, w, more) => helper.take({ type: 'look', id, parts: [{ block: { name: 'c', side: 32, making: s.making }, age: s.age, on: s.on, x: c.x, y: c.y, z: c.z }], frames: [{ nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0.6, left: -300 / f, low: -161 / f, wide: 600 / f, high: 323 / f, w, h: Math.round(w * 0.54) }], inks: { ...inks, ground }, long: 1, stage: true, deep: true, law: { near: true, inside: true, cell: 1 / f }, ...more });
  ask(1, 90, { gives: true });
  helper.goOn();
  ask(2, 70, { quick: true });
  for (let k = 0; k < 9999 && order.length < 2; k += 1) helper.goOn();
  lines.push({ ok: order[0] === 2 && order[1] === 1, say: `a quick picture of where the wheel will stop waits for no fine one: answered in the order ${order.join(', ')} (2, the quick one, was asked for last)` });
  let [leaps, all] = [0, 0];
  for (const { under, w, h } of said[0]) for (let j = 0; j < h; j += 1) for (let i = 0; i + 3 < w; i += 1) { const [a, b, d, e] = [0, 1, 2, 3].map((q) => under[j * w + i + q] & 255); if (Math.max(a, b, d, e) < 40) continue; all += 1; if (Math.abs(d - b) > 40 && Math.abs(d - b) > 0.62 * Math.abs(e - a)) leaps += 1; }
  // (Round 6 had them run into each other, and 2 in 100 allowed to leap: frosted glass. Turned round on purpose, FEEDBACK of 26 December, 04:04Z.)
  lines.push({ ok: all > 500 && leaps / all > 0.02, say: `and its dots are not smeared into each other: ${(100 * leaps / all).toFixed(1)}% of them leap from one to the next (2 wanted; smeared 0)` });
}
for (const { ok, say } of lines) console.log(`${ok ? 'ok  ' : 'FAIL'} ${say}`);
const bad = lines.filter((q) => !q.ok).length;
console.log(bad === 0 ? 'inside a cloud: all held' : `inside a cloud: ${bad} not held`);
process.exit(bad === 0 ? 0 : 1);
