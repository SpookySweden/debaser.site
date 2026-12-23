/*
 * STORMS, each wired line seen red (after the split of sim.ts): for every line below, a copy of the compiled code with that line
 * broken is put through the three checks, and at least one must fail. `node Temp/weather/prove-lines.cjs [part]` (from the root;
 * four side by side, about two minutes). It works on copies under Temp/weather/build, never on the real files.
 */
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const BUILD = path.join(ROOT, 'Temp', 'weather', 'build');
const WHOLE = path.join(BUILD, 'lines');
const G = 'backdrops/starfieldplus/';
/** [what, file, the text in the compiled code (a string, or a pattern), what it becomes]. */
const PLANTS = [
  ["STARFIELDPLUS given OMEGA's storms", null, /\bfeatures\.omega\b/g, 'constructor'],
  ["the weather's pace (step.ts)", G + 'step.js', '1 / 60 - stop(sandboxStep, state.clock - 1 / 60 - state.heldClock)', '(1 - slow) / 60'],
  ['the storms watched (step.ts)', G + 'step.js', /if \(state\.features\.omega\)\s*\(0, storms_1\.stepStorms\)/, 'if (false)(0, storms_1.stepStorms)'],
  ["the storms' keys (keys.ts)", G + 'keys.js', /state\.features\.omega && \(0, storms_1\.stormAct\)/, 'false && (0, storms_1.stormAct)'],
  ['the ride from orbit (step-visit.ts)', G + 'step-visit.js', /state\.features\.omega && state\.storms\.ride !== null/, 'false'],
  ['the ride near the ground (step-ground.ts)', G + 'step-ground.js', /state\.features\.omega && state\.storms\.ride !== null/, 'false'],
  ['a click in a ring (hands-picks.ts)', G + 'hands-picks.js', /state\.features\.omega && best >= 0 && best === visit\.planet/, 'false && best >= 0 && best === visit.planet'],
  ['the rings (draw-bodies.ts)', G + 'draw-bodies.js', /state\.features\.omega && mine && frame !== undefined/, 'false'],
  ["the storm's lightning round you (draw-bodies.ts)", G + 'draw-bodies.js', /state\.features\.omega \? \(0, storms_1\.stormAir\)\(state\.storms, climate\) : climate/g, 'climate'],
  ["the lightning's clock (state.ts)", G + 'state.js', /state\.features\.omega \? state\.t \+ state\.heldT - state\.heldAir : state\.clock/, 'state.clock'],
  ['the air held with a paused clock (step.ts)', G + 'step.js', /state\.heldAir \+= asked/, 'void asked'],
  ["the air's own rate by the ground (step.ts)", G + 'step.js', 'state.airRate === undefined', 'true'],
  ["the air's own hand on the one line, by the ground (world-clock.ts)", 'backdrops/cyclical/world-clock.js', 'running.at.day, running.at.air]', 'running.at.day, running.at.orbit]'],
  ["a gas world's storms by the air's clock (draw-bodies.ts)", G + 'draw-bodies.js', /clock: \(0, state_1\.airClock\)\(state\), pattern: deck/, 'clock: state.clock, pattern: deck'],
  ["a rocky world's clouds by the air's clock (draw-bodies.ts)", G + 'draw-bodies.js', /airClock: \(0, state_1\.airClock\)\(state\)/, 'airClock: state.clock'],
  ["a name pulled in from the screen's edge", G + 'storms.js', 'Math.max(0, Math.min(w - wide, want.x0))', 'want.x0'],
  ['no name written above the screen', G + 'storms.js', 'room.y0 < 0', 'false'],
  ['a storm that needs no wind (climate.ts)', G + 'climate.js', 'lift * STORMY - STORM_FROM', '0.5 * STORMY - STORM_FROM'],
  ['a storm that needs no wet air (climate.ts)', G + 'climate.js', '(full - 0.45) / 0.3', '1'],
  ["an EYE world's storms where they are drawn", G + 'storms.js', 'watch(storms, eyed ?', 'watch(storms, false ?'],
  ['no name over a window', G + 'storms.js', 'const rooms = [...view.solids]', 'const rooms = []'],
  ["no name over another storm's", G + 'storms.js', 'rooms.push(room)', 'void room'],
  ['the ring made of light dots', G + 'storms.js', /pixels\[i\] = \(0, on_page_1\.laidOn\)\(pixels\[i\], .*0\.9 \* s\.light\)\);/, ''],
  ["the ring's dark foot, black on bright cloud", G + 'storms.js', /\(0\.27 \* Math\.max/, '(0 * Math.max'],
  ["the ring's dark foot, on bright cloud", G + 'storms.js', /if \(x \+ 1 < w && y \+ 1 < h && onPlanet/, 'if (false'],
];
const CHECKS = ['check-starfield-weather-time.cjs', 'check-starfield-storms.cjs', 'check-cyclical-storms.cjs'];
const js = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? js(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));
const run = (check, out) => new Promise((done) => {
  let said = '';
  const child = spawn(process.execPath, [path.join(ROOT, 'Temp', check), out], { cwd: ROOT });
  for (const from of [child.stdout, child.stderr]) from.on('data', (d) => (said += d));
  child.on('close', (code) => done([code, said]));
});

(async () => {
  fs.rmSync(WHOLE, { recursive: true, force: true });
  const from = ['cyclical/dive', 'cyclical/def', 'starfieldplus/def', 'engine', 'knobs'].map((f) => `app/lib/backdrops/${f}.ts`);
  try {
    execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', ...from, '--outDir', WHOLE, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'ignore' });
  } catch { /* (type errors are the typecheck's to judge) */ }
  const only = process.argv[2] === undefined ? null : new RegExp(process.argv[2]);
  const wanted = [['nothing broken', null, null, null], ...PLANTS].filter(([what]) => only === null || only.test(what));
  let bad = 0;
  const one = async ([what, file, text, to], n) => {
    const out = path.join(BUILD, `plant-${n}`);
    fs.rmSync(out, { recursive: true, force: true });
    fs.cpSync(WHOLE, out, { recursive: true });
    let hits = 0;
    if (text !== null) for (const f of file === null ? js(path.join(out, G)) : [path.join(out, file)]) {
      const was = fs.readFileSync(f, 'utf8');
      const now = was.replace(text, () => ((hits += 1), to));
      if (now !== was) fs.writeFileSync(f, now);
    }
    const red = [];
    let first = '';
    for (const check of CHECKS) {
      const [code, said] = await run(check, out);
      if (code === 0) continue;
      red.push(check);
      first ||= said.split('\n').filter((line) => line.trim() !== '').slice(0, 2).join(' ').slice(0, 260);
      if (text !== null) break;
    }
    const right = text === null ? red.length === 0 : hits > 0 && red.length > 0 && /\d+ of \d+ failed/.test(first); // (a check that only fell over proves nothing)
    if (!right) bad += 1;
    console.log(`${right ? 'ok  ' : 'BAD '} ${what}: ${text === null ? '' : `${hits} place(s), `}${red.length === 0 ? 'all green' : `RED in ${red[0]}: ${first}`}`);
    fs.rmSync(out, { recursive: true, force: true });
  };
  const left = wanted.map((plant, n) => [plant, n]);
  await Promise.all(Array.from({ length: 4 }, async () => { for (let next = left.shift(); next !== undefined; next = left.shift()) await one(...next); }));
  process.exit(bad === 0 ? 0 : 1);
})();
