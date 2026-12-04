/*
 * FREE MODELS: the GPU guard. Runs ON THE GAMING PC (copied to G:\debaser-worker\free-models by install.mjs), started at
 * sign-in by the scheduled task "DEBASER free models guard" with no window.
 *
 * It keeps Ollama serving on this PC's localhost only, and stops it within seconds while a Steam game runs (Steam's own
 * RunningAppID) or a League match is on (League of Legends.exe, not the client). It writes status.json for SERVER to read.
 *
 *   free-models.off   (a file beside this script) switch the whole thing off: the guard stops the Ollama it started.
 *   lend.json         {"until": ms}: another job on SERVER (the tagging) runs its own Ollama; the guard stands aside, but
 *                     still stops it for a game.
 *
 * Remove it: node install.mjs --remove (on SERVER), or delete the task in Task Scheduler.
 */
const { execFile, spawn } = require('node:child_process');
const { appendFileSync, existsSync, readFileSync, renameSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const HERE = __dirname;
const EVERY_MS = 3000;
const OLLAMA = join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Ollama', 'ollama.exe');
const URL = 'http://127.0.0.1:11434';

/*
 * THE GRAPHICS CARD'S HEAT (2026-12-04, coordinator-1204: the PC hung nine times from 2026-12-03 23:38Z, the RTX 3060 at
 * 94 °C with its fan reading 0%, this guard's Ollama holding it at 100%). The same numbers as the heavy-step lane
 * (worker-slots.cjs): over HOT_MAX °C, or over FAN_DEAD_MAX °C with the fan reading 0%, the guard serves nothing and stops
 * its own Ollama; at STOP °C it stops every Ollama, a lent one too (LOCAL-TAGGING's). Once paused, it serves again only at
 * COOL °C or under AND after MIN_PAUSE_MS paused (no flapping round 80). A card that cannot be read has no heat rule.
 * 2026-12-04 10:20-10:27Z, coordinator-1204: at 75 °C and no minimum it paused 13 times in 7 minutes (the card falls from
 * 80 to 75 in seconds and is back over 80 within 20 s of the model reloading), so 70 °C and 2 minutes.
 */
const HOT_MAX = 80;
const FAN_DEAD_MAX = 60;
const STOP = 88;
const COOL = 70;
const MIN_PAUSE_MS = 120_000;

/*
 * THE FAN STOPPING (R1204-22, 2026-12-04, Luke: "give me a more noticiable notif when the fan stops working"). The heat
 * rule's own reading: the fan at 0% while the card is over FAN_DEAD_MAX °C. It counts as stopped after FAN_HOLD readings
 * in a row (30 s), and as back after FAN_HOLD readings in a row over 0%: one event each way, appended to fan-alerts.jsonl
 * (for whatever tells Luke) and guard.log, the state kept in fan-alert.json so a restart neither repeats nor loses one. A
 * gap of over FAN_SLEEP_MS between two readings (the PC slept, the guard was stopped) or a card that cannot be read starts
 * the count again; a slow reading (a tick that waited on Ollama or Steam) does not. Once the count has begun, a dead fan
 * keeps counting while the card cools under FAN_DEAD_MAX (the heat pause cools it within seconds). A cool card's fan at
 * 0% with no count begun is a fan resting by design (Afterburner's auto curve), never a stop.
 */
const FAN_HOLD = 10;
const FAN_SLEEP_MS = 60_000;
const FAN_ALERT = 'fan-alert.json';
const FAN_EVENTS = 'fan-alerts.jsonl';

/**
 * One reading's step: `latch` = { state: 'ok' | 'stopped', since, count, last } (null: the fan was fine), `gpu` = { temp,
 * fan } or null, `now` in ms. Returns the new latch and an event ({ kind: 'fan-stopped' | 'fan-back', at, temp, fan, since })
 * or null.
 */
function fanWatch(latch, gpu, now) {
  const was = latch?.state === 'stopped' ? latch : { state: 'ok', since: latch?.since ?? null, count: latch?.count ?? 0, last: latch?.last ?? 0 };
  const gap = !was.last || now - was.last > FAN_SLEEP_MS;
  const read = !!gpu && typeof gpu.fan === 'number' && typeof gpu.temp === 'number';
  const counting = !gap && (was.count || 0) > 0;
  const toward = read && (was.state === 'ok' ? gpu.fan === 0 && (gpu.temp > FAN_DEAD_MAX || counting) : gpu.fan > 0);
  const count = toward ? (gap ? 1 : (was.count || 0) + 1) : 0;
  if (count < FAN_HOLD) return { latch: { ...was, count, last: now }, event: null };
  const state = was.state === 'ok' ? 'stopped' : 'ok';
  const event = { kind: state === 'stopped' ? 'fan-stopped' : 'fan-back', at: now, temp: gpu.temp, fan: gpu.fan, since: was.since };
  return { latch: { state, since: now, count: 0, last: now }, event };
}

/**
 * 'stop' (every Ollama), 'hot' (none of ours), or '' for the card `gpu` = { temp, fan }; `wasHot`: paused for heat before,
 * for `pausedMs`.
 */
function heatOf(gpu, wasHot, pausedMs = Infinity) {
  if (!gpu || typeof gpu.temp !== 'number') return '';
  if (gpu.temp >= STOP) return 'stop';
  if (gpu.temp > HOT_MAX || (gpu.fan === 0 && gpu.temp > FAN_DEAD_MAX) || (wasHot && (gpu.temp > COOL || pausedMs < MIN_PAUSE_MS))) return 'hot';
  return '';
}

/** What should be true now. Pure, so SERVER's checker can try every case. */
function decide({ steam, league, off, lent, gpu = null, wasHot = false, pausedMs = Infinity }) {
  if (steam || league) return { state: 'paused-for-game', why: league ? 'a League match' : `Steam game ${steam}`, serve: false, stop: 'all' };
  const heat = heatOf(gpu, wasHot, pausedMs);
  const hotWhy = heat ? `the graphics card is at ${gpu.temp} °C, fan ${gpu.fan ?? '?'}%` : '';
  if (heat === 'stop') return { state: 'paused-for-heat', why: `${hotWhy} (every Ollama stops at ${STOP} °C)`, serve: false, stop: 'all' };
  if (off) return { state: 'off', why: 'free-models.off', serve: false, stop: 'own' };
  if (heat === 'hot') return { state: 'paused-for-heat', why: `${hotWhy} (serves again at ${COOL} °C or under after ${MIN_PAUSE_MS / 60_000} min paused${gpu.fan === 0 ? ', with the fan turning' : ''})`, serve: false, stop: 'own' };
  if (lent) return { state: 'lent', why: 'another job runs its own model', serve: false, stop: 'own' };
  return { state: 'free', why: '', serve: true, stop: null };
}

/** The card now: { temp, fan } (°C, %; fan null when it says [N/A]), or null. Test only: DEBASER_GUARD_FAKE_GPU = "temp, fan". */
async function gpuNow() {
  const text = process.env.DEBASER_GUARD_FAKE_GPU ?? (await run('nvidia-smi', ['--query-gpu=temperature.gpu,fan.speed', '--format=csv,noheader,nounits']));
  const [temp, fan] = String(text).trim().split(/\r?\n/)[0].split(',').map((s) => (/^\s*\d+(\.\d+)?\s*$/.test(s) ? Number(s) : null));
  return typeof temp === 'number' ? { temp, fan: fan ?? null } : null;
}

const run = (file, args) =>
  new Promise((done) => execFile(file, args, { windowsHide: true, timeout: 8000 }, (error, stdout) => done(error ? '' : String(stdout))));

async function steamGame() {
  const out = await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'RunningAppID']);
  const match = /RunningAppID\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(out);
  return match ? parseInt(match[1], 16) : 0;
}

const processes = () => run('tasklist', ['/NH', '/FO', 'CSV']);

let child = null;

async function stopOllama(which, running) {
  if (which === 'own') {
    if (!child) return;
    await run('taskkill', ['/f', '/t', '/pid', String(child.pid)]);
    child = null;
    return;
  }
  if (!/"(ollama|llama-server)\.exe"/i.test(running)) return;
  await run('taskkill', ['/f', '/t', '/im', 'ollama.exe']);
  // The process that holds the graphics card; only Ollama's own, never another program's llama-server.
  await run('powershell', ['-NoProfile', '-Command', "Get-Process llama-server -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*\\Ollama\\*' } | Stop-Process -Force"]);
  child = null;
}

const answers = () => fetch(`${URL}/api/version`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);

/** The model in the graphics card now, or ''. */
const loaded = () =>
  fetch(`${URL}/api/ps`, { signal: AbortSignal.timeout(1500) })
    .then((r) => r.json())
    .then((body) => String(body.models?.[0]?.name ?? ''))
    .catch(() => '');

function startOllama() {
  child = spawn(OLLAMA, ['serve'], { stdio: 'ignore', windowsHide: true, env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434', OLLAMA_KEEP_ALIVE: '5m' } });
  child.on('exit', () => (child = null));
  child.on('error', () => (child = null));
}

const lentNow = () => {
  try {
    return JSON.parse(readFileSync(join(HERE, 'lend.json'), 'utf8')).until > Date.now();
  } catch {
    return false;
  }
};

let was = '';
let hotSince = 0; // when the current pause for heat began
let fanLatch = null; // fanWatch's state, read back from fan-alert.json when the guard starts
let fanPending = []; // events not yet in fan-alerts.jsonl: a failed write is tried again at every reading
let fanUnsaved = false; // fan-alert.json is behind fanLatch

/** Steps the fan watch with this reading; an event goes to guard.log and fan-alerts.jsonl, the new state to fan-alert.json.
 *  The event is written before the state, so a write that fails can repeat an alert after a restart but never lose one. */
function watchFan(gpu) {
  const step = fanWatch(fanLatch, gpu, Date.now());
  fanLatch = step.latch;
  if (step.event) {
    const { kind, temp, fan, since } = step.event;
    log(kind === 'fan-stopped' ? `FAN STOPPED: the graphics card's fan reads 0% at ${temp} °C (${FAN_HOLD} readings in a row)` : `FAN BACK: the fan reads ${fan}% at ${temp} °C (stopped since ${new Date(since ?? 0).toISOString()})`);
    fanPending.push(step.event);
    fanUnsaved = true;
  }
  try {
    if (fanPending.length) {
      appendFileSync(join(HERE, FAN_EVENTS), fanPending.map((event) => `${JSON.stringify(event)}\n`).join(''));
      fanPending = [];
    }
    if (fanUnsaved) {
      writeFileSync(join(HERE, FAN_ALERT), JSON.stringify({ state: fanLatch.state, since: fanLatch.since }));
      fanUnsaved = false;
    }
  } catch {
    // Tried again at the next reading.
  }
}

function log(line) {
  const file = join(HERE, 'guard.log');
  try {
    if (existsSync(file) && statSync(file).size > 2_000_000) renameSync(file, join(HERE, 'guard.old.log'));
    appendFileSync(file, `${new Date().toISOString()} ${line}\n`);
  } catch {
    // The log is not worth stopping for.
  }
}

async function tick() {
  const running = await processes();
  const gpu = await gpuNow();
  watchFan(gpu);
  const plan = decide({ steam: await steamGame(), league: /"League of Legends\.exe"/i.test(running), off: existsSync(join(HERE, 'free-models.off')), lent: lentNow(), gpu, wasHot: was === 'paused-for-heat', pausedMs: Date.now() - hotSince });
  if (plan.stop) await stopOllama(plan.stop, running);
  let model = '';
  if (plan.serve) {
    if (!(await answers())) {
      if (!child) startOllama();
    } else model = await loaded();
  }
  const state = plan.state === 'free' ? (model ? 'busy' : 'idle') : plan.state;
  try {
    writeFileSync(join(HERE, 'status.json'), JSON.stringify({ state, why: plan.why, model, at: Date.now(), pid: process.pid, gpuTemp: gpu?.temp ?? null, gpuFan: gpu?.fan ?? null, fan: fanLatch?.state ?? 'ok', fanSince: fanLatch?.since ?? null }));
  } catch {
    // Read by SERVER; it treats an old file as "no guard".
  }
  if (state !== was) log(`${state}${plan.why ? ` (${plan.why})` : ''}`);
  if (state === 'paused-for-heat' && was !== 'paused-for-heat') hotSince = Date.now();
  was = state;
}

async function main() {
  // Only one guard: a second one leaves at once.
  try {
    const old = JSON.parse(readFileSync(join(HERE, 'status.json'), 'utf8'));
    if (Date.now() - old.at < EVERY_MS * 3 && old.pid !== process.pid) {
      process.kill(old.pid, 0);
      return;
    }
  } catch {
    // No guard before this one.
  }
  try {
    const kept = JSON.parse(readFileSync(join(HERE, FAN_ALERT), 'utf8'));
    if (kept?.state === 'stopped') fanLatch = { state: 'stopped', since: kept.since ?? null, count: 0, last: 0 };
  } catch {
    // The fan was fine, or this guard has never seen it stop.
  }
  log(`guard started (pid ${process.pid})${fanLatch ? `; the fan was stopped when it last ran (since ${new Date(fanLatch.since ?? 0).toISOString()})` : ''}`);
  for (;;) {
    await tick().catch((error) => log(`tick failed: ${error.name}`));
    await new Promise((done) => setTimeout(done, EVERY_MS));
  }
}

module.exports = { decide, heatOf, fanWatch, HOT_MAX, FAN_DEAD_MAX, STOP, COOL, MIN_PAUSE_MS, FAN_HOLD, FAN_SLEEP_MS };
if (require.main === module) main();
