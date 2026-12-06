/**
 * Push 4 of the GRAVITY lane: /api/omega/bake/[kind]/[key] served by a real local `next dev` (no keys, no database), in
 * one call:  node Temp/gravity/drive-bake-route.cjs
 * Needs Temp/gravity/bake-out (compiled by `node Temp/gravity/prove.cjs bake`) to bake the expected bytes here.
 * Checks: 200 with the very bytes and their sum, the year-long Cache-Control, a second ask from memory; 400 for an unknown
 * kind and an old version. The planted bugs are in Temp/gravity/check-bake.cjs; this proves the wiring through Next.
 * Starts and stops its own server (port 3917); writes only Temp/gravity/drive-bake-disk/.
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const PORT = 3917;
const BASE = `http://127.0.0.1:${PORT}`;
const DISK = path.join(__dirname, 'drive-bake-disk');
const B = require(path.join(__dirname, 'bake-out', 'lib', 'backdrops', 'shared', 'bakers.js'));

fs.rmSync(DISK, { recursive: true, force: true });
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', String(PORT), '-H', '127.0.0.1'], {
  cwd: ROOT,
  env: { ...process.env, OMEGA_BAKE_DIR: DISK, NEXT_TELEMETRY_DISABLED: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
server.stdout.on('data', (d) => (log += d));
server.stderr.on('data', (d) => (log += d));

const stop = () => {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill('SIGTERM');
  fs.rmSync(DISK, { recursive: true, force: true });
};
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const same = (a, b) => a.length === b.length && Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;

async function main() {
  const t0 = Date.now();
  while (!/Ready in|ready started|Local:/.test(log)) {
    if (Date.now() - t0 > 120_000) throw new Error(`next dev did not start in 120 s:\n${log.slice(-2000)}`);
    if (server.exitCode !== null) throw new Error(`next dev exited ${server.exitCode}:\n${log.slice(-2000)}`);
    await wait(250);
  }
  const results = [];
  const ok = (cond, name, detail) => results.push([cond, `${name}: ${detail}`]);
  const key = B.keyFor('standin', '42.256');
  const want = B.bakeHere('standin', key);
  const url = `${BASE}/api/omega/bake/standin/${key}`;
  const first = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  const body = new Uint8Array(await first.arrayBuffer());
  ok(first.status === 200 && same(body, want) && first.headers.get('x-bake-sum') === B.sumOf(want), 'next serves the very bytes', `${first.status}, ${body.length} bytes, sum ${first.headers.get('x-bake-sum')} vs here ${B.sumOf(want)}, ${first.headers.get('x-bake-from')}`);
  ok(first.headers.get('cache-control') === 'public, max-age=31536000, immutable', 'next keeps the year-long Cache-Control', `${first.headers.get('cache-control')}`);
  const second = await fetch(url);
  await second.arrayBuffer();
  ok(second.status === 200 && second.headers.get('x-bake-from') === 'memory', 'the second ask comes from memory', `${second.status}, from ${second.headers.get('x-bake-from')}`);
  const unknown = await fetch(`${BASE}/api/omega/bake/nothing/v1-42.256`);
  const old = await fetch(`${BASE}/api/omega/bake/standin/v0-42.256`);
  ok(unknown.status === 400 && old.status === 400, 'next refuses bad keys', `unknown kind ${unknown.status} (${(await unknown.text()).trim()}), old version ${old.status}`);
  for (const [cond, line] of results) console[cond ? 'log' : 'error'](`${cond ? 'ok  ' : 'AssertionError:'} ${line}`);
  const bad = results.filter(([c]) => !c).length;
  console.log(bad === 0 ? `drive-bake-route: all ${results.length} passed (${((Date.now() - t0) / 1000).toFixed(0)} s)` : `drive-bake-route: ${bad} failed`);
  return bad === 0;
}

main()
  .then((passed) => {
    stop();
    process.exit(passed ? 0 : 1);
  })
  .catch((e) => {
    console.error(`AssertionError: the drive threw: ${e && e.stack ? e.stack : e}`);
    stop();
    process.exit(1);
  });
