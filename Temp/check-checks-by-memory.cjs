/**
 * How many checks run at once, by free memory (scripts/checks-pool.cjs, coordinator-1211, 2026-12-11): two a job as a
 * matter of course; a third, fourth or fifth only with 5 GB free and under 8 on the machine; under 3 GB the newest extra
 * one is ended and run again later.
 *
 * Builds a throwaway project of made-up checks that only wait, and runs the real runner there. The free memory is read
 * from a file this check writes.
 *
 * Steps: none to compile.
 * @serial (it counts what runs at once)
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPTS = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'scripts'); // a folder of other copies, for the plants
const { mayStart, openPool } = require(path.join(SCRIPTS, 'checks-pool.cjs'));
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'checks-by-memory-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the rule itself ----
assert.equal(mayStart({ nth: 1, freeGB: 0.5, running: 20, fresh: 5 }), true, 'a job always runs its first check');
assert.equal(mayStart({ nth: 2, freeGB: 0.5, running: 20, fresh: 5 }), true, 'and its second');
assert.equal(mayStart({ nth: 3, freeGB: 5, running: 7, fresh: 0 }), true, 'a third with 5 GB free and 7 running');
assert.equal(mayStart({ nth: 3, freeGB: 4.9, running: 2, fresh: 0 }), false, 'not with less');
assert.equal(mayStart({ nth: 3, freeGB: 30, running: 8, fresh: 0 }), false, 'not a ninth on the machine');
assert.equal(mayStart({ nth: 3, freeGB: 6.5, running: 3, fresh: 2 }), false, 'two just started count as 2 GB taken');
assert.equal(mayStart({ nth: 5, freeGB: 7, running: 4, fresh: 2 }), true, 'a fifth with room for them');

// ---- the shared folder ----
{
  const folder = path.join(base, 'folder');
  const pool = openPool(folder, { freeGB: () => 20 });
  const leave = pool.start(1);
  assert.equal(fs.readdirSync(folder).length, 1, 'a running check has its file');
  leave();
  assert.equal(fs.readdirSync(folder).length, 0, 'and not once it has ended');
  fs.writeFileSync(path.join(folder, `999999999-${Date.now()}-1.run`), '');
  for (let i = 0; i < 7; i += 1) fs.writeFileSync(path.join(folder, `${process.pid}-${Date.now() - 60_000}-${100 + i}.run`), '');
  const eighth = pool.start(3);
  assert.ok(eighth, 'a process that has gone does not count: this is the eighth');
  assert.equal(pool.start(3), null, 'the ninth has to wait');
  fs.writeFileSync(path.join(folder, `${process.pid}-${Date.now() - 2 * 3600_000}-9.run`), '');
  eighth();
  assert.ok(pool.start(3), 'a file two hours old does not count either');
}

// ---- the real runner ----
let n = 0;
function project(count, seconds, ports = [1, 2]) { // seconds: one number, or a function of which check it is
  const dir = path.join(base, `p${(n += 1)}`);
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'Temp'));
  for (const name of ['run-checks.cjs', 'checks-pool.cjs', 'checks-changed.cjs', 'known-red-checks.cjs']) fs.copyFileSync(path.join(SCRIPTS, name), path.join(dir, 'scripts', name));
  const body = (extra, i) => `/** Steps: none. ${extra} */\nconst fs = require('fs');\nconst say = (what) => fs.appendFileSync(process.env.SPANS, JSON.stringify({ what, at: Date.now(), name: __filename.split(/[\\\\/]/).pop(), pid: process.pid }) + '\\n');\nsay('start');\nsetTimeout(() => { say('end'); console.log('fine'); }, ${(typeof seconds === 'function' ? seconds(i) : seconds) * 1000});\n`;
  for (let i = 0; i < count; i += 1) fs.writeFileSync(path.join(dir, 'Temp', `check-a${String(i).padStart(2, '0')}.cjs`), body('', i));
  for (const i of ports) fs.writeFileSync(path.join(dir, 'Temp', `check-port${i}.cjs`), body('listen(4999)'));
  return dir;
}
function runIt(dir, pool, freeFile, spans) {
  const env = { ...process.env, SPANS: spans };
  delete env.DEBASER_CHECK_POOL;
  delete env.DEBASER_CHECK_JOBS;
  // The folder alone turns it on; --jobs is the other way, without it.
  if (pool) Object.assign(env, { DEBASER_CHECK_POOL: pool, DEBASER_CHECK_POOL_FREE_FILE: freeFile });
  const p = spawn(process.execPath, ['scripts/run-checks.cjs', '--only', 'check-', ...(pool ? [] : ['--jobs', '5'])], { cwd: dir, env, windowsHide: true });
  const o = { out: '', kill: () => p.kill() };
  p.stdout.on('data', (d) => { o.out += d; });
  p.stderr.on('data', (d) => { o.out += d; });
  o.done = new Promise((r) => p.on('exit', (code) => { o.code = code; r(o); }));
  return o;
}
/** What ran: the most at once, each check's finished and unfinished goes. */
function seen(spans) {
  const rows = fs.existsSync(spans) ? fs.readFileSync(spans, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  let now = 0;
  let most = 0;
  for (const r of rows) { now += r.what === 'start' ? 1 : -1; most = Math.max(most, now); }
  const starts = rows.filter((r) => r.what === 'start');
  const ends = new Set(rows.filter((r) => r.what === 'end').map((r) => r.pid));
  return { rows, most, cut: starts.filter((r) => !ends.has(r.pid)).map((r) => r.name), starts: starts.map((r) => r.name) };
}
const all = (o, count) => assert.ok(o.code === 0 && o.out.includes(`${count}/${count} checks passed`), `every check passed once: ${o.out.slice(-600)}`);
const folder = () => path.join(base, `pool${(n += 1)}`);
const free = (gb) => { const f = path.join(base, `free${(n += 1)}`); fs.writeFileSync(f, String(gb)); return f; };
const spansFile = () => path.join(base, `spans${(n += 1)}`);

(async () => {
  // Little memory: two at once. Plenty: five.
  const [low, high] = [spansFile(), spansFile()];
  const [a, b] = await Promise.all([runIt(project(8, 1), folder(), free(4), low).done, runIt(project(12, 2), folder(), free(40), high).done]);
  all(a, 10);
  all(b, 14);
  assert.equal(seen(low).most, 2, 'with 4 GB free a job runs two at once');
  assert.equal(seen(high).most, 5, 'with plenty it runs five');
  const ports = seen(high).rows.filter((r) => /port/.test(r.name)).map((r) => r.what).join();
  assert.equal(ports, 'start,end,start,end', 'checks that share a port still run one after another');

  // Two jobs at once, plenty of memory: never more than eight between them.
  const [pool, f, both] = [folder(), free(40), spansFile()];
  const two = await Promise.all([runIt(project(14, 3), pool, f, both).done, runIt(project(14, 3), pool, f, both).done]);
  for (const o of two) all(o, 16);
  assert.ok(seen(both).most <= 8 && seen(both).most >= 6, `two jobs: eight at most between them (${seen(both).most})`);

  // The memory runs out half way: extras are ended, run again, and nothing is called a failure.
  const [g, cut] = [free(40), spansFile()];
  const c = runIt(project(8, 5), folder(), g, cut);
  for (let i = 0; i < 100 && seen(cut).most < 5; i += 1) await sleep(200);
  assert.equal(seen(cut).most, 5, 'five were running');
  fs.writeFileSync(g, '2');
  await c.done;
  all(c, 10);
  const what = seen(cut);
  assert.ok(what.cut.length >= 1 && what.cut.length <= 3, `the extra checks were ended, the first two not (${what.cut.length})`);
  assert.ok(what.cut.every((name) => what.starts.filter((s) => s === name).length === 2), 'and each ran again');
  assert.ok(!what.cut.some((name) => /port/.test(name)), 'never one that holds a port');

  // The first two have nothing left to start when the extras are ended: they stay for what the extras leave.
  const [h, late] = [free(40), spansFile()];
  const e = runIt(project(5, (i) => (i < 2 ? 3 : 15), []), folder(), h, late);
  for (let i = 0; i < 100 && seen(late).most < 5; i += 1) await sleep(100);
  await sleep(4000);
  fs.writeFileSync(h, '2');
  await Promise.race([e.done, sleep(90_000)]);
  if (e.code === undefined) e.kill();
  all(e, 5);
  assert.ok(seen(late).cut.length >= 1, 'an extra check was ended after the first two were done');

  // No pool named (SERVER): as before.
  const plain = spansFile();
  const d = await runIt(project(8, 1), null, null, plain).done;
  all(d, 10);
  assert.equal(seen(plain).most, 5, 'without the folder --jobs 5 runs five, as before');

  fs.rmSync(base, { recursive: true, force: true });
  console.log('checks by memory: two a job, up to five with 5 GB free, eight on the machine, the extras ended under 3 GB');
})().catch((error) => { console.error(error); process.exit(1); });
