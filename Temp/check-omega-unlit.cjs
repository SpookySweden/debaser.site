// check-omega-unlit (C8 part 1, COSMOLOGY.md §C8, 2026-12-12): inside an unlit galaxy in OMEGA, no sun is drawn (a dim clump of
// gas where each will be) and the giant hole is drawn at the phase layer's `heart`: none before its well locks, then growing,
// never falling. Today (before this) an unlit galaxy drew its 20 suns' worth of bodies by the dial and its heart at full size.
//
// How: a copy of app/lib with three probes (a sun listed to be drawn, a clump drawn, the giant hole's size as drawn), compiled
// here, never shipped. The dive into an unlit giant (cycle 1086, found by its hover line), then its galaxy
// drawn straight (renderStars) from a place that sees its heart, with the phase layer's `heart` set to each state:
//   1. THE GROOVE (`starless`, heart 0): no sun, clumps drawn, no heart at all.
//   2. THE RUSH (heart 0.06) and THE SEED (0.12, 0.3): still no sun; the heart drawn at that share of its full size.
//   3. GROWING: the heart's size never falls as `heart` rises (0.01, 0.06, 0.12, 0.3, 1), and at 1 it is its full size.
//   4. LIT (`starless` false, heart 1): suns drawn as ever, no clump, the heart full.
//   5. STARFIELDPLUS (OMEGA's flag off), the same keys laid on: suns drawn, no clump, the heart full (frozen, dot for dot).
// With --strip <file.png>: the four states (GROOVE, WELL, RUSH, SEED) side by side, in the site's own dyes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const SRC = path.join(REPO, 'Temp', 'unlit-src');
const OUT_DIR = path.join(REPO, 'Temp', 'unlit-out');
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
  // A sun listed to be drawn (kind 0), and the giant hole drawn GRAND at its size (`darkOf(...) * heartShare` is the size it is drawn at).
  probe('if (near && sunInFront && drawn < MOST_DRAWN) {', `      ${P}('sun');`);
  // (Drawn GRAND: its size in the world; drawn small, far off: minus its radius in cells.)
  probe('    if (s.kind[n] === 4) {', `      ${P}('heart', grand.drawn && grandHole !== null ? darkOf(grandHole) * heartShare : -s.rad[n]);`);
  // A clump (none before C8: the plant has no such line, and draws none).
  probe('for (let c = 0; c < CLUMP_X.length; c += 1)', `        ${P}('clump');`, false, false);
}
const lib = path.join(SRC, 'app', 'lib');
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(OUT + '/cyclical/cosmology.js').SPREAD.on = false;
// (SUNS LIVE AND DIE: at an hour like this most suns are not born yet, lit or not; what is asked here is the galaxy's own light, with every sun there.)
require(OUT + '/starfieldplus/sun-now.js').SUNS_LIVE.on = false;
const E = require(OUT + '/engine.js');
const SIM = require(OUT + '/starfieldplus/sim.js');
const U = require(OUT + '/starfieldplus/universe.js');
const G = require(OUT + '/starfieldplus/grand.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { CLASSIC } = require(OUT + '/cyclical/looks.js');
S.AUTO.on = false;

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
const full = require(OUT + '/starfieldplus/hole-far.js').darkOf(giant); // (THE HOLE IS FAR: as big as its mass makes it, so the place that sees it is right beside it.)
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

const groove = drawn({ starless: true, heart: 0 });
const well = drawn({ starless: true, heart: 0.01 });
const rush = drawn({ starless: true, heart: 0.06 });
const seed12 = drawn({ starless: true, heart: 0.12 });
const seed30 = drawn({ starless: true, heart: 0.3 });
const grown = drawn({ starless: true, heart: 1 });
const lit = drawn({ starless: false, heart: 1 });
g.features.omega = false;
const frozen = drawn({ starless: true, heart: 0 });
const frozenBare = drawn({});
// (The same drawn twice with nothing laid on: what changes from one picture to the next by itself.)
const frozenAgain = drawn({});
const frozenKeys2 = drawn({ starless: true, heart: 0 });
g.features.omega = true;
console.log(`  outer.p ${g.outer?.p}, the heart last drawn at ${SIM.heartAt.x.toFixed?.(1)},${SIM.heartAt.y.toFixed?.(1)}`);
console.log(`  full size of its heart: ${full.toFixed(2)} (r ${giant.r.toFixed(2)})`);
for (const [name, o] of [['GROOVE heart 0', groove], ['WELL heart 0.01', well], ['RUSH heart 0.06', rush], ['SEED heart 0.12', seed12], ['SEED heart 0.3', seed30], ['grown heart 1', grown], ['LIT', lit], ['STARFIELDPLUS, keys laid on', frozen], ['STARFIELDPLUS, bare', frozenBare]]) console.log(`  ${name}: ${show(o)}`);
const fails = [];
if (!(groove.suns === 0 && groove.clumps >= 5 && groove.heart === 0)) fails.push(`1. THE GROOVE: no sun, clumps, no heart (${show(groove)})`);
for (const [name, o, share] of [['RUSH 0.06', rush, 0.06], ['SEED 0.12', seed12, 0.12], ['SEED 0.3', seed30, 0.3]]) {
  if (!(o.suns === 0 && o.clumps >= 5 && Math.abs(o.heart - full * share) <= full * share * 0.01)) fails.push(`2. ${name}: no sun, clumps, the heart at ${share} of full (${show(o)})`);
}
const sizes = [well, rush, seed12, seed30, grown].map((o) => o.heart);
if (!(sizes.every((x, n) => n === 0 || x > sizes[n - 1]) && Math.abs(grown.heart - full) <= full * 0.001)) fails.push(`3. GROWING: the heart never falls, full at 1 (${sizes.map((x) => x.toFixed(2)).join(', ')})`);
if (!(lit.suns > 0 && lit.clumps === 0 && Math.abs(lit.heart - full) <= full * 0.001)) fails.push(`4. LIT: suns as ever, no clump, the heart full (${show(lit)})`);
const differ = (a, b) => a.picture.reduce((n, p, i) => n + (p === b.picture[i] ? 0 : 1), 0);
console.log(`  STARFIELDPLUS cells that differ: keys against bare ${differ(frozenKeys2, frozenAgain)} (drawn in turn: ${differ(frozen, frozenBare)}), bare against bare ${differ(frozenBare, frozenAgain)}`);
if (!(frozen.suns === frozenBare.suns && frozen.suns > 0 && frozen.clumps === 0 && frozen.heart === frozenBare.heart && differ(frozenKeys2, frozenAgain) === 0)) fails.push(`5. STARFIELDPLUS: the keys change nothing, dot for dot (${show(frozen)} against ${show(frozenBare)}; ${differ(frozenKeys2, frozenAgain)} cells differ)`);

const stripAt = process.argv.indexOf('--strip');
if (stripAt > 0) {
  const file = process.argv[stripAt + 1];
  const Z = 3, GAP = 6, LABEL = 18;
  const frames = [['THE GROOVE', groove], ['THE WELL', well], ['THE RUSH', rush], ['THE SEED', seed30]];
  const Wd = 2 * W * Z + 3 * GAP, Hd = 2 * (H * Z + LABEL) + 3 * GAP;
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
  frames.forEach(([label, o], n) => {
    const x0 = GAP + (n % 2) * (W * Z + GAP), y0 = GAP + Math.floor(n / 2) * (H * Z + LABEL + GAP);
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
console.log('check-omega-unlit: inside an unlit galaxy no sun is drawn, a clump where each will be; the heart none before its lock, then growing; lit and STARFIELDPLUS as they were');
