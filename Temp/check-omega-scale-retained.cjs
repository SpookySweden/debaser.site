// check-omega-scale-retained (Luke, 2026-12-12: "we also still get crazy transitions like this, i need the scale to be entirely
// retained", and again: "still noticing this"): inside a galaxy, no body changes its drawn size other than by the zoom and its
// own true size, and nothing appears or vanishes at a size jump.
// What he saw (cycle 1086, 02:53 to 03:02, his light-void settings, an UNLIT spiral): the hole at the heart drawn as a black disc
// in a 450 px ring, then, the view hardly moved, a 30 px orange ring. In a galaxy with no sun lit yet, `gas` (sim.ts renderStars)
// was true the moment the view's "seen from outside" fade (`wave`) was above 0 at all: it set the heart's knot to nothing and
// put the GRAND look out, in one frame (wave 0.000 to 0.001: the heart 14.9 cells to 3.4, the rings gone).
//
// How: a copy of app/lib with one probe per drawn body (sun, planet, the heart, a loose hole, the GRAND look of a hole, a far
// galaxy of the sky), each reporting its drawn radius in cells and where it is; compiled here, never shipped. Then his settings,
// the dive into unlit dot DOT at his moment, a notch at a time in across the heart's hand-over and back out, 90 frames after
// each notch, the clock running. Claims, frame to frame, for every body:
//   1. one on the screen keeps its own size: its drawn radius x its depth / focal changes by no more than RATIO a frame;
//   2. the camera does not jump: nothing on the screen comes nearer or goes farther by more than CAMERA in one frame;
//   4. the camera does not snap round: its facing turns at most TURN degrees in one frame (the walk only rolls the wheel);
//   3. none over 6 cells appears or vanishes with all of it on the screen (a galaxy of the sky fading in from black is there
//      once its colour shows).
// (A notch eases over many frames: an honest zoom never passes RATIO in one frame. A body coming in or going out at the edge,
// or one whose middle is off the screen, is free to.)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const SRC = path.join(REPO, 'Temp', 'scale-retained-src');
const OUT_DIR = path.join(REPO, 'Temp', 'scale-retained-out');

// The probed copy. Each anchor must be where it was: a missing one fails the check (the code moved; move the probe).
fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(SRC, 'app', 'lib'), { recursive: true });
const B = '(globalThis as any).__body?.';
function probe(file, list) {
  const dir = path.join(SRC, 'app/lib/backdrops/starfieldplus');
  const { pieces } = require('./omega-sim.cjs');
  for (const { anchor, nth = 0, text } of list) {
    // (sim.ts's anchors: in the one piece cut from it that has them.)
    const has = (file === 'sim.ts' ? pieces(dir) : [path.join(dir, file)]).filter((x) => fs.readFileSync(x, 'utf8').includes(anchor));
    assert.ok(has.length === 1, `the probe's anchor is in one file of ${file}'s: ${anchor} (found in ${has.length})`);
    const f = has[0];
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    const at = [];
    lines.forEach((l, i) => { if (l.includes(anchor)) at.push(i); });
    assert.ok(at.length > nth, `the probe's anchor is in ${file}: ${anchor} (found ${at.length})`);
    lines.splice(at[nth] + 1, 0, text);
    fs.writeFileSync(f, lines.join('\n'));
  }
}
probe('sim.ts', [
  { anchor: 'const farSys = rush ||', text: `  ${B}('state', 'st', wave, gas ? 1 : 0, camera.fx, camera.fy, camera.fz, state.visit !== null && state.visit.arrive < 1 ? 2 : 1);` },
  { anchor: '    holed.is = true;', text: `    ${B}('whole', hole.giant === true ? 'giant' : 'h' + state.holes.indexOf(hole), ((camera.focal * dark) / Math.max(1e-6, grand.distance)) * part, part, grand.hx, grand.hy, grand.distance, camera.focal);` },
  { anchor: 'const r = s.rad[n];', nth: 0, text: `      ${B}('sun', 's' + s.which[n], r, 0, s.sx[n], s.sy[n], s.depth[n], camera.focal);` },
  { anchor: 'if (s.kind[n] === 4) {', text: `      ${B}('heart', 'heart', Math.max(s.rad[n] * HEART_REACH, HEART_LEAST, state.heartKnot), state.heartKnot, s.sx[n], s.sy[n], s.depth[n], camera.focal);` },
  { anchor: 'const whole = hole === undefined', text: `      ${B}('hole', 'h' + s.which[n], s.rad[n], whole, s.sx[n], s.sy[n], s.depth[n], camera.focal);` },
  { anchor: 'const r = s.rad[n];', nth: 1, text: `    ${B}('planet', 'p' + s.system[n] + '.' + s.which[n] + '.' + s.kind[n], r, 0, s.sx[n], s.sy[n], s.depth[n], camera.focal);` },
]);
probe('galaxy.ts', [{ anchor: 'if (long < 1.5 || cx < -long', text: `    ${B}('far', 'f' + ((far as any).dot ?? -1), long, far.ink === undefined ? 255 : Math.max(far.ink & 255, (far.ink >>> 8) & 255, (far.ink >>> 16) & 255), cx, cy, depth, focal);` }]);
const lib = path.join(SRC, 'app', 'lib');
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });

const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { OMEGA_DEFAULT: CLASSIC } = require(OUT + '/cyclical/looks.js'); // the one default now (ONE LOOK); LUKE below overrides every setting that differed from the old CLASSIC
S.AUTO.on = false;

const [W, H] = [240, 135];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
palette.white = E.pixel(255, 255, 255);
const LUKE = { ...CLASSIC, theme: false, detail: 'high', cell: 6, minutes: 10, pbh: 'narrow', colours: 'mix', nebulae: 0, dust: 0 };
const DOT = Number(process.argv[2] ?? 5638);
// His moment: cycle 1086, 02:50 into it (ONE LIFETIME 10 MIN).
const T0 = C.CYCLE_EPOCH + 1086 * 600000 + 170000;
const RATIO = 1.25;
// Claims not yet held (coordinator, 2026-12-12: each lands as its own push; until then printed, not failed). camera: the
// snap turn rolling out from a planet (cyclical/road.ts turnCamera, by keptAt) and a hop between planets past its sun (roundSun).
// hop: a frame in a flight (a visit's arrive under 1) where the camera jumped or its facing turned over TURN: a hop between
// planets past its sun (roundSun, C). Out of a flight the facing is held (B: road.ts turnCamera from where the body is drawn).
const KNOWN = { hop: false };
const TURN = Number(process.env.SCALE_TURN || 10);
let mostTurn = 0, mostTurnAt = '';
const CAMERA = Number(process.env.SCALE_CAMERA || 1.25);
const jump = (a, b) => Math.max(Math.abs(a), Math.abs(b)) / Math.max(1e-9, Math.min(Math.abs(a), Math.abs(b)));
const BIG = 6;
const INKED = 24;
// (A galaxy of the sky popping in comes in bright at once; one fading in is dim the first frame it shows.)
const POPPED = 96;
const popped = (b) => b.kind !== 'far' || b.extra >= POPPED;

const bodies = [];
globalThis.__body = (kind, key, rad, extra, sx, sy, depth = 0, focal = 1) => { bodies.push({ kind, key: kind + ':' + key, rad, extra, sx, sy, depth, focal, own: (rad * depth) / focal }); };

let t = T0;
// (Every clock on the check's own, so a run is the same every time: the walk, GRAND's care for a slow frame, the aim.)
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
require(OUT + '/cyclical/aim-path.js').AIM_CLOCK.now = () => t;
require(OUT + '/starfieldplus/grand.js').CARE.now = () => t;
const v = K.parseValues(CYCLICAL_DEF, LUKE);
let seed = 7919 + DOT + 'light'.length;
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
  bodies.length = 0;
  e.step(s, v, env);
  px.fill(0);
  e.render(s, v, px, palette, env);
  const seen = new Map();
  for (const b of bodies) {
    // (A galaxy of the sky comes in by its colour, from black (`skyShown`): it is there once it shows.)
    if (b.kind === 'far' && b.extra < INKED) continue;
    const o = seen.get(b.key); if (!o || b.rad > o.rad) seen.set(b.key, b); }
  return seen;
};
// (The dark matter's opening is made a few ms a frame, as the real clock allows: made in full here, at once.)
require(OUT + '/cyclical/darkmatter.js').pourOf(s.cosmos.cycle, 1e9);
const at = S.dotAt(s.cosmos, DOT, env);
env.pointer.x = Math.min(W - 1, Math.max(0, at.x));
env.pointer.y = Math.min(H - 1, Math.max(0, at.y));
for (let j = 0; j < 6; j += 1) frame();
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) frame();
}
assert.equal(s.rung, 'galaxy', `rolled into dot ${DOT}'s galaxy`);
assert.equal(s.dot, DOT, `the dive went into dot ${DOT} (it went into ${s.dot})`);
assert.equal(s.phase?.place?.stage, 'unlit', `dot ${DOT}'s galaxy is UNLIT (it is ${s.phase?.place?.stage})`);
// (Its age held where it is: since THE LONG RED GLOW, 2026-12-22, a galaxy ages while you are in it, and in this walk's 156 seconds its suns would
// light. This holds the unlit one; its worlds, once lit, pass close by in the flights, which is a claim of its own: `hop` below.)
s.phase.life = null;

const overlaps = (b) => b.sx + b.rad > 0 && b.sx - b.rad < W && b.sy + b.rad > 0 && b.sy - b.rad < H;
const inside = (b) => b.sx - b.rad > 0 && b.sx + b.rad < W && b.sy - b.rad > 0 && b.sy + b.rad < H;
const fails = [];
const known = [];
const waves = [];
let prev = null, prevSt = null, frames = 0, notch = '';
// (Each flight's length in frames, for how much the closing cap lengthens them.)
const flights = [];
let flying = 0;
let started = false;
let prevVis = null;
// (The wheel's own change to the zoom, between frames, is not a frame's move: what the frame then does with it is.)
// (Nor what the action itself sets the zoom drawn to: a jump there is caught by what is drawn, claims 1 to 3.)
const acted = () => { if (prevVis && s.galaxy?.visit === prevVis.at) Object.assign(prevVis, { zoom: prevVis.at.zoom, shown: prevVis.at.shown }); };
function watch(n) {
  for (let j = 0; j < n; j += 1) {
    const cur = frame();
    frames += 1;
    const st = cur.get('state:st');
    cur.delete('state:st');
    if (st) waves.push(st.rad);
    const breaks = [];
    let turned = 0;
    if (prev) {
      const where = `${notch} frame ${j} (wave ${(st?.rad ?? -1).toFixed(3)})`;
      if (st && prevSt) {
        const dot = st.sx * prevSt.sx + st.sy * prevSt.sy + st.depth * prevSt.depth;
        turned = (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
        if (turned > mostTurn) [mostTurn, mostTurnAt] = [turned, where];
        if (turned > TURN) breaks.push(`4. the camera's facing turned ${turned.toFixed(1)} degrees in one frame, ${st.focal > 1 ? 'in a flight' : 'out of a flight'}, ${where}`);
      }
      for (const [key, b] of cur) {
        const a = prev.get(key);
        if (!a) {
          if (b.rad > BIG && inside(b) && popped(b)) breaks.push(`3. ${key} appeared at ${b.rad.toFixed(1)} cells, ${where}`);
          continue;
        }
        if (Math.max(a.rad, b.rad) <= 2 || !(overlaps(a) || overlaps(b))) continue;
        const drawn = `${key} drawn ${a.rad.toFixed(1)} -> ${b.rad.toFixed(1)} cells`;
        if (jump(a.own, b.own) > RATIO) breaks.push(`1. ${drawn}, its own size ${a.own.toPrecision(3)} -> ${b.own.toPrecision(3)} in one frame, ${where}`);
        else if (jump(a.depth, b.depth) > CAMERA) breaks.push(`2. ${drawn}, ${a.depth.toPrecision(3)} -> ${b.depth.toPrecision(3)} away in one frame, ${where}`);
      }
      for (const [key, a] of prev) if (!cur.has(key) && a.rad > BIG && inside(a) && popped(a)) breaks.push(`3. ${key} vanished at ${a.rad.toFixed(1)} cells, ${where}`);
    }
    // (A frame where the camera jumped: every break in it is the jump's, a body held at its most drawn size included.)
    // (A flight's first frame, flown on purpose from the check as EDIT's FOLLOW does, is held as every frame after it (M1: it
    // turned to its body at once, up to 85 degrees).)
    if (started) { started = false; for (let i = 0; i < breaks.length; i += 1) breaks[i] = `start: ${breaks[i]}`; }
    // 5. M1: the zoom drawn never goes past where the wheel set it (in OMEGA one easing, no spring's overshoot).
    const vis = s.galaxy?.visit ?? null;
    if (vis && prevVis && vis === prevVis.at && vis.zoom === prevVis.zoom && vis.shown > 0 && prevVis.shown > 0) {
      const [a, b] = [Math.log(prevVis.shown / vis.zoom), Math.log(vis.shown / vis.zoom)];
      if (a * b < 0 && Math.abs(b) > 1e-3) breaks.push(`5. the zoom drawn went ${((Math.exp(Math.abs(b)) - 1) * 100).toFixed(1)}% past where the wheel set it, ${notch} frame ${j}`);
    }
    // 6. M1: the zoom drawn moves at most 1.2x a frame however hard the wheel is flung (the rest follows on). (Not where the
    // road or the dive set the zoom afresh from where the camera already is, in the frame: that moves nothing drawn.)
    if (vis && prevVis && vis === prevVis.at && vis.zoom === prevVis.zoom && vis.shown > 0 && prevVis.shown > 0) {
      const moved = Math.exp(Math.abs(Math.log(vis.shown / prevVis.shown)));
      if (moved > 1.2 + 1e-6) breaks.push(`6. the zoom drawn moved ${moved.toFixed(3)}x in one frame, ${notch} frame ${j}`);
    }
    prevVis = vis ? { at: vis, zoom: vis.zoom, shown: vis.shown } : null;
    // (A frame in a flight where the camera jumped or snapped round: every break in it is the hop's.)
    if (st?.focal > 1 && (turned > TURN || breaks.some((b) => b.startsWith('2.')))) (KNOWN.hop ? known : fails).push(...breaks);
    else fails.push(...breaks);
    prev = cur;
    if (st) prevSt = st;
    if (st?.focal > 1) flying += 1;
    else if (flying > 0) { flights.push(`${flying} (${notch})`); flying = 0; }
  }
}
watch(30);
for (let k = 0; k < 18; k += 1) { notch = `in ${k + 1}`; e.action(s, 'wheel-in', v, env); acted(); watch(90); }
for (let k = 0; k < 10; k += 1) { notch = `out ${k + 1}`; e.action(s, 'wheel-out', v, env); acted(); watch(90); }
// Flights to a planet of another system, as from the chart: past suns and planets, the hop roundSun makes (C). The 15 nearest
// systems with planets, each flown to its end, one after another (before M1 the 2nd, 4th and 11th were all green on main while
// the 15 turned the view 89 to 97 degrees in a frame on four of them, passing the planet flown to close by, sideways).
const SIM = require(OUT + '/starfieldplus/sim.js');
const g = s.galaxy;
const near = g.systems.map((sy, k) => ({ k, d: Math.hypot(sy.x - g.camera.x, sy.y - g.camera.y, sy.z - g.camera.z), n: sy.planets.length })).filter((o) => o.n > 0).sort((a, b) => a.d - b.d);
const flown = [];
for (let i = 0; i < 15; i += 1) {
  const k = near[i].k;
  notch = `flight to system ${k}`;
  SIM.goTo(g, k, O.galaxyValues(s, v), 0);
  started = true;
  const before = flights.length;
  for (let n = 0; n < 12 && g.visit.arrive < 1; n += 1) watch(60);
  watch(2);
  flown.push(`${k} (${near[i].d.toFixed(0)} off): ${g.visit.arrive >= 1 && flights.length > before ? 'there' : 'NOT THERE'}`);
}
// M1: a fling at the last planet flown to (a trackpad or a free-spinning wheel sends many rolls at once): 8 out at once, then 8
// in. Each roll is 1.25x, so 8 are 6x: eased alone, the first frame moved 1.34x; capped, never more than 1.2x a frame.
const zoomFrom = g.visit.zoom;
notch = 'fling out';
for (let n = 0; n < 8; n += 1) e.action(s, 'wheel-out', v, env);
acted();
const flungOut = g.visit.zoom / zoomFrom;
watch(120);
notch = 'fling in';
const pointerWas = env.pointer;
env.pointer = null;
for (let n = 0; n < 8; n += 1) e.action(s, 'wheel-in', v, env);
acted();
env.pointer = pointerWas;
watch(120);
console.log(`  the fling: 8 rolls out at once moved the wheel's zoom ${flungOut.toFixed(2)}x`);
assert.ok(Math.abs(Math.log(flungOut)) > Math.log(1.5), `the fling out moved the wheel's zoom far enough to prove the cap (${flungOut.toFixed(2)}x)`);
// (The walk must cross the hand-over both ways, or it proves nothing.)
const inner = waves.filter((w) => w === 0).length, outer = waves.filter((w) => w > 0 && w < 1).length;
console.log(`  dot ${DOT} (unlit), ${frames} frames, 18 notches in and 10 out: inside (wave 0) ${inner} frames, in between ${outer}; ${fails.length} breaks of scale`);
console.log(`  flights, frames each: ${flights.join(', ') || 'none'}`);
console.log(`  flown to: ${flown.join(', ')}`);
console.log(`  the most the facing turned in a frame: ${mostTurn.toFixed(2)} degrees, ${mostTurnAt}`);
if (known.length > 0) console.log(`  KNOWN, not failed yet (${known.length}): ${known.slice(0, Number(process.env.SCALE_SHOW || 6)).join(' | ')}`);
assert.ok(inner > 30 && outer > 30, `the walk crosses the heart's hand-over (wave 0: ${inner} frames, between: ${outer})`);
assert.ok(flown.every((x) => x.endsWith('there') && !x.endsWith('NOT THERE')), `every flight got there: ${flown.join(', ')}`);
assert.equal(fails.length, 0, `${fails.length} breaks of scale; the first: ${fails.slice(0, Number(process.env.SCALE_SHOW || 6)).join(' | ')}`);
console.log('check-omega-scale-retained: inside an unlit galaxy, across the heart and back, no body jumps in size or pops in or out');
