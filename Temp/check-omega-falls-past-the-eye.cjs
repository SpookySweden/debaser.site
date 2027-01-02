/*
 * NEAR BY, WHERE THE MAP IS OPEN IN DEPTH, A GALAXY THAT FALLS TAKES ITS DEPTH ALONG (`ringOf`, one-hole-map.ts; `depth`, holesAsk in sim.ts). Every galaxy whose fall begins is followed, sixty pictures a second at CYCLE 10, one large hole in the middle.
 *   1 none appears out of nothing: one that hangs behind the eye as its fall begins is not there at first, and as it comes past the eye there is at most a tenth of it, or it is off the picture
 *   2 one the web has is taken over where it is: as its fall begins it stands as far from the middle and is as large as the web has it, to a hundredth
 *   3 none leaps on its way: from one picture to the next no more than a twentieth of the picture's width, while more than a tenth of it is there; and it ends at its hole's own depth
 * Run: node Temp/check-omega-falls-past-the-eye.cjs [--plants]      (--film <folder> [universe] [minute] [zoom]: what it looks like, no check)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process'), K = require('./black-holes/kit.cjs'), { w, h } = K;
const MAP = 'one-hole-map.ts', SIM = 'sim.ts';
const PLANTS = {
  nothing: [SIM, 'return zoom === 0 ? null : {', 'return zoom === 0 ? { nearer: 4, size: sizeAt(i, low.z * 4), light: 1 } : {'], bright: [SIM, 'light: passing(zoom) }', 'light: 1 }'],
  flat: [SIM, 'nearer: zoom / low.z,', 'nearer: 1,'], capped: [SIM, 'nearer: zoom / low.z,', 'nearer: Math.min(4, zoom / low.z),'], stays: [SIM, 'LIFT.floor + (lifts[i] - LIFT.floor) * left', 'lifts[i]'], once: [MAP, 'const more = (deep.nearer - 1) / left;', 'const more = deep.nearer - 1;'],
};
const at = process.argv.indexOf('--plant'), plant = at < 0 ? null : PLANTS[process.argv[at + 1]];
if (process.argv.includes('--plants')) { let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/m) ?? [r.stderr.slice(0, 200) || '-'])[0].slice(0, 200)}`); } process.exit(missed ? 1 : 0); }
const put = (text, a, b) => { if (text.split(a).length !== 2) throw new Error(`${text.split(a).length - 1} times: ${a}`); return text.replace(a, () => b); };
const GONE = '      if (deep === null) continue;\n', COMES = '      const comes = ask.near === true ? Math.min(cameOver(f - t + FALL, seconds), deep.light) : 1;\n';
const hook = (file, text) => {
  const name = path.basename(file);
  if (plant !== null && name === plant[0]) text = put(text, plant[1], plant[2]);
  if (name !== MAP || !text.includes(GONE)) return text;
  text = put(text, GONE, `      if (deep === null) { (globalThis as { FELL?: (v: unknown) => void }).FELL?.({ i, u: (f - t) / FALL + 1, there: 0 }); continue; }\n`);
  return put(text, COMES, `${COMES}      (globalThis as { FELL?: (v: unknown) => void }).FELL?.({ i, u: (f - t) / FALL + 1, there: deep.light, size: size * left, x: own.x + own.hx + dx + mx * left, y: own.y + own.hy + dy + my * left, x0: own.x + own.hx + dx, y0: own.y + own.hy + dy, nearer: deep.nearer, deep: f - t <= FALL * 0.5 });\n`);
};
const open = (N, M) => K.page(true, N, M, hook);
/** The hole `nth` by how large it is, in the middle. */
const holeAt = (p, nth, z) => { const { rails } = p.state.cosmos, by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[nth]; return { x: rails.holeX[k], y: rails.holeY[k], z }; };
function film(folder, N = 3950, M = 30.82, z = 12) {
  const fs = require('node:fs'); fs.mkdirSync(folder, { recursive: true });
  const p = open(+N, +M - 0.2), LIFT = p.own.lib('cyclical/lift.ts'), lift = LIFT.liftsOf(p.state.cosmos.cycle).lift, cols = 8, rows = 5, all = new Uint32Array(cols * (w / 2 + 2) * rows * (h / 2 | 0)).fill(0xff707070), W = cols * (w / 2 + 2), tall = h / 2 | 0; let said = [];
  globalThis.FELL = (v) => { if (LIFT.zoomOf(1 / +z, lift[v.i]) === 0 && v.u < 1) said.push(`${v.i}: u ${v.u.toFixed(2)} there ${v.there.toFixed(2)}${v.there ? ` at ${Math.round(v.x)}, ${Math.round(v.y)}, ${v.size.toFixed(1)} cells` : ''}`); };
  for (let n = 0; n < cols * rows; n += 1) { let px; for (let s = 5; s >= 0; s -= 1) { said = []; const m = +M - 0.03 + n / 100 - s / 600; px = p.go(m, holeAt(p, 1, +z)); } console.log(`picture ${n}, minute ${(+M - 0.03 + n / 100).toFixed(2)}: ${said.slice(0, 4).join(' | ')}`);
    // (The middle half of the picture, as it is.)
    for (let y = 0; y < tall - 2; y += 1) for (let x = 0; x < w / 2; x += 1) all[(Math.floor(n / cols) * tall + y) * W + (n % cols) * (w / 2 + 2) + x] = px[(y + (h >> 2)) * w + x + w / 4] || p.ground; }
  const f = path.join(folder, `falls-cycle-${N}-minute-${M}-zoom-${z}.png`); K.png(f, all, W, rows * tall, 1, p.ground); console.log(f);
}
if (process.argv.includes('--film')) { film(...process.argv.slice(process.argv.indexOf('--film') + 1)); process.exit(0); }
let red = 0; const claim = (name, run) => { try { console.log(`ok  ${name}: ${run()}`); } catch (e) { red += 1; console.log(`RED ${name}: ${String(e.message).split('\n')[0]}`); } };
const tally = { follows: 0, behind: 0, came: 0, late: 0, over: 0 }, first = [], start = [], leaps = [], ends = [];
for (const [N, M, z] of plant ? [[456, 30, 12]] : [[3950, 30.4, 12], [3950, 30.4, 24], [456, 30, 12], [456, 30, 6]]) {
  const p = open(N, M - 0.1), { zoomOf, liftsOf, heightOf, LIFT } = p.own.lib('cyclical/lift.ts'), lift = liftsOf(p.state.cosmos.cycle).lift, height = heightOf(z, 0), low = zoomOf(height, LIFT.floor), was = new Map(); let now = new Map();
  globalThis.FELL = (v) => { if (!now.has(v.i)) now.set(v.i, v); };
  for (let k = 0; k < (plant ? 420 : 600); k += 1) {
    now = new Map(); p.go(M + k / 600, holeAt(p, 1, z));
    for (const [i, v] of now) {
      const old = was.get(i), zoom = zoomOf(height, lift[i]), name = `universe ${N}, zoom ${z}, minute ${(M + k / 600).toFixed(3)}, galaxy ${i}`, on = v.there > 0 && v.x > -v.size && v.x < w + v.size && v.y > -v.size && v.y < h + v.size;
      if (old === undefined) { if (v.u > 0.05 || k === 0) { now.delete(i); continue; } tally.follows += 1; if (zoom === 0) { tally.behind += 1; if (v.there !== 0) first.push(`${name}: behind the eye as its fall begins, and ${v.there.toFixed(2)} of it there at once`); } else { const want = zoom / low; if (Math.abs(v.nearer / want - 1) > 0.01 + 3 * v.u) start.push(`${name}: the web has it ${want.toFixed(2)} times as far out, its fall begins at ${v.nearer.toFixed(2)}`); } continue; }
      if (old.there === 0 && v.there > 0) { tally.came += 1; if (on && v.there > 0.1) first.push(`${name}: ${v.there.toFixed(2)} of it at once, at ${Math.round(v.x)}, ${Math.round(v.y)}`); }
      if (on && old.there > 0.1 && v.there > 0.1 && v.deep && old.deep) { const far = Math.hypot(v.x - old.x, v.y - old.y); if (far > w / 20) leaps.push(`${name}: ${far.toFixed(0)} cells from one picture to the next`); tally.over = Math.max(tally.over, far); }
      if (old.u < 0.9 && v.u >= 0.9) { const off = Math.hypot(v.x - v.x0, v.y - v.y0); tally.late += 1; if (off > 0.1 * w) ends.push(`${name}: still ${off.toFixed(0)} cells off its way`); }
    }
    for (const i of was.keys()) if (!now.has(i)) was.delete(i); for (const [i, v] of now) was.set(i, v);
  }
}
globalThis.FELL = undefined;
const none = (list) => assert.equal(list.length, 0, `${list.length} times; ${list[0]}`);
claim('1 none out of nothing', () => { assert.ok(tally.behind >= (plant ? 3 : 10), `only ${tally.behind} began behind the eye: nothing is proved`); none(first); return `${tally.behind} of ${tally.follows} began behind the eye; ${tally.came} came past it, faint or off the picture`; });
claim('2 taken over where the web has it', () => { assert.ok(tally.follows - tally.behind >= 10, 'hardly one began to fall'); none(start); return `${tally.follows - tally.behind} galaxies`; });
claim('3 no leap on the way', () => { assert.ok(tally.late >= 5, `only ${tally.late} seen to the end`); none(leaps); none(ends); return `at most ${tally.over.toFixed(1)} cells from one picture to the next; ${tally.late} followed to the ring`; });
process.exit(red ? 1 : 0);
