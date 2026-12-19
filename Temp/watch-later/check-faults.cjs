/*
 * Plants a fault at a time in the compiled WATCH LATER rules (Temp/watch-later-out) and sees that Temp/check-watch-later.cjs fails on each,
 * then passes again. Run after that check's own `npx tsc` line:  node Temp/watch-later/check-faults.cjs
 */
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const out = join(__dirname, '..', 'watch-later-out');
const check = () => spawnSync(process.execPath, [join(__dirname, '..', 'check-watch-later.cjs')], { encoding: 'utf8' });
const faults = [
  ['a save by hand ignores FORGET THIS SITE (mock)', 'watch-later/later.js', "if ((0, exports.isForgotten)(thing.address, rules))", 'if (false)'],
  ["a YouTube address is kept as the card has it, so the file's copy is a second line", 'watch-later/later.js', "known.ok && known.link.kind === 'youtube' ? known.link.url : link", 'link'],
  ['taking out deletes the row on the account', 'watch-later/repository.js', ".update({ removed_at: new Date().toISOString(), title: '', maker: '', picture: null })", '.delete()'],
  ['ERASE YOUTUBE takes every line', 'history/visits/repository.js', "source === null ? later : later.eq('source', 'youtube')", 'later'],
  ['a save leaves the marker on', 'watch-later/repository.js', 'removed_at: null }', 'removed_at: new Date().toISOString() }'],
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
process.exit(missed > 0 || last.status !== 0 ? 1 : 0);
