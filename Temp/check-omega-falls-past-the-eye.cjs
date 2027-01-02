/*
 * NEAR BY, WHERE THE MAP IS OPEN IN DEPTH, A GALAXY THAT FALLS TAKES ITS DEPTH ALONG (`ringOf`, one-hole-map.ts; `depth`, holesAsk in sim.ts). Every galaxy whose fall begins is followed, sixty pictures a second at CYCLE 10, one large hole in the middle.
 *   1 none appears out of nothing: one that hangs behind the eye as its fall begins is not there at first, and as it comes past the eye there is at most a tenth of it, or it is off the picture
 *   2 one the web has is taken over where it is: as its fall begins it stands as far from the middle and is as large as the web has it, to a hundredth
 *   3 none leaps on its way: from one picture to the next no more than a twentieth of the picture's width, while more than a tenth of it is there; and it ends at its hole's own depth
 *   4 none gains more dots from one picture to the next than it had in the last, and twelve: counted as they are laid on the picture (the first half second of one the web has left out: there the web's own drawing gives way to them)
 * Two universes, at zoom 6, 12 and 24, each by itself: node Temp/check-omega-falls-past-the-eye.cjs --at 456:12 [--plants]      (--film <folder> <universe> <zoom>: finds one that comes from behind the eye and says which; --film <folder> <universe> <zoom> <minute> <x> <y>: films there)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process'), K = require('./black-holes/kit.cjs'), { w, h } = K;
const MAP = 'one-hole-map.ts', SIM = 'sim.ts';
const PLANTS = {
  nothing: [SIM, 'return zoom === 0 ? null : {', 'return zoom === 0 ? { nearer: 4, size: sizeAt(i, low.z * 4), light: 1 } : {'], bright: [SIM, 'light: zoomOf(height, lifts[i]) === 0 ? fromBehind(zoom) : passing(zoom) }', 'light: 1 }'],
  flat: [SIM, 'nearer: zoom / low.z,', 'nearer: 1,'], capped: [SIM, 'nearer: zoom / low.z,', 'nearer: Math.min(4, zoom / low.z),'], stays: [SIM, 'LIFT.floor + (lifts[i] - LIFT.floor) * left', 'lifts[i]'], once: [MAP, 'const more = (deep.nearer - 1) / left;', 'const more = deep.nearer - 1;'],
};
const at = process.argv.indexOf('--plant'), plant = at < 0 ? null : PLANTS[process.argv[at + 1]];
if (process.argv.includes('--plants')) { let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name, '--at', '456:12'], { encoding: 'utf8' }), red = /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/m) ?? [r.stderr.slice(0, 200) || '-'])[0].slice(0, 200)}`); } process.exit(missed ? 1 : 0); }
const put = (text, a, b) => { if (text.split(a).length !== 2) throw new Error(`${text.split(a).length - 1} times: ${a}`); return text.replace(a, () => b); };
const GONE = '      if (deep === null) continue;\n', COMES = '      const comes = ask.near === true ? Math.min(cameOver(f - t + FALL, seconds), deep.light) : 1;\n';
const LAID = '      starsOf(own, MEAL, f * seconds, seconds);\n';
const hook = (file, text) => {
  const name = path.basename(file);
  if (!file.replace(/\\/g, '/').includes('/cyclical/')) return text; // (There are two sim.ts.)
  if (plant !== null && name === plant[0]) text = put(text, plant[1], plant[2]);
  if (name !== MAP || !text.includes(GONE)) return text;
  text = put(text, GONE, `      if (deep === null) { (globalThis as { FELL?: (v: unknown) => void }).FELL?.({ i, u: (f - t) / FALL + 1, there: 0 }); continue; }\n`);
  text = put(text, LAID, `${LAID}      { let [on, sx, sy] = [0, 0, 0]; for (let d = laidFrom; d < DOTS.n; d += 1) if (DOTS.x[d] >= 0 && DOTS.y[d] >= 0 && DOTS.x[d] < ask.w && DOTS.y[d] < ask.h) { on += 1; sx += DOTS.x[d]; sy += DOTS.y[d]; } (globalThis as { LAID?: (i: number, on: number, x: number, y: number) => void }).LAID?.(i, on, sx / on, sy / on); }\n`);
  return put(text, COMES, `${COMES}      (globalThis as { FELL?: (v: unknown) => void }).FELL?.({ i, u: (f - t) / FALL + 1, there: deep.light, size: size * left, x: own.x + own.hx + dx + mx * left, y: own.y + own.hy + dy + my * left, x0: own.x + own.hx + dx, y0: own.y + own.hy + dy, nearer: deep.nearer, deep: f - t <= FALL * 0.5 });\n      const laidFrom = DOTS.n;\n`);
};
const open = (N, M) => { const p = K.page(true, N, M, hook); p.own.lib('cyclical/one-hole-fast.ts').FAST.on = false; return p; };
/** The hole `nth` by how large it is, in the middle. */
const holeAt = (p, nth, z) => { const { rails } = p.state.cosmos, by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[nth]; return { x: rails.holeX[k], y: rails.holeY[k], z }; };
function film(folder, N, z, M, X, Y) {
  const fs = require('node:fs'), [cols, rows, cw, ch, by] = [8, 4, 150, 100, 2], cut = (v, size, all) => Math.round(Math.min(all - size, Math.max(0, v - size / 2))); fs.mkdirSync(folder, { recursive: true });
  if (M === undefined) { let best = null; const p = open(+N, 29.9), LIFT = p.own.lib('cyclical/lift.ts'), lift = LIFT.liftsOf(p.state.cosmos.cycle).lift; let m = 30; globalThis.FELL = (v) => { if (v.u < 1 && v.there > 0.3 && LIFT.zoomOf(LIFT.heightOf(+z, 0), lift[v.i]) === 0 && v.x > 60 && v.x < w - 60 && v.y > 40 && v.y < h - 40 && (best === null || v.size > best.size)) best = { ...v, m }; };
    for (let k = 0; k < 2400 && (best === null || m < best.m + 0.3); k += 1) { m = 30 + k / 300; p.go(m, holeAt(p, 1, +z)); } globalThis.FELL = undefined; if (best === null) { console.log('FOUND none'); return; } console.log(`FOUND galaxy ${best.i}: ${(best.m - 0.12).toFixed(3)} ${Math.round(best.x)} ${Math.round(best.y)}`); [M, X, Y] = [best.m - 0.12, best.x, best.y]; }
  const p = open(+N, +M - 0.2), [x0, y0, W] = [cut(+X, cw, w), cut(+Y, ch, h), cols * (cw + 2) * by], all = new Uint32Array(W * rows * (ch + 2) * by).fill(0xff707070);
  for (let n = 0; n < cols * rows; n += 1) { let px; for (let s = 2; s >= 0; s -= 1) px = p.go(+M + n / 120 - s / 360, holeAt(p, 1, +z));
    for (let y = 0; y < ch * by; y += 1) for (let x = 0; x < cw * by; x += 1) all[(Math.floor(n / cols) * (ch + 2) * by + y) * W + (n % cols) * (cw + 2) * by + x] = px[(y0 + (y / by | 0)) * w + x0 + (x / by | 0)] || p.ground; }
  const f = path.join(folder, `falls-cycle-${N}-minute-${(+M).toFixed(2)}-zoom-${z}-a-twelfth-of-a-second-each.png`); K.png(f, all, W, rows * (ch + 2) * by, 1, p.ground); console.log(f);
}
if (process.argv.includes('--film')) { film(...process.argv.slice(process.argv.indexOf('--film') + 1)); process.exit(0); }
let red = 0; const claim = (name, run) => { try { console.log(`ok  ${name}: ${run()}`); } catch (e) { red += 1; console.log(`RED ${name}: ${String(e.message).split('\n')[0]}`); } };
const tally = { follows: 0, behind: 0, came: 0, late: 0, over: 0, most: 0, edge: 0 }, first = [], start = [], leaps = [], ends = [];
const [UNI, ZOOM] = (process.argv.includes('--at') ? process.argv[process.argv.indexOf('--at') + 1] : '456:12').split(':').map(Number), gains = [], PICTURES = plant ? 1500 : 3000;
for (const [N, M, z] of [[UNI, 30, ZOOM]]) {
  const p = open(N, M - 0.1), { zoomOf, liftsOf, heightOf, LIFT } = p.own.lib('cyclical/lift.ts'), lift = liftsOf(p.state.cosmos.cycle).lift, height = heightOf(z, 0), low = zoomOf(height, LIFT.floor), was = new Map(); let now = new Map(), dots = new Map(), middle = new Map(); const had = new Map();
  globalThis.LAID = (i, on, x, y) => { dots.set(i, (dots.get(i) ?? 0) + on); if (on > 0) middle.set(i, [x, y]); };
  globalThis.FELL = (v) => { if (!now.has(v.i)) now.set(v.i, v); };
  for (let k = 0; k < PICTURES; k += 1) {
    now = new Map(); dots = new Map(); middle = new Map(); p.go(M + k / 600, holeAt(p, 1, z));
    for (const [i, v] of now) {
      const old = was.get(i), zoom = zoomOf(height, lift[i]), name = `universe ${N}, zoom ${z}, minute ${(M + k / 600).toFixed(3)}, galaxy ${i}`, on = v.there > 0 && v.x > -v.size && v.x < w + v.size && v.y > -v.size && v.y < h + v.size;
      if (old === undefined) { if (v.u > 0.05 || k === 0) { now.delete(i); continue; } tally.follows += 1; if (zoom === 0) { tally.behind += 1; if (v.there !== 0) first.push(`${name}: behind the eye as its fall begins, and ${v.there.toFixed(2)} of it there at once`); } else { const want = zoom / low; if (Math.abs(v.nearer / want - 1) > 0.01 + 3 * v.u) start.push(`${name}: the web has it ${want.toFixed(2)} times as far out, its fall begins at ${v.nearer.toFixed(2)}`); } continue; }
      const many = dots.get(i) ?? 0, last = had.get(i) ?? 0; had.set(i, many); tally.most = Math.max(tally.most, many - last);
      // (One that comes in over the picture's edge is not out of nothing: the middle of what is laid of it stands within its own width and a dozen cells of that.)
      const [mx, my] = middle.get(i) ?? [0, 0], rim = 12 + v.size, edge = mx < rim || my < rim || mx > w - rim || my > h - rim;
      if ((zoom === 0 || v.u > 0.1) && many > 2 * last + 12 && edge) tally.edge += 1;
      if ((zoom === 0 || v.u > 0.1) && many > 2 * last + 12 && !edge) gains.push(`${name}: ${many} dots where it had ${last}, its fall ${v.u.toFixed(3)} done, its dots about ${mx.toFixed(0)}, ${my.toFixed(0)}, it at ${v.x.toFixed(0)}, ${v.y.toFixed(0)} (before: ${old.x?.toFixed(0)}, ${old.y?.toFixed(0)}), ${v.size.toFixed(1)} cells wide, ${v.nearer?.toFixed(2)} times as near, ${v.there.toFixed(2)} of it there (before: ${old.there.toFixed(2)})`);
      if (old.there === 0 && v.there > 0) { tally.came += 1; if (on && v.there > 0.1) first.push(`${name}: ${v.there.toFixed(2)} of it at once, at ${Math.round(v.x)}, ${Math.round(v.y)}`); }
      if (on && old.there > 0.1 && v.there > 0.1 && v.deep && old.deep) { const far = Math.hypot(v.x - old.x, v.y - old.y); if (far > w / 20) leaps.push(`${name}: ${far.toFixed(0)} cells from one picture to the next`); tally.over = Math.max(tally.over, far); }
      if (old.u < 0.9 && v.u >= 0.9) { const off = Math.hypot(v.x - v.x0, v.y - v.y0); tally.late += 1; if (off > 0.1 * w) ends.push(`${name}: still ${off.toFixed(0)} cells off its way`); }
    }
    for (const i of was.keys()) if (!now.has(i)) { was.delete(i); had.delete(i); } for (const [i, v] of now) was.set(i, v);
  }
}
globalThis.FELL = globalThis.LAID = undefined;
if (process.argv.includes('--all')) for (const line of [...first, ...start, ...leaps, ...ends, ...gains].slice(0, 40)) console.log(`   ${line}`);
const none = (list) => assert.equal(list.length, 0, `${list.length} times; ${list[0]}`);
claim('1 none out of nothing', () => { if (ZOOM >= 12) assert.ok(tally.behind >= 3, `only ${tally.behind} began behind the eye: nothing is proved`); none(first); return `${tally.behind} of ${tally.follows} began behind the eye; ${tally.came} came past it, faint or off the picture`; });
claim('2 taken over where the web has it', () => { assert.ok(tally.follows - tally.behind >= 10, 'hardly one began to fall'); none(start); return `${tally.follows - tally.behind} galaxies`; });
claim('3 no leap on the way', () => { assert.ok(tally.late >= 5, `only ${tally.late} seen to the end`); none(leaps); none(ends); return `at most ${tally.over.toFixed(1)} cells from one picture to the next; ${tally.late} followed to the ring`; });
claim('4 none gains more than it had', () => { none(gains); return `at most ${tally.most} dots more from one picture to the next; ${tally.edge} times one came in over the picture's edge`; });
process.exit(red ? 1 : 0);
