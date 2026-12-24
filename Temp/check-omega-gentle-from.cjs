/*
 * THE MAP GATHERS GENTLY: the one number set as it lands, `GENTLE_FROM` (`cyclical/rails.ts`), the first cycle that goes by it. Nobody's universe may change under them, so it has to begin at least an
 * hour after the site has it:
 *   - not on main yet (origin/main has another number, or the switch off): at least an hour from NOW. Red means: set it to the number this says, in the last commit before the push.
 *   - on main: at least an hour after main got it, which stays so for good. (By main's own commit that brought it, so a merge days after the number was written is seen.)
 *   node Temp/check-omega-gentle-from.cjs    [--now 2026-12-26T00:30Z] (as if it were then)    --plants (each to be seen red)
 */
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');
const { engine } = require('./THE-VIEW/load.cjs');

const ROOT = path.join(__dirname, '..');
const FILE = 'app/lib/backdrops/cyclical/rails.ts';
const HOUR = 3_600_000;
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);

if (process.argv.includes('--plants')) {
  const { startsAt, from } = JSON.parse(spawnSync(process.execPath, [__filename, '--say'], { encoding: 'utf8' }).stdout);
  const runs = [['two hours before it begins', startsAt - 2 * HOUR, 0], ['half an hour before it begins', startsAt - HOUR / 2, 1], ['once it has begun', startsAt + HOUR / 2, 1]];
  let bad = 0;
  for (const [what, now, want] of runs) {
    const run = spawnSync(process.execPath, [__filename, '--now', new Date(now).toISOString(), '--unlanded'], { encoding: 'utf8' });
    const ok = run.status === want;
    if (!ok) bad += 1;
    console.log(`${ok ? 'ok ' : 'RED'} landed ${what} (cycle ${from}): ${run.stdout.trim().split('\n').pop()}`);
  }
  process.exit(bad === 0 ? 0 : 1);
}

const e = engine();
const R = e.lib('cyclical/rails.ts');
const { CYCLE_EPOCH } = e.lib('cyclical/cycle.ts');
const from = R.GENTLE_FROM;
const startsAt = CYCLE_EPOCH + from * HOUR;
if (process.argv.includes('--say')) {
  console.log(JSON.stringify({ from, startsAt }));
  process.exit(0);
}
const date = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const git = (...args) => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch { return null; } };
/** The number and the switch as some commit has them. */
const said = (source) => source !== null && `${/GENTLE_FROM = (\d+)/.exec(source)?.[1]} ${/GENTLE = \{ on: (true|false)/.exec(source)?.[1]}`;
const mine = `${from} ${R.GENTLE.on}`;

if (!R.GENTLE.on) {
  console.log('check-omega-gentle-from: OK (the switch is off: no cycle goes by it)');
  process.exit(0);
}
if (R.GENTLE.from !== from) {
  console.log(`RED GENTLE.from is ${R.GENTLE.from}, not GENTLE_FROM (${from})`);
  process.exit(1);
}
const main = process.argv.includes('--unlanded') ? null : said(git('show', `origin/main:${FILE}`));
let [got, how] = [arg('--now') === undefined ? Date.now() : Date.parse(arg('--now')), 'it is not on main yet, and it is'];
if (main === mine) {
  // The oldest of main's own commits, from the newest back, that has it so.
  let first = null;
  for (const line of (git('log', '--first-parent', '--format=%H %ct', 'origin/main', '--', FILE) ?? '').split('\n').filter(Boolean)) {
    const [sha, at] = line.split(' ');
    if (said(git('show', `${sha}:${FILE}`)) !== mine) break;
    first = Number(at) * 1000;
  }
  if (first !== null) [got, how] = [first, 'main has had it since'];
}
const next = Math.ceil((got + HOUR - CYCLE_EPOCH) / HOUR);
// (Its number goes by a cycle's own length, so only CYCLE 60, what everybody has who chose nothing, is held to the hour; the others are said.)
for (const minutes of [10, 30, 60, 120, 180]) {
  const at = CYCLE_EPOCH + from * minutes * 60_000;
  console.log(`  at CYCLE ${minutes}: ${at <= got ? 'past it already, so the new map comes with the first load, in the middle of a universe' : `begins ${date(at)}`}`);
}
const ok = startsAt >= got + HOUR;
console.log(ok
  ? `check-omega-gentle-from: OK (cycle ${from} begins ${date(startsAt)}; ${how} ${date(got)})`
  : `RED cycle ${from} begins ${date(startsAt)}; ${how} ${date(got)}: too soon, or begun already. Set GENTLE_FROM to ${next} (${date(CYCLE_EPOCH + next * HOUR)}) or later`);
process.exit(ok ? 0 : 1);
