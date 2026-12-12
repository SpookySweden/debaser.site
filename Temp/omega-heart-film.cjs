#!/usr/bin/env node
/*
 * THE FILM AND THE METER for CYCLICAL OMEGA's dive (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\DIVE.md, part 6).
 *
 * Luke, 2026-12-11: "the zoom into a galaxy function and zooming out are both really buggy rn, the universe overlay glitches and
 * appears at times it should not and sometimes both are visible at once ... like you pick a spot and you really feel yourself
 * going to it". Neat rolls passed our earlier drives; he rolls like a person. This rolls like a person, in plain node (no browser,
 * no server), through the engine's own TypeScript, draws EVERY frame, and measures it. It fails, saying where and when.
 *
 *   node scripts/omega-dive-film.cjs                          this worktree
 *   node scripts/omega-dive-film.cjs --root <worktree>        another worktree (its app/lib/backdrops)
 *   node scripts/omega-dive-film.cjs --commit <ref>           any commit or branch (its app/lib is taken out with git archive)
 *   --strip <file.png>     the film: a frame every second roll, the pointer a yellow cross, the picked thing a cyan box, a red
 *                          border where a rule broke (default: Temp/omega-dive-strip.png)
 *   --scenarios a,b,...    steady flick turns wander glide empty esc tab resize (default: all)
 *   --dots N               how many galaxies to dive (one of each stage first: default 3)
 *   --plant <name>         a fault put in on purpose (the check proves each is caught): drop-rolls, step, jump, both, veil, flash, oval
 *   --json <file>          every frame's numbers
 *   --all                  every break of a rule, not only the first
 *   --w 240 --h 135        the room, in cells
 *
 * Measured every frame: where the picked thing is against the pointer; its size step a roll; the share of lit cells that changed;
 * which painters drew (web, galaxy, veil: found from the calls the engine makes, nothing added to it); rolls dropped; the picked
 * body's hue; the colours round it. Rules (DIVE.md parts 1 and 2, as numbers): FOLLOW within 2 cells; STEP 1.25 a roll; JUMP at most 12% of lit cells
 * changed a frame; DROPPED 0; LAYERS never both web and galaxy but in the one band (web under the galaxy, p 0.75 and over, none
 * of it on the way in or out by a clock); VEIL never; CLOCK: no hand-over run by steps; COLOUR: the colours in its box change
 * at the switch no more than between the frames round it (or an eighth; --colours lists every switch). Hue jumps are a warning only (Luke: yellow
 * to white is allowed).
 * What it cannot see: the page (the canvas scaled up, the worker's real pace, frames dropped by a slow machine, the real pointer
 * and wheel events' timing, WebGL), the sky's deepest stretches (a sun's or a planet's close-up are located only while STARFIELD
 * lists the sun as a far star), and anything only a person judges as ugly: the strip is for that.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const REPO = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : fallback;
};
const flag = (name) => argv.includes(`--${name}`);
const W = Number(opt('w', 240));
const H = Number(opt('h', 135));
const PLANT = opt('plant', '');
const WEB_ONLY = flag('web');
const TOL = { follow: Number(opt('follow', 2)), step: Number(opt('step', 0.015)), jump: Number(opt('jump', 0.12)), rest: Number(opt('rest', 0.12)), colour: Number(opt('colour', 0.12)) };

/* ------------------------------------------------------------------ the tree to film */
// (HEART film: a temp copy of app/lib, with where the giant hole was drawn read out of starfieldplus/sim.ts.)
const ROOT = (() => {
  const dir = path.join(os.tmpdir(), 'omega-heart-film-' + Date.now());
  fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(dir, 'app', 'lib'), { recursive: true });
  const f = path.join(dir, 'app/lib/backdrops/starfieldplus/sim.ts');
  let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const put = (a, b) => { if (s.split(a).length !== 2) throw new Error('sim.ts: not once: ' + a); s = s.replace(a, () => b); };
  put('  let heartsSeen = 0;\n', '  let heartsSeen = 0;\n  heartAt.x = NaN;\n  heartAt.y = NaN;\n');
  put('      grand.drawn = true;\n', '      grand.drawn = true;\n      heartAt.x = g.hx;\n      heartAt.y = g.hy;\n');
  put('export const FAR_PICK = 3;\n', 'export const FAR_PICK = 3;\nexport const heartAt = { x: NaN, y: NaN };\n');
  fs.writeFileSync(f, s);
  return dir;
})();
const HEART_PLANT = 0;
const OUT = path.join(ROOT, 'app', 'lib', 'backdrops');
const ts = require(require.resolve('typescript', { paths: [REPO] }));

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const O = loadTs(path.join(OUT, 'cyclical/dive.ts'));
const S = loadTs(path.join(OUT, 'cyclical/sim.ts'));
const C = loadTs(path.join(OUT, 'cyclical/cycle.ts'));
const K = loadTs(path.join(OUT, 'knobs.ts'));
const SP = loadTs(path.join(OUT, 'starfieldplus/sim.ts'));
const E = loadTs(path.join(OUT, 'engine.ts'));
// (The stage veil, in the trees that still have one.)
const VEIL = fs.existsSync(path.join(OUT, 'cyclical/veil.ts')) ? loadTs(path.join(OUT, 'cyclical/veil.ts')) : { mixVeil: () => 0 };
const { CYCLICAL_DEF } = loadTs(path.join(OUT, 'cyclical/def.ts'));
S.AUTO.on = false;
// The machine's own timer, pinned: the dive's work ahead, its rooms, STARFIELDPLUS's care and the aim's path all read one, and a
// busy machine would film a different dive. Each reading is a fixed tick later than the one before, so the same work is done
// whatever else the machine is doing.
const PERF_TICK = 0.25;
let perfAt = 0;
const perf = () => (perfAt += PERF_TICK);
S.CYCLICAL_CLOCK.perf = perf;
loadTs(path.join(OUT, 'starfieldplus/grand.ts')).CARE.now = perf;
if (fs.existsSync(path.join(OUT, 'cyclical/aim-path.ts'))) loadTs(path.join(OUT, 'cyclical/aim-path.ts')).AIM_CLOCK.now = perf;
const engine = O.omegaEngine;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });

/* ------------------------------------------------------------------ which painters drew (found from the calls, nothing added) */
const seen = { web: 0, galaxy: 0, veilMixed: 0, veilPaint: 0 };
let cur = null; // { state, screen }
{
  const webRender = S.cyclicalEngine.render;
  S.cyclicalEngine.render = (state, v, pixels, pal, env) => {
    if (cur !== null && state === cur.state.cosmos) {
      if (pixels === cur.screen || pixels === cur.state.under) seen.web += 1;
      else if (pixels === cur.state.veil) seen.veilPaint += 1;
    }
    return webRender(state, v, pixels, pal, env);
  };
  const galaxyRender = SP.starfieldplusEngine.render;
  SP.starfieldplusEngine.render = (state, v, pixels, pal, env) => {
    if (cur !== null && pixels === cur.screen) seen.galaxy += 1;
    return galaxyRender(state, v, pixels, pal, env);
  };
  const mix = VEIL.mixVeil;
  VEIL.mixVeil = (pixels, veil, share, w) => {
    if (share > 0) seen.veilMixed += 1;
    return mix(pixels, veil, share, w);
  };
}

/* ------------------------------------------------------------------ small helpers */
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const nearOn = (d, span) => d - span * Math.round(d / span);
const LENGTH = 60 * 60_000;
const T0 = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const DT = 1000 / 60;
const hueOf = (p) => {
  const r = (p & 255) / 255, g = ((p >> 8) & 255) / 255, b = ((p >> 16) & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 0.18 || mx < 0.2) return null;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h * 60) % 360 + 360) % 360;
};
const near180 = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/* ------------------------------------------------------------------ one galaxy's film */
function makeRun(dotPick, scenarioSeed) {
  const rand = rng(scenarioSeed);
  const run = { rand, now: T0, frames: [], rolls: [], pickDot: -1, tag: '', scenario: '', lastRoll: -999, dragUntil: -999, holdPointer: true };
  const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random: rand };
  run.env = env;
  const clockNow = () => run.now;
  S.CYCLICAL_CLOCK.now = clockNow;
  run.state = engine.init(env, values);
  run.screen = new Uint32Array(W * H);
  run.prev = new Uint32Array(W * H);
  run.hasPrev = false;
  run.frame = 0;
  run.rollCount = 0;
  run.resetState = () => {
    run.state = engine.init(env, values);
    run.hasPrev = false;
  };
  return run;
}

/** Where the picked thing is on the screen right now, for each layer that shows it (cells), or []. */
function locate(run) {
  const { state, env } = run;
  const out = [];
  const cosmos = state.cosmos;
  if (run.pickDot < 0) return out;
  // (HEART: the giant hole, while the visit is the heart's and it is drawn; not while GRAND's sunk view moves it, (a) above.)
  if (run.heart && state.rung === 'galaxy' && state.galaxy?.visit?.heart !== undefined) {
    if (Number.isFinite(SP.heartAt.x) && heartSunk(state.galaxy) <= 0.5) out.push({ kind: 'giant hole', x: SP.heartAt.x + HEART_PLANT, y: SP.heartAt.y });
    return out;
  }
  const webAt = () => S.dotAt(cosmos, run.pickDot, env);
  if (state.rung === 'cosmos' || state.galaxy === null) {
    out.push({ kind: 'web dot', ...webAt() });
    return out;
  }
  if (seen.web > 0 && state.rung !== 'galaxy') out.push({ kind: 'web dot', ...webAt() });
  const galaxy = state.galaxy;
  const visit = galaxy.visit;
  if (seen.galaxy === 0) return out;
  const off = visit && visit.off ? (Array.isArray(visit.off) ? { x: visit.off[0], y: visit.off[1] } : visit.off) : { x: 0, y: 0 };
  let far = Infinity;
  try {
    far = visit ? SP.zoomMost(galaxy, visit, O.galaxyValues(state, values)) : Infinity;
  } catch {
    /* not asked of a galaxy that has no far end yet */
  }
  if (visit === null || visit === undefined || visit.planet < 0 && visit.shown >= far * 0.5) out.push({ kind: 'galaxy middle', x: env.w / 2 + off.x, y: env.h / 2 + off.y });
  else if (visit && SP.farStarsDrawn) {
    const hit = SP.farStarsDrawn().find((s) => s[0] === visit.system);
    if (hit) out.push({ kind: 'followed sun', x: hit[1], y: hit[2] });
  }
  return out;
}

/** The depth, one number: the web's zoom; in a galaxy 48 x far / shown. asked: where the wheel has set it going. */
function depthOf(state) {
  const galaxy = state.galaxy;
  if (state.rung === 'cosmos' || galaxy === null) return { shown: S.seenZoom(state.cosmos), asked: (state.cosmos.root.camTo.z * S.seenZoom(state.cosmos)) / state.cosmos.root.cam.z, kind: 'web' };
  const visit = galaxy.visit;
  if (state.rung !== 'galaxy' || !visit || visit.planet >= 0 || visit.arrive < 1) return { shown: S.ZOOM.most, asked: S.ZOOM.most, kind: state.rung === 'galaxy' ? 'galaxy-flight' : 'handover' };
  const far = SP.zoomMost(galaxy, visit, O.galaxyValues(state, values));
  return { shown: (S.ZOOM.most * far) / visit.shown, asked: (S.ZOOM.most * far) / visit.zoom, kind: 'galaxy' };
}

function signature(state) {
  const v = state.galaxy && state.galaxy.visit;
  return JSON.stringify([state.rung, state.dot, state.cosmos.root.camTo.z.toFixed(4), v ? [v.zoom.toFixed(4), v.system, v.planet, v.arrive] : null]);
}

/* ------------------------------------------------------------------ the planted faults (the check proves each is caught) */
function plantAfterAction(run, how) {
  const { state } = run;
  if (PLANT === 'step' && (how === 'wheel-in' || how === 'wheel-out')) {
    // The wheel steps 1.1 times too far.
    const k = how === 'wheel-in' ? 1.1 : 1 / 1.1;
    if (state.rung === 'cosmos') {
      const t = state.cosmos.root.camTo;
      t.z = Math.min(S.ZOOM.most, Math.max(1, t.z * k));
    } else if (state.galaxy && state.galaxy.visit && state.rung === 'galaxy') state.galaxy.visit.zoom /= k;
  }
  if (PLANT === 'jump' && how === 'wheel-in' && state.rung === 'cosmos' && state.cosmos.root.camTo.z > 4) {
    // The web is nudged off so the picked galaxy slips from under the pointer (what a dive to the middle does).
    state.cosmos.root.camTo = { ...state.cosmos.root.camTo, x: state.cosmos.root.camTo.x + 0.3 };
    state.cosmos.root.cam = { ...state.cosmos.root.cam, x: state.cosmos.root.cam.x + 0.3 };
  }
}
function plantedAction(run, how) {
  if (PLANT === 'drop-rolls' && run.rollCount % 5 === 4) return false;
  return true;
}
function plantAfterRender(run) {
  const { state, screen } = run;
  if (PLANT === 'both' && state.rung === 'cosmos' && state.cosmos.root.cam.z > 10) {
    // Another picture drawn over the web where it must not be.
    run.plantGalaxy ??= O.galaxyOf(1, run.env);
    SP.starfieldplusEngine.render(run.plantGalaxy, O.galaxyValues(state, values), screen, palette, run.env);
  }
  if (PLANT === 'veil' && run.frame % 3 === 0) {
    VEIL.mixVeil(screen, screen.slice(), 0.5, run.env.w);
  }
  if (PLANT === 'flash' && run.frame % 97 === 5) for (let i = 0; i < screen.length; i += 2) screen[i] = screen[i] === 0 ? E.pixel(200, 200, 200) : 0;
}

/* ------------------------------------------------------------------ stepping and measuring */
/** Whether a cell is another thing's now: lit or not, or of another colour. (Brighter or dimmer alone is the eye opening, not a cut.) */
function differs(a, b) {
  if (a === b) return false;
  if (a === 0 || b === 0) return true;
  const most = (p) => Math.max(p & 255, (p >> 8) & 255, (p >> 16) & 255);
  const [ma, mb] = [most(a), most(b)];
  for (const k of [0, 8, 16]) if (Math.abs(((a >> k) & 255) / ma - ((b >> k) & 255) / mb) > 0.15) return true;
  return false;
}
/**
 * The colours in the picked galaxy's box (its oval and half as much again round it), counted: lit cells by colour, six steps a
 * channel against the brightest, so a thing only brighter or dimmer is the same colour.
 */
function coloursIn(screen, w, h, at, half) {
  const counts = new Int32Array(217);
  for (let y = Math.max(0, Math.round(at.y - half)); y <= Math.min(h - 1, Math.round(at.y + half)); y += 1)
    for (let x = Math.max(0, Math.round(at.x - half)); x <= Math.min(w - 1, Math.round(at.x + half)); x += 1) {
      const p = screen[y * w + x];
      const c = [p & 255, (p >> 8) & 255, (p >> 16) & 255];
      const most = Math.max(...c);
      if (most < 64) continue;
      const [r, g, b] = c.map((v) => Math.round((v / most) * 5));
      counts[r * 36 + g * 6 + b] += 1;
      counts[216] += 1;
    }
  return counts;
}
/** How much of the colours is another's, 0 to 1. */
function coloursMoved(a, b) {
  let moved = 0;
  for (let k = 0; k < 216; k += 1) moved += Math.abs(a[k] - b[k]);
  return moved / Math.max(1, a[216] + b[216]);
}
function frame(run, extra = {}) {
  const { state, env, screen, prev } = run;
  cur = { state, screen };
  run.now += DT;
  seen.web = seen.galaxy = seen.veilMixed = seen.veilPaint = 0;
  engine.step(state, values, env);
  // (The galaxy aimed at left an oval to the last: what its own sky on the web is there to stop.)
  if (PLANT === 'oval') state.stand = null;
  screen.fill(0);
  engine.render(state, values, screen, palette, env);
  plantAfterRender(run);
  const depth = depthOf(state);
  const where = locate(run);
  // cells
  let lit = 0, changed = 0;
  if (run.hasPrev) {
    for (let i = 0; i < screen.length; i += 1) {
      const a = screen[i] & 0xffffff, b = prev[i] & 0xffffff;
      if (a !== 0 || b !== 0) {
        lit += 1;
        if (differs(a, b)) changed += 1;
      }
    }
  }
  // the picked body's hue: lit cells within 4 cells of where it is drawn
  let hue = null;
  if (where.length > 0) {
    const w0 = where[where.length - 1];
    let sx = 0, sy = 0, n = 0;
    for (let y = Math.max(0, Math.round(w0.y) - 4); y <= Math.min(env.h - 1, Math.round(w0.y) + 4); y += 1)
      for (let x = Math.max(0, Math.round(w0.x) - 4); x <= Math.min(env.w - 1, Math.round(w0.x) + 4); x += 1) {
        const h = hueOf(screen[y * env.w + x]);
        if (h !== null) {
          sx += Math.cos((h * Math.PI) / 180);
          sy += Math.sin((h * Math.PI) / 180);
          n += 1;
        }
      }
    if (n > 0) hue = (((Math.atan2(sy, sx) * 180) / Math.PI) + 360) % 360;
  }
  const p = env.pointer;
  const rec = {
    i: run.frame,
    scenario: run.scenario,
    tag: run.tag,
    roll: run.rollCount,
    sinceRoll: run.frame - run.lastRoll,
    rung: state.rung,
    // (Whether the web was stepped this frame: OMEGA steps it every second frame, outside a galaxy. Undefined on older trees.)
    webStep: typeof state.odd === 'boolean' ? state.rung !== 'galaxy' && state.odd : undefined,
    fade: state.fade,
    web: seen.web,
    galaxy: seen.galaxy,
    stand: state.rung !== 'galaxy' && O.standShare ? O.standShare(state) : 0,
    veil: seen.veilMixed,
    depth: depth.shown,
    depthKind: depth.kind,
    where: where.map((w) => ({ kind: w.kind, x: w.x, y: w.y, dist: Math.hypot(w.x - p.x, w.y - p.y) })),
    pointer: { x: p.x, y: p.y },
    lit,
    changed: lit > 0 ? changed / lit : 0,
    changedCells: changed,
    hue,
    colours: where.length > 0 ? coloursIn(screen, env.w, env.h, where[where.length - 1], 4 + 1.5 * (run.pickDot >= 0 ? S.smudgeRadius(Math.min(S.ZOOM.most, depth.shown), S.traitsOf(state.cosmos.cycle)[run.pickDot]) : 0)) : null,
    mine: state.rung !== 'galaxy' || state.dot === run.pickDot,
    first: !run.hasPrev,
    dragging: run.frame < run.dragUntil,
    held: run.holdPointer,
    oval: run.pickDot >= 0 ? S.smudgeRadius(Math.min(S.ZOOM.most, depth.shown), S.traitsOf(state.cosmos.cycle)[run.pickDot]) : 0,
    planet: state.rung === 'galaxy' && (state.galaxy?.visit?.planet ?? -1) >= 0,
    band: state.rung === 'galaxy' && state.galaxy && state.galaxy.visit ? bandP(state) : null,
    skipJump: extra.skipJump === true || run.skipNext === true || run.preHeart === true,
  };
  run.skipNext = false;
  run.frames.push(rec);
  prev.set(screen);
  run.hasPrev = true;
  run.frame += 1;
  return rec;
}
function bandP(state) {
  const visit = state.galaxy.visit;
  try {
    return visit.shown / SP.zoomMost(state.galaxy, visit, O.galaxyValues(state, values));
  } catch {
    return null;
  }
}
function steps(run, n, extra) {
  for (let k = 0; k < n; k += 1) frame(run, extra);
}
function roll(run, how, gap) {
  const { state, env } = run;
  // --web: the web's own stretch only (no roll goes in past 70% of the web's deepest zoom): the baseline the plants are judged on.
  if (WEB_ONLY && how === 'wheel-in' && state.rung === 'cosmos' && state.cosmos.root.camTo.z >= S.ZOOM.most * 0.7) {
    run.lastRoll = run.frame;
    steps(run, gap);
    return;
  }
  const before = depthOf(state);
  const sigBefore = signature(state);
  const rungBefore = state.rung;
  run.lastRoll = run.frame;
  const ok = plantedAction(run, how);
  if (ok) engine.action(state, how, values, env);
  plantAfterAction(run, how);
  const after = depthOf(state);
  const sigAfter = signature(state);
  const log = { scenario: run.scenario, tag: run.tag, n: run.rollCount, how, frame: run.frame, rungBefore, rungAfter: state.rung, before, after, dropped: false, why: '', heartWheel: state.rung === 'galaxy' && state.galaxy?.visit?.heart !== undefined, ratio: null, expected: how === 'wheel-in' ? 1.25 : 1 / 1.25 };
  if ((rungBefore === 'in' || rungBefore === 'out') && sigBefore === sigAfter) {
    log.dropped = true;
    log.why = `rolled while the hand-over (${rungBefore}) was running; the roll was ignored`;
  } else if (sigBefore === sigAfter && rungBefore === 'cosmos' && ((how === 'wheel-in' && before.asked < S.ZOOM.most * 0.999) || (how === 'wheel-out' && before.asked > 1.001))) {
    log.dropped = true;
    log.why = `a roll ${how === 'wheel-in' ? 'in' : 'out'} in the web did nothing (zoom ${before.asked.toFixed(1)})`;
  } else if (sigBefore === sigAfter && rungBefore === 'galaxy' && state.galaxy && state.galaxy.visit && state.galaxy.visit.planet < 0 && how === 'wheel-out') {
    log.dropped = true;
    log.why = 'a roll out inside the galaxy did nothing (a pause)';
  }
  if (before.kind === after.kind && before.kind !== 'handover' && before.kind !== 'galaxy-flight' && before.asked > 0) {
    const interior = after.asked < S.ZOOM.most * 0.999 && after.asked > 1.001 && before.asked < S.ZOOM.most * 0.999 && before.asked > 1.001;
    // (Over what is shown, so a roll that goes to another thing, nearer or farther off, is measured by its step alone; one held at the nearest there is has none.)
    const held = before.kind === 'galaxy' && how === 'wheel-in' && SP.zoomLeast && state.galaxy?.visit && state.galaxy.visit.zoom <= SP.zoomLeast(state.galaxy, state.galaxy.visit, O.galaxyValues(state, values)) * 1.0001;
    if ((interior || before.kind === 'galaxy') && !held) log.ratio = after.asked / after.shown / (before.asked / before.shown);
  }
  run.rolls.push(log);
  run.rollCount += 1;
  steps(run, gap);
}
function movePointer(run, x, y) {
  run.env.pointer.x = Math.min(W - 1, Math.max(0, x));
  run.env.pointer.y = Math.min(H - 1, Math.max(0, y));
}

/* ------------------------------------------------------------------ picking the galaxy, the pointer on it */
function pickDots(count) {
  const run = makeRun(null, 99);
  const cosmos = run.state.cosmos;
  engine.step(run.state, values, run.env);
  const view = S.viewAt(W, H, cosmos.root.cam);
  const found = new Map();
  const target = { x: W * 0.7, y: H * 0.3 };
  for (let d = 0; d < cosmos.cycle.matter.n; d += 1) {
    if (cosmos.rails.matterIn[d] === 1) continue;
    const mid = S.cellToUniverse(view, W / 2, H / 2);
    const x = nearOn(cosmos.rails.matterX[d] - mid.x, view.ws / view.s) * view.s + W / 2;
    const y = nearOn(cosmos.rails.matterY[d] - mid.y, view.hs / view.s) * view.s + H / 2;
    if (x < W * 0.1 || x > W * 0.9 || y < H * 0.1 || y > H * 0.9) continue;
    let stage;
    try {
      stage = O.dotPlace(cosmos, d, values).stage;
    } catch {
      continue;
    }
    // Lone dots only: no other galaxy within 6 cells at the start.
    let alone = true;
    for (let e = 0; e < cosmos.cycle.matter.n && alone; e += 1) {
      if (e === d || cosmos.rails.matterIn[e] === 1) continue;
      if (Math.hypot(nearOn(cosmos.rails.matterX[e] - cosmos.rails.matterX[d], 1e9), 0) < 0) alone = false;
    }
    const dist = Math.hypot(x - target.x, y - target.y);
    const best = found.get(stage);
    if (!best || dist < best.dist) found.set(stage, { dot: d, x, y, stage, dist });
  }
  const order = ['unlit', 'swallowed', 'burning', 'young', 'fading', 'spent'];
  return order.map((s) => found.get(s)).filter(Boolean).slice(0, count);
}

/* ------------------------------------------------------------------ the scenarios: a person rolling */
const GR = loadTs(path.join(OUT, 'starfieldplus/grand.ts'));
const STRUCT = loadTs(path.join(OUT, 'cyclical/structure.ts'));
/** How far GRAND's sunk view moves the giant hole down the screen now, in cells (grand.ts `sunk`, as sim.ts aims with it). */
function heartSunk(galaxy) {
  const hole = galaxy.visit.heart, cam = galaxy.camera;
  return GR.sunk(GR.grandRadius(hole.r), Math.hypot(hole.x - cam.x, hole.y - cam.y, hole.z - cam.z), cam.focal, galaxy.h);
}
const SCENARIOS = {
  // HEART: into the galaxy, TO THE HEART, the pointer on the giant hole; 20 in, a rest, out steadily till the web and 6 more.
  heart(run) {
    run.holdPointer = false;
    run.preHeart = true;
    for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 7);
    steps(run, 90);
    engine.action(run.state, STRUCT.TO_HEART, values, run.env);
    let n = 0;
    for (; n < 1200 && !(run.state.galaxy?.visit?.heart !== undefined && run.state.galaxy.visit.arrive >= 1); n += 1) steps(run, 1);
    steps(run, 60);
    const v = run.state.galaxy?.visit;
    if (!(v?.heart !== undefined && v.arrive >= 1) || !Number.isFinite(SP.heartAt.x)) {
      console.log(`  heart ${run.tag}: no giant hole to go to (a dwarf, or none drawn): not filmed`);
      return;
    }
    movePointer(run, SP.heartAt.x, SP.heartAt.y);
    run.heart = true;
    run.preHeart = false;
    run.holdPointer = true;
    steps(run, 2);
    for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 7);
    steps(run, 90);
    let past = -1;
    for (let k = 0; k < 120 && (past < 0 || k - past < 6); k += 1) {
      roll(run, 'wheel-out', 7);
      if (past < 0 && run.state.rung === 'cosmos') past = k;
      if (k % 5 === 4 || k === past) {
        const w = locate(run)[0];
        const vv = run.state.galaxy?.visit;
        const sunkBy = vv?.heart !== undefined && run.state.rung === 'galaxy' ? heartSunk(run.state.galaxy) : 0;
        console.log(`  heart ${run.tag} out ${k + 1}: ${run.state.rung}${vv?.heart !== undefined ? `, the heart's zoom ${vv.zoom.toFixed(2)}, sunk ${sunkBy.toFixed(1)}` : ''}; ${w ? `${w.kind} ${Math.hypot(w.x - run.env.pointer.x, w.y - run.env.pointer.y).toFixed(1)} cells off` : 'nothing located'}`);
      }
    }
    steps(run, 60);
  },
  // The pointer held where the galaxy is; 75 in at 8 a second, 2 s rest, 75 out.
  steady(run) {
    for (let k = 0; k < 75; k += 1) roll(run, 'wheel-in', 7);
    steps(run, 120);
    for (let k = 0; k < 75; k += 1) roll(run, 'wheel-out', 7);
    steps(run, 60);
  },
  // 30 in in half a second, a turn-round every 10 rolls, 30 out as fast.
  flick(run) {
    for (let k = 0; k < 30; k += 1) roll(run, 'wheel-in', 1);
    steps(run, 90);
    for (let k = 0; k < 30; k += 1) roll(run, 'wheel-out', 1);
    steps(run, 60);
    for (let k = 0; k < 6; k += 1) {
      const way = k % 2 === 0 ? 'wheel-in' : 'wheel-out';
      for (let j = 0; j < 10; j += 1) roll(run, way, 1);
    }
    steps(run, 90);
  },
  // in-out-in before it settles, at a few depths (the dive's own neighbourhood among them).
  turns(run) {
    for (const [inn, out] of [[12, 3], [8, 8], [6, 2], [4, 9], [10, 10]]) {
      for (let k = 0; k < inn; k += 1) roll(run, 'wheel-in', 4);
      for (let k = 0; k < out; k += 1) roll(run, 'wheel-out', 4);
      for (let k = 0; k < 5; k += 1) roll(run, 'wheel-in', 3);
      steps(run, 20);
    }
    for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 5);
    for (let k = 0; k < 3; k += 1) roll(run, 'wheel-out', 2);
    for (let k = 0; k < 3; k += 1) roll(run, 'wheel-in', 2);
    for (let k = 0; k < 50; k += 1) roll(run, 'wheel-out', 5);
    steps(run, 30);
  },
  // the pointer drifting a cell now and then while rolling (the follow rule is off: the pointer is not held).
  wander(run) {
    run.holdPointer = false;
    for (let k = 0; k < 60; k += 1) {
      roll(run, 'wheel-in', 5);
      if (run.rand() < 0.5) movePointer(run, run.env.pointer.x + (run.rand() - 0.5) * 3, run.env.pointer.y + (run.rand() - 0.5) * 3);
    }
    for (let k = 0; k < 60; k += 1) {
      roll(run, 'wheel-out', 5);
      if (run.rand() < 0.5) movePointer(run, run.env.pointer.x + (run.rand() - 0.5) * 3, run.env.pointer.y + (run.rand() - 0.5) * 3);
    }
  },
  // a drag's glide going into a roll: press, pull, let go, roll on the glide; in the web and inside the galaxy.
  glide(run) {
    for (const rolls of [9, 24]) {
      for (let k = 0; k < rolls; k += 1) roll(run, 'wheel-in', 6);
      const { env, state } = run;
      run.holdPointer = false;
      const px = env.pointer.x, py = env.pointer.y;
      env.pointer.down = true;
      engine.press(state, px, py, values, env, false);
      for (let k = 0; k < 8; k += 1) {
        movePointer(run, env.pointer.x + 2, env.pointer.y + 1);
        frame(run);
      }
      env.pointer.down = false;
      run.dragUntil = run.frame + 40;
      steps(run, 2);
      for (let k = 0; k < 4; k += 1) roll(run, 'wheel-in', 3);
      steps(run, 30);
      for (let k = 0; k < rolls + 4; k += 1) roll(run, 'wheel-out', 6);
      movePointer(run, run.start.x, run.start.y);
      steps(run, 60);
    }
  },
  // rolling over empty space: nothing to pick, at the deepest zoom and nearer. Nothing may break or move by itself.
  empty(run) {
    run.holdPointer = false;
    for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 4);
    movePointer(run, 4, H - 5);
    for (let k = 0; k < 10; k += 1) roll(run, 'wheel-in', 6);
    for (let k = 0; k < 12; k += 1) roll(run, 'wheel-out', 4);
    steps(run, 30);
  },
  // ESC and HOME (the page sends 'wide' for both) part way: in the web, then in the galaxy.
  esc(run) {
    for (let k = 0; k < 8; k += 1) roll(run, 'wheel-in', 6);
    engine.action(run.state, 'wide', values, run.env);
    run.holdPointer = false;
    run.skipNext = true;
    steps(run, 90);
    for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 6);
    engine.action(run.state, 'wide', values, run.env);
    run.skipNext = true;
    steps(run, 80);
    for (let k = 0; k < 6; k += 1) roll(run, 'wheel-out', 5);
    steps(run, 60);
  },
  // the tab left and come back: no frames for ten minutes (the clock goes on), then the steps the page catches up with.
  tab(run) {
    for (const rolls of [10, 30]) {
      for (let k = 0; k < rolls; k += 1) roll(run, 'wheel-in', 5);
      run.holdPointer = false;
      run.now += 10 * 60_000;
      run.skipNext = true;
      steps(run, 30);
      for (let k = 0; k < 5; k += 1) roll(run, 'wheel-out', 5);
      steps(run, 20);
    }
  },
  // the window resized part way: the page makes the engine again at the new size, in the web.
  resize(run) {
    for (let k = 0; k < 12; k += 1) roll(run, 'wheel-in', 5);
    const keep = { w: run.env.w, h: run.env.h };
    run.holdPointer = false;
    run.env.w = Math.round(W * 0.8);
    run.env.h = Math.round(H * 0.8);
    run.screen = new Uint32Array(run.env.w * run.env.h);
    run.prev = new Uint32Array(run.env.w * run.env.h);
    run.resetState();
    run.skipNext = true;
    steps(run, 20);
    run.env.w = keep.w;
    run.env.h = keep.h;
    run.screen = new Uint32Array(W * H);
    run.prev = new Uint32Array(W * H);
    run.resetState();
    run.skipNext = true;
    steps(run, 20);
    for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 5);
    steps(run, 20);
  },
};

/* ------------------------------------------------------------------ the rules */
function judge(run, fails, warns) {
  run.bad = new Set();
  const add = (rule, rec, detail, bag = fails) => {
    const f = (bag[rule] ??= { frames: 0, first: null, worst: null, worstText: '', per: {}, detail: [] });
    f.frames += 1;
    f.per[rec.scenario] = (f.per[rec.scenario] ?? 0) + 1;
    if (bag === fails) run.bad.add(rec.i);
    const where = `${rec.scenario} ${rec.tag}, roll ${rec.roll}, frame ${rec.i} (${rec.rung}${rec.rung === 'in' || rec.rung === 'out' ? ` ${rec.fade}/${O.DIVE ? O.DIVE.steps : '?'}` : ''}, depth ${rec.depth.toFixed(1)})`;
    if (f.first === null) f.first = `${where}: ${detail}`;
    if (flag('all') && bag === fails && detail !== '') console.log(`${rule} ${where}: ${detail}`);
    return f;
  };
  let handover = 0;
  let picked = false;
  let lastHue = null;
  const pictures = [];
  run.frames.forEach((r, k) => {
    // (The galaxy drawn from its own sky on the web twinkles between the web's own pictures: not one of them. On the web, its
    // pictures are the frames it was stepped on: with the grey gone a galaxy's twinkle changes a tenth of the few lit cells
    // between them, and those frames would make a roll's first picture look like a cut against the still ones.)
    const between = r.rung !== 'galaxy' && r.webStep === false;
    if (r.changedCells > 0 && !between && !(r.stand > 0 && r.changed < 0.01) && !r.first && !r.skipJump) pictures.push(k);
  });
  for (const rec of run.frames) {
    // CLOCK: a hand-over run by steps
    if (rec.rung === 'in' || rec.rung === 'out') {
      handover += 1;
      if (handover === 8) add('CLOCK', rec, 'the dive is a clock: more than 7 frames in a hand-over between the web and the galaxy');
      else if (handover > 8) add('CLOCK', rec, '');
    } else handover = 0;
    // LAYERS
    const band = rec.rung === 'galaxy' && rec.band !== null && rec.band >= 0.75 - 1e-6;
    // (The galaxy aimed at is drawn from its own sky on the web, in place of its oval, as the web's deepest zoom comes.)
    if (rec.web > 0 && rec.galaxy > 0 && !band && !(rec.stand > 0)) add('LAYERS', rec, `both the web and the galaxy are drawn on the screen at once (${rec.rung === 'in' || rec.rung === 'out' ? 'the cross-fade' : 'outside the one band of p 0.75 and over'})`);
    if (rec.rung === 'galaxy' && rec.web > 0 && !band) add('LAYERS', rec, `the web is drawn under a galaxy at p ${rec.band === null ? '?' : rec.band.toFixed(2)} (only p 0.75 and over may)`);
    if (rec.veil > 0) add('VEIL', rec, 'the web laid over the inside of a galaxy (the stage veil mixed in)');
    // FOLLOW
    // (Once a sun or a spot of it has been gone to, that is what stays under the pointer: the galaxy's middle is within its own drawn oval of it.)
    if (rec.rung === 'galaxy') picked = true;
    const limit = picked ? Math.max(TOL.follow, rec.oval) : TOL.follow;
    // (HEART: the giant hole is held to the film's own 2 cells.)
    if (rec.held && !rec.dragging && !rec.first) for (const w of rec.where) if (w.dist > (w.kind === 'giant hole' ? TOL.follow : limit)) {
      const f = add('FOLLOW', rec, `the ${w.kind} is ${w.dist.toFixed(1)} cells from the pointer (it is at ${w.x.toFixed(0)},${w.y.toFixed(0)}, the pointer at ${rec.pointer.x.toFixed(0)},${rec.pointer.y.toFixed(0)}); limit ${(w.kind === 'giant hole' ? TOL.follow : limit).toFixed(1)}`);
      if (f.worst === null || w.dist > f.worst) {
        f.worst = w.dist;
        f.worstText = `${rec.scenario} roll ${rec.roll} frame ${rec.i}, ${w.dist.toFixed(0)} cells`;
      }
    }
    // JUMP: share of lit cells changed
    // (A flat map magnified moves most of its cells every frame, so a share alone cannot tell a zoom from a cut: a JUMP is a
    // frame that changes more than the limit AND more than 5 times (and 10 points over) what the pictures round it change, the way a cut stands out.)
    // (At rest is the web's rule: inside a galaxy the view goes slowly round what is followed, so its stars move all the time.)
    // (At a planet the dive is over: what its face does is STARFIELDPLUS's.)
    if (!rec.first && !rec.skipJump && !rec.planet) {
      // (The web draws a new picture every second frame, 30 a second, so the frames it does not change are left out of the round.)
      const at = pictures.indexOf(run.frames.indexOf(rec));
      const round = [];
      if (at >= 0) for (let k = Math.max(0, at - 2); k <= Math.min(pictures.length - 1, at + 2); k += 1) if (k !== at) round.push(run.frames[pictures[k]].changed);
      round.sort((a, b) => a - b);
      const typical = round.length > 0 ? round[Math.floor(round.length / 2)] : 0;
      const rolling = rec.sinceRoll <= 8;
      if (rec.changed > TOL.jump && rec.changed > 5 * typical + 0.1) add('JUMP', rec, `${(rec.changed * 100).toFixed(0)}% of the lit cells changed in one frame, the frames round it ${(typical * 100).toFixed(0)}% (a cut; limit ${TOL.jump * 100}%)`);
      else if (!rolling && !rec.dragging && rec.sinceRoll > 40 && rec.depthKind === 'web' && rec.changed > TOL.rest) add('JUMP', rec, `${(rec.changed * 100).toFixed(0)}% of the lit cells changed at rest (limit ${TOL.rest * 100}%)`);
    }
    // COLOUR: where the web ends and the galaxy begins, the colours in the galaxy's box change no more than they do between the
    // frames round it (an eighth of them is let by: the grains are drawn afresh at each size).
    const n = run.frames.indexOf(rec);
    const last = run.frames[n - 1];
    if (last && (rec.rung === 'galaxy') !== (last.rung === 'galaxy') && !rec.first && !rec.skipJump && rec.mine && last.mine && rec.colours !== null && last.colours !== null) {
      const round = [];
      for (let k = Math.max(1, n - 6); k <= Math.min(run.frames.length - 1, n + 6); k += 1) {
        const [a, b] = [run.frames[k - 1], run.frames[k]];
        if (a.rung === b.rung && a.colours !== null && b.colours !== null) round.push(coloursMoved(a.colours, b.colours));
      }
      const [moved, most] = [coloursMoved(last.colours, rec.colours), Math.max(0, ...round)];
      run.switches = (run.switches ?? 0) + 1;
      if (flag('colours')) console.log(`colours ${rec.scenario} frame ${rec.i} ${last.rung} to ${rec.rung}: ${(moved * 100).toFixed(1)}% (round it ${(most * 100).toFixed(1)}%), ${last.colours[216]} lit cells, then ${rec.colours[216]}`);
      if (moved > Math.max(most * 1.25, TOL.colour)) {
        const f = add('COLOUR', rec, `${(moved * 100).toFixed(0)}% of the colours round the galaxy changed at the switch; between the frames round it ${(most * 100).toFixed(0)}% at most`);
        if (f.worst === null || moved > f.worst) {
          f.worst = moved;
          f.worstText = `${rec.scenario} roll ${rec.roll} frame ${rec.i}`;
        }
      }
    }
    // hue (warning)
    if (rec.hue !== null && lastHue !== null && near180(rec.hue, lastHue) > 90) add('HUE', rec, `the picked body's hue jumped ${near180(rec.hue, lastHue).toFixed(0)} degrees in one frame`, warns);
    if (rec.hue !== null) lastHue = rec.hue;
  }
  for (const r of run.rolls) {
    const rec = { scenario: r.scenario, tag: run.tag, roll: r.n, i: r.frame, rung: r.rungBefore, fade: 0, depth: r.after.shown };
    if (r.dropped) add('DROPPED', rec, r.why);
    if (r.ratio !== null && !r.heartWheel && Math.abs(r.ratio - r.expected) > TOL.step * (r.expected > 1 ? 1 : 0.8)) {
      const f = add('STEP', rec, `one roll ${r.how === 'wheel-in' ? 'in' : 'out'} sized it by ${r.ratio.toFixed(3)} (should be ${r.expected.toFixed(3)}), at depth ${r.before.shown.toFixed(1)} (${r.before.kind})`);
      if (f.worst === null || Math.abs(r.ratio - r.expected) > f.worst) {
        f.worst = Math.abs(r.ratio - r.expected);
        f.worstText = `${r.scenario} roll ${r.n}: ${r.how} ${r.ratio.toFixed(3)} at ${r.before.kind} depth ${r.before.shown.toFixed(1)}`;
      }
    }
  }
}

/* ------------------------------------------------------------------ the strip (a PNG, no dependencies) */
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// A 3 x 5 font for the labels: digits and the letters W G V.
const FONT = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
  W: '101101101111101', G: '111100101101111', V: '101101101101010', '/': '001001010100100', ' ': '000000000000000',
};

function filmTile(shot, rec, rolls) {
  return { shot, rec };
}
function drawStrip(tiles, file) {
  const cols = 8;
  const rows = Math.ceil(tiles.length / cols);
  const gap = 3;
  const tw = W + gap * 2, th = H + gap * 2 + 12;
  const width = cols * tw, height = rows * th;
  const out = new Uint32Array(width * height).fill(0xff202020);
  const put = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < width && y < height) out[y * width + x] = c;
  };
  tiles.forEach((tile, n) => {
    const ox = (n % cols) * tw + gap, oy = Math.floor(n / cols) * th + gap + 12;
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const p = tile.shot[y * W + x];
        put(ox + x, oy + y, p === 0 ? 0xff000000 : p | 0xff000000);
      }
    const rec = tile.rec;
    const bad = tile.bad;
    for (let x = -gap; x < W + gap; x += 1) for (const y of [-gap, -gap + 1, H + gap - 2, H + gap - 1]) put(ox + x, oy + y, bad ? 0xff2020ff : 0xff308030);
    for (let y = -gap; y < H + gap; y += 1) for (const x of [-gap, -gap + 1, W + gap - 2, W + gap - 1]) put(ox + x, oy + y, bad ? 0xff2020ff : 0xff308030);
    // the pointer: a yellow cross; each picked thing: a cyan box
    const px = Math.round(rec.pointer.x), py = Math.round(rec.pointer.y);
    for (let d = -5; d <= 5; d += 1) {
      if (Math.abs(d) > 1) {
        put(ox + px + d, oy + py, 0xff00e0ff);
        put(ox + px, oy + py + d, 0xff00e0ff);
      }
    }
    for (const w of rec.where) {
      const x = Math.round(w.x), y = Math.round(w.y);
      for (let d = -4; d <= 4; d += 1) {
        put(ox + x + d, oy + y - 4, 0xffffff00);
        put(ox + x + d, oy + y + 4, 0xffffff00);
        put(ox + x - 4, oy + y + d, 0xffffff00);
        put(ox + x + 4, oy + y + d, 0xffffff00);
      }
    }
    // label: roll, then the layers drawn (W web, G galaxy, V veil), then the rung
    const label = `${rec.roll} ${rec.web > 0 ? 'W' : ' '}${rec.galaxy > 0 ? 'G' : ' '}${rec.veil > 0 ? 'V' : ' '} ${rec.rung === 'in' ? 'IN' : rec.rung === 'out' ? 'OUT' : ''}`;
    let lx = ox;
    for (const ch of label) {
      const g = FONT[ch];
      if (g) for (let k = 0; k < 15; k += 1) if (g[k] === '1') for (let sy = 0; sy < 2; sy += 1) for (let sx = 0; sx < 2; sx += 1) put(lx + (k % 3) * 2 + sx, oy - 11 + Math.floor(k / 3) * 2 + sy, 0xffffffff);
      lx += 8;
    }
  });
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, png(width, height, new Uint8Array(out.buffer)));
  return `${file} (${tiles.length} frames, ${cols} a row)`;
}

/* ------------------------------------------------------------------ main */
function filmOneDot(pick, scenarios, keep, jsonAll) {
  const run = makeRun(pick, 7919 + pick.dot);
  run.start = { x: pick.x, y: pick.y };
  run.pickDot = pick.dot;
  movePointer(run, pick.x, pick.y);
  run.tag = `[${pick.stage} dot ${pick.dot}]`;
  const fails = {}, warns = {};
  for (const name of scenarios) {
    // each scenario on a galaxy of its own, from the whole web
    const sub = makeRun(pick, 7919 + pick.dot + name.length);
    sub.start = run.start;
    sub.pickDot = pick.dot;
    sub.tag = run.tag;
    sub.scenario = name;
    movePointer(sub, pick.x, pick.y);
    sub.holdPointer = true;
    steps(sub, 6, { skipJump: true });
    const t0 = Date.now();
    let crashed = null;
    try {
      SCENARIOS[name](sub);
    } catch (error) {
      crashed = error;
    }
    if (crashed !== null) {
      const f = (fails.CRASH ??= { frames: 1, first: `${name} ${run.tag}: ${crashed.stack.split('\n').slice(0, 3).join(' | ')}`, worst: null, detail: [] });
    }
    judge(sub, fails, warns);
    // the film: a frame every second roll, and the frames the rules called out
    const bad = new Set();
    let tilesFor = 0;
    for (const rec of sub.frames) {
      const key = `${rec.roll}`;
      if (rec.sinceRoll === 0) continue;
    }
    jsonAll.push({ scenario: name, dot: pick, ms: Date.now() - t0, rolls: sub.rolls.length, frames: sub.frames.length, rolls_detail: undefined });
    if (keep) keep(sub, name);
    if (flag('json')) jsonAll[jsonAll.length - 1].records = sub.frames;
  }
  return { fails, warns };
}

function main() {
  const wanted = opt('scenarios', 'steady,flick,turns,wander,glide,empty,esc,tab,resize').split(',').filter(Boolean);
  const dots = pickDots(Number(opt('dots', 3)));
  if (dots.length === 0) throw new Error('no galaxy in view to dive into');
  const stripFile = opt('strip', path.join(REPO, 'Temp', 'omega-dive-strip.png'));
  const tiles = [];
  const json = [];
  const all = { fails: {}, warns: {} };
  const t0 = Date.now();
  for (const pick of dots) {
    const keep = (run, name) => {
      if (name !== 'steady' && name !== 'flick') return;
      // The film for the strip: the steady and the flick drives of the first galaxy of each stage, a frame every second roll.
      const bads = run.bad;
      const lastOf = new Map();
      for (const rec of run.frames) if (rec.roll > 0 && rec.sinceRoll <= 20 && run.shots[rec.i]) lastOf.set(rec.roll, rec);
      const badRoll = new Set(run.frames.filter((r) => bads.has(r.i)).map((r) => r.roll));
      for (const [n, rec] of lastOf) if (n % 2 === 0 || badRoll.has(n)) tiles.push({ rec, shot: run.shots[rec.i], bad: badRoll.has(n), name, stage: pick.stage });
    };
    // Shots are kept only for frames the strip may use (every second roll's, plus the broken ones).
    const res = filmWithShots(pick, wanted, keep, json);
    for (const bag of ['fails', 'warns'])
      for (const [rule, f] of Object.entries(res[bag])) {
        const into = (all[bag][rule] ??= { frames: 0, first: null, worst: null, worstText: '', per: {} });
        for (const [sc, n] of Object.entries(f.per ?? {})) into.per[sc] = (into.per[sc] ?? 0) + n;
        into.frames += f.frames;
        into.first ??= `[${pick.stage}] ${f.first}`;
        if (f.worst !== null && (into.worst === null || f.worst > into.worst)) {
          into.worst = f.worst;
          into.worstText = `[${pick.stage}] ${f.worstText}`;
        }
      }
  }
  const dir = path.dirname(stripFile);
  if (flag('nostrip') === false) console.log(`film: ${drawStrip(thin(tiles), stripFile)}`);
  if (opt('json', '') !== '') fs.writeFileSync(opt('json', ''), JSON.stringify(json));
  const names = Object.keys(all.fails).sort();
  console.log(`\nOMEGA DIVE: ${dots.map((d) => `${d.stage} dot ${d.dot}`).join(', ')}; scenarios ${wanted.join(' ')}; ${((Date.now() - t0) / 1000).toFixed(0)} s; tree ${ROOT}${PLANT ? `; PLANT ${PLANT}` : ''}`);
  if (names.length === 0) console.log('PASS: every rule held through every frame.');
  for (const rule of names) {
    const f = all.fails[rule];
    console.log(`FAIL ${rule}: ${f.frames} times${f.worst !== null ? ` (worst ${f.worst.toFixed(2)}: ${f.worstText})` : ''}; by scenario ${Object.entries(f.per).map(([k, v]) => `${k} ${v}`).join(', ')}. First: ${f.first}`);
  }
  for (const rule of Object.keys(all.warns).sort()) console.log(`warn ${rule}: ${all.warns[rule].frames}. First: ${all.warns[rule].first}`);
  process.stdout.write('');
  process.exit(names.length === 0 ? 0 : 1);
}

/** A frame every ~tiles apart if there are too many (the strip stays a page), keeping the broken ones. */
function thin(tiles) {
  const most = Number(opt('tiles', 96));
  if (tiles.length <= most) return tiles;
  const bad = tiles.filter((t) => t.bad);
  const good = tiles.filter((t) => !t.bad);
  const room = Math.max(8, most - Math.min(bad.length, most / 2));
  const pickedGood = good.filter((_, n) => n % Math.ceil(good.length / room) === 0);
  const pickedBad = bad.filter((_, n) => n % Math.ceil(bad.length / Math.max(1, most - pickedGood.length)) === 0);
  return tiles.filter((t) => pickedGood.includes(t) || pickedBad.includes(t));
}

/** Which frames broke a rule (for the film's red border): re-run the same judge, collecting frame numbers. */
function badFrames(run) {
  const set = new Set();
  const fake = {};
  const wrapped = { frames: run.frames, rolls: run.rolls, tag: run.tag };
  const f = {}, w = {};
  // judge() counts by rule; for the frames, judge each frame on its own cheaply by the same thresholds.
  let handover = 0;
  for (const rec of run.frames) {
    if (rec.rung === 'in' || rec.rung === 'out') {
      handover += 1;
      if (handover >= 8) set.add(rec.i);
    } else handover = 0;
    const band = rec.rung === 'galaxy' && rec.band !== null && rec.band >= 0.75 - 1e-6;
    if ((rec.web > 0 && rec.galaxy > 0 && !band && !(rec.stand > 0)) || rec.veil > 0) set.add(rec.i);
    if (rec.held && !rec.dragging && !rec.first && rec.where.some((x) => x.dist > TOL.follow)) set.add(rec.i);
    if (!rec.first && !rec.skipJump && rec.sinceRoll <= 8 && rec.changed > TOL.jump) set.add(rec.i);
  }
  return set;
}

/** filmOneDot, but with the pictures of the frames the strip may use kept. */
function filmWithShots(pick, scenarios, keep, jsonAll) {
  const realFrame = frame;
  const fails = {}, warns = {};
  for (const name of scenarios) {
    const sub = makeRun(pick, 7919 + pick.dot + name.length);
    sub.start = { x: pick.x, y: pick.y };
    sub.pickDot = pick.dot;
    sub.tag = `[${pick.stage} dot ${pick.dot}]`;
    sub.scenario = name;
    sub.shots = [];
    movePointer(sub, pick.x, pick.y);
    steps(sub, 6, { skipJump: true });
    const wantShots = name === 'steady' || name === 'flick';
    if (wantShots) {
      // Keep a picture of each frame as it is made (the pictures are small).
      const inner = sub.screen;
      const proto = sub;
      sub.onFrame = true;
    }
    const t0 = Date.now();
    let crashed = null;
    try {
      shotsOn(sub, wantShots);
      SCENARIOS[name](sub);
    } catch (error) {
      crashed = error;
    }
    if (crashed !== null) fails.CRASH = { frames: 1, first: `${name} ${sub.tag}: ${String(crashed.stack).split('\n').slice(0, 3).join(' | ')}`, worst: null, detail: [] };
    judge(sub, fails, warns);
    jsonAll.push({ scenario: name, stage: pick.stage, dot: pick.dot, ms: Date.now() - t0, rolls: sub.rolls.length, frames: sub.frames.length, maxChanged: Math.max(0, ...sub.frames.filter((r) => !r.first && !r.skipJump).map((r) => r.changed)), records: flag('records') ? sub.frames : undefined });
    if (keep) keep(sub, name);
    sub.shots = undefined;
  }
  return { fails, warns };
}

/** Make every frame of this run keep a copy of its picture, if asked (in the run's own list: shots[frame]). */
function shotsOn(run, on) {
  if (!on) return;
  const push = run.frames.push.bind(run.frames);
  run.frames.push = (rec) => {
    run.shots[rec.i] = run.screen.slice();
    return push(rec);
  };
}

main();
