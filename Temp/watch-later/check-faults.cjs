/*
 * Plants a fault at a time in the compiled WATCH LATER rules (Temp/watch-later-out) and sees that Temp/check-watch-later.cjs fails on each,
 * then passes again. Run after that check's own `npx tsc` line:  node Temp/watch-later/check-faults.cjs
 *
 * Then the same for the two lines of Temp/check-youtube-mine.cjs that WATCH LATER's key changed (after that check's own `npx tsc` line):
 * a source file is read with the fault swapped in, by the check only, so nothing on disk changes and nothing else running sees it.
 */
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..', '..');
const out = join(__dirname, '..', 'watch-later-out');
const check = () => spawnSync(process.execPath, [join(__dirname, '..', 'check-watch-later.cjs')], { encoding: 'utf8' });
const faults = [
  ['a save by hand ignores FORGET THIS SITE (mock)', 'watch-later/later.js', "if ((0, exports.isForgotten)(thing.address, rules))", 'if (false)'],
  ["a YouTube address is kept as the card has it, so the file's copy is a second line", 'watch-later/later.js', "known.ok && known.link.kind === 'youtube' ? known.link.url : link", 'link'],
  ['taking out deletes the row on the account', 'watch-later/repository.js', ".update({ removed_at: new Date().toISOString(), title: '', maker: '', picture: null })", '.delete()'],
  ['ERASE YOUTUBE takes every line', 'history/visits/repository.js', "source === null ? later : later.eq('source', 'youtube')", 'later'],
  ['a save leaves the marker on', 'watch-later/repository.js', 'removed_at: null }', 'removed_at: new Date().toISOString() }'],
  // e70f3cdd's own line (added 2026-12-19): a 401 (kept off other sites) or a 403 (private) marked a video gone for good.
  ['a 401 or a 403 from YouTube marks a video gone (e70f3cdd)', 'watch-later/store.js', 'response.status === 404', 'response.status === 401 || response.status === 403 || response.status === 404'],
  ["a server's error marks a video gone", 'watch-later/store.js', 'response.status === 404', '(response.status === 404 || response.status >= 500)'],
  ['a 404 marks nothing', 'watch-later/store.js', 'response.status === 404', 'false'],
];
let missed = 0;
for (const [name, file, from, to] of faults) {
  const at = join(out, file);
  const was = readFileSync(at, 'utf8');
  if (was.split(from).length !== 2) {
    console.log(`  FAIL could not plant: ${name}`);
    missed += 1;
    continue;
  }
  writeFileSync(at, was.replace(from, () => to));
  const run = check();
  writeFileSync(at, was);
  const caught = run.status !== 0;
  if (!caught) missed += 1;
  console.log(`  ${caught ? 'ok  ' : 'FAIL'} ${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*: ?([^\n]*)/) ?? [])[1] ?? 'failed'})` : ''}`);
}
const last = check();
console.log(`  ${last.status === 0 ? 'ok  ' : 'FAIL'} with no fault it passes`);
if (last.status !== 0) missed += 1;

// check-youtube-mine.cjs reads app/components/WebStream.tsx itself: the fault is swapped in as it reads, for that run only.
const mine = join(root, 'Temp', 'check-youtube-mine.cjs');
const plantedRead = `
const fs = require('node:fs');
const path = require('node:path');
const file = path.resolve(process.env.PLANT_FILE);
const real = fs.readFileSync;
fs.readFileSync = function (at, ...rest) {
  const text = real.call(this, at, ...rest);
  return typeof at === 'string' && typeof text === 'string' && path.resolve(at) === file ? text.replace(process.env.PLANT_FROM, () => process.env.PLANT_TO) : text;
};
require(process.env.PLANT_CHECK);
`;
const runMine = (plant) => spawnSync(process.execPath, ['-e', plantedRead], { cwd: root, encoding: 'utf8', env: { ...process.env, PLANT_CHECK: mine, PLANT_FILE: plant?.file ?? '', PLANT_FROM: plant?.from ?? '', PLANT_TO: plant?.to ?? '' } });
const sourceFaults = [
  ['the YOUR YOUTUBE key opens WATCH LATER instead', 'app/components/WebStream.tsx', "onClick={() => toggleHome('youtube')}", "onClick={() => toggleHome('later')}"],
  ['the YOUR YOUTUBE view never shows', 'app/components/WebStream.tsx', ') : home ? youtubeHome() :', ") : home === 'later' ? youtubeHome() :"],
];
for (const [name, file, from, to] of sourceFaults) {
  if (readFileSync(join(root, file), 'utf8').split(from).length !== 2) {
    console.log(`  FAIL could not plant: ${name}`);
    missed += 1;
    continue;
  }
  const run = runMine({ file: join(root, file), from, to });
  const caught = run.status !== 0;
  if (!caught) missed += 1;
  console.log(`  ${caught ? 'ok  ' : 'FAIL'} ${caught ? 'caught' : 'MISSED'} by check-youtube-mine: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*: ?([^\n]*)/) ?? [])[1] ?? 'failed'})` : ''}`);
}
const mineClean = runMine(null);
console.log(`  ${mineClean.status === 0 ? 'ok  ' : 'FAIL'} check-youtube-mine with no fault passes`);
process.exit(missed > 0 || mineClean.status !== 0 ? 1 : 0);
