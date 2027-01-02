// SANDBOX, POINTER, the hover label's rest and AUTO's ladder, shown red (R1205-12, SPEC-starfield-3 push 1): each plant breaks
// one promise in a fresh compile of the engine and Temp/check-cyclical-sandbox.cjs must fail on it; the compile is restored
// after each. Compiles its own copy (Temp/cyclical/sandbox-plant-out), so the check's own compile is never touched:
//   node Temp/cyclical/mutate-sandbox.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'sandbox-plant-out');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-sandbox.cjs');

const tsc = spawnSync(
  'npx',
  ['tsc', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/probe.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, encoding: 'utf8', shell: true },
);
if (tsc.status !== 0) {
  console.log(`mutate-sandbox: the compile failed\n${tsc.stdout}${tsc.stderr}`);
  process.exit(2);
}

const SIM = 'cyclical/sim.js';
const SANDBOX = 'cyclical/sandbox.js';
const PROBE = 'probe.js';
const DEF = 'cyclical/def.js';
const GOV = 'cyclical/governor.js';
// Each plant: the file, then `from` (a string, or a RegExp) and `to`; `also` is a second [from, to] in the same file.
const PLANTS = [
  // 1. The clock.
  { name: 'a scrub lands off the rails\' moment', file: SANDBOX, from: 'return anchored(clock, real, { anchorSim: sim });', to: 'return anchored(clock, real, { anchorSim: sim + 1800000 });' },
  { name: 'paused still runs', file: SANDBOX, from: 'if (clock.paused)\n        return clock.anchorSim;', to: '' },
  { name: '[ NOW ] cuts back at once (no glide)', file: SANDBOX, from: 'if (u >= 1)', to: 'if (u >= 0)' },
  { name: 'WATCH THE CYCLE three times too fast', file: SANDBOX, from: 'speed: length / ', to: 'speed: 3 * length / ' },
  { name: 'WATCH THE CYCLE starts from where it is, not the OPEN MOMENT', file: SANDBOX, from: 'const start = momentAt(clock, real, minutes, 0);', to: 'const start = simNow(clock, real);' },
  { name: 'a touch does not stop WATCH THE CYCLE', file: SANDBOX, from: /return watching\(clock, real\) \?[^;]*;/, to: 'return clock;' },
  // 2. The sky's copy, SANDBOX alone.
  { name: 'the sky\'s copy takes any tool', file: SANDBOX, from: "raw.tool === 'friction' || raw.tool === 'hole' ? raw.tool : 'look'", to: "raw.tool ?? 'look'" },
  { name: 'SANDBOX keeps PARALLEL\'s panes', file: SIM, from: 'return state.root.sandbox.on ? 1 : state.panes.length + 1;', to: 'return state.panes.length + 1;' },
  { name: 'WATCH THE CYCLE leaves the camera where it is', file: SIM, from: 'if (watch !== null && (was.clock.watch === null', to: 'if (false && (was.clock.watch === null' },
  // 3. The camera.
  { name: 'the wheel zooms at the middle, not the pointer', file: SIM, from: /cellToUniverse\(viewAt\(env\.w, env\.h, t\), px, py\)/g, to: 'cellToUniverse(viewAt(env.w, env.h, t), env.w / 2, env.h / 2)' },
  { name: 'the zoom has no ceiling', file: SIM, from: /Math\.min\(([\w.]*ZOOM)\.most, Math\.max\(1, t\.z \* by\)\)/, to: 'Math.max(1, t.z * by)' },
  // 4. POINTER.
  { name: 'pokes never fade', file: SIM, from: /return age <= 0 \? 1 : [^;]*;/, to: 'return 1;' },
  { name: 'faded pokes are never let go', file: SIM, from: /root\.pokes = root\.pokes\.filter\(\(p\) => real - p\.at < [\w.]*POKE\.fade\);/, to: '' },
  { name: 'BLACK HOLE does nothing', file: SIM, from: "if (mode === 'hole') {", to: "if (mode === 'none') {" },
  { name: 'IGNORE stirs too', file: SIM, from: "else if (mode === 'friction')", to: "else if (mode !== 'hole')" },
  // 5. The label's rest.
  { name: 'the label is asked while the pointer moves', file: PROBE, from: 'at = { x: next.x, y: next.y, from: time };', to: 'at = { x: next.x, y: next.y, from: at === null ? time : at.from };' },
  { name: 'a late answer is shown', file: PROBE, from: 'fresh: (id) => id === asking,', to: 'fresh: (id) => true,' },
  { name: 'the label is asked over and over', file: PROBE, from: /if \(asked \|\| time - at\.from < [\w.]*PROBE_REST_MS\)/, to: 'if (time - at.from < 500)' },
  // 6. AUTO's ladder.
  { name: 'galaxies go before the dots grow', file: SIM, from: /if \(moved > ([\w.]*AUTO)\.level && /, to: 'if (false && ' },
  { name: 'on HIGH galaxies go when larger dots are not enough', file: SIM, from: /\(values\.detail !== 'auto' && \((\w+\.)?AUTO\.dots \|\| !/, to: "(values.detail !== 'auto' && (false || !" },
  { name: 'on HIGH the dots never grow', file: 'cyclical/auto-near.js', from: /ON_HIGH = \{ on: true \}/, to: 'ON_HIGH = { on: false }' },
  { name: 'a dot size that was picked grows on HIGH', file: 'cyclical/auto-near.js', from: /own\.cell === exports\.COMES && \(own\.detail === 'auto'/, to: "(own.cell === exports.COMES || own.detail === 'high') && (own.detail === 'auto'" },
  { name: 'the new grid is judged while it gets ready', file: SIM, from: 'root.watched = undefined;', to: '' },
  { name: 'a picture in time counts as late', file: SIM, from: /beat: \{ ms: 16, missed: 0\.1 \}/, to: 'beat: { ms: 10, missed: 0.1 }' },
  { name: 'hardly ever late is too often', file: SIM, from: /beat: \{ ms: 16, missed: 0\.1 \}/, to: 'beat: { ms: 16, missed: 0.03 }' },
  { name: 'what is plain waits too', file: SIM, from: /missed: 1 \/ 3/, to: 'missed: 3' },
  { name: 'the first seconds are plain', file: SIM, from: /from: 5_?000, window/, to: 'from: 0, window' },
  { name: 'another window keeps what was judged', file: SIM, from: /if \(grown === ([\w.]*AUTO)\.dots\)/, to: 'if (true)' },
  { name: 'a few bad seconds are enough', file: SIM, from: /window: 15_?000/, to: 'window: 5000' },
  { name: 'judged while a new sky gets ready', file: SIM, from: /settles: 20_?000/, to: 'settles: 0' },
  { name: 'the ladder never steps', file: SIM, from: /([\w.]*AUTO)\.level = moved;/, to: '$1.level = 0;' },
  { name: 'the ladder never climbs back (push 2a\'s)', file: GOV, from: 'g.rung -= 1;', to: 'g.rung -= 0;' },
  { name: 'the dead band climbs (it flaps)', file: GOV, from: 'exports.CALM = 0.6;', to: 'exports.CALM = 1;' },
  { name: 'a DETAIL chosen by hand is stepped', file: SIM, from: /\(values\.detail !== 'auto' && \([^|]*\|\| [^|]*\)\) \|\| /, to: '' },
  { name: 'a slow machine\'s few frames never decide', file: SIM, from: 'least: 5, beat', to: 'least: 20, beat' },
  { name: 'SANDBOX\'s frames counted by AUTO', file: SIM, from: 'root.sandbox.on || (0, sandbox_1.gliding)', to: 'false && (0, sandbox_1.gliding)' },
  // 7. The knobs.
  { name: 'POINTER starts on IGNORE', file: DEF, from: "pointer: 'friction'", to: "pointer: 'ignore'" },
  // 8. Luke's scan lines (2026-12-06): the goo's bands drawn straight to the screen, as push 2 to 4b did.
  { name: 'the goo\'s bands drawn straight to the screen', file: SIM, from: 'state.gooFrozen, state.gooBack, view.bx, view.by);', to: 'state.density, state.gooLayer, view.bx, view.by);', also: [/state\.gooLayer = state\.gooBack;/, ''] },
  // 9. THE DRAG (Luke, 2026-12-11).
  { name: 'DRAG: it lags the hand', file: SIM, from: 'panBy(state, env, dx, dy);', to: 'panBy(state, env, dx * 0.8, dy * 0.8);' },
  { name: 'DRAG: it goes the wrong way', file: SIM, from: 'panBy(state, env, dx, dy);', to: 'panBy(state, env, -dx, -dy);' },
  { name: 'DRAG: the same pull at every zoom', file: SIM, from: '* root.cam.z * (0, cycle_1.scaleAt)', to: '* (0, cycle_1.scaleAt)' },
  { name: 'DRAG: the far side does not come in (a bare edge)', file: SIM, from: /if \(fy < 0 && fy <= edge\)\s*fy \+= hs;\s*const x = fx \| 0;/, to: 'const x = fx | 0;', also: [/if \(fy < 0 && fy <= edge\)\s*fy \+= hs;/, ''] },
  { name: 'DRAG: the dots pile on the first row (the seam)', file: SIM, from: /const edge = view\.free \? 0 : -1;/, to: 'const edge = -1;', also: [/const edge = free \? 0 : -1;/, 'const edge = -1;'] },
  { name: 'DRAG: the dither stays behind (the goo boils)', file: SIM, from: 'bx: px & 3, by: py & 3', to: 'bx: 0, by: 0' },
  { name: 'DRAG: not by whole cells', file: SIM, from: 'const whole = free && cam.z === 1;', to: 'const whole = false;' },
  { name: 'DRAG: no glide', file: SIM, from: 'root.glide = { vx: was.vx, vy: was.vy };', to: '{ }' },
  { name: 'DRAG: it glides on and on', file: SIM, from: 'keep: 0.875', to: 'keep: 0.99' },
  { name: 'DRAG: it glides with motion off', file: SIM, from: 'env.still !== true && was.far', to: 'was.far' },
  { name: 'DRAG: it glides after a hand that had stopped', file: SIM, from: /was\.vx \+= [^;]*;\s*was\.vy \+= [^;]*;\s*if \(dx === 0 && dy === 0\)\s*return;/, to: 'if (dx === 0 && dy === 0) return; was.vx = dx; was.vy = dy;' },
  { name: 'DRAG: the black hole stays where the drag began', file: SIM, from: 'if (root.drag !== null)\n            root.drag.poke = poke;', to: '' },
  { name: 'DRAG: a click moves the web', file: SIM, from: 'root.drag = !root.sandbox.on', to: 'panBy(state, env, 3, 0); root.drag = !root.sandbox.on' },
  { name: 'DRAG: rolling all the way out undoes it', file: SIM, from: ' && !root.roamed', to: '' },
  { name: 'DRAG: ESC leaves it there', file: SIM, from: /function goHome\(state\) \{/, to: 'function goHome(state) { return;' },
  { name: "DRAG: SANDBOX's tools drag too", file: SIM, from: "(!root.sandbox.on || root.sandbox.tool === 'look')", to: 'true' },
  { name: 'DRAG: with panes side by side too', file: SIM, from: /p\.down && panesShown\(state\) === 1 && /, to: 'p.down && ' },
];

const has = (text, from) => (typeof from === 'string' ? text.includes(from) : from.test(text));
const swap = (text, from, to) => (typeof from === 'string' ? text.replace(from, () => to) : text.replace(from, to));
let bad = 0;
const ONLY = process.argv[2]?.split('|');
for (const plant of PLANTS.filter((p) => ONLY === undefined || ONLY.some((o) => p.name.includes(o)))) {
  const file = path.join(OUT, plant.file);
  const original = fs.readFileSync(file, 'utf8');
  if (!has(original, plant.from) || (plant.also !== undefined && !has(original, plant.also[0]))) {
    console.log(`MISSING ${plant.name}: not in the compile of ${plant.file}`);
    bad += 1;
    continue;
  }
  try {
    let mutated = swap(original, plant.from, plant.to);
    if (plant.also !== undefined) mutated = swap(mutated, plant.also[0], plant.also[1]);
    fs.writeFileSync(file, mutated);
    // Five minutes at most a run: a plant that hangs the check is named, and not counted as caught.
    const t0 = Date.now();
    const run = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', timeout: 5 * 60_000, env: { ...process.env, CYCLICAL_SANDBOX_OUT: OUT } });
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    if (run.error !== undefined || run.signal !== null) {
      bad += 1;
      console.log(`TIMED OUT  ${plant.name} (${secs} s)`);
      continue;
    }
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${plant.name} (${secs} s): ${why.slice(0, 160)}`);
  } finally {
    fs.writeFileSync(file, original);
  }
}
// And the compile as it is passes, so each red above is the plant's.
const clean = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, CYCLICAL_SANDBOX_OUT: OUT } });
if (clean.status !== 0) {
  bad += 1;
  console.log(`the unplanted compile fails: ${clean.stderr.slice(0, 300)}`);
}
console.log(bad === 0 ? `mutate-sandbox: every plant (${PLANTS.length}) turned the check red; unplanted it is green` : `mutate-sandbox: ${bad} plant(s) not caught`);
process.exit(bad === 0 ? 0 : 1);
