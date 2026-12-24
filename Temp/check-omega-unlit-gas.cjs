// check-omega-unlit-gas (C8 part 2, COSMOLOGY.md §C8, 2026-12-12): the gas that falls toward an unlit galaxy's heart (starfieldplus/unlitgas.ts,
// drawn by sim.ts). Inside an unlit giant in OMEGA, over simulated seconds with the phase layer's `heart` set to each state:
//   1. THE GROOVE (heart 0): 3 to 5 lanes, gas drawn, streamers about 1 a second down into the disc, the gas falling INWARD, no ring.
//   2. THE WELL (heart 0 to 0.01): one ring and ripple run (1.6 times the hole's full radius out to 5 times that, 2.5 s), once: a heart
//      that stays above 0 never starts another.
//   3. THE RUSH (0.06): streamers about 10 a second; the gas falls at least 5 times the groove's mean inward speed.
//   4. THE SEED (0.2): slower than the rush, about 1 a second.
//   5. LIT (starless false) and STARFIELDPLUS: none of it is drawn. Cost: what drawing it takes a frame, over the run.
//   6. EVERY SIZE OF HEART: small to big, the groove's 1 and the rush's 10 a second hold from the start (the galaxy above is one size only).
// Plants (--plant NAME, the check must go red): rate (the rush streams at the groove's rate), start (every heart starts at one rate), outward (the gas drifts out), ripple
// (a ripple every frame), still (the gas does not move). With --strip file.png: the four states.
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const SRC = path.join(REPO, 'Temp', 'unlit-gas-src');
const OUT_DIR = path.join(REPO, 'Temp', 'unlit-gas-out');
fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(SRC, 'app', 'lib'), { recursive: true });
{
  const { pieceWith, simText } = require('./omega-sim.cjs');
  const dir = path.join(SRC, 'app/lib/backdrops/starfieldplus');
  const P = '(globalThis as any).__unlit?.';
  const probe = (anchor, line, after = true, need = true) => {
    if (!need && !simText(dir).includes(anchor)) return;
    const f = pieceWith(dir, anchor);
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    const at = lines.findIndex((l) => l.includes(anchor));
    assert.ok(at >= 0 && lines.filter((l) => l.includes(anchor)).length === 1, `the probe's anchor is in sim.ts once: ${anchor}`);
    lines.splice(after ? at + 1 : at, 0, line);
    fs.writeFileSync(f, lines.join('\n'));
  };
  // A sun listed to be drawn (kind 0), and the giant hole drawn GRAND at its size (`grandRadius(...) * heartShare` is the size it is drawn at).
  probe('if (near && sunInFront && drawn < MOST_DRAWN) {', `      ${P}('sun');`);
  // (Drawn GRAND: its size in the world; drawn small, far off: minus its radius in cells.)
  probe('    if (s.kind[n] === 4) {', `      ${P}('heart', grand.drawn && grandHole !== null ? grandRadius(grandHole.r) * heartShare : -s.rad[n]);`);
  // A clump (none before C8: the plant has no such line, and draws none).
  probe('for (let c = 0; c < CLUMP_X.length; c += 1)', `        ${P}('clump');`, false, false);
}
{
  const PLANT = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '';
  const f = path.join(SRC, 'app/lib/backdrops/starfieldplus/unlitgas.ts');
  let t = fs.readFileSync(f, 'utf8');
  const swap = (a, b) => { assert.ok(t.includes(a), 'the plant has its line: ' + a); t = t.replace(a, b); };
  if (PLANT === 'rate') swap('rush: 10, seed: 1 }', 'rush: 1, seed: 1 }');
  if (PLANT === 'start') swap('rate: rateFor(phase, heart.r, reach, edge)', "rate: phase === 'rush' ? 9 : 1");
  if (PLANT === 'outward') swap('g.rho[i] -= v * dt;', 'g.rho[i] += v * dt;');
  if (PLANT === 'ripple') swap('if (g.was <= 0 && share > 0) g.ripple = 0;', 'if (share > 0) g.ripple = 0;');
  if (PLANT === 'still') swap('g.rho[i] -= v * dt;', 'g.rho[i] -= 0 * v * dt;');
  fs.writeFileSync(f, t);
  // the cost of drawing it, timed round the one call
  const call = 'if (unlitHole !== undefined && left > 0) drawUnlitGas(';
  const s2 = require('./omega-sim.cjs').pieceWith(path.join(SRC, 'app/lib/backdrops/starfieldplus'), call); // (sim.ts, or the piece cut from it that has the call)
  let u = fs.readFileSync(s2, 'utf8');
  assert.ok(u.split(call).length === 2, 'the draw call is in sim.ts once');
  u = u.replace(call + 'state, pixels, w, h, awayFrom(unlitHole, camera), unlitHole, heartShare, state.t + state.heldT, still);', 'if (unlitHole !== undefined && left > 0) { const t0 = performance.now(); drawUnlitGas(state, pixels, w, h, awayFrom(unlitHole, camera), unlitHole, heartShare, state.t + state.heldT, still); (globalThis as any).__unlitMs?.(performance.now() - t0); }');
  fs.writeFileSync(s2, u);
}
const lib = path.join(SRC, 'app', 'lib');
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const SIM = require(OUT + '/starfieldplus/sim.js');
const U = require(OUT + '/starfieldplus/universe.js');
const G = require(OUT + '/starfieldplus/grand.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { CLASSIC } = require(OUT + '/cyclical/looks.js');
S.AUTO.on = false;
// GL6b: the picture spreads by the hour; this check is the unlit gas's, read at today's distances (check-cyclical-spread has the spread).
require(OUT + '/cyclical/cosmology.js').SPREAD.on = false;

const [W, H] = [240, 135];
// The site's own dyes (app/theme/tokens.css), so the strip looks as the page does; white where a dye is not listed.
const TOKENS = fs.readFileSync(path.join(REPO, 'app/theme/tokens.css'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const m = TOKENS.match(new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`));
  palette[name] = m ? E.pixel(parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)) : E.pixel(255, 255, 255);
}
// His light-void settings, as check-omega-scale-retained has them.
const LUKE = { ...CLASSIC, theme: false, detail: 'high', cell: 6, minutes: 10, pbh: 'narrow', colours: 'mix', nebulae: 0, dust: 0 };
let t = C.CYCLE_EPOCH + 1086 * 600000 + 170000;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
require(OUT + '/cyclical/aim-path.js').AIM_CLOCK.now = () => t;
G.CARE.now = () => t;
const v = K.parseValues(CYCLICAL_DEF, LUKE);
let seed = 7919;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
const frame = () => {
  t += 1000 / 60;
  e.step(s, v, env);
  e.render(s, v, px, palette, env);
};
require(OUT + '/cyclical/darkmatter.js').pourOf(s.cosmos.cycle, 1e9);
// An unlit galaxy with a heart to be (a giant, Luke's case; else a spiral): dwarfs have none. Found by its hover line, as
// check-cyclical-aim-oval finds its own. (By its own kind, the line's first words: a line may also name the giant or the spiral it will MEET,
// and on the map that gathers gently the first such was a dwarf.)
for (let j = 0; j < 2; j += 1) frame();
const unlitOnes = [];
for (let d = 0; d < s.cosmos.cycle.matter.n; d += 1) if (s.cosmos.rails.matterIn[d] !== 1) { const line = S.galaxyLine(s.cosmos, d); if (/UNLIT/.test(line) && /^(HOME · )?GALAXY · (GIANT|SPIRAL)/.test(line)) unlitOnes.push({ d, line }); }
const chosen = unlitOnes.find((x) => /^(HOME · )?GALAXY · GIANT/.test(x.line)) ?? unlitOnes[0];
assert.ok(chosen !== undefined, 'an unlit giant or spiral to go into');
const DOT = chosen.d;
console.log(`  going into dot ${DOT}: ${chosen.line}`);
const at = S.dotAt(s.cosmos, DOT, env);
env.pointer.x = Math.min(W - 1, Math.max(0, at.x));
env.pointer.y = Math.min(H - 1, Math.max(0, at.y));
for (let j = 0; j < 6; j += 1) frame();
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) frame();
}
assert.equal(s.rung, 'galaxy', `rolled into a galaxy (dot ${DOT})`);
assert.equal(s.dot, DOT, `the dive went into dot ${DOT} (it went into ${s.dot})`);
for (let j = 0; j < 60; j += 1) frame();

const g = s.galaxy;
assert.ok(g.features.omega, "the galaxy is OMEGA's");
const laid = O.galaxyValues(s, v);
assert.equal(laid.starless, true, `dot ${DOT} is unlit at this time (the phase layer says starless: ${laid.starless})`);
const giant = g.holes.find((hole) => hole.giant === true);
assert.ok(giant !== undefined, 'the galaxy has a giant hole (its heart to be)');
const full = G.grandRadius(giant.r);
// A place that sees its heart: off its middle by 4 times its full size, looking at it (drawn GRAND).
const cam = g.camera;
const off = full * 4;
const home = { x: giant.x - off * 0.55, y: giant.y + off * 0.3, z: giant.z - off * 0.78 };
const [yaw0, pitch0] = [Math.atan2(giant.x - home.x, giant.z - home.z), Math.atan2(giant.y - home.y, Math.hypot(giant.x - home.x, giant.z - home.z))];
const seen = [];
globalThis.__unlit = (kind, size) => seen.push({ kind, size });
/** The galaxy drawn straight from that place, with these keys laid on its values; what was drawn of each kind. */
const drawn = (keys) => {
  Object.assign(cam, home, { yaw: yaw0, pitch: pitch0 });
  U.aimCamera(cam);
  // (Inside it: not pulled back out, which the dive's last frames still are.)
  g.outer.p = 0;
  const values = { ...laid, ...keys };
  let got;
  for (let j = 0; j < 20; j += 1) {
    seen.length = 0;
    SIM.renderStars(g, values, px, palette, env);
    got = { suns: seen.filter((x) => x.kind === 'sun').length, clumps: seen.filter((x) => x.kind === 'clump').length, heart: seen.filter((x) => x.kind === 'heart').map((x) => x.size)[0] ?? 0 };
  }
  return { ...got, picture: Uint32Array.from(px) };
};
const show = (o) => `${o.suns} suns, ${o.clumps} clumps, the heart ${o.heart === 0 ? 'not drawn' : `${o.heart.toFixed(2)} (${((100 * o.heart) / full).toFixed(1)}% of full)`}`;


const FPS = 60;
const { unlitSeen } = SIM;
const ms = [];
globalThis.__unlitMs = (x) => ms.push(x);
// Run `seconds` of the galaxy drawn from the place that sees its heart, with `heart` set; what the last frame said, and what fell.
const lay = (keys) => ({ ...laid, ...keys });
const frames = (share, seconds, keys = {}, back = 1) => {
  Object.assign(cam, { x: giant.x + (home.x - giant.x) * back, y: giant.y + (home.y - giant.y) * back, z: giant.z + (home.z - giant.z) * back }, { yaw: yaw0, pitch: pitch0 });
  U.aimCamera(cam);
  g.outer.p = 0;
  const values = lay({ starless: true, heart: share, ...keys });
  const fallen0 = unlitSeen.fallen;
  const rings = [];
  for (let j = 0; j < Math.round(seconds * FPS); j += 1) {
    g.t += 1 / FPS;
    SIM.renderStars(g, values, px, palette, env);
    rings.push(unlitSeen.ring);
  }
  return { ...unlitSeen, perSecond: (unlitSeen.fallen - fallen0) / Math.max(1e-9, seconds), rings, picture: Uint32Array.from(px) };
};
const fails = [];
const want = (yes, words) => { if (!yes) fails.push(words); };
// 1. THE GROOVE
frames(0, 6);
const groove = frames(0, 30);
console.log(`  GROOVE: ${groove.lanes} lanes, ${groove.places} places drawn, ${groove.streams} streamers, ${groove.perSecond.toFixed(2)} down a second, gas falls ${groove.speed.toFixed(2)} a second, ${groove.cells} cells`);
want(groove.lanes >= 3 && groove.lanes <= 5, `1. THE GROOVE: 3 to 5 lanes (${groove.lanes})`);
want(groove.places > 0 && groove.streams > 0, `1. THE GROOVE: gas is drawn (${groove.places} places, ${groove.streams} streamers)`);
want(groove.perSecond >= 0.5 && groove.perSecond <= 2, `1. THE GROOVE: streamers go down about 1 a second (${groove.perSecond.toFixed(2)})`);
want(groove.speed > 0, `1. THE GROOVE: the gas falls inward (${groove.speed.toFixed(3)})`);
want(groove.rings.every((r) => r === 0), '1. THE GROOVE: no ring before the well locks');
// 2. THE WELL: heart 0 to 0.01: one ripple, once
const lock = frames(0.01, 0.2);
const after = frames(0.02, 4);
want(lock.rings.some((r) => r > 0), '2. THE WELL: a ring is drawn when the heart first rises above 0');
want(after.rings[after.rings.length - 1] === 0, '2. THE WELL: the ripple is over after 2.5 seconds');
const again = frames(0.03, 3);
want(again.rings.every((r) => r === 0), '2. THE WELL: a heart that stays above 0 starts no second ripple');
const ringsMax = Math.max(...lock.rings);
console.log(`  WELL: ring up to ${ringsMax.toFixed(1)} cells, over in 2.5 s, not again`);
// 3. THE RUSH
frames(0.06, 12);
const rush = frames(0.06, 20);
console.log(`  RUSH: ${rush.streams} streamers, ${rush.perSecond.toFixed(2)} down a second, gas falls ${rush.speed.toFixed(2)} a second (the groove's ${groove.speed.toFixed(2)})`);
want(rush.perSecond >= 6 && rush.perSecond <= 14, `3. THE RUSH: streamers go down about 10 a second (${rush.perSecond.toFixed(2)})`);
want(rush.speed >= 5 * groove.speed, `3. THE RUSH: the gas falls at least 5 times the groove's (${rush.speed.toFixed(2)} against ${groove.speed.toFixed(2)})`);
// 4. THE SEED
frames(0.2, 12);
const seedP = frames(0.2, 20);
console.log(`  SEED: ${seedP.perSecond.toFixed(2)} down a second, gas falls ${seedP.speed.toFixed(2)} a second`);
want(seedP.speed < rush.speed && seedP.speed > 0, `4. THE SEED: slower than the rush (${seedP.speed.toFixed(2)} against ${rush.speed.toFixed(2)})`);
want(seedP.perSecond >= 0.5 && seedP.perSecond <= 2.5, `4. THE SEED: streamers about 1 a second (${seedP.perSecond.toFixed(2)})`);
// the four pictures for the strip
const stripGroove = frames(0, 8);
SIM.unlitOff.on = true;
const stripOff = frames(0, 0.1);
SIM.unlitOff.on = false;
const stripWell = (() => { frames(0, 0.5); return frames(0.05, 0.3, {}, 2.2); })();
const stripRush = frames(0.06, 6);
const stripSeed = frames(0.2, 10);
// 5. LIT and STARFIELDPLUS draw none of it
unlitSeen.places = -1;
frames(1, 1, { starless: false });
want(unlitSeen.places === -1, '5. LIT: the gas is not drawn once suns are lit');
g.features.omega = false;
frames(0, 1);
want(unlitSeen.places === -1, '5. STARFIELDPLUS: the gas is not drawn');
g.features.omega = true;
// 6. EVERY SIZE OF HEART: the arithmetic alone, 6 galaxies a size, the 30 s after the first 6
{
  const GAS = require(OUT + '/starfieldplus/unlitgas.js');
  const { HEARTGAS } = require(OUT + '/starfieldplus/heartgas.js');
  for (const r of [4, 14, 30, 45]) {
    const rates = [['THE GROOVE', 0, 0.5, 2], ['THE RUSH', 0.06, 6, 14]].map(([name, share, least, most]) => {
      let fell = 0;
      for (let galaxy = 0; galaxy < 6; galaxy += 1) {
        const gas = GAS.newUnlitGas(galaxy * 7919 + 11, HEARTGAS.reach * GAS.gulfOf(r));
        let early = 0;
        for (let j = 1; j <= 36 * 30; j += 1) {
          GAS.stepUnlit(gas, { heart: { x: 0, y: 0, z: 0, r }, share, dt: 1 / 30 });
          if (j === 6 * 30) early = gas.streams.fallen;
        }
        fell += gas.streams.fallen - early;
      }
      const rate = fell / 6 / 30;
      want(rate >= least && rate <= most, `6. EVERY SIZE: ${name} of a heart of radius ${r}: ${least} to ${most} down a second (${rate.toFixed(2)})`);
      return `${name} ${rate.toFixed(2)}`;
    });
    console.log(`  a heart of radius ${r}: ${rates.join(', ')} down a second`);
  }
}
// the cost a frame
const order = ms.slice();
console.log('  first frames (ms): ' + order.slice(0, 6).map((x) => x.toFixed(2)).join(', ') + '; the worst at frame ' + order.indexOf(Math.max(...order)) + ' of ' + order.length + '; over 3 ms: ' + order.filter((x) => x > 3).length + ' at frames ' + order.map((x, i) => (x > 3 ? i + ':' + x.toFixed(0) : '')).filter(Boolean).slice(0, 45).join(' '));
ms.sort((a, b) => a - b);
const mean = ms.reduce((a, b) => a + b, 0) / Math.max(1, ms.length);
console.log(`  cost: drawing it takes ${mean.toFixed(3)} ms a frame on average (95th ${ms[Math.floor(ms.length * 0.95)]?.toFixed(3)}, most ${ms[ms.length - 1]?.toFixed(3)}) over ${ms.length} frames`);
want(inTime(mean <= 1.5), `cost: at most 1.5 ms a frame on average (${mean.toFixed(3)})`);

const stripAt = process.argv.indexOf('--strip');
if (stripAt > 0) {
  const file = process.argv[stripAt + 1];
  const Z = 3, GAP = 6, LABEL = 18;
  const shots = [['THE GROOVE', stripGroove], ['THE GROOVE, GAS OFF', stripOff], ['THE WELL', stripWell], ['THE RUSH', stripRush], ['THE SEED', stripSeed]];
  const Wd = 3 * W * Z + 4 * GAP, Hd = 2 * (H * Z + LABEL) + 3 * GAP;
  const rgba = new Uint8Array(Wd * Hd * 4);
  for (let i = 0; i < Wd * Hd; i += 1) rgba.set([24, 22, 30, 255], i * 4);
  const put = (x, y, r, gg, b) => { if (x >= 0 && y >= 0 && x < Wd && y < Hd) rgba.set([r, gg, b, 255], (y * Wd + x) * 4); };
  // A small blocky font for the labels (3 by 5 cells, each 2 by 2).
  const FONT = { A: '010101111101101', D: '110101101101110', E: '111100110100111', G: '011100101101011', H: '101101111101101', L: '100100100100111', O: '111101101101111', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', ' ': '000000000000000' };
  const text = (x0, y0, label) => {
    let x = x0;
    for (const ch of label) {
      const gl = FONT[ch] || FONT[' '];
      for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (gl[r * 3 + q] === '1') for (let dy = 0; dy < 2; dy += 1) for (let dx = 0; dx < 2; dx += 1) put(x + q * 2 + dx, y0 + r * 2 + dy, 230, 225, 240);
      x += 8;
    }
  };
  shots.forEach(([label, o], n) => {
    const x0 = GAP + (n % 3) * (W * Z + GAP), y0 = GAP + Math.floor(n / 3) * (H * Z + LABEL + GAP);
    text(x0 + 2, y0 + 3, label);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const p = o.picture[y * W + x];
      for (let dy = 0; dy < Z; dy += 1) for (let dx = 0; dx < Z; dx += 1) put(x0 + x * Z + dx, y0 + LABEL + y * Z + dy, p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
    }
  });
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(body)); return Buffer.concat([len, body, c]); };
  const raw = Buffer.alloc((Wd * 4 + 1) * Hd);
  for (let y = 0; y < Hd; y += 1) Buffer.from(rgba.buffer, y * Wd * 4, Wd * 4).copy(raw, y * (Wd * 4 + 1) + 1);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(Wd, 0);
  head.writeUInt32BE(Hd, 4);
  head[8] = 8;
  head[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`  the strip: ${file}`);
}
assert.equal(fails.length, 0, fails.join(' | '));
console.log('check-omega-unlit-gas: the gas falls toward an unlit heart: lanes, streamers at 1 and 10 a second, the one ripple of the well, none once lit');
