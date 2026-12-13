/**
 * LIVING SKY: NOTHING IN THE GAS POPS (`starfieldplus/nebulae.ts`). Pure drawing into a buffer, no browser. `NEBULAE_SRC` points it
 * at a planted copy (`Temp/LIVING-SKY/plant-nopop.cjs`, which must see this go red on every plant).
 *
 *  1. A cloud the samples have no room for goes out over 1.5 s (never in one picture), is gone after, and comes back the same way.
 *  2. Nothing to fade from (a still picture, a gap in the clock, a jump of the camera): it is as the room says at once. With no
 *     `fade` asked for (STARFIELDPLUS), as ever: at once.
 *  3. A cloud that had room keeps it till another is well bigger (two of a size do not take it from each other).
 *  4. A wisp's light on the screen comes up with its own: as its light goes 0 to its most in small steps, what it adds never jumps.
 *  5. More wisps than the samples have room for: every one is still drawn (coarser), none left out for a picture.
 *  6. The fade as the site draws it (the gas kept a few pictures): no step on the screen over an eighth of the cloud's light.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const REPO = path.join(__dirname, '..');
const BD = path.join(REPO, 'app', 'lib', 'backdrops');
const ts = require(require.resolve('typescript', { paths: [REPO] }));
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const swapped = file.endsWith(`starfieldplus${path.sep}nebulae.ts`) && process.env.NEBULAE_SRC ? process.env.NEBULAE_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(swapped, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const at = path.resolve(path.dirname(file), spec);
    return load(fs.existsSync(at + '.ts') ? at + '.ts' : path.join(at, 'index.ts'));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const N = load(path.join(BD, 'starfieldplus', 'nebulae.ts'));
const W = load(path.join(BD, 'starfieldplus', 'wisps.ts'));
const U = load(path.join(BD, 'starfieldplus', 'universe.ts'));
const G = load(path.join(BD, 'cyclical', 'galaxies.ts'));
const E = load(path.join(BD, 'engine.ts'));

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };

const [w, h] = [480, 270];
const themes = fs.readFileSync(path.join(REPO, 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const camel = name.replace(/-(.)/g, (_, c) => c.toUpperCase());
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (found) palette[name] = E.pixelFromHex(found[1]);
}
let galaxy = null;
for (let seed = 1; seed < 400 && galaxy === null; seed += 1) {
  const g = G.enterGalaxy(seed);
  if (g.structure.kind === 'spiral' && g.portrait.clouds.length > 4) galaxy = g;
}
const R = galaxy.portrait.radius;
const all = galaxy.portrait.clouds.filter((c) => c.kind !== 'dark');
const pixels = new Uint32Array(w * h);
const black = E.pixelFromHex('#000000');

/** A camera that looks straight at a point from `away` off it along z. */
function at(target, away, aside = 0) {
  const camera = { x: target.x + aside, y: target.y, z: target.z - away, yaw: 0, pitch: 0, focal: 415, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  U.aimCamera(camera);
  return camera;
}
const draw = (camera, clouds, samples, clock, fade) => {
  pixels.fill(0);
  N.drawClouds(pixels, w, h, camera, clouds, { thick: 1, palette, colours: 'rainbow', ground: black, clock, radius: R, endCells: 100, samples, fade });
  return N.cloudsShown().map((p) => ({ key: p.cloud.lobes, show: p.show }));
};
const lit = () => pixels.reduce((n, p) => n + (p !== 0 && p !== black ? 1 : 0), 0);

/* ---- 1 and 2: one cloud, its room taken away and given back. */
{
  const cloud = all[0];
  const one = [cloud];
  const camera = at(cloud, cloud.reach * 3);
  let clock = 10;
  const step = (samples, fade = true) => draw(camera, one, samples, (clock += 1 / 30), fade);
  const first = step(1);
  must(first.length === 1 && first[0].show === 1, `a cloud with room is shown whole (${first.map((c) => c.show)})`);
  const whole = lit();
  must(whole > 500, `the cloud is on the screen (${whole} cells)`);
  const shows = [];
  let most = 0;
  let last = 1;
  let half = 0;
  for (let k = 0; k < 60; k += 1) {
    const now = step(0.001);
    const show = now.length === 0 ? 0 : now[0].show;
    most = Math.max(most, Math.abs(last - show));
    shows.push(show);
    last = show;
    if (k === 30) half = lit();
  }
  must(most < 0.05, `with no room it goes out a little each picture (most ${most.toFixed(3)} of it in one)`);
  must(half < whole * 0.9 && half > 0, `half way out it is fainter on the screen (${half} cells of ${whole})`);
  must(shows[20] > 0.3 && shows[20] < 0.7, `about half of it is left 0.7 s on (${shows[20].toFixed(2)})`);
  must(shows[50] === 0 && lit() === 0, `after 1.5 s it is gone (${shows[50]}, ${lit()} cells)`);
  most = 0;
  for (let k = 0; k < 60; k += 1) {
    const now = step(1);
    const show = now.length === 0 ? 0 : now[0].show;
    most = Math.max(most, Math.abs(last - show));
    last = show;
  }
  must(most < 0.05 && last === 1, `with room again it comes back the same way (most ${most.toFixed(3)} in one, ${last} at the end)`);
  // Nothing to fade from.
  must(draw(camera, one, 0.001, 0, true).length === 0, 'a still picture (clock 0) is as the room says at once');
  step(1);
  step(1);
  clock += 5;
  must(step(0.001).length === 0, 'after a gap in the clock it is as the room says at once');
  clock += 5;
  step(1);
  camera.x += R * 0.2;
  U.aimCamera(camera);
  must(step(0.001).length === 0, 'after a jump of the camera it is as the room says at once');
  camera.x -= R * 0.2;
  U.aimCamera(camera);
  clock += 5;
  step(1, false);
  must(step(0.001, false).length === 0, 'with no fade asked for (STARFIELDPLUS) it goes at once, as ever');
}

/* ---- 3: two of a size, room for one. */
{
  const base = all[0];
  const twin = (dx, grow) => ({ ...base, x: base.x + dx, lobes: Float32Array.from(base.lobes), r: base.r, reach: base.reach * grow });
  const a = twin(-base.reach, 1);
  const b = twin(base.reach, 0.95);
  const camera = at(base, base.reach * 5);
  // Samples for one of them and no more: found, not assumed.
  let samples = 0.02;
  while (samples < 1 && draw(camera, [a, b], samples, 0, true).length < 1) samples += 0.02;
  must(draw(camera, [a, b], samples, 0, true).length === 1, 'there is a room for just one of the two');
  // (A little over, so a grown one still fits it: not enough for two.)
  samples *= 1.3;
  must(draw(camera, [a, b], samples, 0, true).length === 1, 'and still just one with a little over');
  let clock = 100;
  const first = draw(camera, [a, b], samples, (clock += 1 / 30), true);
  b.reach = base.reach * 1.08;
  const after = draw(camera, [a, b], samples, (clock += 1 / 30), true);
  must(first[0].key === a.lobes && after.length === 1 && after[0].key === a.lobes, `the one that had room keeps it when the other grows a little bigger (${after.length} shown)`);
  b.reach = base.reach * 1.6;
  // (Room for the bigger one alone, and no more.)
  let more = samples;
  while (more < 3 && draw(camera, [b], more, 0, false).length < 1) more += 0.02;
  let taken = [];
  for (let k = 0; k < 90; k += 1) taken = draw(camera, [a, b], more, (clock += 1 / 30), true);
  must(taken.length === 1 && taken[0].key === b.lobes && taken[0].show === 1, `one well bigger does get the room, and the other has gone out (${taken.map((c) => `${c.key === a.lobes ? 'a' : 'b'} ${c.show.toFixed(2)}`).join(', ')})`);
}

/* ---- 4: a wisp's light comes up with its own. */
{
  const camera = at({ x: 0, y: 0, z: 0 }, 600);
  let most = 0;
  let top = 0;
  let first = 0;
  for (const seed of [3, 11, 29]) {
    const wisps = W.makeWisps(seed);
    wisps.list.forEach((s) => { s.light = 0; });
    const wisp = wisps.list[0];
    Object.assign(wisp, { x: 0, y: 0, z: -200, ink: palette.orchid });
    let last = 0;
    for (let n = 1; n <= 300; n += 1) {
      wisp.light = (W.WISPS.light * n) / 300;
      pixels.fill(0);
      N.drawWisps(pixels, w, h, camera, wisps, { ground: black, clock: 0 });
      const added = N.WISP_EACH.light[0];
      if (last === 0 && added > 0) first = Math.max(first, added);
      most = Math.max(most, Math.abs(added - last));
      top = Math.max(top, added);
      last = added;
    }
  }
  must(top > 100, `a wisp at its most light adds plenty (${top.toFixed(0)} dots of white)`);
  must(most < top * 0.06 && most < 25, `as its light comes up in small steps what it adds never jumps (most ${most.toFixed(1)} of ${top.toFixed(0)} in one step)`);
  must(first < top * 0.004, `its first dots come unseen (${first.toFixed(2)} of ${top.toFixed(0)} added)`);
  console.log(`wisps: most step ${most.toFixed(1)} of ${top.toFixed(0)}`);
}

/* ---- 5: more than the samples hold, and none left out. */
{
  const camera = at({ x: 0, y: 0, z: 0 }, 600);
  const wisps = W.makeWisps(3);
  wisps.list.forEach((s) => { s.light = 0; });
  const many = 40;
  for (let i = 0; i < many; i += 1) Object.assign(wisps.list[i], { x: ((i % 8) - 3.5) * 22, y: (Math.floor(i / 8) - 2) * 18, z: -330, size: 170, light: W.WISPS.light, ink: palette.orchid });
  pixels.fill(0);
  N.drawWisps(pixels, w, h, camera, wisps, { ground: black, clock: 0 });
  // (The first is drawn over nothing; the rest may lie under it, so it is how many were worked that says.)
  must(N.WISPS_DREW.samples >= W.WISPS.mostSamples * 0.9, `the wisps fill the samples (${N.WISPS_DREW.samples})`);
  must(N.WISPS_DREW.wisps === many, `every one of ${many} is drawn (${N.WISPS_DREW.wisps})`);
  must(N.WISPS_DREW.samples < W.WISPS.mostSamples * 2, `and the samples stay near the cap (${N.WISPS_DREW.samples})`);
  console.log(`full: ${N.WISPS_DREW.wisps} drawn, ${N.WISPS_DREW.samples} samples`);
}

/* ---- 6: the same fade as the site draws it (`keep`: the gas is kept a few pictures and shared over several), on the screen. */
{
  const cloud = all[0];
  const camera = at(cloud, cloud.reach * 3);
  const light = () => pixels.reduce((n, p) => n + (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255), 0);
  let clock = 500;
  const same = [cloud]; // the same list every picture, as the site hands it: a new one is worked out afresh
  const step = (samples) => {
    pixels.fill(black);
    N.drawClouds(pixels, w, h, camera, same, { thick: 1, palette, colours: 'rainbow', ground: black, clock: (clock += 1 / 30), radius: R, endCells: 100, samples, fade: true, keep: true });
    return light();
  };
  let whole = 0;
  let kept = 0;
  for (let k = 0; k < 10; k += 1) {
    whole = step(1);
    if (N.CLOUDS_DREW.kept) kept += 1;
  }
  must(kept > 0, `the gas is reused between pictures here, as on the site (${kept} of 10)`);
  const empty = black === 0 ? 0 : (black & 255) * pixels.length;
  for (const [what, samples, end] of [['goes out', 0.001, empty], ['comes back', 1, whole]]) {
    let last = what === 'goes out' ? whole : empty;
    let most = 0;
    let got = last;
    for (let k = 0; k < 70; k += 1) {
      got = step(samples);
      most = Math.max(most, Math.abs(got - last) / (whole - empty));
      last = got;
    }
    must(most < 0.12, `as the site draws it, it ${what} without a step (most ${(most * 100).toFixed(0)}% of its light in one picture)`);
    must(Math.abs(got - end) <= (whole - empty) * 0.02, `and ${what} all the way (${got} for ${end}, whole ${whole})`);
    console.log(`kept gas ${what}: most ${(most * 100).toFixed(1)}% in one picture`);
  }
}

console.log(fail === 0 ? 'check-omega-nopop: ok' : `check-omega-nopop: ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
