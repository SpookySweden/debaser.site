/*
 * STARFIELDPLUS-4 scratch: a red-first proof in one call (docs/sessions.md, the heavy-step card, line 1).
 *   node Temp/starfieldplus-4/red-green.cjs <file> <marker-start> <marker-end> -- <drive args...>
 * Takes out of <file> every line from the one holding <marker-start> to the one holding <marker-end> (both included), runs
 * the drive through Temp/run-mock-drive.cjs (expected RED), puts the file back byte for byte, runs it again (expected GREEN).
 * Exit 0 only when the first run failed and the second passed.
 */
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const argv = process.argv.slice(2);
const cut = argv.indexOf('--');
const [file, startMark, endMark] = argv.slice(0, cut);
const driveArgs = argv.slice(cut + 1);
const path = join(ROOT, file);
const original = readFileSync(path);

const lines = original.toString('utf8').split('\n');
const from = lines.findIndex((line) => line.includes(startMark));
const to = lines.findIndex((line, i) => i >= from && line.includes(endMark));
if (from < 0 || to < 0) {
  console.log(`red-green: markers not found in ${file}`);
  process.exit(2);
}
const run = (label) => {
  console.log(`\n=== ${label} ===`);
  const result = spawnSync(process.execPath, [join(ROOT, 'Temp', 'run-mock-drive.cjs'), ...driveArgs], { cwd: ROOT, stdio: 'inherit' });
  return result.status;
};

let red;
try {
  writeFileSync(path, [...lines.slice(0, from), ...lines.slice(to + 1)].join('\n'));
  console.log(`red-green: took lines ${from + 1}-${to + 1} out of ${file}`);
  red = run('RED (the fix taken out)');
} finally {
  writeFileSync(path, original);
}
const green = run('GREEN (restored)');
console.log(`\nred-green: red run exit ${red} (want non-zero), green run exit ${green} (want 0)`);
process.exit(red !== 0 && green === 0 ? 0 : 1);
