/**
 * LIVING SKY, three pieces wired into the real sky (`starfieldplus/sim.ts`), pure drawing into a buffer, no browser:
 *
 *  1. The heart draws it in (`heartveil.ts`). At a lit galaxy's heart, streamers are drawn from the first pictures, inside three
 *     gulfs, going round about the hot disc's own normal; off the sky of an unlit galaxy they are not.
 *  2. Round the heart there is no still cloud (`drawWisps`' hush): a wisp within the reach is not drawn, one well outside is whole,
 *     and between them it fades without a jump as it comes in.
 *  3. The shells round dead suns (`deadshells.ts`): an old galaxy's clouds have them, round suns drawn as dwarfs; a galaxy with no
 *     age is as it was (the same list, so the gas drawing keeps its work); the same age gives the same list again.
 *  4. Far stars seen through lit gas twinkle more (`twinkle.ts`, `starsky.ts` `through`): there is gas in front of some stars and
 *     not of others, the sim hands it to the twinkle, and held still or with TWINKLE at 0 it does not.
 *
 * Planted bugs: node Temp/LIVING-SKY/mutate-heartveil.cjs. Run: npm run checks -- --only check-omega-heartveil
 */
'use strict';
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const { ST, E } = kit;

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };

const [W, H] = [640, 360];
const VALUES = kit.VALUES({ twinkle: 100 });
const N = kit.of('starfieldplus', 'nebulae.ts');
const GRAND = kit.of('starfieldplus', 'grand.ts').GRAND_PLANE;
const HG = kit.of('starfieldplus', 'heartgas.ts').HEARTGAS;
const gulfOf = kit.of('starfieldplus', 'unlitgas.ts').gulfOf;
const TW = kit.of('starfieldplus', 'twinkle.ts');
const spent = [];
const real = TW.twinkleOf;
TW.twinkleOf = (gas, n, t) => { spent.push(gas); return real(gas, n, t); };

const world = () => kit.galaxy('spiral', 4711, { tilt: 0.6 }).world;
/** A state gone to the galaxy's heart and arrived, with `n` pictures drawn. */
function atHeart(w, values = VALUES, more = {}, n = 30) {
  const e = kit.env(W, H, more);
  const state = ST.newStars(W, H, w);
  ST.goToHeart(state, 40, values);
  state.visit.arrive = 1;
  const frame = () => { ST.starfieldplusEngine.step(state, values, e); kit.picture(state, values, W, H, e); };
  for (let k = 0; k < n; k += 1) frame();
  return { state, e, frame };
}

/* ---- 1. the streamers. */
{
  const { state, frame } = atHeart(world());
  const veils = ST.heartVeils;
  const heart = state.holes.find((h) => h.giant === true);
  must(veils.seen.streams >= 6 && veils.seen.cells > veils.seen.streams, `streamers at the heart (${veils.seen.streams}, ${veils.seen.cells} cells)`);
  const reach = HG.reach * gulfOf(heart.r);
  const g = veils.gas;
  const held = [];
  for (let k = 0; k < HG.most; k += 1) if (g.id[k] >= 0 && g.light[k] > 0) held.push({ k, cycle: g.cycle[k], at: [g.x[k] - heart.x, g.y[k] - heart.y, g.z[k] - heart.z] });
  must(held.every((p) => Math.hypot(...p.at) <= reach * 1.05), 'every streamer within three gulfs');
  for (let k = 0; k < 6; k += 1) frame();
  const n = [GRAND.NX, GRAND.NY, GRAND.NZ];
  let [round, against] = [0, 0];
  for (const p of held) {
    if (g.id[p.k] < 0 || g.cycle[p.k] !== p.cycle) continue;
    const q = [g.x[p.k] - heart.x, g.y[p.k] - heart.y, g.z[p.k] - heart.z];
    const turn = (p.at[1] * q[2] - p.at[2] * q[1]) * n[0] + (p.at[2] * q[0] - p.at[0] * q[2]) * n[1] + (p.at[0] * q[1] - p.at[1] * q[0]) * n[2];
    if (turn > 0) round += 1; else against += 1;
  }
  must(round >= 5 && against === 0, `they go round the disc's own way (${round} with, ${against} against)`);
  must(veils.hush.to === reach && veils.hush.from > reach, 'the still wisps go quiet at the reach');
  let put = 0;
  kit.of('starfieldplus', 'heartveil.ts').drawVeils(veils, { ground: kit.ground, white: E.pixelFromHex('#ffffff'), see: (x, y, z, out) => { out.sx = 10; out.sy = 10; return true; }, put: () => { put += 1; } });
  must(put >= 6 && put === veils.seen.cells, `each cell counted is put down (${put} of ${veils.seen.cells})`);
}
/* ---- 1b. none in an unlit galaxy (its own streamers are unlit-gas's). */
{
  const before = JSON.stringify(ST.heartVeils.seen);
  ST.heartVeils.seen.streams = -1;
  atHeart(world(), { ...VALUES, starless: true, heart: 100 }, {}, 3);
  must(ST.heartVeils.seen.streams === -1, `no veils in an unlit galaxy (was ${before}, now ${ST.heartVeils.seen.streams})`);
}

/* ---- 2. the hush. */
{
  const ground = kit.ground;
  const ink = E.pixelFromHex('#88aaff');
  const camera = { x: 0, y: 0, z: -900, yaw: 0, pitch: 0, focal: 415, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  const hush = { x: 0, y: 0, z: 0, to: 300, from: 345 };
  const pixels = new Uint32Array(W * H);
  const sum = (x, over) => {
    pixels.fill(0);
    const wisps = kit.of('starfieldplus', 'wisps.ts').makeWisps(5, 1);
    wisps.count = 1;
    Object.assign(wisps.list[0], { x, y: 0, z: 0, size: 120, light: 0.3, ink });
    N.drawWisps(pixels, W, H, camera, wisps, { ground, clock: 0, ...over });
    let s = 0;
    for (const p of pixels) if (p !== 0) s += (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255) - (ground & 255) - ((ground >>> 8) & 255) - ((ground >>> 16) & 255);
    return s;
  };
  const whole = sum(320);
  must(whole > 0, 'a wisp with no hush is drawn');
  must(sum(280, { hush }) === 0, 'within the reach it is not drawn');
  must(sum(360, { hush }) === sum(360), 'well outside it is whole');
  let last = 0;
  let jump = 0;
  for (let x = 296; x <= 349; x += 1) {
    const s = sum(x, { hush });
    jump = Math.max(jump, Math.abs(s - last));
    last = s;
  }
  must(jump < whole * 0.2, `it fades as it goes, no jump (worst ${(jump / Math.max(1, whole)).toFixed(2)} of its light in 1 unit)`);
}

/* ---- 3. the shells. */
{
  const D = ST.deadSuns;
  const w = world();
  const young = atHeart(w, VALUES, {}, 2);
  must(D.out.length === 0, 'no age, no shells');
  const { state, frame } = young;
  ST.ageStars(state, 0.6);
  frame();
  const shells = D.out.filter((c) => c.extra === true && c.stars.length === 0);
  must(shells.length >= 2, `an old galaxy has shells (${shells.length})`);
  const dwarfs = new Set();
  for (let k = 0; k < state.systems.length; k += 1) if (state.agedDwarf[k] === 1) dwarfs.add(`${state.systems[k].x},${state.systems[k].y},${state.systems[k].z}`);
  must(shells.every((c) => dwarfs.has(`${c.x},${c.y},${c.z}`)), 'each round a sun drawn as a dwarf of its age');
  must(N.cloudsShown().some((p) => p.cloud.extra === true && p.cloud.stars.length === 0), 'and the gas drawing is given them');
  const first = D.out;
  frame();
  must(D.out === first, 'the same age: the same list (the gas keeps its work)');
}

/* ---- 4. the twinkle. */
{
  spent.length = 0;
  const { state } = atHeart(world(), VALUES, {}, 3);
  const through = state.sky.through;
  let [veiled, clear] = [0, 0];
  for (const g of through) { if (g > 0.3) veiled += 1; if (g < 0.02) clear += 1; }
  must(veiled > 50 && clear > 50, `gas in front of some stars and not others (${veiled} veiled, ${clear} clear)`);
  must(spent.some((g) => g > 0.1), `the sim hands the gas to the twinkle (${spent.length} calls)`);
  spent.length = 0;
  atHeart(world(), VALUES, { still: true }, 3);
  must(spent.length === 0, `held still: none (${spent.length})`);
  atHeart(world(), { ...VALUES, twinkle: 0 }, {}, 3);
  must(spent.length === 0, `TWINKLE 0: none (${spent.length})`);
}

if (fail > 0) { console.error(`check-omega-heartveil: ${fail} failed`); process.exit(1); }
console.log('check-omega-heartveil: held (streamers, hush, shells, gas twinkle)');
