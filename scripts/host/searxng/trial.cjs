/*
 * The one-hour SearXNG trial (SPEC-search-everything.md, push 5; Luke 2026-12-23 "Yes, after a 1-hour trial", 1222f's OK on
 * the cost page). SERVER ONLY, run by hand:  node scripts/host/searxng/trial.cjs [--minutes 60]
 *
 * One container, the cost page's caps (512 MB, 1 core, 127.0.0.1:8888 only), its settings and secret on I:. 20 searches spread
 * over the hour, memory and processor sampled, paused while I:\DEBASER\sessions\MATCH-ON is there, its log checked for the
 * search words, and left STOPPED at the end. Nothing of the site is pointed at it. Undo: docker rm -f debaser-searxng &&
 * docker rmi searxng/searxng:<tag>.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const { appendFileSync, copyFileSync, existsSync, mkdirSync, statfsSync, writeFileSync } = require('node:fs');
const { randomBytes } = require('node:crypto');
const { join } = require('node:path');

const IMAGE = 'searxng/searxng:2026.12.23-83df62b08';
const NAME = 'debaser-searxng';
const PORT = 8888;
const HOME = 'I:\\DEBASER\\searxng';
const MATCH = 'I:\\DEBASER\\sessions\\MATCH-ON';
const LOG = join(HOME, 'trial.log');
const minutes = Number(process.argv[process.argv.indexOf('--minutes') + 1]) || 60;
const SEARCHES = 20;
/** Plain test words, none of anybody's. The first is made up, to look for in the container's log afterwards. */
const WORDS = ['zebrafinchquartz', 'moog synthesiser history', 'youtube', 'twitch', 'bleach anime', 'how to bake bread', 'weather radar', 'public domain films', 'comic lettering', 'chiptune tracker', 'orbital mechanics', 'linux window manager', 'pixel art tutorial', 'jazz standards', 'deep sea fish', 'retro computer', 'bird song identifier', 'open street map', 'typography history', 'board game rules'];

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (line) => {
  const text = `${new Date().toISOString()} ${line}`;
  console.log(text);
  appendFileSync(LOG, `${text}\n`);
};
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const freeGB = (drive) => {
  const at = statfsSync(drive);
  return Math.round((at.bavail * at.bsize) / 1e8) / 10;
};
const stats = () => docker('stats', '--no-stream', '--format', '{{.MemUsage}} cpu={{.CPUPerc}}', NAME);

async function search(words) {
  const began = Date.now();
  try {
    const response = await fetch(`http://127.0.0.1:${PORT}/search`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ q: words, format: 'json' }).toString(), signal: AbortSignal.timeout(15_000) });
    const body = await response.json();
    const engines = new Set((body.results ?? []).flatMap((result) => result.engines ?? [result.engine]));
    return { ok: response.ok, ms: Date.now() - began, results: (body.results ?? []).length, engines: [...engines].join(','), refused: (body.unresponsive_engines ?? []).map((pair) => pair.join(': ')).join('; ') };
  } catch (error) {
    return { ok: false, ms: Date.now() - began, results: 0, engines: '', refused: error.message };
  }
}

/** Paused while a match is on; true when it was. */
async function waitOutMatch() {
  if (!existsSync(MATCH)) return false;
  say('MATCH-ON: pausing the container');
  docker('pause', NAME);
  while (existsSync(MATCH)) await sleep(30_000);
  docker('unpause', NAME);
  say('MATCH-ON gone: running again');
  return true;
}

(async () => {
  if (existsSync(MATCH)) throw new Error('A match is on: not starting.');
  mkdirSync(join(HOME, 'config'), { recursive: true });
  say(`trial of ${IMAGE}, ${minutes} min; C: ${freeGB('C:\\')} GB free, I: ${freeGB('I:\\')} GB free`);
  copyFileSync(join(__dirname, 'settings.yml'), join(HOME, 'config', 'settings.yml'));
  const secret = join(HOME, 'secret.env');
  if (!existsSync(secret)) writeFileSync(secret, `SEARXNG_SECRET=${randomBytes(32).toString('hex')}\n`);
  docker('pull', '--quiet', IMAGE);
  say(`pulled; image ${docker('image', 'inspect', '--format', '{{.Size}} bytes, port {{json .Config.ExposedPorts}}', IMAGE)}; C: ${freeGB('C:\\')} GB free`);
  try {
    docker('rm', '-f', NAME);
  } catch {
    // None yet.
  }
  // No log at all: when an engine refuses, SearXNG writes the search address, words and all, to its log.
  docker('run', '-d', '--name', NAME, '--restart', 'no', '--log-driver', 'none', '--memory', '512m', '--memory-swap', '512m', '--cpus', '1', '-p', `127.0.0.1:${PORT}:8080`, '-e', 'GRANIAN_WORKERS=1', '--env-file', secret, '-v', `${join(HOME, 'config')}:/etc/searxng`, IMAGE);
  const end = Date.now() + minutes * 60_000;
  await sleep(30_000);
  say(`started; published: ${docker('port', NAME)}; idle ${stats()}`);
  const samples = [];
  const results = [];
  for (let n = 0; n < SEARCHES; n += 1) {
    await waitOutMatch();
    const found = await search(WORDS[n]);
    results.push(found);
    say(`search ${n + 1}: ${found.ok ? 'ok' : 'FAIL'} ${found.ms} ms, ${found.results} results from ${found.engines || '-'}${found.refused ? `; refused: ${found.refused}` : ''}`);
    say(`  just after: ${stats()}`);
    // Idle is sampled well after a search has finished.
    await sleep(Math.max(0, ((end - Date.now()) / Math.max(1, SEARCHES - n)) * 0.8));
    const idle = stats();
    samples.push(idle);
    say(`  idle: ${idle}`);
    await sleep(Math.max(0, ((end - Date.now()) / Math.max(1, SEARCHES - n)) * 0.2));
  }
  // Nothing must keep the words: not Docker's log of the container, nor a file inside it.
  const logs = spawnSync('docker', ['logs', NAME], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const driver = docker('inspect', '--format', '{{.HostConfig.LogConfig.Type}}', NAME);
  const files = spawnSync('docker', ['exec', NAME, 'sh', '-c', 'grep -rlI zebrafinch /var/log /tmp /var/cache/searxng /etc/searxng 2>/dev/null || true'], { encoding: 'utf8' });
  const held = /zebrafinch/i.test(`${logs.stdout}\n${logs.stderr}`) || (files.stdout ?? '').trim() !== '';
  say(`log driver ${driver}; anything keeps a search word: ${held ? `YES (not acceptable) ${files.stdout.trim()}` : 'no'}`);
  const inspect = docker('inspect', '--format', 'restarts={{.RestartCount}} oom={{.State.OOMKilled}} status={{.State.Status}}', NAME);
  docker('stop', NAME);
  const good = results.filter((result) => result.ok && result.results > 0).length;
  say(`done: ${good}/${SEARCHES} searches found something; ${inspect}; idle samples: ${samples.join(' | ')}; C: ${freeGB('C:\\')} GB free; container STOPPED`);
})().catch((error) => {
  say(`trial stopped: ${error.message.slice(0, 400)}`);
  try {
    docker('stop', NAME);
  } catch {
    // It never started.
  }
  process.exit(1);
});
