/**
 * LIVING SKY part 8's check (`LIVING-SKY.md`, PART 8, "Proof"): the heart draws the gas in (`starfieldplus/heartgas.ts`). Pure
 * arithmetic, no browser. `HEARTGAS_SRC` points it at a planted copy (`Temp/LIVING-SKY/mutate-heartgas.cjs`: every plant must go red).
 *  0. The disc's numbers are `grand.ts`'s own (read from that file: 2.7, 13, the dark disc, 1.1 x (2.7 / r) ^ 1.5), so a drift there fails here.
 *  1. 20 s near a heart: every streamer turns the heart's own way (both ways round), none outward (its distance never grows
 *     until it is dealt again), faster the nearer (the disc's law), always out of the disc (never drawn at or inside its edge),
 *     in its plane (up to the height share, settling as it falls), its run 2 to 6 whole cells (longer the nearer, 2 at the
 *     reach, 6 at the edge), hotter the nearer (0 at 2 edges out, 1 at the edge), its way a unit vector round and a little in.
 *  2. Those that go down into the disc are dealt again at the reach (within a tenth of it), and over a long film they keep
 *     doing so, at least one a second (the design's proof (2); its Numbers' 0.05 inward gives one a 14 s, so the inward share is 0.8,
 *     the coordinator's word 2026-12-12).
 *  3. Takes and cap: at most 24 drawn however many wisps; the nearest lit ones within three gulfs first; `stillOff` is exactly the
 *     lit wisps within the reach (not the unlit, not the farther); `share` sheds them together (half the share, half the streamers;
 *     none at 0); with no wisp lit, none drawn and nothing breaks.
 *  4. No pop: a streamer's light changes by under a tenth of full a frame, comes in from nothing and leaves to nothing.
 *  5. `ready`: the heart waits when its stop is over 25 ms at the 95th, or not yet known.
 *  6. The same inputs give the same streamers (no Math.random); the cost of a frame (24 streamers, 96 wisps) is a small fraction of a ms.
 */
const fs = require('node:fs');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const { HEARTGAS: H, ROOT, BD } = require('./LIVING-SKY/wisps-load.cjs');
let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

/* ---- 0. the disc's own numbers. */
{
  const grand = fs.readFileSync(path.join(BD, 'starfieldplus', 'grand.ts'), 'utf8');
  must(grand.includes('const DISC_IN = 2.7;') && grand.includes('const DISC_OUT = 13;'), 'grand.ts: the disc lies between 2.7 and 13 radii');
  must(grand.includes('const DARK = Math.sqrt(27) / 2;') && grand.includes('5.6 * r'), 'grand.ts: the dark disc is sqrt(27)/2 radii and 5.6 x the heart');
  must(grand.includes('look.clock * 1.1 * (DISC_IN / r) ** 1.5'), "grand.ts: the grains' turn is 1.1 x (2.7 / r) ^ 1.5");
  must(H.HEARTGAS.discIn === 2.7 && H.HEARTGAS.discOut === 13 && H.HEARTGAS.spin === 1.1 && H.HEARTGAS.darkOf === 5.6 && near(H.HEARTGAS.dark, Math.sqrt(27) / 2), 'heartgas.ts holds the same numbers');
  must(H.HEARTGAS.most === 24 && H.HEARTGAS.reach === 3 && H.HEARTGAS.inward === 0.8 && H.HEARTGAS.runLeast === 2 && H.HEARTGAS.runMost === 6 && H.HEARTGAS.waitOver === 25, 'the design numbers: 24, 3 gulfs, 0.05, 2 to 6 cells, 25 ms');
}

const heart = { x: 1000, y: 0, z: -500, r: 10 };
const gulf = 240;
const reach = 3 * gulf;
const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const normal = nrm([0.3, 0.9, 0.1]);
const unit = H.unitOf(heart.r);
const edge = H.edgeOf(heart.r, gulf);
must(near(unit, (5.6 * 10) / (Math.sqrt(27) / 2)) && near(edge, 13 * unit), 'the hole radius and the disc edge (heart r 10: edge 13 radii = ' + edge.toFixed(1) + ')');
must(near(H.edgeOf(1000, 240), 0.8 * reach) && near(H.edgeOf(0.001, 240), 13 * H.unitOf(0.001)), 'a huge heart keeps its edge inside the reach');

const wisps = (nLit = 60, nFar = 36, light = 0.3) => {
  const list = [];
  for (let i = 0; i < nLit + nFar; i += 1) {
    const d = i < nLit ? 300 + H.hash01(i, 1) * 400 : 750 + H.hash01(i, 2) * 600;
    const a = H.hash01(i, 3) * 6.283, b = (H.hash01(i, 4) - 0.5) * 200;
    list.push({ x: heart.x + d * Math.cos(a), y: heart.y + b, z: heart.z + d * Math.sin(a), size: 100, light: i % 10 === 9 && i < nLit ? 0 : light, ink: i });
  }
  return list;
};
const input = (list, over = {}) => ({ heart, gulf, normal, way: 1, dt: 1 / 60, share: 1, list, ...over });
const rel = (g, k) => [g.x[k] - heart.x, g.y[k] - heart.y, g.z[k] - heart.z];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---- 1. twenty seconds, both ways round. */
for (const way of [1, -1]) {
  const list = wisps();
  const g = H.newHeartGas(list.length);
  for (let s = 0; s < 120; s += 1) H.stepHeartGas(g, input(list, { way })); // two seconds to take and fade in
  let turned = 0, outward = 0, wrongWay = 0, inDisc = 0, off = 0, seen = 0;
  const before = { rho: Float32Array.from(g.rho), cycle: Uint32Array.from(g.cycle), pos: [], light: Float32Array.from(g.light) };
  for (let k = 0; k < 24; k += 1) before.pos.push(rel(g, k));
  let maxStepLight = 0;
  for (let s = 0; s < 60 * 20; s += 1) {
    const lightBefore = Float32Array.from(g.light);
    H.stepHeartGas(g, input(list, { way }));
    for (let k = 0; k < 24; k += 1) {
      maxStepLight = Math.max(maxStepLight, Math.abs(g.light[k] - lightBefore[k]));
      if (g.light[k] <= 0) continue;
      seen += 1;
      const p = rel(g, k), q = before.pos[k];
      if (g.cycle[k] === before.cycle[k]) {
        if (g.rho[k] > before.rho[k] + 1e-4) outward += 1;
        const L = dot(cross(q, p), normal) * way; // angular momentum round the normal, the heart's own way
        const m = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
        if (dot([g.tx[k], g.ty[k], g.tz[k]], m) <= 0) wrongWay += 1; // and the run lies along the way it goes
        if (L > 0) turned += 1; else if (L < 0) wrongWay += 1;
      }
      if (g.rho[k] <= edge) inDisc += 1;
      const rise = Math.abs(dot(p, normal)) / Math.max(1, g.rho[k]);
      if (rise > 0.2 + 1e-3) off += 1;
      before.pos[k] = p; before.rho[k] = g.rho[k]; before.cycle[k] = g.cycle[k];
      const t = [g.tx[k], g.ty[k], g.tz[k]];
      must(near(Math.hypot(...t), 1, 1e-4), 'its way is a unit vector');
      must(Math.abs(dot(t, normal)) < 1e-4, 'its way lies in the disc plane');
      must(Number.isInteger(g.run[k]) && g.run[k] >= 2 && g.run[k] <= 6, 'its run is 2 to 6 whole cells');
      must(g.heat[k] >= 0 && g.heat[k] <= 1, 'its heat is 0 to 1');
    }
  }
  must(seen > 24 * 60 * 18, `way ${way}: the streamers are there all the film (${seen})`);
  must(turned > 0 && wrongWay === 0, `way ${way}: every streamer turns the heart's own way (${turned} steps, ${wrongWay} the wrong way)`);
  must(outward === 0, `way ${way}: none outward (${outward})`);
  must(inDisc === 0, `way ${way}: none drawn in the disc (${inDisc})`);
  must(off === 0, `way ${way}: all in the plane, to the height share (${off} off)`);
  must(maxStepLight < 0.03, `way ${way}: no pop: the most light changes in a frame is ${maxStepLight.toFixed(4)}`);
}
{
  // faster the nearer, the disc's law; run longer, heat hotter the nearer.
  let prev = Infinity, ok = true;
  for (let rho = edge; rho <= reach; rho += 20) { const w = H.spinAt(rho, unit); if (!(w < prev)) ok = false; prev = w; }
  must(ok, 'turns slower the farther out');
  must(near(H.spinAt(2.7 * unit, unit), 1.1) && near(H.spinAt(10.8 * unit, unit), 1.1 / 8, 1e-9), "the disc's own law: 1.1 at 2.7 radii, an eighth at 10.8");
}
{
  // a streamer set down at known distances: run 2 at the reach, 6 at the edge, in between longer nearer; heat 0 at two edges out, 1 at the edge.
  const runs = [], heats = [];
  for (const f of [0.999, 0.85, 0.7, 0.55, 0.4, 0.2, 0.001]) {
    const list = [{ x: heart.x + (edge + f * (reach - edge)) * Math.cos(0.3) * 0.999, y: heart.y, z: heart.z, size: 100, light: 0.3, ink: 1 }];
    const e1 = (() => { const a = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; return nrm(cross(a, normal)); })();
    const along = { x: heart.x + e1[0] * (edge + f * (reach - edge)), y: heart.y + e1[1] * (edge + f * (reach - edge)), z: heart.z + e1[2] * (edge + f * (reach - edge)), size: 100, light: 0.3, ink: 1 };
    const g = H.newHeartGas(1);
    H.stepHeartGas(g, input([along], { dt: 0 }));
    runs.push(g.run[0]); heats.push(g.heat[0]);
    void list;
  }
  must(runs.every((v, i) => i === 0 || v >= runs[i - 1]) && runs[0] === 2 && runs[runs.length - 1] === 6, 'the run is 2 cells at the reach and longer the nearer: ' + runs.join(','));
  must(heats.every((v, i) => i === 0 || v >= heats[i - 1]) && heats[0] === 0 && heats[heats.length - 1] > 0, 'hotter the nearer: ' + heats.map((v) => v.toFixed(2)).join(','));
}

/* ---- 1b. one at the disc's edge goes down into it: never drawn inside, dealt again at the reach. */
{
  const e1 = (() => { const a = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; return nrm(cross(a, normal)); })();
  const w = { x: heart.x + e1[0] * (edge + 1), y: heart.y + e1[1] * (edge + 1), z: heart.z + e1[2] * (edge + 1), size: 100, light: 0.3, ink: 1 };
  const g = H.newHeartGas(1);
  let inside = 0, dealtAt = -1;
  for (let s = 0; s < 600; s += 1) {
    H.stepHeartGas(g, input([w]));
    if (g.id[0] >= 0 && g.light[0] > 0 && g.rho[0] <= edge) inside += 1;
    if (g.fallen === 1 && dealtAt < 0) dealtAt = g.rho[0]; // where it was dealt again, the frame it went down (it falls on from there)
  }
  must(inside === 0 && g.fallen >= 1 && dealtAt > 0.85 * reach, `one at the edge goes down into the disc (${g.fallen}), is never drawn inside it (${inside}) and is dealt again at the reach (${dealtAt.toFixed(0)})`);
}

/* ---- 2. into the disc and dealt again at the reach. */
{
  const list = wisps();
  const g = H.newHeartGas(list.length);
  let dealt = 0, farthest = 0, nearest = Infinity;
  const was = new Uint32Array(24);
  const T = 1200, hz = 20;
  for (let s = 0; s < T * hz; s += 1) {
    H.stepHeartGas(g, input(list, { dt: 1 / hz }));
    for (let k = 0; k < 24; k += 1) {
      if (g.id[k] >= 0 && g.cycle[k] !== was[k] && was[k] > 1) { dealt += 1; farthest = Math.max(farthest, g.rho[k]); nearest = Math.min(nearest, g.rho[k]); }
      was[k] = g.cycle[k];
    }
  }
  must(g.fallen === g.fallen && g.fallen > 40, `over ${T} s some go down into the disc and are dealt again (${g.fallen})`);
  must(dealt > 0 && farthest <= reach + 1e-3 && nearest >= 0.9 * reach - 1e-3, `a place dealt again is at the reach, in at most a tenth: ${nearest.toFixed(0)} to ${farthest.toFixed(0)} of ${reach}`);
  const rate = g.fallen / T;
  must(rate >= 1, `at least one a second goes down into the disc's edge (the design's proof (2): ${rate.toFixed(2)} a second at 0.8 inward)`);
  console.log(`  disc crossings: ${g.fallen} in ${T} s (${rate.toFixed(2)} a second)`);
}

/* ---- 3. takes, cap, still, share. */
{
  const list = wisps(60, 36);
  const g = H.newHeartGas(list.length);
  for (let s = 0; s < 120; s += 1) H.stepHeartGas(g, input(list));
  must(g.drawn === 24, `at most 24 of 54 lit within reach are drawn: ${g.drawn}`);
  let litWithin = 0, exact = true;
  for (let i = 0; i < list.length; i += 1) {
    const d = Math.hypot(list[i].x - heart.x, list[i].y - heart.y, list[i].z - heart.z);
    const want = list[i].light > 0 && d < reach ? 1 : 0;
    litWithin += want;
    if (g.stillOff[i] !== want) exact = false;
  }
  must(exact && litWithin > 24, `no still cloud for exactly the lit wisps within three gulfs (${litWithin} of them)`);
  // the nearest first: every taken wisp is no farther than every lit, untaken one within the reach.
  const taken = new Set(Array.from(g.id).filter((v) => v >= 0));
  const dist = (i) => Math.hypot(list[i].x - heart.x, list[i].y - heart.y, list[i].z - heart.z);
  let farTaken = 0, nearLeft = Infinity;
  for (let i = 0; i < list.length; i += 1) {
    if (!g.stillOff[i]) continue;
    if (taken.has(i)) farTaken = Math.max(farTaken, dist(i)); else nearLeft = Math.min(nearLeft, dist(i));
  }
  must(taken.size === 24 && farTaken <= nearLeft + 1e-6, `the nearest are taken first (the farthest taken ${farTaken.toFixed(0)}, the nearest left ${nearLeft.toFixed(0)})`);
  // share: half the streamers at half, none at 0, all back at 1.
  H.stepHeartGas(g, input(list, { share: 0.5, dt: 1 / 60 }));
  for (let s = 0; s < 300; s += 1) H.stepHeartGas(g, input(list, { share: 0.5 }));
  must(g.drawn === 12, `share 0.5 sheds half together: ${g.drawn}`);
  for (let s = 0; s < 300; s += 1) H.stepHeartGas(g, input(list, { share: 0 }));
  must(g.drawn === 0 && g.stillOff.some((v) => v === 1), 'share 0: none drawn, the still cloud still off');
  for (let s = 0; s < 300; s += 1) H.stepHeartGas(g, input(list, { share: 1 }));
  must(g.drawn === 24, 'share 1 again: all 24');
  // nothing lit; nothing in reach.
  const dark = H.newHeartGas(96);
  H.stepHeartGas(dark, input(wisps(60, 36, 0)));
  must(dark.drawn === 0 && dark.stillOff.every((v) => v === 0), 'with no wisp lit: none drawn, nothing off');
  const far = H.newHeartGas(96);
  H.stepHeartGas(far, input(wisps(0, 96, 0.3)));
  must(far.drawn === 0 && far.stillOff.every((v) => v === 0), 'with every wisp beyond three gulfs: none drawn, nothing off');
  must((() => { const e = H.newHeartGas(0); H.stepHeartGas(e, input([])); return e.drawn === 0; })(), 'an empty list breaks nothing');
}

/* ---- 4. a wisp that thins leaves gently; one that comes in comes in gently. */
{
  const list = wisps(30, 0);
  const g = H.newHeartGas(list.length);
  for (let s = 0; s < 120; s += 1) H.stepHeartGas(g, input(list));
  const full = g.light[0];
  must(full > 0.25, 'in, at the wisp\'s own light: ' + full.toFixed(2));
  for (const w of list) w.light = 0;
  let steps = 0;
  while (g.drawn > 0 && steps < 6000) { H.stepHeartGas(g, input(list)); steps += 1; }
  must(steps > 30 && steps < 600, `leaves over some frames, not one and not forever: ${steps}`);
  must(g.stillOff.every((v) => v === 0), 'its still cloud is not off once the wisps are gone');
}

/* ---- 5. ready. */
must(H.ready(25) === true && H.ready(0) === true && H.ready(25.01) === false && H.ready(60) === false && H.ready(null) === false && H.ready(undefined) === false && H.ready(NaN) === false, 'the heart waits when its stop is over 25 ms at the 95th, or not yet known');

/* ---- 6. the same again, and cheap. */
{
  const run = () => {
    const list = wisps();
    const g = H.newHeartGas(list.length);
    for (let s = 0; s < 600; s += 1) H.stepHeartGas(g, input(list));
    return Array.from(g.x).concat(Array.from(g.rho), Array.from(g.run));
  };
  const a = run(), b = run();
  must(a.length === b.length && a.every((v, i) => v === b[i]), 'the same inputs give the same streamers');
  const list = wisps(60, 36);
  const g = H.newHeartGas(list.length);
  for (let s = 0; s < 120; s += 1) H.stepHeartGas(g, input(list));
  const from = process.hrtime.bigint();
  for (let s = 0; s < 6000; s += 1) H.stepHeartGas(g, input(list));
  const ms = Number(process.hrtime.bigint() - from) / 1e6 / 6000;
  must(inTime(ms < 0.2), `a frame costs ${ms.toFixed(4)} ms (under 0.2)`);
  console.log(`  a frame: ${ms.toFixed(4)} ms for 24 streamers and 96 wisps`);
}

if (fail > 0) { console.error(fail + ' FAILED'); process.exit(1); }
console.log('check-omega-heartgas: ok');
void ROOT;
