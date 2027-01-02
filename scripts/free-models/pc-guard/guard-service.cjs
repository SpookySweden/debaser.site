/*
 * FREE MODELS: the GPU guard. Runs ON THE GAMING PC (copied to G:\debaser-worker\free-models by install.mjs), started at
 * sign-in by the scheduled task "DEBASER free models guard" with no window.
 *
 * It keeps Ollama serving on this PC's localhost only, and stops it within seconds while a League match is on
 * (League of Legends.exe, not the client) or Crimson Desert runs (CrimsonDesert.exe, whatever launcher) and nothing else
 * (Luke, D20, 2026-12-19: "just those games"). It writes status.json for SERVER to read.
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
 * 2026-12-11, Luke via coordinator-1211: "we can now use the gpu up to 90c" (the auxiliary fans keep it cool; its own fan
 * reads 0% for days). So it serves under 90 °C whatever the fan reads, pauses at 90, serves again under 75 (and after 2
 * minutes paused), and stops every Ollama at 92, the stop everywhere. FAN_DEAD_MAX is now the fan watch's alone.
 */
const HOT_MAX = 89;
const FAN_DEAD_MAX = 60;
const STOP = 92;
const COOL = 74;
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

/*
 * THE STOPPED FAN GETTING HOT (2026-12-05, coordinator-1204's word: the fan died between 03:18 and 03:41Z, the one alert
 * went at 59 °C, then nothing for an hour of a League match at 96-99 °C until the card shut down at 04:44Z). While the fan
 * is latched stopped and reads 0%, a card at HOT_REPEAT_AT °C or over raises 'fan-stopped-hot', again every HOT_REPEAT_MS
 * while it stays at HOT_REPEAT_END °C or over; under that, or the fan back, ends the run. A stop that is already that hot
 * counts as the run's first alert. Alerts only: it changes nothing on the card (no Afterburner restarts, agreed).
 * 2026-12-11, coordinator-1211: ONCE PER HOT SPELL (the fan reads 0% for days and the card may run to 90 °C now; Luke's
 * phone must not hear of it every 10 minutes): one alert at HOT_REPEAT_AT °C, then none until the card has read under
 * HOT_REPEAT_END °C, which ends the spell. HOT_REPEAT_MS is no longer used.
 */
const HOT_REPEAT_AT = 85;
const HOT_REPEAT_END = 75;
const HOT_REPEAT_MS = 600_000;
const CARD_SHUTDOWN = 98; // the RTX 3060's shutdown temperature (nvidia-smi -q), for the message only

/**
 * One reading's step: `latch` = { state: 'ok' | 'stopped', since, count, last, hot, hotAt } (null: the fan was fine),
 * `gpu` = { temp, fan } or null, `now` in ms. Returns the new latch and an event ({ kind: 'fan-stopped' | 'fan-back' |
 * 'fan-stopped-hot', at, temp, fan, since }) or null.
 */
function fanWatch(latch, gpu, now) {
  const step = fanStep(latch, gpu, now);
  const was = step.latch;
  if (step.event) {
    // A stop that is already hot is the hot run's first alert.
    if (step.event.kind === 'fan-stopped' && step.event.temp >= HOT_REPEAT_AT) return { latch: { ...was, hot: true, hotAt: now }, event: step.event };
    return step;
  }
  const read = !!gpu && typeof gpu.fan === 'number' && typeof gpu.temp === 'number';
  // A turning reading raises nothing and ends nothing (one flicker must not silence the repeat): the fan back does that.
  if (was.state !== 'stopped' || !read || gpu.fan !== 0) return step;
  const hot = gpu.temp >= (was.hot ? HOT_REPEAT_END : HOT_REPEAT_AT);
  if (!hot) return { latch: { ...was, hot: false }, event: null };
  if (was.hot) return { latch: { ...was, hot: true }, event: null };
  return { latch: { ...was, hot: true, hotAt: now }, event: { kind: 'fan-stopped-hot', at: now, temp: gpu.temp, fan: gpu.fan, since: was.since } };
}

/** The stop / back step alone (R1204-22): fanWatch adds the hot repeat on top. */
function fanStep(latch, gpu, now) {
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

/*
 * TELLING LUKE (R1204-22 step 2; Luke, 2026-12-04: "Phone push + desk pop-up (Recommended)"). Each event in
 * fan-alerts.jsonl goes out on two channels, each with its own marker in fan-sent.json (the `at` of the last event it
 * delivered), tried again a minute after a failure until it goes:
 *   phone  a plain HTTPS POST to ntfy.sh/<topic>, the topic read from ntfy-topic.txt beside this script (it works like a
 *          password: never logged). Only the title and the temperature leave the house.
 *   desk   a Windows pop-up on this PC: a stop is an alarm that rings until dismissed; the fan back is a plain one.
 * SERVER shows the same pop-ups through the filler (filler.mjs, from status.json). A first start with no fan-sent.json
 * counts every earlier event as told, so old events are never replayed.
 */
const FAN_SENT = 'fan-sent.json';
const NTFY_TOPIC = 'ntfy-topic.txt';
const RETRY_MS = 60_000;
const CHANNELS = ['phone', 'desk'];
// PowerShell's own app id: a pop-up needs a sender Windows knows, and this one needs nothing installed or registered.
const TOAST_APP = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe';

/** What the phone is sent for `event`: the title and the temperature, nothing else. */
const fanMessage = (event) =>
  event.kind === 'fan-stopped-hot'
    ? { title: `PC fan stopped: ${event.temp} °C`, body: `shuts down near ${CARD_SHUTDOWN} °C`, priority: '5' }
    : { title: event.kind === 'fan-stopped' ? 'PC fan stopped' : 'PC fan back', body: `${event.temp} °C`, priority: event.kind === 'fan-stopped' ? '5' : '3' };

/** The events `channel` still owes: those after its marker in `sent`, oldest first. */
const owed = (events, sent, channel) => {
  const due = events.filter((event) => event.at > (sent?.[channel] ?? 0)).sort((a, b) => a.at - b.at);
  // A channel back after an outage gets only the newest hot repeat, not a burst of old ones.
  const lastHot = due.filter((event) => event.kind === 'fan-stopped-hot').at(-1);
  return due.filter((event) => event.kind !== 'fan-stopped-hot' || event === lastHot);
};

/** The pop-up for `event`: a stop rings (the alarm kind, looping sound, until dismissed); the fan back is a plain one. */
function toastXml(event) {
  const when = event.at ? `${new Date(event.at).toISOString().slice(11, 16)}Z` : 'just now';
  if (event.kind === 'fan-stopped-hot') {
    const since = event.since ? `${new Date(event.since).toISOString().slice(11, 16)}Z` : 'earlier';
    return `<toast scenario="alarm"><visual><binding template="ToastGeneric"><text>PC FAN STOPPED: CARD AT ${event.temp} °C</text><text>The graphics card is at ${event.temp} °C with its fan at 0% (stopped since ${since}); it shuts down near ${CARD_SHUTDOWN} °C. Stop the game.</text></binding></visual><actions><action content="Dismiss" arguments="dismiss" activationType="system"/></actions><audio src="ms-winsoundevent:Notification.Looping.Alarm" loop="true"/></toast>`;
  }
  if (event.kind === 'fan-stopped') {
    return `<toast scenario="alarm"><visual><binding template="ToastGeneric"><text>PC FAN STOPPED</text><text>The gaming PC's graphics-card fan reads 0% at ${event.temp} °C (${when}). Check the fan.</text></binding></visual><actions><action content="Dismiss" arguments="dismiss" activationType="system"/></actions><audio src="ms-winsoundevent:Notification.Looping.Alarm" loop="true"/></toast>`;
  }
  return `<toast><visual><binding template="ToastGeneric"><text>PC FAN BACK</text><text>The gaming PC's graphics-card fan reads ${event.fan ?? '?'}% at ${event.temp} °C (${when}).</text></binding></visual></toast>`;
}

/** Shows `event`'s pop-up on this machine (the signed-in desktop). Resolves true once Windows took it. */
function showToast(event) {
  const script = [
    "$ErrorActionPreference = 'Stop'",
    '[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]',
    '[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime]',
    '$x = New-Object Windows.Data.Xml.Dom.XmlDocument',
    "$x.LoadXml(@'",
    toastXml(event),
    "'@)",
    `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${TOAST_APP}').Show([Windows.UI.Notifications.ToastNotification]::new($x))`,
  ].join('\n');
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return new Promise((done) => execFile('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], { windowsHide: true, timeout: 20_000 }, (error) => done(!error)));
}

/** Sends `event` to Luke's phone through ntfy.sh. Resolves true once ntfy took it; false with no topic file. */
async function sendPhone(event) {
  let topic = '';
  try {
    topic = readFileSync(join(HERE, NTFY_TOPIC), 'utf8').trim();
  } catch {
    return false;
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(topic)) return false;
  const { title, body, priority } = fanMessage(event);
  return fetch(`https://ntfy.sh/${topic}`, { method: 'POST', headers: { Title: title, Priority: priority }, body, signal: AbortSignal.timeout(10_000) }).then(
    (response) => response.ok,
    () => false,
  );
}

/** Written whole or not at all: a kill mid-write leaves the old file, never a half one (an alarm must not forget a stop). */
function saveJson(name, value) {
  const file = join(HERE, name);
  writeFileSync(`${file}.tmp`, JSON.stringify(value));
  renameSync(`${file}.tmp`, file);
}

function readEvents() {
  try {
    return readFileSync(join(HERE, FAN_EVENTS), 'utf8')
      .split(/\r?\n/)
      .flatMap((line) => {
        try {
          return line ? [JSON.parse(line)] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

/**
 * 'stop' (every Ollama), 'hot' (none of ours), or '' for the card `gpu` = { temp, fan }; `wasHot`: paused for heat before,
 * for `pausedMs`.
 */
function heatOf(gpu, wasHot, pausedMs = Infinity) {
  if (!gpu || typeof gpu.temp !== 'number') return '';
  if (gpu.temp >= STOP) return 'stop';
  if (gpu.temp > HOT_MAX || (wasHot && (gpu.temp > COOL || pausedMs < MIN_PAUSE_MS))) return 'hot';
  return '';
}

/**
 * The games the process list shows (TOOLING-1218, 2026-12-18; Luke: "when crimson desert or leage of legends is booted on the pc
 * ... they pause their work, with leauge, continue if its just the client"): a League MATCH (League of Legends.exe, not the
 * client) and Crimson Desert (CrimsonDesert.exe), whatever launcher started it. `tasklist /FO CSV` text in.
 */
function gamesIn(tasklist) {
  const text = String(tasklist ?? '');
  return { league: /"League of Legends\.exe"/i.test(text), crimson: /"CrimsonDesert\.exe"/i.test(text) };
}

/** What should be true now. Pure, so SERVER's checker can try every case. */
function decide({ league, crimson = false, off, lent, gpu = null, wasHot = false, pausedMs = Infinity }) {
  if (league || crimson) return { state: 'paused-for-game', why: league ? 'a League match' : 'Crimson Desert', serve: false, stop: 'all' };
  const heat = heatOf(gpu, wasHot, pausedMs);
  const hotWhy = heat ? `the graphics card is at ${gpu.temp} °C, fan ${gpu.fan ?? '?'}%` : '';
  if (heat === 'stop') return { state: 'paused-for-heat', why: `${hotWhy} (every Ollama stops at ${STOP} °C)`, serve: false, stop: 'all' };
  if (off) return { state: 'off', why: 'free-models.off', serve: false, stop: 'own' };
  if (heat === 'hot') return { state: 'paused-for-heat', why: `${hotWhy} (serves again at ${COOL} °C or under after ${MIN_PAUSE_MS / 60_000} min paused)`, serve: false, stop: 'own' };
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

/*
 * WHAT RUNS, WITHOUT WMI (2027-01-02): `tasklist` asks WMI for every program, and was started every 3 s, day and night. One
 * helper stays open instead and says every 3 s which of the programs we care about run (Get-Process: no WMI, nothing new
 * started). It leaves when this guard does. While it says nothing, `tasklist` is asked as before.
 */
// (DEBASER_GUARD_NAMES: a test's own made-up name, so that no test pretends to be a game on the real machine.)
const NAMES = (process.env.DEBASER_GUARD_NAMES || 'League of Legends,CrimsonDesert,ollama,llama-server').split(',');
let helper = null;
let heard = { at: 0, text: '' };
function startHelper() {
  const script = `$ErrorActionPreference = 'SilentlyContinue'
while (Get-Process -Id ${process.pid}) {
  $on = @(Get-Process -Name ${NAMES.map((n) => `'${n}'`).join(', ')} | Where-Object { -not $_.HasExited } | ForEach-Object { '"' + $_.ProcessName + '.exe"' })
  [Console]::Out.WriteLine('AT ' + ($on -join ','))
  [Console]::Out.Flush()
  Start-Sleep -Seconds 3
}`;
  helper = spawn('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  let rest = '';
  helper.stdout.on('data', (d) => {
    const lines = (rest + d).split(/\r?\n/);
    rest = lines.pop();
    for (const line of lines) if (line.startsWith('AT ')) heard = { at: Date.now(), text: line.slice(3) || '"none.exe"' };
  });
  helper.on('error', () => {});
  helper.on('exit', () => { helper = null; });
}
const processes = async () => {
  if (process.platform !== 'win32') return '';
  if (!helper) startHelper();
  return Date.now() - heard.at < 10_000 ? heard.text : run('tasklist', ['/NH', '/FO', 'CSV']);
};
/** For the jobs and the guest (worker-slots.cjs): which game is on, if any, as of now. */
function noteGames(running) {
  if (!running) return; // not known: no note, and each asks for itself
  const { league, crimson } = gamesIn(running);
  try {
    writeFileSync(join(HERE, 'games-now.json'), JSON.stringify({ at: Date.now(), on: league ? 'League of Legends.exe' : crimson ? 'CrimsonDesert.exe' : '' }));
  } catch {
    // The jobs ask for themselves then.
  }
}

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

/*
 * OLLAMA'S OWN SETTINGS (R1204-28, 2026-12-04; Luke: "try the safe settings sure if you want to then go for full
 * efficiency"; coordinator-1204: here, in the guard's own spawn environment, not user-wide, so one diff shows them and the
 * way back is the file before it, guard-service.before-ollama-tune.cjs). OLLAMA_TUNE holds only what the timing on this
 * PC kept (same answers, faster, the model still wholly on the card); OLLAMA_HOST and OLLAMA_KEEP_ALIVE always win.
 */
const OLLAMA_TUNE = {};
const ollamaEnv = (base = process.env) => ({ ...base, ...OLLAMA_TUNE, OLLAMA_HOST: '127.0.0.1:11434', OLLAMA_KEEP_ALIVE: '5m' });

/*
 * OLLAMA'S LOG (R1204-28, coordinator-1204: "so the next question like 'is flash attention on' can be read, not guessed").
 * What Ollama prints goes to ollama.log beside the guard, at most OLLAMA_LOG_MAX bytes, then it becomes ollama.log.1
 * (the one before is dropped), so at most two files of 5 MB. A log that cannot be written is skipped, never a stop.
 * A turnover that fails (ollama.log.1 held open by another program) keeps writing to ollama.log and tries again at the next
 * chunk, so nothing is lost while the hold lasts; only past four times the cap is output skipped.
 */
const OLLAMA_LOG = 'ollama.log';
const OLLAMA_LOG_MAX = 5 * 1024 * 1024;
function rotatingLog(file, max) {
  let size = 0;
  try {
    size = statSync(file).size;
  } catch {
    // A new log.
  }
  return (chunk) => {
    try {
      if (size + chunk.length > max && size > 0) {
        try {
          renameSync(file, `${file}.1`);
          size = 0;
        } catch {
          if (size + chunk.length > 4 * max) return; // held for long: skipped rather than growing without end
        }
      }
      appendFileSync(file, chunk);
      size += chunk.length;
    } catch {
      // The log is not worth stopping for.
    }
  };
}

function startOllama() {
  child = spawn(OLLAMA, ['serve'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: ollamaEnv() });
  const write = rotatingLog(join(HERE, OLLAMA_LOG), OLLAMA_LOG_MAX);
  write(`${new Date().toISOString()} guard: ollama serve started (pid ${child.pid}) with ${JSON.stringify(OLLAMA_TUNE)}\n`);
  child.stdout.on('data', write);
  child.stderr.on('data', write);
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
  if (!!step.latch.hot !== !!fanLatch?.hot) fanUnsaved = true; // a hot run ending is kept too, so a restart does not revive it
  fanLatch = step.latch;
  if (step.event) {
    const { kind, temp, fan, since } = step.event;
    log(
      kind === 'fan-stopped'
        ? `FAN STOPPED: the graphics card's fan reads 0% at ${temp} °C (${FAN_HOLD} readings in a row)`
        : kind === 'fan-stopped-hot'
          ? `FAN STOPPED, CARD HOT: ${temp} °C with the fan at 0% (stopped since ${new Date(since ?? 0).toISOString()}); said again only after it has cooled under ${HOT_REPEAT_END} °C or over`
          : `FAN BACK: the fan reads ${fan}% at ${temp} °C (stopped since ${new Date(since ?? 0).toISOString()})`,
    );
    fanPending.push(step.event);
    fanUnsaved = true;
  }
  try {
    if (fanPending.length) {
      appendFileSync(join(HERE, FAN_EVENTS), fanPending.map((event) => `${JSON.stringify(event)}\n`).join(''));
      fanPending = [];
    }
    if (fanUnsaved) {
      saveJson(FAN_ALERT, { state: fanLatch.state, since: fanLatch.since, ...(fanLatch.hotAt ? { hot: !!fanLatch.hot, hotAt: fanLatch.hotAt } : {}) });
      fanUnsaved = false;
    }
  } catch {
    // Tried again at the next reading.
  }
}

let fanSent = null; // { phone, desk }: the `at` of the last event each channel delivered (fan-sent.json)
const fanFailedAt = { phone: 0, desk: 0 };
const fanSenders = { phone: sendPhone, desk: showToast };
let fanTelling = false;

/** Tells each channel the events it still owes, oldest first; a channel that fails waits RETRY_MS. Never blocks the guard. */
async function tellFan(now = Date.now()) {
  const events = readEvents();
  for (const channel of CHANNELS) {
    if (now - fanFailedAt[channel] < RETRY_MS) continue;
    for (const event of owed(events, fanSent, channel)) {
      if (!(await fanSenders[channel](event))) {
        fanFailedAt[channel] = now;
        log(`fan alert: the ${channel} could not be told (${event.kind}); tried again in a minute${channel === 'phone' && !existsSync(join(HERE, NTFY_TOPIC)) ? ` (no ${NTFY_TOPIC})` : ''}`);
        break;
      }
      fanSent = { ...fanSent, [channel]: event.at };
      log(`fan alert: the ${channel} was told (${event.kind})`);
      try {
        saveJson(FAN_SENT, fanSent);
      } catch {
        // Kept in memory; a restart before the next save can tell this channel once more, never not at all.
      }
    }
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
  noteGames(running);
  const gpu = await gpuNow();
  watchFan(gpu);
  if (!fanTelling) {
    fanTelling = true;
    tellFan()
      .catch((error) => log(`fan alert failed: ${error.name}`))
      .finally(() => (fanTelling = false));
  }
  const plan = decide({ ...gamesIn(running), off: existsSync(join(HERE, 'free-models.off')), lent: lentNow(), gpu, wasHot: was === 'paused-for-heat', pausedMs: Date.now() - hotSince });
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
    // hotAt kept too, so a restart does not cut the hot repeat's 10 minutes short.
    if (kept?.state === 'stopped') fanLatch = { state: 'stopped', since: kept.since ?? null, count: 0, last: 0, hot: !!kept.hot, hotAt: Number(kept.hotAt) || 0 };
  } catch {
    // The fan was fine, or this guard has never seen it stop.
  }
  try {
    fanSent = JSON.parse(readFileSync(join(HERE, FAN_SENT), 'utf8'));
  } catch {
    // First start with the telling: everything already in fan-alerts.jsonl counts as told.
    const last = Math.max(0, ...readEvents().map((event) => event.at || 0));
    fanSent = { phone: last, desk: last };
    try {
      saveJson(FAN_SENT, fanSent);
    } catch {
      // Kept in memory.
    }
  }
  log(`guard started (pid ${process.pid})${fanLatch ? `; the fan was stopped when it last ran (since ${new Date(fanLatch.since ?? 0).toISOString()})` : ''}`);
  for (;;) {
    await tick().catch((error) => log(`tick failed: ${error.name}`));
    await new Promise((done) => setTimeout(done, EVERY_MS));
  }
}

module.exports = { processes, decide, gamesIn, heatOf, fanWatch, HOT_REPEAT_AT, HOT_REPEAT_END, HOT_REPEAT_MS, CARD_SHUTDOWN, fanMessage, owed, toastXml, showToast, ollamaEnv, rotatingLog, OLLAMA_TUNE, OLLAMA_LOG_MAX, HOT_MAX, FAN_DEAD_MAX, STOP, COOL, MIN_PAUSE_MS, FAN_HOLD, FAN_SLEEP_MS };
if (require.main === module) main();
