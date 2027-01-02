/*
 * keep-running.cjs: a program that keeps dying is tried ever less often (never the site or the tunnel), and the shadow
 * proxy's task is run again after three silent minutes. The functions are the real ones; the clock, the task and the
 * program asked are stand-ins on a port of their own.
 *   node Temp/check-host-keep-backoff.cjs
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { nextDelay, decideShadow, watchShadow, SHADOW } = require(process.env.KEEP_RUNNING || path.join(__dirname, '..', 'scripts', 'host', 'keep-running.cjs'));

let claims = 0;
const ok = (what, that) => { assert.ok(that, what); claims += 1; console.log(`ok   ${what}`); };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const waits = (name) => { const out = []; let delay = 5000; for (let i = 0; i < 10; i += 1) { delay = nextDelay(name, 1000, delay); out.push(delay / 1000); } return out; };

(async () => {
  ok('a program that keeps dying: 10, 20, 40, 60 s, then 2, 4, 8, 16 and every 30 minutes', waits('engine').join() === '10,20,40,60,120,240,480,960,1800,1800');
  ok('the site and the tunnel are never left longer than a minute', [...waits('site'), ...waits('tunnel')].every((s) => s <= 60));
  ok('one that ran ten minutes is started again at once, however long it waited before', nextDelay('engine', 11 * 60_000, 30 * 60_000) === 5000);

  let state = { misses: 0 };
  const acted = [];
  const look = (answered, at) => { state = decideShadow(state, answered, at); if (state.act) acted.push(at); };
  const m = 60_000;
  [false, false, true, false, false].forEach((a, i) => look(a, (i + 1) * m));
  ok('two silent minutes, an answer, two more: nothing is run', acted.length === 0);
  look(false, 6 * m);
  ok('three silent in a row: the task is run', acted.join() === String(6 * m));
  for (let i = 7; i <= 10; i += 1) look(false, i * m);
  ok('and not again for five minutes, then once more', acted.length === 1 && (look(false, 11 * m), acted.length === 2));
  ok('it asks the one that is there, once a minute, and runs the TASK (never a copy of its own)', SHADOW.url === 'http://127.0.0.1:8787/health' && SHADOW.everyMs === m && SHADOW.task === 'DebaserShadowProxy');

  // The watch itself, against a program of our own.
  let up = true;
  const server = http.createServer((req, res) => { res.statusCode = up ? 200 : 500; res.end('x'); });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  let started = 0;
  let skipping = false;
  const timer = watchShadow({ url: `http://127.0.0.1:${server.address().port}/health`, everyMs: 30, start: () => { started += 1; }, say: () => {}, skip: () => skipping });
  await sleep(300);
  ok('while it answers nothing is run', started === 0);
  up = false;
  await sleep(400);
  ok('silent: run once, not again and again', started === 1);
  clearInterval(timer);
  skipping = true;
  let second = 0;
  const other = watchShadow({ url: 'http://127.0.0.1:1/health', everyMs: 20, start: () => { second += 1; }, say: () => {}, skip: () => skipping });
  await sleep(250);
  ok('paused, or still in the list of services: nothing is asked or run', second === 0);
  clearInterval(other);
  server.close();
  console.log(`${claims}/${claims} checks passed: the watcher's back-off and the shadow proxy`);
})().catch((error) => { console.error(`FAILED: ${error.message}`); process.exit(1); });
