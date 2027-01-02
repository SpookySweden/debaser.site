/*
 * The fleet's waiting (scripts/fleet-wait.cjs, 2026-12-22), against a pretend GitHub and a pretend clock: nothing is sent.
 *   node Temp/check-fleet-wait.cjs
 * Its claims are counted by Temp/claims.cjs.
 *
 * It looks about every 20 seconds (30 once the run is 5 minutes old), asks for the jobs only at the end, waits out a lost
 * connection, never calls a run it could not ask about red, slows down when the account has few requests left, and sends
 * the sign-in to GitHub alone, printing it nowhere.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('the fleet waits');
const { github, waitForRun } = require(path.join(process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts'), 'fleet-wait.cjs'));

const TOKEN = 'made-up-sign-in-0000';
const JOBS = [{ id: 1, name: 'plan', status: 'completed', conclusion: 'success' }, { id: 2, name: 'one', status: 'completed', conclusion: 'success' }];

/**
 * A pretend GitHub. The run appears at `appears` ms and is over at `ends` ms. `down(t)`: no connection at that moment.
 * `left`: the requests it says are left. Every call is written down.
 */
function world({ appears = 0, ends = 100000, down = () => false, left = 4000, answer = null, marks = false, jobs = null } = {}) {
  let t = 0;
  const calls = [];
  const counted = { n: 0 };
  const said = [];
  const now = () => t;
  const sleep = async (ms) => { t += ms; };
  const reply = (status, body, headers = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: (name) => headers[name] ?? null }, json: async () => body, text: async () => String(body) });
  const fetch = async (url, options = {}) => {
    calls.push({ t, url, auth: options.headers?.authorization ?? null, method: options.method ?? 'GET', known: options.headers?.['if-none-match'] ?? null });
    if (down(t)) throw new TypeError('fetch failed');
    if (url.startsWith('https://logs.example.test/')) return reply(200, 'the log');
    const rate = { 'x-ratelimit-remaining': String(left) };
    const forced = answer?.(url, t);
    if (forced) return reply(forced.status, forced.body, { ...rate, ...forced.headers });
    if (url.includes('/logs')) return reply(302, '', { location: 'https://logs.example.test/1' });
    if (url.includes('/jobs?')) return reply(200, { jobs: jobs ? jobs(t) : JOBS }, rate);
    if (url.includes('?branch=')) return reply(200, { workflow_runs: t >= appears ? [{ id: 7, html_url: 'https://example.test/7', status: 'queued' }] : [] }, rate);
    const status = t >= ends ? 'completed' : 'in_progress';
    if (options.method === 'POST') return reply(202, {}, rate);
    if (marks && options.headers?.['if-none-match'] === status) return reply(304, null, { ...rate, etag: status });
    if (marks && counted) counted.n += 1;
    return reply(200, { id: 7, status }, marks ? { ...rate, etag: status } : rate);
  };
  const gh = github({ repo: 'someone/site', token: TOKEN, fetch, sleep, now, say: (line) => said.push(line) });
  const wait = (minutes = 25, ended = null) => waitForRun({ gh, branch: 'fleet/x', minutes, sleep, now, ended });
  return { gh, wait, calls, said, now, counted };
}
const looks = (calls) => calls.filter((call) => /actions\/runs\/7$/.test(call.url)).map((call) => call.t);
const jobAsks = (calls) => calls.filter((call) => call.url.includes('/jobs?'));
const gaps = (times) => times.slice(1).map((time, i) => time - times[i]);

(async () => {
  await claim('a run is looked at every 20 seconds, every 30 once it is 5 minutes old, and its jobs asked for once, at the end', async () => {
    const w = world({ ends: 600000 });
    const out = await w.wait();
    assert.deepEqual([out.run.id, out.list.length, out.reached, out.lost], [7, 2, true, false]);
    const at = looks(w.calls);
    assert.ok(gaps(at.filter((t) => t <= 300000)).every((gap) => gap === 20000), `early looks ${gaps(at)}`);
    assert.ok(gaps(at.filter((t) => t > 330000)).every((gap) => gap === 30000), `late looks ${gaps(at)}`);
    assert.ok(at.length < 30, `${at.length} looks in ten minutes`);
    assert.equal(jobAsks(w.calls).length, 1);
    assert.ok(jobAsks(w.calls)[0].t >= 600000, 'only once it had ended');
  });

  await claim('the same question is asked with the last answer\'s mark: "nothing new" stands for that answer, and only what is new is counted', async () => {
    const w = world({ ends: 600000, marks: true });
    const out = await w.wait();
    assert.deepEqual([out.run.id, out.list.length, out.lost], [7, 2, false]);
    assert.ok(looks(w.calls).length > 15, 'it did look');
    assert.equal(w.counted.n, 2, `${w.counted.n} of ${looks(w.calls).length} looks counted: under way, and over`);
  });

  await claim('asked to, it tells each job as that ends, once, and looks for them no oftener than once a minute', async () => {
    const over = { 1: 90000, 2: 250000, 3: 600000 };
    const w = world({ ends: 600000, jobs: (t) => Object.entries(over).map(([id, at]) => ({ id: Number(id), name: `job ${id}`, status: t >= at ? 'completed' : 'in_progress', conclusion: 'success' })) });
    const heard = [];
    const out = await w.wait(25, async (job) => { heard.push([job.id, w.now()]); });
    assert.deepEqual(heard.map(([id]) => id), [1, 2], 'the last one ends with the run: it is in the list');
    for (const [id, at] of heard) assert.ok(at - over[id] >= 0 && at - over[id] <= 90000, `job ${id} ended at ${over[id]}, told at ${at}`);
    assert.equal(out.list.length, 3);
    assert.ok(gaps(jobAsks(w.calls).slice(0, -1).map((call) => call.t)).every((gap) => gap >= 60000));
  });

  await claim('a run is let go only while it is not over, and only by its own number', async () => {
    const w = world({});
    assert.equal(await w.gh.letGo('fleet/old-1'), true);
    assert.deepEqual(w.calls.filter((call) => call.method === 'POST').map((call) => call.url.replace(/^.*site\//, '')), ['actions/runs/7/cancel']);
    const over = world({ answer: (url) => (url.includes('?branch=') ? { status: 200, body: { workflow_runs: [{ id: 7, status: 'completed' }] } } : null) });
    assert.equal(await over.gh.letGo('fleet/old-1'), false);
    assert.ok(over.calls.every((call) => call.method === 'GET'));
  });

  await claim('a connection lost for two minutes, then back, ends as the run ended', async () => {
    const w = world({ ends: 100000, down: (t) => t > 40000 && t < 165000 });
    const out = await w.wait();
    assert.deepEqual([out.run.id, out.list.length, out.lost], [7, 2, false]);
  });

  await claim('a connection lost from the start does not count against the run appearing', async () => {
    const w = world({ appears: 0, ends: 300000, down: (t) => t < 200000 });
    const out = await w.wait();
    assert.deepEqual([out.run?.id, out.lost], [7, false]);
  });

  await claim('a connection that never comes back is "not known", never an answer', async () => {
    const w = world({ ends: 9e9, down: (t) => t > 30000 });
    const out = await w.wait(1);
    assert.deepEqual([out.list, out.lost], [[], true]);
    const never = await world({ down: () => true }).wait(1);
    assert.deepEqual([never.run, never.reached], [null, false]);
  });

  await claim('a run that never appears is given up after three minutes of answers', async () => {
    const w = world({ appears: 9e9 });
    const out = await w.wait();
    assert.deepEqual([out.run, out.reached], [null, true]);
    assert.ok(w.now() > 180000 && w.now() < 260000, `gave up at ${w.now()}`);
  });

  await claim('under 500 requests left: said once, and asked less often', async () => {
    const w = world({ ends: 600000, left: 120 });
    await w.wait();
    assert.equal(w.said.filter((line) => /WARNING: 120 GitHub requests left/.test(line)).length, 1);
    assert.ok(gaps(looks(w.calls)).every((gap) => gap >= 90000), `looks ${gaps(looks(w.calls))}`);
  });

  await claim('told to stop asking: it holds off for as long as it was told', async () => {
    let refused = false;
    const w = world({ ends: 100000, answer: (url) => (!refused && /actions\/runs\/7$/.test(url) ? ((refused = true), { status: 403, headers: { 'retry-after': '240' } }) : null) });
    const out = await w.wait();
    assert.equal(out.lost, false);
    assert.ok(gaps(looks(w.calls))[0] >= 240000, `waited ${gaps(looks(w.calls))[0]}`);
  });

  await claim('the sign-in goes to GitHub only, never to the host a log lives on, and is printed nowhere', async () => {
    const w = world({ ends: 30000, left: 100 });
    await w.wait();
    assert.equal(await w.gh.ask('actions/jobs/2/logs', { text: true }), 'the log');
    for (const call of w.calls) assert.equal(call.auth, call.url.startsWith('https://api.github.com/') ? `Bearer ${TOKEN}` : null, call.url);
    assert.ok(w.calls.some((call) => call.url.startsWith('https://logs.example.test/')), 'the log was followed');
    assert.ok(!w.said.join('\n').includes(TOKEN));
  });

  await claim('an ended run whose jobs could never be read is "not known", not failed', async () => {
    const w = world({ ends: 30000, answer: (url) => (url.includes('/jobs?') ? { status: 502 } : null) });
    const out = await w.wait(1);
    assert.deepEqual([out.run.id, out.list, out.lost], [7, [], true]);
  });

  await claim('a refused sign-in ends the wait at once, and says so', async () => {
    const w = world({ answer: () => ({ status: 401 }) });
    const out = await w.wait();
    assert.deepEqual([out.run, out.denied, w.calls.length], [null, true, 1]);
  });

  await claim('a "forbidden" that names no wait is not a refused sign-in: a minute, then the run is judged', async () => {
    let refused = false;
    const w = world({ ends: 100000, answer: (url) => (!refused && /actions\/runs\/7$/.test(url) ? ((refused = true), { status: 403 }) : null) });
    const out = await w.wait();
    assert.deepEqual([out.denied, out.lost, out.list.length], [false, false, 2]);
    assert.ok(gaps(looks(w.calls))[0] >= 60000, `waited ${gaps(looks(w.calls))[0]}`);
  });

  await claim('told to stop asking before the run is found: it holds off then too', async () => {
    let refused = false;
    const w = world({ answer: () => (!refused ? ((refused = true), { status: 429, headers: { 'retry-after': '240' } }) : null) });
    await w.wait();
    assert.ok(w.calls[1].t - w.calls[0].t >= 240000, `asked again after ${w.calls[1].t - w.calls[0].t}`);
  });

  claim('fleet.cjs starts `gh` for the sign-in alone, and ends "not known" as not run (exit 2)', () => {
    const fleet = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'fleet.cjs'), 'utf8');
    // (The token is asked in one place, scripts/fleet-token.cjs, with a time limit; the waiter starts no gh of its own.)
    assert.doesNotMatch(fleet, /spawn(Sync)?\('gh'/);
    assert.deepEqual(fs.readFileSync(path.join(path.dirname(require.resolve(path.join(__dirname, '..', 'scripts', 'fleet-token.cjs'))), 'fleet-token.cjs'), 'utf8').match(/spawn\('gh', \[[^\]]*\]/g), ["spawn('gh', ['auth', 'token']"]);
    assert.match(fleet, /if \(lost\) return giveUp\(/);
    assert.match(fleet, /process\.exitCode = 2/);
    assert.doesNotMatch(fleet.slice(fleet.indexOf('await waitForRun(')), /process\.exit\(|\brefuse\(/, 'nothing exits outright after a fetch');
    assert.doesNotMatch(fleet, /console\.\w+\([^\n]*\btoken\b|\$\{token\}/);
  });

  done();
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
