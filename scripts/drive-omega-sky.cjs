#!/usr/bin/env node
/*
 * LIVING SKY part 9's flight, filmed and metered (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\LIVING-SKY.md).
 *
 * One flight through a spiral galaxy as the site draws it at GRID 4 (480 x 270 cells), in plain node (no browser, no server),
 * through the engine's own TypeScript: from a lone sun's distance at 1.4 radii, in to the rim, to a gap between arms, into an
 * arm's rich stretch, and on to the heart's court. Every second it prints what the sky holds where the camera is, and the place
 * words and the picture's time. Richness is counted over the whole sky, never only the way you happen to face: lit far stars,
 * places holding a wisp, and clouds and suns within 0.3 of the radius. It passes when each differs by at least 3 times between
 * its richest and poorest stop; an arm holds more of each than a gap; NOTHING POPS (each wisp and cloud is followed
 * from one picture to the next: none comes or goes all at once, the screen's edge apart, and the same suns are shown all along);
 * and the 95th picture is under 25 ms at every stop. A layer not switched on in this tree is said so and not judged.
 *
 *   node scripts/drive-omega-sky.cjs [strip.png]      (default: Temp/omega-sky-flight.png)
 *   --age 0..1      the cycle's stage (default 0: young)
 *   --sky 0..100    the SKY dial (default 50)
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const REPO = path.join(__dirname, '..');
const BD = path.join(REPO, 'app', 'lib', 'backdrops');
const ts = require(require.resolve('typescript', { paths: [REPO] }));
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : fallback;
};
const AGE = Number(opt('age', 0));
const SKY_DIAL = Number(opt('sky', 50));
const OUT = argv.find((a, i) => a.endsWith('.png') && !argv[i - 1]?.startsWith('--')) ?? path.join(REPO, 'Temp', 'omega-sky-flight.png');

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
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
const from = (name) => load(path.join(BD, `${name}.ts`));
const O = from('cyclical/dive');
const ST = from('starfieldplus/sim');
const SKY = from('starfieldplus/starsky');
const U = from('starfieldplus/universe');
const N = from('starfieldplus/nebulae');
const F = from('cyclical/field');
const G = from('cyclical/galaxies');
const E = from('engine');
const SD = from('starfieldplus/skydial');
const { CYCLICAL_DEF } = from('cyclical/def');
const { STARFIELD_PLUS_DEF } = from('starfieldplus/def');

const [w, h] = [480, 270];
const themes = fs.readFileSync(path.join(REPO, 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const camel = name.replace(/-(.)/g, (_, c) => c.toUpperCase());
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (found) palette[name] = E.pixelFromHex(found[1]);
}
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };

/* ------------------------------------------------------------------ the galaxy and the way through it */
let seed = 1;
let galaxy = null;
for (; seed < 400 && galaxy === null; seed += 1) {
  const g = G.enterGalaxy(seed);
  if (g.structure.kind === 'spiral') galaxy = g;
}
if (galaxy === null) throw new Error('no spiral galaxy in the first 400');
seed -= 1;
const sky = O.galaxyOf(seed, env, AGE);
const portrait = galaxy.portrait;
const R = portrait.radius;
const field = portrait.skyField(AGE);
const scratch = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
const gasAt = (x, z) => field.at(x, 0, z, scratch).gas;
const on = (r, a) => [r * R * Math.cos(a), r * R * Math.sin(a)];
const angles = Array.from({ length: 360 }, (_, n) => (n * Math.PI) / 180);
const around = (a) => [-6, -3, 0, 3, 6].reduce((t, d) => t + gasAt(...on(0.55, a + (d * Math.PI) / 180)), 0);
const rich = angles.reduce((best, a) => (around(a) > around(best) ? a : best), 0);
// The gap is where the wisps see least: the gas and the great clouds' light round a point, as they read them (`nearGas`).
const W = from('starfieldplus/wisps');
const seenGas = W.nearGas((x, y, z) => field.at(x, y, z, scratch).gas + 0.5 * N.cloudLightAt(portrait.clouds, x, y, z));
const thin = angles.filter((a) => Math.abs(Math.atan2(Math.sin(a - rich), Math.cos(a - rich))) < 1.6).reduce((best, a) => (seenGas(on(0.6, a)[0], 0, on(0.6, a)[1]) < seenGas(on(0.6, best)[0], 0, on(0.6, best)[1]) ? a : best), rich + 0.8);
const STOPS = [
  { name: 'FAR OUT', at: on(1.4, thin) },
  { name: 'THE RIM', at: on(1.0, thin) },
  { name: 'A GAP', at: on(0.6, thin) },
  { name: 'AN ARM', at: on(0.55, rich) },
  { name: 'THE HEART', at: on(0.09, rich) },
];
const [FPS, LEG, HOLD] = [30, 6, 2];
const values = { ...STARFIELD_PLUS_DEF.defaults, ...CYCLICAL_DEF.defaults, cell: 4, sky: SKY_DIAL };

/* ------------------------------------------------------------------ one picture, and what is in it */
const { camera } = sky;
const project = (dx, dy, dz) => {
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (depth <= 0) return false;
  const x = w / 2 + (camera.focal * (dx * camera.rx + dy * camera.ry + dz * camera.rz)) / depth;
  const y = h / 2 - (camera.focal * (dx * camera.ux + dy * camera.uy + dz * camera.uz)) / depth;
  return x >= 0 && x < w && y >= 0 && y < h;
};
const pixels = new Uint32Array(w * h);
const EVERY_CLOUD = portrait.clouds.concat(portrait.moreClouds?.() ?? []);
// The clouds on screen: of the galaxy's own list at this age and dial, those whose round reaches into the view. (Not
// CLOUDS_DREW.clouds: that is the clouds worked out in one picture, and a picture that keeps the last gas works out none.)
function cloudsOnScreen() {
  let seen = 0;
  for (const c of N.cloudsAt(portrait.clouds, 1, 1, SD.cloudsFactor(SKY_DIAL), portrait.moreClouds)) {
    const [dx, dy, dz] = [c.x - camera.x, c.y - camera.y, c.z - camera.z];
    const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
    if (depth <= -c.r) continue;
    const scale = camera.focal / Math.max(depth, c.r, 1);
    const across = scale * (dx * camera.rx + dy * camera.ry + dz * camera.rz);
    const down = scale * (dx * camera.ux + dy * camera.uy + dz * camera.uz);
    if (Math.abs(across) < w / 2 + scale * c.r && Math.abs(down) < h / 2 + scale * c.r) seen += 1;
  }
  return seen;
}
// The clouds round you (within 0.3 of the radius, as the suns are counted): what a place holds, whatever you face.
const cloudsNear = (x, z) => N.cloudsAt(portrait.clouds, 1, 1, SD.cloudsFactor(SKY_DIAL), portrait.moreClouds).filter((c) => Math.hypot(c.x - x, c.y, c.z - z) < 0.3 * R).length;
function picture(x, z, yaw) {
  camera.x = x;
  camera.y = 0;
  camera.z = z;
  camera.yaw = yaw;
  camera.pitch = 0;
  U.aimCamera(camera);
  sky.t += 1 / FPS;
  sky.clock += 1 / FPS;
  const laid = O.skyValues(sky, seed, values);
  const t0 = process.hrtime.bigint();
  ST.starfieldplusEngine.render(sky, laid, pixels, palette, env);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  let stars = 0;
  if (sky.sky !== null) for (let n = 0; n < sky.stars.length / 3; n += 1) if (SKY.lightOf(sky.sky, n) > 0.05) stars += 1;
  const count = Math.round(laid.systems);
  let suns = 0;
  for (let k = 0; k < sky.systems.length; k += 1) {
    if (k >= count && sky.sb.pins[k] !== 1) continue;
    const s = sky.systems[k];
    if (Math.hypot(s.x - x, s.y, s.z - z) < 0.3 * R) suns += 1;
  }
  // Each wisp and cloud as this picture has it, for the next one to be held against. (A cloud's middle: on the screen or not.)
  const wisps = { light: N.WISP_EACH.light.slice(), edge: N.WISP_EACH.edge.slice() };
  const clouds = new Map(N.cloudsShown().map((p) => [p.cloud.lobes, p.show]));
  const middles = new Set();
  for (const c of EVERY_CLOUD) if (project(c.x - x, c.y, c.z - z)) middles.add(c.lobes);
  return { ms, stars, suns, count, clouds: cloudsNear(x, z), onScreen: cloudsOnScreen(), wisps: N.WISPS_DREW.held, each: { wisps, clouds, middles }, words: F.placeWords(field, x, 0, z, F.sunsNear(sky.systems, x, 0, z)) };
}

/* ------------------------------------------------------------------ what pops */
/** The least light a wisp must add to the screen for its coming or going to be seen (in dots of white on black). */
const SEEN = 15;
/** How much of a cloud may come or go in one picture. */
const STEP = 0.25;
/** The wisps and clouds that came or went all at once between two pictures. */
function pops(a, b) {
  const found = [];
  for (let i = 0; i < a.wisps.light.length; i += 1) {
    const [big, small] = [Math.max(a.wisps.light[i], b.wisps.light[i]), Math.min(a.wisps.light[i], b.wisps.light[i])];
    if (big >= SEEN && small < big * 0.2 && a.wisps.edge[i] === 0 && b.wisps.edge[i] === 0) found.push(`wisp ${i} ${Math.round(a.wisps.light[i])} to ${Math.round(b.wisps.light[i])}`);
  }
  for (const key of new Set([...a.clouds.keys(), ...b.clouds.keys()])) {
    const [was, now] = [a.clouds.get(key), b.clouds.get(key)];
    // (One in neither picture's list on one side is off the screen, unless its middle is on it both times.)
    if ((was === undefined || now === undefined) && !(a.middles.has(key) && b.middles.has(key))) continue;
    if (Math.abs((now ?? 0) - (was ?? 0)) > STEP) found.push(`cloud ${(was ?? 0).toFixed(2)} to ${(now ?? 0).toFixed(2)}`);
  }
  return found;
}

/* ------------------------------------------------------------------ the flight */
const frames = [];
let before = null;
const flown = (m) => {
  const found = before === null ? [] : pops(before, m.each);
  before = m.each;
  delete m.each;
  return found;
};
const shots = [];
const shot = (label, m) => shots.push({ label: `${label}: ${m.stars} stars, ${m.wisps ?? '-'} wisps, ${m.clouds} clouds near, ${m.suns} suns`, pixels: pixels.slice() });
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
let yaw = yawTo(STOPS[0].at, STOPS[1].at);
for (let k = 0; k < 3 * FPS; k += 1) flown(picture(...STOPS[0].at, yaw));
STOPS.forEach((stop, i) => {
  const next = STOPS[i + 1];
  // At a stop you turn to the heart over the first second, so every stop's picture looks the same way through the galaxy (an
  // arm seen outward, past its own dust, is black however much it holds; what it holds is counted round you, not by the view).
  const arrived = yaw;
  const inward = yawTo(stop.at, [0, 0]);
  const swing = Math.atan2(Math.sin(inward - arrived), Math.cos(inward - arrived));
  for (let k = 0; k < HOLD * FPS; k += 1) {
    const share = Math.min(1, (k + 1) / FPS);
    yaw = arrived + swing * share * share * (3 - 2 * share);
    const m = picture(...stop.at, yaw);
    m.pops = flown(m);
    frames.push({ ...m, stop: i, held: k >= FPS });
    if (k === HOLD * FPS - 1) shot(stop.name, m);
  }
  if (next === undefined) return;
  const toward = yawTo(stop.at, next.at);
  const turn = Math.atan2(Math.sin(toward - yaw), Math.cos(toward - yaw));
  const start = yaw;
  for (let k = 1; k <= LEG * FPS; k += 1) {
    const share = k / (LEG * FPS);
    const eased = share * share * (3 - 2 * share);
    // Turned toward the way over the first second.
    yaw = start + turn * Math.min(1, k / FPS);
    const m = picture(stop.at[0] + (next.at[0] - stop.at[0]) * eased, stop.at[1] + (next.at[1] - stop.at[1]) * eased, yaw);
    m.pops = flown(m);
    frames.push({ ...m, stop: null, held: false });
    if (k === Math.floor((LEG * FPS) / 2)) shot(`TO ${next.name}`, m);
  }
});

/* ------------------------------------------------------------------ the meter */
console.log(`galaxy ${seed} (spiral, radius ${Math.round(R)}), age ${AGE}, SKY ${SKY_DIAL}, ${frames.length} pictures at ${FPS} a second`);
for (let k = 0; k < frames.length; k += FPS) {
  const m = frames[k];
  console.log(`  ${String(k / FPS).padStart(3)} s  stars ${String(m.stars).padStart(5)}  wisps ${String(m.wisps ?? '-').padStart(3)}  clouds ${String(m.clouds).padStart(3)} near (${m.onScreen} on screen)  suns ${String(m.suns).padStart(3)}  ${m.ms.toFixed(1).padStart(5)} ms  ${[].concat(m.words).join(' / ')}`);
}
let failed = 0;
const must = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed += 1;
};
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const NAMES = { stars: 'lit far stars', wisps: 'places holding a wisp', clouds: 'clouds near', suns: 'suns near' };
for (const key of ['stars', 'wisps', 'clouds', 'suns']) {
  const stops = STOPS.map((_, i) => mean(frames.filter((f) => f.stop === i && f.held).map((f) => f[key])));
  const [most, least] = [Math.max(...stops), Math.min(...stops)];
  must(most > 0 && most >= 3 * Math.max(1, least), `${NAMES[key]}: the richest stop has 3 times the poorest (${STOPS.map((s, i) => `${s.name} ${Math.round(stops[i])}`).join(', ')})`);
  const at = (name) => stops[STOPS.findIndex((s) => s.name === name)];
  must(at('AN ARM') > at('A GAP'), `${NAMES[key]}: more in an arm than in a gap (${Math.round(at('AN ARM'))} to ${Math.round(at('A GAP'))})`);
}
const popped = frames.flatMap((f, k) => (f.pops ?? []).map((what) => `picture ${k}: ${what}`));
for (const kind of ['wisp', 'cloud']) {
  const these = popped.filter((p) => p.includes(`: ${kind} `));
  must(these.length === 0, `no ${kind} pops in or out (${these.length}${these.length > 0 ? `: ${these.slice(0, 4).join('; ')}` : ''})`);
}
const shown = [...new Set(frames.map((f) => f.count))];
must(shown.length === 1, `the same suns all the flight, so none pops (${shown.join(', ')} shown)`);
let jump = 0;
for (let k = 1; k < frames.length; k += 1) jump = Math.max(jump, Math.abs(frames[k].stars - frames[k - 1].stars));
const top = Math.max(...frames.map((f) => f.stars));
must(jump <= top / 10, `lit far stars: no jump over a tenth in one picture (most ${jump} of ${top})`);
STOPS.forEach((stop, i) => {
  const times = frames.filter((f) => f.stop === i).map((f) => f.ms).sort((a, b) => a - b);
  const p95 = times[Math.floor(times.length * 0.95)];
  must(p95 < 25, `${stop.name}: the 95th picture under 25 ms (${p95.toFixed(1)}; median ${times[times.length >> 1].toFixed(1)})`);
});

/* ------------------------------------------------------------------ the strip */
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111',
  J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000', ' ': '000000000000000',
};
function sheet(file, columns, list) {
  const [gap, head] = [6, 16];
  const rows = Math.ceil(list.length / columns);
  const [W, H] = [columns * (w + gap) + gap, rows * (h + head + gap) + gap];
  const raw = Buffer.alloc((W * 3 + 1) * H, 70);
  for (let y = 0; y < H; y += 1) raw[y * (W * 3 + 1)] = 0;
  const put = (x, y, r, g, b) => {
    const i = y * (W * 3 + 1) + 1 + x * 3;
    [raw[i], raw[i + 1], raw[i + 2]] = [r, g, b];
  };
  list.forEach((frame, n) => {
    const [x0, y0] = [gap + (n % columns) * (w + gap), gap + Math.floor(n / columns) * (h + head + gap)];
    for (let y = 0; y < head; y += 1) for (let x = 0; x < w; x += 1) put(x0 + x, y0 + y, 20, 20, 24);
    let cursor = x0 + 4;
    for (const ch of frame.label.toUpperCase()) {
      const g = FONT[ch] || FONT[' '];
      for (let r = 0; r < 10; r += 1) for (let q = 0; q < 6; q += 1) if (g[(r >> 1) * 3 + (q >> 1)] === '1') put(cursor + q, y0 + 3 + r, 230, 230, 235);
      cursor += 7;
    }
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = frame.pixels[y * w + x];
        put(x0 + x, y0 + head + y, p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      }
    }
  });
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  [ihdr[8], ihdr[9]] = [8, 2];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
sheet(OUT, 3, shots);
console.log(`-> ${OUT}`);
console.log(failed === 0 ? 'drive-omega-sky: passed' : `drive-omega-sky: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
