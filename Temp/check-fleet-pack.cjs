/*
 * Several steps on one of the fleet's computers (scripts/fleet-pack.cjs, 2026-12-25). Nothing is sent; the runner is tried in a throwaway repository.
 *   node Temp/check-fleet-pack.cjs
 * Every step goes once, in order; what wants a machine to itself or times something stays alone; each step has a tree of its own, so what one writes no other sees; and one red step is that step's, not its neighbours'.
 */
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const FILE = path.join(process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts'), 'fleet-pack.cjs');
const { apart, order, pack, wordOf } = require(FILE);

const steps = ['npx tsc --noEmit -p .', 'npm run lint', 'npm run build', 'node Temp/a.cjs --plants', 'node Temp/a.cjs', 'node Temp/speed.cjs --plants', 'node Temp/b.cjs --plants x,y', 'mkdir -p /tmp/a && node Temp/c.cjs --plants', 'node Temp/drive-x.cjs'];
assert.deepEqual(pack(steps), [[0, 1, 3], [2], [4], [5], [6], [7], [8]], 'types, lint and plants together, the rest alone');
assert.deepEqual(pack(steps, { all: true }), [[0, 1, 3], [2], [4, 6], [5], [7], [8]], 'asked for: whatever can share');
assert.deepEqual(pack(steps, { all: true }).flat().sort((a, b) => a - b), steps.map((_, i) => i), 'each step once');
for (const step of ['node Temp/x.cjs --time', 'node Temp/ending/split.cjs --sweep', 'node Temp/hitch.cjs', 'npx playwright test', 'npm run build && node Temp/x.cjs']) assert.deepEqual(pack(['npm run lint', step, 'npm run lint'], { all: true }), [[0, 2], [1]], `${step} stays alone`);

const place = fs.mkdtempSync(path.join(os.tmpdir(), 'fleet-pack-'));
const repo = path.join(place, 'repo');
fs.mkdirSync(path.join(repo, 'scripts'), { recursive: true });
fs.mkdirSync(path.join(repo, 'node_modules'));
fs.copyFileSync(FILE, path.join(repo, 'scripts', 'fleet-pack.cjs'));
fs.writeFileSync(path.join(repo, 'it.txt'), 'whole\n');
fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules\n');
const git = (...args) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@example.test', '-c', 'core.autocrlf=false', ...args], { cwd: repo, stdio: 'pipe' });
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'x');
const three = ['echo broken > it.txt; sleep 1; cat it.txt; exit 3', 'sleep 0.5; cat it.txt', 'cat it.txt; echo "PACK is a word"; ls node_modules; echo done'];
const said = spawnSync('bash', ['-c', order(three)], { cwd: repo, encoding: 'utf8' });
// (Each in the place it had, for the second try: the trees of the first are gone.)
for (const n of [1, 2]) { spawnSync('git', ['worktree', 'remove', '--force', path.join(place, `pack-${n}`)], { cwd: repo }); fs.rmSync(path.join(place, `pack-temp-${n}`), { recursive: true, force: true }); }
const drew = ['mkdir -p Temp/shots; echo one > Temp/shots/a.png', 'mkdir -p Temp/shots/deep; echo two > Temp/shots/a.png; echo three > Temp/shots/deep/b.png'];
const kept = spawnSync('bash', ['-c', order(drew, 'Temp/shots')], { cwd: repo, encoding: 'utf8' });
if (said.error || /symlink|EPERM/.test(said.stderr)) console.log('NOT JUDGED: no links between folders on this machine: the runner is judged on GitHub');
else {
  assert.equal(said.status, 1, said.stderr);
  const [one, two, last] = apart(said.stdout, three);
  assert.deepEqual([one.ok, one.text], [false, 'broken\n'], 'the red one is red');
  assert.deepEqual([two.ok, two.text], [true, 'whole\n'], 'and its neighbour never saw what it wrote');
  assert.equal(kept.status, 0, kept.stderr);
  assert.deepEqual(['a.png', 'step-2/a.png', 'step-2/deep/b.png'].map((f) => fs.readFileSync(path.join(repo, 'Temp/shots', f), 'utf8')), ['one\n', 'two\n', 'three\n'], 'the pictures of both steps come back, and none writes over the other');
  assert.ok(!fs.existsSync(path.join(repo, 'Temp/shots/step-2/step-2')));
  assert.deepEqual([last.ok, last.text], [true, 'whole\nPACK is a word\ndone\n']);
}
const word = wordOf(['a', 'b', 'c']);
assert.deepEqual(apart(`${word} BEGIN 0\nx\n${word} ok 0 4\n${word} BEGIN 1\nPACK ok 1 4\nhung`, ['a', 'b', 'c']).map((part) => part.ok), [true, false, false], 'one that never ended is not ok, whatever it says itself, nor one that never began');
fs.rmSync(place, { recursive: true, force: true });
console.log('three steps on one computer: each once, each in its own tree, and what times something alone');
if (said.error || /symlink|EPERM/.test(said.stderr)) process.exitCode = 3;
