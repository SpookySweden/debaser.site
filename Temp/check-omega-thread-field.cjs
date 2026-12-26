/**
 * CYCLICAL OMEGA, the widest view's blue threads (Luke, 2026-12-13, of the timeline: "this blue stream across shifts up in
 * phases and doesnt feel fluid or real"; "the line that was jumping ... was going horizontally and jumping up"; "Fix it, no band
 * (Recommended)"). The cause: the threads are laid over about twelve frames from the goo's field, and the next field is rebuilt
 * from its next moment into the very buffer being read, so the laying met a half-built field and drew a thick band of it, which
 * stepped with each laying. Held here: the laid threads read a whole field (each field made in a buffer of its own; until 2026-12-25 a copy).
 *
 * Run at Luke's own view (cycle 1169, the widest, 480 x 270, at the pace of his SMART setting, 61 times the cycle's own, from
 * 39.4 billion years): in no frame do 20 rows hold more of the lit cells than they do in the middle one of the run (the band: 0.08 to 0.11 more; the copy: 0.016, on the map as it
 * was and on the one that gathers gently, 2026-12-24. Till then their whole share was asked, under 0.15: that map's knots hold 0.145 with no band at all). Then the same run with the laying reading the live buffer (the plant) must
 * be caught by that measure.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/looks.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/omega-threadfield-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.join(__dirname, '..');
const TOKENS = fs.readFileSync(path.join(REPO, 'app/theme/tokens.css'), 'utf8');
const [W, H] = [480, 270];
const LIMIT = 0.04;

/** The most any 20 rows hold of the lit cells over what they hold in the run's middle picture, over frames 12 to 90 of a run from Luke's view. */
function busiest(dir) {
  const OUT = path.join(dir, 'backdrops');
  const C = require(OUT + '/cyclical/cycle.js');
  const S = require(OUT + '/cyclical/sim.js');
  // GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
  // zoom, aim and picture claims are at today's distances, so the spread is off here.
    require(OUT + '/cyclical/cosmology.js').SPREAD.on = false;
  const O = require(OUT + '/cyclical/dive.js');
  const K = require(OUT + '/knobs.js');
  const E = require(OUT + '/engine.js');
  const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
  S.AUTO.on = false;
  const SB = require(OUT + '/cyclical/sandbox.js');
  const palette = {};
  for (const name of E.DYES) {
    const m = TOKENS.match(new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`));
    palette[name] = E.pixel(parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16));
  }
  const v = K.parseValues(CYCLICAL_DEF, { theme: false, twinkle: 0, dust: 0 });
  const LEN = (v.minutes ?? 60) * 60000;
  const cycleNo = 1169;
  let t = C.CYCLE_EPOCH + cycleNo * LEN;
  S.CYCLICAL_CLOCK.now = () => t;
  S.CYCLICAL_CLOCK.perf = () => t;
  let seed = 7919;
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  const px = new Uint32Array(W * H);
  const draw = () => { e.step(s, v, env); e.render(s, v, px, palette, env); };
  // Cycle 1169 at age 39.4 billion years (0.6435 of it), then Luke's pace.
  t = C.CYCLE_EPOCH + cycleNo * LEN + Math.round(0.6435 * LEN);
  for (let j = 0; j < 8; j += 1) { t += 16; draw(); }
  s.cosmos.root.sandbox = { ...SB.CALM, on: true, clock: { ...SB.loadedClock(t, t, 1), speed: 61 } };
  let worst = 0;
  const shares = [];
  for (let i = 0; i < 90; i += 1) {
    t += 1000 / 30;
    draw();
    if (i < 12) continue;
    const rows = new Float64Array(H);
    let lit = 0;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (px[y * W + x] !== 0) { rows[y] += 1; lit += 1; }
    shares.push(Array.from({ length: (H - 20) / 2 + 1 }, (_, k) => rows.subarray(2 * k, 2 * k + 20).reduce((sum, n) => sum + n, 0) / lit));
  }
  // (Against what the same rows hold in the middle one of the run's pictures: a band is there for some of them, a knot of the web for all.)
  const middle = shares[0].map((_, k) => shares.map((one) => one[k]).sort((a, b) => a - b)[shares.length >> 1]);
  for (const one of shares) one.forEach((share, k) => { worst = Math.max(worst, share - middle[k]); });
  return worst;
}

if (process.argv[2] === '--plant') {
  console.log(busiest(process.argv[3]));
  process.exit(0);
}
const OUT = path.join(__dirname, 'omega-threadfield-out');
const real = busiest(OUT);
console.log(`the laid threads: 20 rows hold ${real.toFixed(3)} of the lit cells more than usual at most (limit ${LIMIT})`);
assert.ok(real < LIMIT, `a band: ${real.toFixed(3)} more of the lit cells in 20 rows (the laying read a half-built field)`);

// The plant: the laying reads the live field (the buffer that is rebuilt), as it did.
const PLANT = path.join(__dirname, 'omega-threadfield-plant');
fs.rmSync(PLANT, { recursive: true, force: true });
fs.cpSync(OUT, PLANT, { recursive: true });
const file = path.join(PLANT, 'backdrops', 'cyclical', 'darkmatter.js');
const text = fs.readFileSync(file, 'utf8');
// (Since SAME FOR ALL, 2026-12-25, each field is made in a buffer of its own and is not touched while it is read, so there is no copy to leave out: the plant lays from the one still being made, and takes away the guard that throws
// away what was laid from a field that has become another's.)
const FAULTS = [['behind ? field : fieldNext(cycle, field.bucket)', 'FIELDS.get(cycle)?.target ?? (behind ? field : fieldNext(cycle, field.bucket))'], ['own.source.field.bucket !== own.source.bucket', 'false']];
for (const [from] of FAULTS) assert.equal(text.split(from).length, 2, `the plant has something to break: ${from}`);
fs.writeFileSync(file, FAULTS.reduce((all, [from, to]) => all.replace(from, () => to), text));
// (a fresh process: the engine keeps state)
const { execFileSync } = require('node:child_process');
const planted = Number(execFileSync(process.execPath, [__filename, '--plant', PLANT], { encoding: 'utf8' }).trim().split('\n').pop());
console.log(`the plant (reads the live buffer): ${planted.toFixed(3)}`);
assert.ok(planted >= LIMIT, `the plant was not caught: ${planted.toFixed(3)} is under the limit`);
fs.rmSync(PLANT, { recursive: true, force: true });
console.log('check-omega-thread-field: ok');
