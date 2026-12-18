// Checks that time themselves run alone, one at a time at the end of a run, and a red in one says TIMING RED UNDER LOAD
// with the command that judges it alone (scripts/run-checks.cjs TIMING; coordinator-1218, 2026-12-18).
// Runs the real run-checks.cjs in a throwaway folder with fake checks; also runs a PLANT (the same file with the timing
// rule cut out) that must show the overlap, so a green here means the rule did it.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SRC = process.env.CHECK_TIMING_SRC || path.join(__dirname, '..', 'scripts'); // CHECK_TIMING_SRC: a folder holding another run-checks.cjs (the red-first proof)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'timing-alone-'));

function sandbox(name, mutate) {
  const root = path.join(tmp, name);
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(root, 'Temp'), { recursive: true });
  let text = fs.readFileSync(path.join(SRC, 'run-checks.cjs'), 'utf8');
  if (mutate) text = mutate(text);
  fs.writeFileSync(path.join(root, 'scripts', 'run-checks.cjs'), text);
  for (const extra of ['checks-pool.cjs', 'checks-changed.cjs', 'known-red-checks.cjs']) if (fs.existsSync(path.join(SRC, extra))) fs.copyFileSync(path.join(SRC, extra), path.join(root, 'scripts', extra));
  fs.writeFileSync(path.join(root, 'package.json'), '{"name":"fake","private":true}');
  const busy = (n) => `const fs=require('fs'),p=require('path');const m=p.join(__dirname,'busy-${n}');fs.writeFileSync(m,'1');setTimeout(()=>{fs.rmSync(m,{force:true});console.log('plain ${n} ok');},1500);\n`;
  for (const n of ['a', 'b', 'c']) fs.writeFileSync(path.join(root, 'Temp', `check-plain-${n}.cjs`), busy(n));
  // a timing check (in the TIMING list) that passes only when nothing else of the run is running beside it
  fs.writeFileSync(path.join(root, 'Temp', 'check-omega-sorts.cjs'), "const fs=require('fs'),p=require('path');setTimeout(()=>{const busy=fs.readdirSync(__dirname).filter(f=>f.startsWith('busy-'));if(busy.length){console.error('beside: '+busy.join(','));process.exit(1);}console.log('sorts ok alone');},400);\n");
  // a timing check that is red whatever
  fs.writeFileSync(path.join(root, 'Temp', 'check-omega-skeleton.cjs'), "console.error('AssertionError: a spiral skeleton in under 0.2 ms (0.9)');process.exit(1);\n");
  // a plain check that is red whatever
  fs.writeFileSync(path.join(root, 'Temp', 'check-plain-red.cjs'), "console.error('AssertionError: plain red');process.exit(1);\n");
  return root;
}
const run = (root, names) => {
  const env = { ...process.env, DEBASER_CHECK_JOBS: '4' };
  delete env.DEBASER_CHECK_POOL;
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'run-checks.cjs'), '--names', names], { cwd: root, encoding: 'utf8', env, timeout: 120000 });
};

// 1. the real file: the timing check ran alone (nothing busy beside it) and passed; the red timing check says so, exit red
{
  const root = sandbox('real');
  const r = run(root, 'check-plain-a.cjs,check-plain-b.cjs,check-plain-c.cjs,check-omega-sorts.cjs,check-omega-skeleton.cjs');
  const out = `${r.stdout}\n${r.stderr}`;
  assert.match(out, /ok\s+check-omega-sorts\.cjs/, `the timing check passes when it runs alone at the end:\n${out}`);
  assert.match(out, /alone/, 'the plan line names the alone part');
  assert.match(out, /TIMING RED UNDER LOAD: judge alone: check-omega-skeleton\.cjs/, `a red timing check prints the line:\n${out}`);
  assert.match(out, /heavy-step <GROUP> --alone -- npm run checks -- --names check-omega-skeleton\.cjs/, 'with the exact command');
  assert.notEqual(r.status, 0, 'the exit stays red');
}
// 2. a plain red does not print it
{
  const root = sandbox('plain');
  const r = run(root, 'check-plain-red.cjs');
  const out = `${r.stdout}\n${r.stderr}`;
  assert.doesNotMatch(out, /TIMING RED UNDER LOAD/, 'a red check that does not time itself is not called a timing red');
  assert.notEqual(r.status, 0);
}
// 3. PLANT: the same file with the timing rule cut out: the timing check overlaps the plain ones and fails, so test 1 bites
{
  const root = sandbox('plant', (t) => t.replace(/ \|\| TIMING\.has\(name\)\) keys\.add\('alone'\)/, ') keys.add(\'alone\')'));
  assert.ok(!/TIMING\.has\(name\)\) keys/.test(fs.readFileSync(path.join(root, 'scripts', 'run-checks.cjs'), 'utf8')), 'the plant removed the rule');
  const r = run(root, 'check-plain-a.cjs,check-plain-b.cjs,check-plain-c.cjs,check-omega-sorts.cjs');
  const out = `${r.stdout}\n${r.stderr}`;
  assert.match(out, /FAIL\s+check-omega-sorts\.cjs/, `without the rule the timing check runs beside the others and fails (the plant):\n${out}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log('ok: timing checks run alone at the end of a run; a red one says TIMING RED UNDER LOAD with its alone command and the exit stays red; a plain red does not; the plant (rule cut out) overlaps and fails');
