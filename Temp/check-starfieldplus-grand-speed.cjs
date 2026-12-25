/*
 * THE HEART, GRAND: THE SPEED PASS (API-GRANDSPEED, 2026-12-13): where the hole is drawn with less of its detail (`CARE`), grand.ts lays
 * fewer lines of sight (blocks twice as big wherever sharing them out from their corners gives what their middle truly is), and where
 * the view has not moved at all it gives back last picture's lines of sight and sky instead of working them out again. Held here:
 *   1. SHARE 1 IS AS IT WAS: the whole picture and the sky, byte for byte, at five distances (from ARRIVE_AT in to the nearest), at
 *      several clocks and part-drawn, against a copy of grand.ts as it stood (Temp/check-grand-speed-before.ts.txt);
 *   2. SHARE 0.25 AGREES: the picture is the old one's to a hair (mean per cell, and how many cells differ);
 *   3. FEWER LINES: a picture at 0.25 lays fewer lines of sight than at 1 (and than a coarse one did with no big blocks);
 *   4. REUSE ONLY WHEN STILL: the same view again lays nothing and the sky is kept; a moved camera, a moved hole, another distance, or
 *      another share lays afresh; and what is given back is what a fresh one gives (checked against the old grand.ts);
 *      the matter going round (the clock) is no reason to lay again;
 *   5. NO ALLOCATION: no typed array is made in a frame once the first have been (a view that creeps, every frame).
 * Run:  node Temp/check-starfieldplus-grand-speed.cjs     (GRAND_SRC=<a copy of grand.ts> for the plants: Temp/GRAND-SPEED/mutate.cjs)
 * Needs typescript (the repo's node_modules, or NODE_PATH): the files are only transpiled, nothing is built.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let ts;
try {
  ts = require('typescript');
} catch {
  ts = require(path.join(process.env.TS_DIR ?? 'C:/DRIVES/G/debaser.site/node_modules', 'typescript'));
}
const ROOT = path.join(__dirname, '..');
const LIB = path.join(ROOT, 'app', 'lib', 'backdrops');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'grand-speed-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
/** A module of grand.ts from this text (and engine.ts beside it): transpiled, not type-checked. */
const load = (name, grandText) => {
  const dir = path.join(tmp, name);
  fs.mkdirSync(path.join(dir, 'starfieldplus'), { recursive: true });
  const out = (text) => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  fs.writeFileSync(path.join(dir, 'engine.js'), out(fs.readFileSync(path.join(LIB, 'engine.ts'), 'utf8')));
  fs.writeFileSync(path.join(dir, 'starfieldplus', 'grand.js'), out(grandText));
  fs.writeFileSync(path.join(dir, 'starfieldplus', 'on-page.js'), out(fs.readFileSync(path.join(LIB, 'starfieldplus', 'on-page.ts'), 'utf8'))); // (no light darker than the page: grand.ts's arcs ask it)
  for (const file of ['disc', 'disc-kernel']) fs.writeFileSync(path.join(dir, 'starfieldplus', `${file}.js`), out(fs.readFileSync(path.join(LIB, 'starfieldplus', `${file}.ts`), 'utf8'))); // (the kernel of its disc: held here against the old copy as well)
  return { G: require(path.join(dir, 'starfieldplus', 'grand.js')), E: require(path.join(dir, 'engine.js')) };
};
const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const NEW_SRC = process.env.GRAND_SRC ?? path.join(LIB, 'starfieldplus', 'grand.ts');

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

// The typed arrays made, counted (the new one's only: the old one is loaded first and its arrays are not counted).
let made = 0;
let counting = false;
for (const name of ['Float32Array', 'Float64Array', 'Uint32Array', 'Uint8Array', 'Int32Array', 'Uint16Array']) {
  const Real = globalThis[name];
  globalThis[name] = new Proxy(Real, {
    construct(target, args, newTarget) {
      if (counting) made += 1;
      return Reflect.construct(target, args, newTarget === globalThis[name] ? target : newTarget);
    },
  });
}
const OLD = load('old', text(path.join(__dirname, 'check-grand-speed-before.ts.txt')));
const NEW = load('new', text(NEW_SRC));
const { G: GO, E: EO } = OLD;
const { G, E } = NEW;

const [W, H] = [640, 360];
const BLACK = E.pixel(0, 0, 0);
const colours = { colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK };
const ARMS = [0.5, 2.6, 4.4];
GO.setArms(ARMS);
G.setArms(ARMS);
GO.CARE.on = false;
G.CARE.on = false;

/** A camera at the origin looking along `yaw`, `pitch` (forward, right, up, as unit ways). */
const camera = (yaw, pitch, focal = 352) => {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const f = [sy * cp, sp, cy * cp];
  const r = [cy, 0, -sy];
  const u = [-sy * sp, cp, -cy * sp];
  return { x: 0, y: 0, z: 0, yaw, pitch, focal, fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] };
};
const DARK = Math.sqrt(27) / 2;
const RADIUS = 1 / DARK;
/** A view: the hole `far` of its radii off, `off` radians from the middle of the screen (to the right and a little up). */
const view = (far, off = 0.15, nudge = {}) => {
  // (`turn`: the camera and the hole turned together, so the hole is where it was on the screen and the plane of its disc is not.)
  const cam = camera((nudge.yaw ?? 0) + (nudge.turn ?? 0), 0.05);
  const d = far * RADIUS * (1 + (nudge.far ?? 0));
  const az = off + (nudge.turn ?? 0);
  const [x, y, z] = [Math.sin(az) * d + (nudge.hole ?? 0), Math.sin(off * 0.4) * d, Math.cos(az) * d];
  // (`swing`: the hole swung round to the other side of the screen at exactly the same distance.)
  return nudge.swing ? { cam, x: z, y, z: x } : { cam, x, y, z };
};
/** Straight ahead of a camera rolled by `roll` about its own way forward: the hole's direction seen from the camera is exactly the same at every roll (it is the centre), only the disc's plane turns. */
const rolled = (roll) => {
  const [c, n] = [Math.cos(roll), Math.sin(roll)];
  return { cam: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 352, fx: 0, fy: 0, fz: 1, rx: c, ry: n, rz: 0, ux: -n, uy: c, uz: 0 }, x: 0, y: 0, z: 6 * RADIUS };
};
const FARS = [14, 9, 6, 4, 2.9];
const bare = (mod, v, share, clock = 3, part = 1) => {
  const { G: g } = mod;
  const p = new Uint32Array(W * H);
  // (As the engine goes: the last picture's `careAfter` has said how much of its detail this one has.)
  g.CARE.on = true;
  g.careAfter({ share, took: 8.5, last: 8.5 }, 8.5);
  g.CARE.on = false;
  g.setGrand(v.cam, v.x, v.y, v.z, 1, W, H);
  g.skyFrom(v.cam, W, H);
  g.drawGrand(p, W, H, { camera: v.cam, clock, ...colours, light: 0, part, share });
  const n = ((W + 1) >> 1) * ((H + 1) >> 1);
  return { p, sky: [g.skyX.slice(0, n), g.skyY.slice(0, n), g.skyZ.slice(0, n)] };
};
const same = (a, b) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
};
const sameSky = (a, b) => same(a.sky[0], b.sky[0]) && same(a.sky[1], b.sky[1]) && same(a.sky[2], b.sky[2]);
const ch = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const difference = (a, b) => {
  let [cells, sum] = [0, 0];
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] === b[i]) continue;
    cells += 1;
    const [p, q] = [ch(a[i]), ch(b[i])];
    sum += (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])) / 3;
  }
  return { cells, mean: sum / a.length };
};
const lit = (p) => p.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);

/* ---- 1. SHARE 1 IS AS IT WAS */
{
  let all = true;
  let skies = true;
  let drawn = 0;
  const clocks = [3, 40.5, 1000.25];
  for (const far of FARS) {
    for (const clock of clocks) {
      for (const part of [1, 0.5]) {
        const v = view(far);
        const [a, b] = [bare(OLD, v, 1, clock, part), bare(NEW, v, 1, clock, part)];
        drawn += lit(b.p);
        if (!same(a.p, b.p)) all = false;
        if (!sameSky(a, b)) skies = false;
      }
    }
  }
  ok(drawn > 100000, `SHARE 1: the pictures are not blank (${drawn} cells put down)`);
  ok(all, 'SHARE 1: every picture (five distances, three clocks, whole and part drawn) is the old one byte for byte');
  ok(skies, "SHARE 1: and so is the sky it shows (every cell's way)");
  // Again, the view the same (what is given back is what was worked out), and again with a view between.
  let again = true;
  for (const far of FARS) {
    const v = view(far);
    const [first, second] = [bare(NEW, v, 1), bare(NEW, v, 1)];
    const [elsewhere, third] = [bare(NEW, view(far, 0.4), 1), bare(NEW, v, 1)];
    const old = bare(OLD, v, 1);
    if (!same(first.p, old.p) || !same(second.p, old.p) || !same(third.p, old.p) || !same(elsewhere.p, bare(OLD, view(far, 0.4), 1).p) || !sameSky(second, old) || !sameSky(third, old)) again = false;
  }
  ok(again, 'SHARE 1: the same view drawn again (kept lines of sight and sky), or after another, is still the old picture');
}

/* ---- 2. LESS DETAIL AGREES, and 3. FEWER LINES (under CARE.coarse: 2 cells by 2; under CARE.coarser: four wide) */
{
  // [share, the most the mean per cell and the share of cells may differ from the old picture at that share]
  for (const [share, meanLimit, cellsLimit, skyLimit] of [[0.6, 0.1, 0.001, 0.02], [0.25, 1.5, 0.0275, 0.02]]) {
    let [cells, mean, lines1, linesLess, skyMost] = [0, 0, 0, 0, 0];
    for (const far of FARS) {
      const v = view(far);
      const old = bare(OLD, v, share);
      G.LAID.lines = 0;
      const full = bare(NEW, view(far, 0.3), 1);
      lines1 += G.LAID.lines;
      G.LAID.lines = 0;
      const thin = bare(NEW, v, share);
      linesLess += G.LAID.lines;
      for (let k = 0; k < 3; k += 1) for (let i = 0; i < old.sky[k].length; i += 1) skyMost = Math.max(skyMost, Math.abs(old.sky[k][i] - thin.sky[k][i]));
      const d = difference(old.p, thin.p);
      cells += d.cells;
      mean += d.mean / FARS.length;
      ok(lit(thin.p) > lit(full.p) * 0.2, `SHARE ${share}: still a picture (${lit(thin.p)} cells against ${lit(full.p)})`);
    }
    console.log(`  share ${share} against the old: ${cells} cells differ of ${FARS.length * W * H}, mean ${mean.toFixed(4)} per cell (0-255), the sky off by ${skyMost.toFixed(4)} at most; lines of sight laid: ${lines1} at share 1, ${linesLess} at ${share}`);
    ok(skyMost < skyLimit, `SHARE ${share}: the sky is the old one's to ${skyMost.toFixed(4)} at most (under ${skyLimit} of a way one long: a cell is 0.003)`);
    ok(mean < meanLimit, `SHARE ${share}: the picture is the old one's (mean ${mean.toFixed(4)} per cell, under ${meanLimit})`);
    ok(cells < FARS.length * W * H * cellsLimit, `SHARE ${share}: ...and few cells differ (${cells} of ${FARS.length * W * H}, under ${cellsLimit * 100} in a hundred)`);
    ok(linesLess < lines1 * 0.6, `FEWER LINES: at ${share} under six tenths the lines of sight of share 1 (${linesLess} against ${lines1})`);
  }
}

/* ---- 4. REUSE ONLY WHEN STILL */
{
  const laid = (draw) => {
    G.LAID.lines = 0;
    G.LAID.kept = 0;
    G.LAID.sky = 0;
    G.LAID.skyKept = 0;
    const r = draw();
    return { ...G.LAID, r };
  };
  for (const share of [1, 0.25]) {
    const at = `at share ${share}`;
    const v = view(6);
    bare(NEW, view(6, 0.5), share);
    const first = laid(() => bare(NEW, v, share));
    // (The second time a view is seen its lines are kept, and still laid; the third time they are given back.)
    const kept = laid(() => bare(NEW, v, share));
    ok(kept.lines === first.lines && kept.kept === 0, `REUSE: the second time a view is seen its lines are laid still (and kept: ${kept.lines} laid) ${share === 1 ? 'at share 1' : 'at share 0.25'}`);
    ok(first.lines > 1000 && first.kept === 0, `REUSE: the first picture lays its lines of sight (${first.lines}) ${at}`);
    const second = laid(() => bare(NEW, v, share));
    ok(second.lines === 0 && second.kept === first.lines && second.sky === 0 && second.skyKept === 1, `REUSE: the same view again lays nothing and keeps the sky ${at} (${second.lines} laid, ${second.kept} kept, sky kept ${second.skyKept})`);
    ok(same(second.r.p, first.r.p), `REUSE: ...and it is the same picture ${at}`);
    const rolled = laid(() => bare(NEW, v, share, 77.7));
    ok(rolled.lines === 0 && rolled.kept > 0 && !same(rolled.r.p, first.r.p), `REUSE: the matter going round is no reason to lay again, and it does move ${at}`);
    if (share === 1) ok(same(rolled.r.p, bare(OLD, v, share, 77.7).p), 'REUSE: ...and the picture is what the old way drew at that clock');
    // Moved: the camera (a hair), the hole (a hair), how far off (past what the paths are laid again for).
    const moved = [
      ['the camera turned a hair', () => view(6, 0.15, { yaw: 2e-5 })],
      ['the hole a hair aside', () => view(6, 0.15, { hole: 3e-5 })],
      ['the hole farther off', () => view(6, 0.15, { far: 0.01 })],
      // (Twice as far along the very same line: every direction is bit for bit the same, only the paths laid again say so.)
      ['the hole swung round the camera at the same distance', () => view(6, 0.15, { swing: true })],
      ['the hole twice as far along the same line', () => view(6, 0.15, { far: 1 })],
      ['the camera and the hole turned together', () => view(6, 0.15, { turn: 0.02 })],
    ];
    for (const [what, make] of moved) {
      // (Armed first: the view seen three times in a row, so its lines are kept and would be given back if nothing were looked at.)
      for (let n = 0; n < 3; n += 1) bare(NEW, v, share);
      const w = make();
      const draw = laid(() => bare(NEW, w, share));
      ok(draw.lines > (what.includes('swung') ? 100 : first.lines * 0.5) && draw.sky === 1 && draw.skyKept === 0, `REUSE: ${what} lays afresh ${at} (${draw.lines} laid, ${draw.kept} kept, sky ${draw.sky} laid)`);
      if (share === 1) ok(same(draw.r.p, bare(OLD, w, 1).p) && sameSky(draw.r, bare(OLD, w, 1)), `REUSE: ${what}: the picture and the sky are the old way's`);
      // and back to where it was: afresh too (only the last view is kept)
      const back = laid(() => bare(NEW, v, share));
      ok(back.lines > first.lines * 0.5 && same(back.r.p, first.r.p), `REUSE: back where it was it lays afresh and draws what it drew ${at}`);
    }
  }
  // The camera rolled, the hole still dead centre: its direction seen from the camera is bit for bit the same, the disc's plane is not.
  for (const share of [1, 0.25]) {
    const at = `at share ${share}`;
    for (let n = 0; n < 3; n += 1) bare(NEW, rolled(0), share);
    const draw = laid(() => bare(NEW, rolled(0.3), share));
    ok(draw.lines > 100 && draw.kept === 0, `REUSE: the camera rolled about the hole lays afresh ${at} (${draw.lines} laid, ${draw.kept} kept)`);
    if (share === 1) ok(same(draw.r.p, bare(OLD, rolled(0.3), 1).p), 'REUSE: ...and draws what the old way drew');
  }
  // Another share, the same view: not the other's lines of sight.
  {
    const v = view(4);
    for (let n = 0; n < 3; n += 1) bare(NEW, v, 0.25);
    const full = bare(NEW, v, 1);
    ok(same(full.p, bare(OLD, v, 1).p) && sameSky(full, bare(OLD, v, 1)), 'REUSE: share 1 after 0.25 of the same view is the old share-1 picture, sky and all');
    bare(NEW, v, 1);
    const thin = bare(NEW, v, 0.25);
    const thin2 = bare(NEW, v, 0.25);
    ok(same(thin.p, thin2.p), 'REUSE: 0.25 after 1 of the same view is what it is drawn again');
  }
}

/* ---- 5. NO ALLOCATION */
{
  // (Warmed through every distance at both shares first: what grows grows once.)
  for (const far of FARS) for (const share of [1, 0.25]) for (let n = 0; n < 2; n += 1) bare(NEW, view(far), share);
  const p = new Uint32Array(W * H);
  const frame = (v, share, clock) => {
    G.setGrand(v.cam, v.x, v.y, v.z, 1, W, H);
    G.skyFrom(v.cam, W, H);
    G.drawGrand(p, W, H, { camera: v.cam, clock, ...colours, light: 0, part: 1, share });
  };
  for (const far of FARS) {
    for (const share of [1, 0.25]) {
      // Hot first: the look object and the rest are the caller's.
      const looks = [];
      for (let n = 0; n < 12; n += 1) looks.push(view(far, 0.15, { yaw: n * 0.0012 }));
      made = 0;
      counting = true;
      for (let n = 0; n < looks.length; n += 1) frame(looks[n], share, n);
      for (let n = 0; n < 4; n += 1) frame(looks[0], share, 100 + n);
      counting = false;
      ok(made === 0, `NO ALLOCATION: no typed array made in 16 frames, a creeping view then a still one, ${far} off at share ${share} (${made} made)`);
    }
  }
}

console.log(`GRAND SPEED: ${count - bad.length}/${count} held`);
if (bad.length > 0) {
  console.error(`FAIL: ${bad.length} not held`);
  for (const b of bad) console.error(`FAIL: ${b}`);
  process.exit(1);
}
