/* Each claim of check-omega-auto-near seen red: the line broken in a copy, the check must fail. node Temp/AUTO-EVERYWHERE/mutate.cjs */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawn } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const NEAR = 'cyclical/auto-near.ts', DIVE = 'cyclical/dive.ts', GOV = 'cyclical/governor.ts';
const PLANTS = [
  ['never steps down', NEAR, 'over: 14,', 'over: 1400,'],
  ['never comes back', NEAR, 'calm: [0.88, 0.88, 0.68]', 'calm: [0, 0, 0]'],
  ['one slow frame counts', GOV, 'return a[m >> 1];', 'return a[m - 1];'],
  ['a pause is not a coming afresh', NEAR, 'if (held || now - n.last > JUMP_MS)', 'if (held)'],
  ['no settling', NEAR, 'settles: 2_000', 'settles: 0'],
  ['a flight judged', NEAR, "at ?? (n.place === null ? 'galaxy' : null)", "at ?? n.place ?? 'galaxy'"],
  ['to and fro', NEAR, 'calm: [0.88, 0.88, 0.68]', 'calm: [1, 1, 1]'],
  ['one memory for all places', NEAR, 'Object.fromEntries(PLACES.map((place) => [place, ladder(NEAR.calm)]))', '((one) => Object.fromEntries(PLACES.map((place) => [place, one])))(ladder(NEAR.calm))'],
  ['the dots flip at every stop', NEAR, '(judged && feed(n.carry, ms, now) === 0)', 'true'],
  ['the dots brought are taken off by the clock alone', NEAR, '(judged && feed(n.carry, ms, now) === 0)', 'now - n.here >= NEAR.quiet'],
  ['the edge of a place taken up', NEAR, 'holds: 1_000', 'holds: 0'],
  ['a DOT SIZE picked is overruled', NEAR, 'own.cell === COMES &&', ''],
  ['the night sky jumps', NEAR, 'dt / NEAR.fades', '1'],
  ['a DETAIL picked is overruled', DIVE, "!AUTO.on || values.detail !== 'auto') resetNear", '!AUTO.on) resetNear'],
  ['the sky is not told', DIVE, "if (AUTO.on && values.detail === 'auto') Object.assign(galaxy.gov, shedNear(NEAR_WATCH, galaxy.gov.ground));", 'if (false) {}'],
  ['a DETAIL picked loses the older watch', DIVE, "if (AUTO.on && values.detail === 'auto') Object.assign", 'if (AUTO.on) Object.assign'],
  ['HIGH picked keeps what AUTO let go', DIVE, 'else if (AUTO.on && galaxy.gov.night !== undefined)', 'else if (false)'],
  ['a quick machine loses something', NEAR, '{ level: 0, night: 1 }', '{ level: 0, night: 0.5 }'],
  ['STARFIELDPLUS unwatched', 'starfieldplus/draw-last.ts', 'if (!still) stepGovernor', 'if (state.features.omega) stepGovernor'],
  ['the ground gives way first', NEAR, 'stepOf(n) !== n.steps - 1 ? 0 : n.held', 'n.held'],
  ['the ground never gives way', NEAR, 'n.held ? n.ground : ground', '0'],
  ['the view swings', 'starfieldplus/step.ts', 'state.aim[key] *= by', 'state.aim[key] *= 1'],
  ['held, and judged', NEAR, 'if (n.place === null || held) return;', 'if (n.place === null) return;'],
  ['let go, and judged at once', NEAR, 'if (held || now - n.last > JUMP_MS)', 'if (now - n.last > JUMP_MS)'],
  ['held, and the ground steps', NEAR, 'n.held ? n.ground : ground', 'ground'],
  ['the chart keeps the dots', 'cyclical/survey.ts', 'web.filter((each) => each.id !== AUTO_DOTS || AUTO.dots)', 'web'],
  ['held, the night sky of the place before', NEAR, 'n.place === null || held) n.night', 'n.place === null) n.night'],
  ['paused is not held', 'cyclical/sandbox.ts', 'clock.own && (clock.paused || (clock.pace > 0', 'clock.own && ((clock.pace > 0'],
  ['REAL TIME is not held', 'cyclical/sandbox.ts', '(clock.pace > 0 && clock.pace <= REAL_PACE)', 'false'],
  ['every slow pace is held', 'cyclical/sandbox.ts', 'clock.pace <= REAL_PACE)', 'clock.pace < HOUR_S)'],
  ['stuck with a DOT SIZE picked', NEAR, 'dots ? STEPS.length : DOT', 'STEPS.length'],
];
const only = process.argv[2];
const run = ([name, file, ...swaps]) => new Promise((done) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-near-'));
  fs.cpSync(path.join(ROOT, 'app/lib/backdrops'), path.join(dir, 'app/lib/backdrops'), { recursive: true });
  for (const extra of fs.readdirSync(path.join(ROOT, 'app/lib'))) if (extra !== 'backdrops') fs.symlinkSync(path.join(ROOT, 'app/lib', extra), path.join(dir, 'app/lib', extra));
  const at = path.join(dir, 'app/lib/backdrops', file); let text = fs.readFileSync(at, 'utf8');
  for (let n = 0; n < swaps.length; n += 2) { if (text.split(swaps[n]).length !== 2) throw new Error(`${name}: its line is not there once: ${swaps[n]}`); text = text.replace(swaps[n], () => swaps[n + 1]); }
  fs.writeFileSync(at, text);
  const c = spawn(process.execPath, [path.join(__dirname, '..', 'check-omega-auto-near.cjs')], { env: { ...process.env, AUTO_NEAR_TREE: dir } });
  let err = ''; c.stderr.on('data', (d) => (err += d)); c.on('close', (code) => { fs.rmSync(dir, { recursive: true, force: true }); done([name, code !== 0 && /AssertionError/.test(err), (err.match(/AssertionError \[[^\n]*/) ?? [err.slice(0, 200)])[0].slice(0, 170)]); });
});
(async () => { const left = PLANTS.filter(([name]) => only === undefined || name.includes(only)); let bad = 0; await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) { const [name, red, why] = await run(left.shift()); if (!red) bad += 1; console.log(red ? 'RED  ' : 'GREEN (not caught)', name, '|', why); } })); process.exit(bad); })();
