// @serial: measures speed (ask it through heavy-step with --alone).
// STARFIELD DESCENT push 7a (THE GROUND) frame cost: a rocky world with air followed down to the bottom (the ground drawn
// whole every frame), by day and by night, MAN-MADE off and on, each view found ONCE and then timed with the ground on and
// off in turn on the same sky (on, off, on, off, on, off: the light's drift falls on both alike), median of the three each.
// Luke's budget (2026-12-04): "at most 4ms more per frame".
// Run from the worktree:  node Temp/starfieldplus/frame-budget-ground.cjs [--limit-min 12]
// It compiles the sky into Temp/starfieldplus/frame-budget-out and stops itself past its time limit (default 12 minutes:
// no step holds a machine over 15).
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const limitAt = process.argv.indexOf('--limit-min');
const LIMIT_MS = (limitAt > 0 ? Number(process.argv[limitAt + 1]) : 12) * 60_000;
const started = Date.now();
// The timing is one synchronous loop (a timer would never fire inside it): every frame drawn asks the clock instead.
const inTime = () => {
  if (Date.now() - started > LIMIT_MS) {
    console.log(`TIME LIMIT: stopped after ${((Date.now() - started) / 60_000).toFixed(1)} minutes (limit ${LIMIT_MS / 60_000})`);
    process.exit(3);
  }
};
const games = () => {
  let list = '';
  try {
    list = execFileSync('tasklist', ['/fo', 'csv', '/nh'], { encoding: 'utf8' });
  } catch {
    return 'games: (tasklist failed)';
  }
  const found = ['League of Legends.exe', 'Hearthstone.exe', 'LeagueClient.exe'].filter((g) => list.includes(`"${g}"`));
  return `${new Date().toISOString()} games running: ${found.length ? found.join(', ') : 'none'}`;
};

console.log(`BEFORE: ${games()}`);
const out = path.join(__dirname, 'frame-budget-out');
const dir = 'app/lib/backdrops/starfieldplus';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`);
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', ...files, 'app/lib/backdrops/engine.ts', 'app/lib/backdrops/knobs.ts', '--outDir', out, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });

const OUT = path.join(out, 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const A = require(path.join(OUT, 'starfieldplus/air.js'));
const G = require(path.join(OUT, 'starfieldplus/ground.js'));
const engine = ST.starfieldplusEngine;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const [w, h] = [Math.ceil(1366 / 3), Math.ceil(768 / 3)];
const env = { w, h, pointer: null, solids: [], random: Math.random };
const defaults = K.parseValues(STARFIELD_PLUS_DEF, {});
const pixels = new Uint32Array(w * h);
const run = (state, values, n) => {
  for (let i = 0; i < n; i += 1) {
    inTime();
    engine.step(state, values, env);
    engine.render(state, values, pixels, palette, env);
  }
};
const time = (state, values, frames = 600) => {
  const each = [];
  for (let i = 0; i < frames; i += 1) {
    inTime();
    const t = process.hrtime.bigint();
    engine.step(state, values, env);
    engine.render(state, values, pixels, palette, env);
    each.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  each.sort((a, b) => a - b);
  return { mean: each.reduce((s, v) => s + v, 0) / frames, p95: each[Math.floor(frames * 0.95)] };
};
// The day the sky is drawn with (airSky's 11th argument) and the ground's part (groundView's 7th), read while drawing.
const sky = A.airSky;
let days = [];
A.airSky = (...args) => {
  days.push(args[10]);
  return sky(...args);
};
const view = G.groundView;
let parts = [];
G.groundView = (...args) => {
  parts.push(args[6]);
  return view(...args);
};
// Found once: the first rocky world (radius 0.24 to 0.36) with air whose light fits over 120 frames, the ground drawn whole.
// At most 40 worlds tried (each about 900 frames): it says so and stops rather than search for hours.
const find = (fits, values) => {
  const s = engine.init(env, values);
  run(s, values, 60);
  const tried = new Set();
  let tries = 0;
  for (let n = 0; n < 600 && tries < 40; n += 1) {
    engine.action(s, n === 0 ? 'nearest' : 'next', values, env);
    const k = s.visit.system;
    const p = s.systems[k].planets.findIndex((planet, i) => i < Math.round(values.planets) && planet.radius > 0.24 && planet.radius <= 0.36 && !tried.has(`${k}:${i}`));
    if (p < 0) continue;
    tried.add(`${k}:${p}`);
    tries += 1;
    run(s, values, 200);
    for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', values, env);
    run(s, values, 200);
    if (s.visit.planet !== p) continue;
    for (let i = 0; i < 80; i += 1) engine.action(s, 'zoom-in', values, env);
    run(s, values, 300);
    days = [];
    parts = [];
    run(s, values, 120);
    if (days.length >= 120 && days.every(fits) && parts.length >= 120 && parts.every((part) => part === 1)) return { s, tries };
  }
  console.log(`  not found in ${tries} worlds tried`);
  return null;
};
const made = { ...defaults, manmade: true };
const views = [
  ['THE GROUND, BY DAY', (day) => day >= 0.8, defaults],
  ['THE GROUND, BY NIGHT', (day) => day <= 0.1, defaults],
  ['THE GROUND, BY DAY, MAN-MADE ON', (day) => day >= 0.8, made],
  ['THE GROUND, BY NIGHT, MAN-MADE ON', (day) => day <= 0.1, made],
];
console.log(`machine ${os.hostname()} (${os.cpus()[0].model.trim()} x${os.cpus().length}), node ${process.version}; ${w}x${h} dots (1366x768 at 3 px); ground on and off in turn, 3 rounds of 600 frames each, median round; limit ${LIMIT_MS / 60_000} min`);
let worst = -Infinity;
for (const [name, fits, values] of views) {
  const found = find(fits, values);
  if (!found) continue;
  const { s, tries } = found;
  const on = [];
  const off = [];
  const said = [];
  for (let r = 0; r < 3; r += 1) {
    G.GROUND.on = true;
    days = [];
    parts = [];
    on.push(time(s, values));
    said.push(`on: day ${Math.min(...days).toFixed(2)}-${Math.max(...days).toFixed(2)}, ground ${parts.length}x`);
    G.GROUND.on = false;
    days = [];
    parts = [];
    off.push(time(s, values));
    said.push(`off: day ${Math.min(...days).toFixed(2)}-${Math.max(...days).toFixed(2)}, ground ${parts.length}x`);
  }
  G.GROUND.on = true;
  const median = (list) => [...list].sort((a, b) => a.mean - b.mean)[1];
  const [mOn, mOff] = [median(on), median(off)];
  const more = mOn.mean - mOff.mean;
  worst = Math.max(worst, more);
  console.log(`  ${name.padEnd(34)} ON ${mOn.mean.toFixed(2)} ms (95% ${mOn.p95.toFixed(2)})  OFF ${mOff.mean.toFixed(2)} ms (95% ${mOff.p95.toFixed(2)})  +${more.toFixed(2)} ms ${more <= 4 ? 'within' : 'OVER'} the 4 ms`);
  console.log(`    rounds on ${on.map((x) => x.mean.toFixed(2)).join(' / ')}, off ${off.map((x) => x.mean.toFixed(2)).join(' / ')}; system ${s.visit.system} planet ${s.visit.planet} zoom ${s.visit.zoom.toFixed(3)}, ${tries} tried; ${said.join('; ')}`);
}
console.log(`worst +${worst.toFixed(2)} ms; ${((Date.now() - started) / 60_000).toFixed(1)} minutes`);
console.log(`AFTER: ${games()}`);
