/*
 * FREE MODELS (SPEC-free-models.md): the guard, the switchboard, the ledger and the two providers of step 1
 * (scripts/free-models/guard.mjs, switchboard.mjs, providers.mjs, state.mjs). No network, no gaming PC: stand-in
 * providers, a stand-in PC and a stand-in Ollama Cloud on this machine.
 *   node Temp/check-free-models.cjs
 */
const { createServer } = require('node:http');
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, existsSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

const base = mkdtempSync(join(tmpdir(), 'fm-check-'));
const repo = join(base, 'repo');
const put = (path, content) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
};

(async () => {
  const { inspect, knownSecrets, secretIn, Refused } = await load('guard.mjs');
  const { makeSwitchboard } = await load('switchboard.mjs');
  const { makeState } = await load('state.mjs');
  const { localProvider, ollamaCloudProvider, Skip } = await load('providers.mjs');

  // A little repository of its own.
  mkdirSync(repo);
  execFileSync('git', ['init', '-q', repo]);
  put(join(repo, '.gitignore'), 'private/\n.env*\n');
  put(join(repo, 'app/plain.ts'), 'export const add = (a: number, b: number) => a + b;\n');
  put(join(repo, 'private/notes.md'), 'Luke wants the blue one.\n');
  put(join(base, 'outside.md'), 'a note outside the repository\n');
  // Built at run time, so this file holds nothing a scanner (or GitHub) would stop at.
  const madeUpKey = ['sk', 'ant', 'api03', 'Zq9'.repeat(12)].join('-');
  const madeUpPassword = `Hunter${'2'.repeat(3)}correct${'horse'}`;
  const envSecret = `v-${'k3y'.repeat(6)}`;
  put(join(repo, '.env.local'), `SOME_API_KEY=${envSecret}\nNEXT_PUBLIC_URL=https://example.com\n`);
  put(join(repo, 'app/leaky.ts'), `export const key = '${madeUpKey}';\n`);
  put(join(repo, 'app/leaky2.ts'), `const password = '${madeUpPassword}';\n`);
  put(join(repo, 'app/copied.ts'), `// pasted: ${envSecret}\n`);
  put(join(repo, 'app/mail.ts'), `export const to = '${['someone', 'gmail.com'].join('@')}';\n`);

  const secrets = knownSecrets([join(repo, '.env.local')]);
  ok('the env file values are known', secrets.includes(envSecret) && secrets.length === 1);

  const see = (more) => inspect({ root: repo, cwd: repo, secrets, ...more });
  const refused = (more) => {
    try {
      see(more);
      return false;
    } catch (error) {
      return error instanceof Refused && !error.message.includes(madeUpKey) && !error.message.includes(envSecret);
    }
  };
  ok('a .env path is refused', refused({ files: ['.env.local'] }));
  ok('a .env path that does not exist is refused too', refused({ files: ['sub/.env.production'] }));
  ok('a planted fake key is refused', refused({ files: ['app/leaky.ts'] }));
  ok('a written-out password is refused', refused({ files: ['app/leaky2.ts'] }));
  ok('a value copied out of an env file is refused', refused({ files: ['app/copied.ts'] }));
  ok('a key typed into the question is refused', refused({ question: `is ${madeUpKey} valid?` }));
  ok('a private key block is spotted', secretIn(['-----BEGIN', 'RSA PRIVATE KEY-----'].join(' ')) !== null);
  ok('plain code is not a secret', secretIn('const password = form.get("password"); // type="password"') === null);
  // The hosted providers' key shapes, made up here from pieces so no key-like text sits in the file.
  const shapes = [['AQ', 'x1'.repeat(24)].join('.'), `${'gsk'}_${'a1'.repeat(20)}`, ['sk', 'or', 'v1', 'b2'.repeat(24)].join('-')];
  ok('a Google "AQ." key, a Groq key and an OpenRouter key are spotted by shape', shapes.every((key) => secretIn(`const k = ${key};`) !== null), String(shapes.map((key) => secretIn(key) !== null)));

  ok('plain repository code may go outside', see({ files: ['app/plain.ts'] }).privacy === 'outside-ok');
  ok('a git-ignored file stays home', see({ files: ['private/notes.md'], wanted: 'outside-ok' }).privacy === 'local-only');
  ok('a file outside the repository stays home', see({ files: [join(base, 'outside.md')], wanted: 'outside-ok' }).privacy === 'local-only');
  // R1130-32: the tools server runs from the main checkout; a session's own worktree is the same repository, by absolute path.
  execFileSync('git', ['-C', repo, '-c', 'core.autocrlf=false', '-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '.gitignore', 'app/plain.ts']);
  execFileSync('git', ['-C', repo, '-c', 'core.autocrlf=false', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'one']);
  const tree = join(base, 'tree');
  execFileSync('git', ['-C', repo, 'worktree', 'add', '-q', tree]);
  put(join(tree, 'app/only-here.ts'), 'export const only = 1;\n');
  put(join(tree, 'private/notes.md'), 'kept home\n');
  const other = join(base, 'other');
  mkdirSync(other);
  execFileSync('git', ['init', '-q', other]);
  put(join(other, 'app/x.ts'), 'export const x = 1;\n');
  const inTree = see({ files: [join(tree, 'app/only-here.ts')], wanted: 'outside-ok' });
  ok("a file in a session's worktree of this repository is repository code", inTree.privacy === 'outside-ok' && inTree.files[0].name === 'app/only-here.ts', JSON.stringify(inTree.reasons));
  ok("a git-ignored file in that worktree still stays home", see({ files: [join(tree, 'private/notes.md')], wanted: 'outside-ok' }).privacy === 'local-only');
  ok('a file in some other repository still stays home', see({ files: [join(other, 'app/x.ts')], wanted: 'outside-ok' }).privacy === 'local-only');
  ok('an email address keeps a file home', see({ files: ['app/mail.ts'], wanted: 'outside-ok' }).privacy === 'local-only');
  ok('free text stays home unless said', see({ text: 'a forum post' }).privacy === 'local-only');
  ok('a bare question stays home unless said', see({ question: 'what is a closure?' }).privacy === 'local-only');
  ok('the caller can make it stricter', see({ files: ['app/plain.ts'], wanted: 'local-only' }).privacy === 'local-only');

  // The switchboard with stand-ins.
  const calls = [];
  const stand = (name, outside, answer) => ({
    name,
    outside,
    available: () => null,
    async ask(request) {
      calls.push({ name, prompt: request.prompt });
      if (answer === null) throw new Skip('busy');
      return { text: answer, model: 'stand-in', tokensIn: 400, tokensOut: 20 };
    },
  });
  const state = makeState(join(base, 'state'));
  const homeDown = makeSwitchboard({ root: repo, state, secrets, providers: [stand('local', false, null), stand('ollama-cloud', true, 'from the cloud')] });

  calls.length = 0;
  let answer = await homeDown.ask('explain', { question: 'q', files: ['private/notes.md'], privacy: 'outside-ok', cwd: repo });
  ok('a local-only job never leaves, even asked to', answer.ok === false && answer.why === 'no free model available' && !calls.some((c) => c.name === 'ollama-cloud'), JSON.stringify(calls.map((c) => c.name)));
  calls.length = 0;
  answer = await homeDown.ask('code', { question: 'tidy this', text: 'a lore page', cwd: repo });
  ok('lore-like free text never leaves, even when the cloud is first in the chain', answer.ok === false && !calls.some((c) => c.name === 'ollama-cloud'));
  calls.length = 0;
  answer = await homeDown.ask('explain', { question: 'q', files: ['app/plain.ts'], cwd: repo });
  ok('repository code falls through to the cloud', answer.ok && answer.provider === 'ollama-cloud' && calls.map((c) => c.name).join() === 'local,ollama-cloud');
  calls.length = 0;
  let threw = false;
  try {
    await homeDown.ask('explain', { files: ['app/leaky.ts'], cwd: repo });
  } catch (error) {
    threw = error instanceof Refused;
  }
  ok('a refused job reaches no provider', threw && calls.length === 0);

  const ledgerText = readFileSync(state.ledgerFile, 'utf8');
  ok('the ledger has every try and the saving', state.ledger().some((l) => l.ok && l.provider === 'ollama-cloud' && l.savedClaudeTokens === 380) && state.ledger().some((l) => l.provider === 'local' && l.why === 'busy'));
  // The filler's own map calls save nothing by themselves: only a session reading them would.
  const own = [];
  process.env.FM_CALLER = 'filler';
  await makeSwitchboard({ root: repo, secrets, providers: [stand('local', false, 'a note')], state: { record: (l) => own.push(l), blocked: () => null, block() {} } }).ask('explain', { files: ['app/plain.ts'], cwd: repo });
  delete process.env.FM_CALLER;
  ok('the filler\'s own calls are not counted as tokens saved', own.length === 1 && own[0].ok && own[0].savedClaudeTokens === 0, JSON.stringify(own));
  ok('the ledger holds no words sent or answered', !ledgerText.includes('from the cloud') && !ledgerText.includes('add = (a') && !ledgerText.includes(madeUpKey));

  // The gaming PC's provider, with a stand-in PC.
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (c) => (body += c));
    request.on('end', () => {
      hits.push({ url: request.url, auth: request.headers.authorization ?? '', body });
      const reply = behaviour(request.url, body);
      if (reply === 'hang') return;
      // Connection: close: on a busy machine fetch reused a socket the server's 5 s keep-alive had just shut, and a
      // request died as ECONNRESET before arriving (2026-12-01, "paid credit" failed with no hit).
      response.writeHead(reply.status ?? 200, { 'Content-Type': 'application/json', Connection: 'close', ...(reply.headers ?? {}) });
      response.end(JSON.stringify(reply.body ?? {}));
    });
  });
  const hits = [];
  const chat = { body: { message: { content: 'an answer' }, prompt_eval_count: 11, eval_count: 3 } };
  let behaviour = () => chat;
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}`;

  const pcDid = [];
  const pcWith = (over) => ({
    probe: async () => ({ steam: 0, league: false, ollama: false, vram: 1300, ...over }),
    start: async () => (pcDid.push('start'), true),
    tunnel: async () => ({ url, close: () => pcDid.push('close') }),
    stop: async () => pcDid.push('stop'),
  });
  const request = { system: 's', prompt: 'p', maxMs: 3000, estTokens: 100 };
  const skipWhy = async (provider, more = {}) => {
    try {
      await provider.ask({ ...request, ...more });
      return '';
    } catch (error) {
      return error instanceof Skip ? error.message : `not a skip: ${error.message}`;
    }
  };
  const stateDir = join(base, 'state');
  for (const [label, over, expect] of [
    ['Crimson Desert', { crimson: true }, /Crimson Desert/],
    ['a League match', { league: true }, /League match/],
    ['another job on the model', { ollama: true }, /another job/],
    ['a full graphics card', { vram: 9000 }, /already holds/],
  ]) {
    pcDid.length = 0;
    const why = await skipWhy(localProvider({ pc: pcWith(over), stateDir }));
    ok(`the PC is left alone during ${label}`, expect.test(why) && pcDid.length === 0, `${why} ${pcDid}`);
  }
  pcDid.length = 0;
  const local = await localProvider({ pc: pcWith({}), stateDir }).ask(request);
  ok('the local model answers, then the tunnel is closed and Ollama stopped', local.text === 'an answer' && pcDid.join() === 'start,close,stop' && !existsSync(join(stateDir, 'gpu.lock')), pcDid.join());
  pcDid.length = 0;
  behaviour = () => ({ status: 500 });
  ok('a failing local model is still stopped', (await skipWhy(localProvider({ pc: pcWith({}), stateDir }))) !== '' && pcDid.join() === 'start,close,stop');
  ok('too long a job is not given to the local model', /too long/.test(await skipWhy(localProvider({ pc: pcWith({}), stateDir }), { estTokens: 50_000 })));

  // The gaming PC's standing guest is kept alive (2027-01-01, guest-keep.mjs): only with a list, no off file, no beat.
  const { guestWanted, guardWanted } = await load('guest-keep.mjs');
  const desk = mkdtempSync(join(tmpdir(), 'guest-'));
  ok('guest: no list, none is started', !guestWanted(desk));
  writeFileSync(join(desk, 'pc-list.txt'), '# a remark\n');
  ok('guest: a list with nothing to count, none', !guestWanted(desk));
  writeFileSync(join(desk, 'pc-list.txt'), 'a | tree |  | node x.cjs {n} | 1..2 | out\n');
  ok('guest: a line and none running, one is started', guestWanted(desk));
  writeFileSync(join(desk, 'pc-guest.pid'), '1');
  ok('guest: one that beats is left alone, one silent for three minutes is replaced', !guestWanted(desk) && guestWanted(desk, Date.now() + 180_000));
  writeFileSync(join(desk, 'pc-guest.off'), '');
  ok('guest: switched off, none', !guestWanted(desk, Date.now() + 180_000));
  rmSync(desk, { recursive: true, force: true });

  // The match guard is kept alive the same way (2027-01-01), never a second beside one that runs.
  const post = mkdtempSync(join(tmpdir(), 'guard-'));
  mkdirSync(join(post, 'tools'), { recursive: true });
  const none = () => false;
  ok('match guard: no script there, none is started', !guardWanted(post, Date.now(), none));
  writeFileSync(join(post, 'tools', 'match-guard.ps1'), '');
  ok('match guard: no beat and none running, one is started', guardWanted(post, Date.now(), none));
  ok('match guard: none beside one that runs, though it never beat', !guardWanted(post, Date.now(), () => true));
  writeFileSync(join(post, 'match-guard.beat'), '1');
  ok('match guard: a fresh beat, Windows is not even asked', !guardWanted(post, Date.now(), () => { throw new Error('asked'); }));
  ok('match guard: silent for three minutes and none running, replaced', guardWanted(post, Date.now() + 180_000, none));
  ok('match guard: what is looked for is this very script, so that another copy of it never counts', guardWanted(post, Date.now() + 180_000, (script) => script === join(post, 'tools', 'match-guard.ps1')) === false);
  ok('match guard: silent for ninety seconds is already old (a new one within two minutes of the old one going)', guardWanted(post, Date.now() + 90_000, none));
  writeFileSync(join(post, 'match-guard.off'), '');
  ok('match guard: switched off, none', !guardWanted(post, Date.now() + 180_000, none));
  rmSync(post, { recursive: true, force: true });

  // The GPU guard (step 2): what it decides, how the provider and the idle filler obey it.
  const { decide } = require(join(ROOT, 'scripts', 'free-models', 'pc-guard', 'guard-service.cjs'));
  const { cardFree, taggingRound } = await load('filler.mjs');
  const plan = (more) => decide({ steam: 0, league: false, off: false, lent: false, ...more });
  ok('Crimson Desert stops every model', plan({ crimson: true }).state === 'paused-for-game' && plan({ crimson: true }).stop === 'all' && !plan({ crimson: true }).serve);
  ok('a Steam game that is not one of Luke\'s two does not (D20, "just those games")', plan({ steam: 570 }).state === 'free' && plan({ steam: 570 }).serve);
  ok('a League match stops every model, even lent or switched off', plan({ league: true, lent: true, off: true }).stop === 'all');
  ok('the off switch stops only what the guard started', plan({ off: true }).stop === 'own' && !plan({ off: true }).serve);
  ok('lent: the guard stands aside', plan({ lent: true }).stop === 'own' && !plan({ lent: true }).serve);
  ok('otherwise it serves', plan({}).serve && plan({}).stop === null);
  // The card's heat (2026-12-04: the PC hung nine times, the RTX 3060 at 94 °C with its fan reading 0%). Faked readings.
  ok('heat: 94 °C with the fan at 0% stops every model, a lent one too', plan({ gpu: { temp: 94, fan: 0 }, lent: true }).state === 'paused-for-heat' && plan({ gpu: { temp: 94, fan: 0 } }).stop === 'all' && !plan({ gpu: { temp: 94, fan: 0 } }).serve);
  ok('heat: 90 °C (fan 40%) serves nothing and stops its own model; 92 °C stops every model', plan({ gpu: { temp: 90, fan: 40 } }).state === 'paused-for-heat' && plan({ gpu: { temp: 90, fan: 40 } }).stop === 'own' && !plan({ gpu: { temp: 90, fan: 40 } }).serve && plan({ gpu: { temp: 92, fan: 40 } }).stop === 'all' && plan({ gpu: { temp: 91, fan: 40 } }).stop === 'own');
  // 2026-12-11, Luke via coordinator-1211: "we can now use the gpu up to 90c": the fan's reading no longer counts.
  ok('heat: up to 89 °C it serves, the fan reading 0% or turning', plan({ gpu: { temp: 89, fan: 0 } }).serve && plan({ gpu: { temp: 65, fan: 0 } }).serve && plan({ gpu: { temp: 89, fan: 30 } }).serve);
  // 2026-12-04, coordinator-1204 (it paused 13 times in 7 minutes at 75): it serves again only at 70 °C or under AND after
  // at least 2 minutes paused.
  ok('heat: once paused it serves again only under 75 °C, after 2 minutes paused (75 waits, 74 after 1 min waits, 74 after 2 min serves)', !plan({ gpu: { temp: 75, fan: 50 }, wasHot: true, pausedMs: 300_000 }).serve && !plan({ gpu: { temp: 74, fan: 50 }, wasHot: true, pausedMs: 60_000 }).serve && plan({ gpu: { temp: 74, fan: 50 }, wasHot: true, pausedMs: 120_000 }).serve && plan({ gpu: { temp: 85, fan: 50 } }).serve);
  ok('heat: the pause says when it serves again', /74 °C or under/.test(plan({ gpu: { temp: 90, fan: 40 } }).why) && /2 min/.test(plan({ gpu: { temp: 90, fan: 40 } }).why));
  ok('heat: a card that cannot be read changes nothing; a game still wins', plan({ gpu: null }).serve && plan({ gpu: { temp: 95, fan: 0 }, league: true }).state === 'paused-for-game');
  // The fan stopping (R1204-22, Luke 2026-12-04: "give me a more noticiable notif when the fan stops working"): one event
  // when the fan reads 0% over 60 °C for 10 readings in a row, one when it reads over 0% for 10 in a row; a restart or a
  // sleep neither repeats nor loses one. Readings 3 s apart unless a reading says gapMs; `feed` gives the events of a run of readings.
  const { fanWatch } = require(join(ROOT, 'scripts', 'free-models', 'pc-guard', 'guard-service.cjs'));
  const feed = (latch, readings, start = 1_000_000) => {
    const events = [];
    let t = start;
    for (const gpu of readings) {
      t += gpu?.gapMs ?? 3000;
      const step = fanWatch(latch, gpu && { temp: gpu.temp, fan: gpu.fan }, t);
      latch = step.latch;
      if (step.event) events.push(step.event);
    }
    return { latch, events, t };
  };
  const times = (n, gpu) => Array.from({ length: n }, () => gpu);
  const dead = { temp: 65, fan: 0 };
  const turning = { temp: 64, fan: 58 };
  const nine = feed(null, times(9, dead));
  const ten = feed(null, times(10, dead));
  const thirty = feed(null, times(30, dead));
  ok('fan: 0% at 65 °C for 9 readings is not yet a stop; the 10th is, once (30 readings: still one)', nine.events.length === 0 && ten.events.length === 1 && ten.events[0].kind === 'fan-stopped' && ten.events[0].temp === 65 && thirty.events.length === 1, JSON.stringify({ nine: nine.events, ten: ten.events, thirty: thirty.events.length }));
  const back9 = feed(ten.latch, times(9, turning), ten.t);
  const back10 = feed(ten.latch, times(10, turning), ten.t);
  ok('fan: after a stop, 9 readings over 0% are not yet back; the 10th is, once, saying since when it stopped', back9.events.length === 0 && back10.events.length === 1 && back10.events[0].kind === 'fan-back' && back10.events[0].fan === 58 && back10.events[0].since === ten.events[0].at, JSON.stringify(back10.events));
  ok('fan: 0% on a cool card (55 °C, a fan resting by design) is never a stop', feed(null, times(40, { temp: 55, fan: 0 })).events.length === 0);
  ok('fan: one reading of the fan turning among the zeros starts the count again', feed(null, [...times(9, dead), turning, ...times(9, dead)]).events.length === 0 && feed(null, [...times(9, dead), turning, ...times(10, dead)]).events.length === 1);
  ok('fan: a card that cannot be read starts the count again and is never a stop', feed(null, [...times(9, dead), null, ...times(9, dead)]).events.length === 0 && feed(null, times(40, null)).events.length === 0);
  ok('fan: slow readings (8 s and 40 s apart, a tick waiting on Ollama or Steam) still count to a stop', feed(null, times(10, { ...dead, gapMs: 8000 })).events.length === 1 && feed(null, times(10, { ...dead, gapMs: 40_000 })).events.length === 1);
  ok('fan: once counting, a dead fan keeps counting while the heat pause cools the card under 60 °C', feed(null, [...times(3, dead), ...times(7, { temp: 55, fan: 0 })]).events.length === 1 && feed(null, [...times(7, { temp: 55, fan: 0 }), ...times(3, dead)]).events.length === 0);
  ok('fan: a sleep between readings (a gap over 60 s) starts the count again',feed(null, [...times(5, dead), { ...dead, gapMs: 600_000 }, ...times(4, dead)]).events.length === 0 && feed(null, [...times(5, dead), { ...dead, gapMs: 600_000 }, ...times(9, dead)]).events.length === 1);
  const fanKept = JSON.parse(JSON.stringify(ten.latch));
  const restarted = feed({ state: fanKept.state, since: fanKept.since }, [...times(20, dead), ...times(10, turning)], ten.t + 60_000);
  ok('fan: after a restart that kept the stop, no second stop; the fan coming back still says so', restarted.events.length === 1 && restarted.events[0].kind === 'fan-back' && restarted.events[0].since === ten.events[0].at, JSON.stringify(restarted.events));
  // The stopped fan getting hot (2026-12-05: one alert at 59 °C, then nothing for an hour at 96-99 °C until the card shut
  // down). 2026-12-11, coordinator-1211: once per hot spell, not every 10 minutes (the fan reads 0% for days): one alert at
  // 85 °C, the next only after the card has read under 75 °C.
  const hotKinds = (run) => run.events.filter((e) => e.kind === 'fan-stopped-hot');
  const hour = feed(ten.latch, times(1200, { temp: 97, fan: 0 }), ten.t); // 60 minutes, a reading every 3 s
  ok('fan hot: a stopped fan at 97 °C for 60 minutes is said once, at once', hotKinds(hour).length === 1 && hour.events.length === 1 && hotKinds(hour)[0].since === ten.events[0].at && hotKinds(hour)[0].temp === 97 && hotKinds(hour)[0].at === ten.t + 3000, JSON.stringify(hour.events));
  const hovering = feed(hour.latch, [...times(400, { temp: 80, fan: 0 }), ...times(400, { temp: 88, fan: 0 }), ...times(400, { temp: 75, fan: 0 }), ...times(10, { temp: 90, fan: 0 })], hour.t);
  ok('fan hot: down to 75 °C and back over 85 is the same spell: no second alert', hotKinds(hovering).length === 0 && hovering.latch.hot === true, JSON.stringify(hovering.events));
  const spellAgain = feed(hour.latch, [{ temp: 74, fan: 0 }, ...times(5, { temp: 84, fan: 0 }), { temp: 85, fan: 0 }, ...times(400, { temp: 88, fan: 0 })], hour.t);
  ok('fan hot: under 75 (74 °C) the spell ends; then 84 °C says nothing, 85 °C says it once more', hotKinds(spellAgain).length === 1 && hotKinds(spellAgain)[0].temp === 85, JSON.stringify(spellAgain.events));
  const fanBack = feed(hour.latch, [...times(10, { temp: 90, fan: 45 }), ...times(400, { temp: 97, fan: 45 })], hour.t);
  ok('fan hot: the fan back ends it (one fan-back, then no hot alert at 97 °C with the fan turning)', fanBack.events.length === 1 && fanBack.events[0].kind === 'fan-back', JSON.stringify(fanBack.events));
  const coolStop = feed(null, [...times(10, dead), ...times(5, { temp: 50, fan: 0 })]);
  ok('fan hot: a stopped fan on a card under 85 °C raises no hot alert (65 °C, then 50 °C)', hotKinds(coolStop).length === 0 && coolStop.events.length === 1);
  const hotStop = feed(null, times(10 + 199, { temp: 92, fan: 0 }));
  ok('fan hot: a stop that is already over 85 °C is the spell\'s one alert; nothing more while it stays hot', hotStop.events.length === 1 && hotStop.events[0].kind === 'fan-stopped' && hotKinds(feed(hotStop.latch, times(400, { temp: 92, fan: 0 }), hotStop.t)).length === 0, JSON.stringify(hotStop.events));
  const unread = feed(hour.latch, times(300, null), hour.t);
  ok('fan hot: a card that cannot be read raises nothing', unread.events.length === 0);
  const keptHot = JSON.parse(JSON.stringify({ state: 'stopped', since: hour.latch.since, count: 0, last: 0, hot: hour.latch.hot, hotAt: hour.latch.hotAt }));
  ok('fan hot: after a restart that kept the spell, nothing while hot (an hour later); one after it reads under 75', hotKinds(feed(keptHot, times(10, { temp: 97, fan: 0 }), hour.latch.hotAt + 3_600_000)).length === 0 && hotKinds(feed(keptHot, [{ temp: 70, fan: 0 }, { temp: 90, fan: 0 }], hour.latch.hotAt)).length === 1);
  // Review points (20261205T050715Z): a flicker, the exact edges, a sleep gap, an old fan-alert.json, a channel's backlog.
  const flicker = feed(hour.latch, [{ temp: 82, fan: 30 }, ...times(400, { temp: 82, fan: 0 })], hour.t);
  ok('fan hot: one turning reading in a hot spell neither alerts nor ends it', flicker.events.length === 0 && flicker.latch.hot === true, JSON.stringify(flicker.events.map((e) => [e.kind, e.at - hour.t])));
  ok('fan hot: the edges: 85 °C starts it, 75 °C keeps it, 74 °C ends it', hotKinds(feed(ten.latch, [{ temp: 85, fan: 0 }], ten.t)).length === 1 && hotKinds(feed(ten.latch, [{ temp: 84, fan: 0 }], ten.t)).length === 0 && hotKinds(feed(hour.latch, [...times(200, { temp: 75, fan: 0 }), { temp: 85, fan: 0 }], hour.t)).length === 0 && hotKinds(feed(hour.latch, [{ temp: 74, fan: 0 }, { temp: 85, fan: 0 }], hour.t)).length === 1);
  ok('fan hot: a sleep gap while stopped and hot raises nothing (no alert straight after waking)', hotKinds(feed(hour.latch, [{ temp: 97, fan: 0, gapMs: 120_000 }], hour.latch.hotAt)).length === 0);
  ok('fan hot: a fan-alert.json from before this change (no hot fields) at 97 °C alerts at once', hotKinds(feed({ state: 'stopped', since: 5000 }, [{ temp: 97, fan: 0 }], 10_000)).length === 1);
  const hotA = { kind: 'fan-stopped-hot', at: 6000, temp: 95, fan: 0, since: 5000 };
  const hotB = { kind: 'fan-stopped-hot', at: 8000, temp: 97, fan: 0, since: 5000 };
  ok('fan alert (hot): a channel back after an outage gets only the newest hot repeat, with the stop before it', require(join(ROOT, 'scripts', 'free-models', 'pc-guard', 'guard-service.cjs')).owed([hotB, hotA, { kind: 'fan-stopped', at: 5000, temp: 71, fan: 0, since: null }], null, 'phone').map((e) => `${e.kind}@${e.at}`).join() === 'fan-stopped@5000,fan-stopped-hot@8000');
  // Telling Luke (R1204-22 step 2: "Phone push + desk pop-up (Recommended)"): the phone gets the title and the temperature
  // only; each channel owes the events after its own marker; a stop rings until dismissed, the fan back does not.
  const { fanMessage, owed, toastXml } = require(join(ROOT, 'scripts', 'free-models', 'pc-guard', 'guard-service.cjs'));
  const stopEvent = { kind: 'fan-stopped', at: 5000, temp: 71, fan: 0, since: null };
  const backEvent = { kind: 'fan-back', at: 9000, temp: 64, fan: 58, since: 5000 };
  ok('fan alert: the phone is sent only "PC fan stopped" / "PC fan back" and the temperature', JSON.stringify(fanMessage(stopEvent)) === JSON.stringify({ title: 'PC fan stopped', body: '71 °C', priority: '5' }) && JSON.stringify(fanMessage(backEvent)) === JSON.stringify({ title: 'PC fan back', body: '64 °C', priority: '3' }), JSON.stringify([fanMessage(stopEvent), fanMessage(backEvent)]));
  ok('fan alert: each channel owes the events after its own marker, oldest first', owed([backEvent, stopEvent], null, 'phone').map((e) => e.kind).join() === 'fan-stopped,fan-back' && owed([stopEvent, backEvent], { phone: 5000, desk: 0 }, 'phone').map((e) => e.kind).join() === 'fan-back' && owed([stopEvent, backEvent], { phone: 9000 }, 'phone').length === 0 && owed([stopEvent, backEvent], { phone: 9000 }, 'desk').length === 2);
  const hotEvent = { kind: 'fan-stopped-hot', at: 7000, temp: 97, fan: 0, since: 5000 };
  ok('fan alert (hot): the phone gets "PC fan stopped: 97 °C", the shutdown temperature, priority 5; the pop-up is the ringing alarm with the temperature', JSON.stringify(fanMessage(hotEvent)) === JSON.stringify({ title: 'PC fan stopped: 97 °C', body: 'shuts down near 98 °C', priority: '5' }) && /scenario="alarm"/.test(toastXml(hotEvent)) && /loop="true"/.test(toastXml(hotEvent)) && /CARD AT 97 °C/.test(toastXml(hotEvent)) && !/FAN BACK/.test(toastXml(hotEvent)));
  ok('fan alert: a stop is the alarm pop-up that rings until dismissed; the fan back is a plain one', /scenario="alarm"/.test(toastXml(stopEvent)) && /loop="true"/.test(toastXml(stopEvent)) && /71 °C/.test(toastXml(stopEvent)) && !/scenario|loop/.test(toastXml(backEvent)) && /58% at 64 °C/.test(toastXml(backEvent)));
  // Ollama's settings and log (R1204-28): the guard's own spawn environment, and a log capped at two files.
  const { ollamaEnv, rotatingLog } = require(join(ROOT, 'scripts', 'free-models', 'pc-guard', 'guard-service.cjs'));
  const env = ollamaEnv({ PATH: 'p', OLLAMA_HOST: '0.0.0.0:1', OLLAMA_KEEP_ALIVE: '24h' });
  ok('ollama: the guard always serves on localhost with a 5-minute unload, whatever the environment says', env.PATH === 'p' && env.OLLAMA_HOST === '127.0.0.1:11434' && env.OLLAMA_KEEP_ALIVE === '5m', JSON.stringify(env));
  const logFile = join(base, 'ollama.log');
  const write = rotatingLog(logFile, 100);
  write('a'.repeat(60));
  write('b'.repeat(30));
  const oneFile = readFileSync(logFile, 'utf8');
  write('c'.repeat(30));
  ok('ollama log: it grows to the cap, then the old part becomes ollama.log.1 and a fresh log starts', oneFile.length === 90 && readFileSync(`${logFile}.1`, 'utf8') === `${'a'.repeat(60)}${'b'.repeat(30)}` && readFileSync(logFile, 'utf8') === 'c'.repeat(30));
  write('d'.repeat(80));
  ok('ollama log: at most two files, the oldest dropped', readFileSync(`${logFile}.1`, 'utf8') === 'c'.repeat(30) && readFileSync(logFile, 'utf8') === 'd'.repeat(80));
  ok('ollama log: a log that cannot be written is skipped, not a stop', (() => { try { rotatingLog(join(base, 'no-such-dir', 'x.log'), 100)('x'); return true; } catch { return false; } })());
  // A turnover that fails (here a folder stands where ollama.log.1 would go) keeps the output in the log, up to 4x the cap.
  const heldFile = join(base, 'held.log');
  mkdirSync(`${heldFile}.1`);
  const held = rotatingLog(heldFile, 100);
  held('e'.repeat(90));
  held('f'.repeat(90));
  const heldKept = readFileSync(heldFile, 'utf8');
  held('g'.repeat(300));
  ok('ollama log: a turnover that fails keeps writing to the log, and only past 4x the cap skips', heldKept === `${'e'.repeat(90)}${'f'.repeat(90)}` && readFileSync(heldFile, 'utf8') === heldKept);
  const { fanPopupStep } = await load('filler.mjs');
  const probeFan = (fan, fanSince, age = 2) => ({ gpuTemp: 66, gpuFan: fan === 'stopped' ? 0 : 55, guard: { state: 'idle', age, fan, fanSince } });
  const firstOk = fanPopupStep(null, probeFan('ok', null));
  const firstStop = fanPopupStep(null, probeFan('stopped', 7000));
  const againStep = fanPopupStep(firstStop.marker, probeFan('stopped', 7000));
  const backStep = fanPopupStep(firstStop.marker, probeFan('ok', 8000));
  ok('fan alert (SERVER): a fan that is fine is only noted; a stop shows once; the fan back shows once', firstOk.event === null && firstOk.marker.state === 'ok' && firstStop.event?.kind === 'fan-stopped' && firstStop.event.temp === 66 && againStep.event === null && againStep.marker === firstStop.marker && backStep.event?.kind === 'fan-back' && backStep.event.fan === 55 && fanPopupStep(backStep.marker, probeFan('ok', 8000)).event === null, JSON.stringify({ firstOk, firstStop, againStep, backStep }));
  ok('fan alert (SERVER): a stale guard, no guard or an old guard with no fan watch changes nothing', fanPopupStep(firstOk.marker, probeFan('stopped', 7000, 300)).event === null && fanPopupStep(firstOk.marker, null).event === null && fanPopupStep(firstOk.marker, { guard: { state: 'idle', age: 2 } }).event === null && fanPopupStep(firstOk.marker, { guard: { state: 'idle', age: 2 } }).marker === firstOk.marker);
  const { cardTooHot } = await load('pc.mjs');
  ok('heat: cardTooHot reads the probe the same way', /94 °C/.test(cardTooHot({ gpuTemp: 94, gpuFan: 0 })) && /90 °C/.test(cardTooHot({ gpuTemp: 90, gpuFan: 0 })) && cardTooHot({ gpuTemp: 89, gpuFan: 0 }) === '' && cardTooHot({ gpuTemp: 65, gpuFan: 30 }) === '' && cardTooHot({ gpuTemp: 70, gpuFan: null }) === '' && cardTooHot({}) === '' && cardTooHot(null) === '');

  for (const [state, expect] of [['paused-for-game', /game/], ['off', /free-models\.off/], ['lent', /another job/]]) {
    pcDid.length = 0;
    const why = await skipWhy(localProvider({ pc: pcWith({ ollama: true, vram: 9000, guard: { state, age: 1 } }), stateDir }));
    ok(`with the guard saying ${state}, the PC is left alone`, expect.test(why) && pcDid.length === 0, `${why} ${pcDid}`);
  }
  pcDid.length = 0;
  behaviour = () => chat;
  await localProvider({ pc: pcWith({ ollama: true, vram: 10_000, guard: { state: 'busy', age: 2 } }), stateDir }).ask(request);
  ok('with the guard serving, its Ollama is used, never started or stopped here', pcDid.join() === 'close', pcDid.join());
  const warm = await localProvider({ pc: pcWith({ ollama: true, vram: 10_000, gpuTemp: 70, gpuFan: 41, guard: { state: 'busy', age: 2 } }), stateDir }).ask(request);
  ok('heat: a local answer carries the card\'s temperature and fan, for its ledger line', warm.gpu && warm.gpu.temp === 70 && warm.gpu.fan === 41, JSON.stringify(warm.gpu));
  ok('the filler only takes a card a fresh guard calls free', cardFree({ guard: { state: 'idle', age: 1 } }) && !cardFree({ guard: { state: 'idle', age: 90 } }) && !cardFree({ guard: null }) && !cardFree({ guard: { state: 'paused-for-game', age: 1 } }) && !cardFree(null));
  ok('heat: the filler leaves a hot card alone, the guard idle or not', !cardFree({ guard: { state: 'idle', age: 1 }, gpuTemp: 94, gpuFan: 0 }) && !cardFree({ guard: { state: 'paused-for-heat', age: 1 } }) && cardFree({ guard: { state: 'idle', age: 1 }, gpuTemp: 55, gpuFan: 0 }));
  for (const over of [{ ollama: true, vram: 9000, guard: { state: 'paused-for-heat', age: 1 } }, { ollama: true, vram: 9000, gpuTemp: 94, gpuFan: 0, guard: { state: 'idle', age: 1 } }, { ollama: false, vram: 300, gpuTemp: 90, gpuFan: 30, guard: null }]) {
    pcDid.length = 0;
    const why = await skipWhy(localProvider({ pc: pcWith(over), stateDir }));
    ok(`heat: the local model is not asked (${over.guard ? `guard ${over.guard.state}` : 'no guard'}${over.gpuTemp ? `, ${over.gpuTemp} °C` : ''}), and nothing is started`, /hot|°C/.test(why) && !pcDid.includes('start'), `${why} ${pcDid}`);
  }

  const lends = [];
  const roundPc = (guardState) => ({ lend: async (s) => (lends.push(s), true), probe: async () => ({ ollama: false, guard: { state: guardState, age: 1 } }) });
  let ran = 0;
  const round = (guardState, out) => taggingRound({ pc: roundPc(guardState), state, pause: async () => {}, run: () => ((ran += 1), { stdout: out }) });
  ok('a tagging round borrows the card, tags, and gives it back', (await round('lent', 'Saved 12 tagged, 3 rejected')) === true && ran === 1 && lends.at(-1) === 0);
  ran = 0;
  ok('no tagging once a game starts, and the card is still given back', (await round('paused-for-game', '')) === false && ran === 0 && lends.at(-1) === 0);
  ran = 0;
  ok('heat: no tagging while the guard is paused for heat, and the card is still given back', (await round('paused-for-heat', '')) === false && ran === 0 && lends.at(-1) === 0);
  ok('a round that saved nothing says so', (await round('lent', 'PC not free: x')) === false && state.ledger().at(-1).why.startsWith('PC not free'));

  const { makeJobs, mapRound } = await load('filler.mjs');
  const jobs = makeJobs({ pc: roundPc('lent'), state, board: { state }, root: repo });
  ok('the filler does drafts, the night checks, the look for strays on the PC and the lists, maps code, then tags; only tagging takes the lock itself', jobs.map((job) => `${job.name}:${job.holdsCard}`).join() === 'drafts:false,night checks:false,pc strays:false,changelog:false,bug hunt:false,lore:false,code map:false,tagging:true');
  {
    const { strayRound } = await load('strays.mjs');
    const sessions = join(base, 'strays');
    const quiet = [{ ended: [] }, null, { ended: ['chrome.exe:41', 'node.exe:7'] }];
    const got = [];
    for (let n = 0; n < 3; n += 1) got.push(await strayRound({ pc: { strays: async () => quiet[n] }, sessions, say: () => {} }));
    const log = require('node:fs').readFileSync(join(sessions, 'night', 'pc-strays.log'), 'utf8').trim().split('\n');
    ok('what the PC ended is written down, one line; nothing ended or no answer writes nothing; never due at once again', log.length === 1 && /chrome\.exe:41, node\.exe:7$/.test(log[0]) && got.join() === 'false,false,false', `${log} ${got}`);
  }
  const tried = [];
  const missed = new Map();
  const pile = [{ path: 'a.ts', hash: '1' }, { path: 'b.ts', hash: '2' }];
  const mapStep = (result) => mapRound({ board: { state }, root: repo, failed: missed, stale: () => pile, map: async (_, file) => (tried.push(file.path), result(file)) });
  const bad = (file) => (file.path === 'a.ts' ? 'no model' : 'done');
  const steps = [await mapStep(bad), await mapStep(bad), await mapStep(bad)];
  ok('a file the model fails on twice is passed over, and one miss does not put the card to rest', tried.join() === 'a.ts,a.ts,b.ts' && steps.join() === 'true,true,true', `${tried} ${steps}`);
  const away = new Map();
  const gone = [];
  for (let n = 0; n < 3; n += 1) gone.push(await mapRound({ board: { state }, root: repo, failed: away, stale: () => [{ path: 'c.ts', hash: `c${n}` }], map: async () => 'no model' }));
  ok('three misses in a row mean the card is not to be had: rest', gone.join() === 'true,true,false', `${gone}`);
  ok('nothing left to map is not work', (await mapRound({ board: { state }, root: repo, failed: missed, stale: () => [], map: async () => 'done' })) === false);

  const { fill, onlyOne } = await load('filler.mjs');
  const fillState = makeState(join(base, 'state5'));
  const ran5 = [];
  const one = [{ name: 'j', holdsCard: false, restMinutes: 1, run: async () => (ran5.push(1), true) }];
  const freePc = { probe: async () => ({ guard: { state: 'idle', age: 1 } }) };
  {
    const night = [];
    const other = [];
    const two = [
      { name: 'night checks', holdsCard: false, anyCard: true, restMinutes: 1, run: async () => (night.push(1), true) },
      { name: 'j', holdsCard: false, restMinutes: 1, run: async () => (other.push(1), true) },
    ];
    await fill({ state: makeState(join(base, 'state-nopc')), pc: { probe: async () => null }, jobs: two, rounds: 3, pause: async () => {}, say: () => {} });
    ok('a job that needs no PC takes its turn with the PC off; the others wait for the card', night.length === 3 && other.length === 0, `${night.length} ${other.length}`);
  }
  put(join(fillState.dir, 'filler.stop'), '');
  await fill({ state: fillState, pc: freePc, jobs: one, rounds: 3, pause: async () => {}, say: () => {} });
  const whileStopped = ran5.length;
  rmSync(join(fillState.dir, 'filler.stop'));
  await fill({ state: fillState, pc: freePc, jobs: one, rounds: 2, pause: async () => {}, say: () => {} });
  ok('filler.stop pauses the filler; without it the work goes on', whileStopped === 0 && ran5.length === 2, `${whileStopped} ${ran5.length}`);
  const firstLock = onlyOne(fillState.dir);
  ok('only one filler runs at a time', firstLock === true && onlyOne(fillState.dir) === false);

  // The bake-off judges answers by pattern: each must take the right answer and turn down an empty or hedging one.
  const { QUESTIONS, score } = await load('bakeoff.mjs');
  const right = ['[10, 30]', '[1, 10, 2]', '3 3 3', '1 4 3 2', 'xs[xs.length - 1]', 'object object undefined', '1... it prints 2', 'await', '51', 'ab12', 'O(log n)', 'HAVING', 'WITH CHECK', 'useRef', 'readonly ["a", "b"]', 'yes', 'undefined 1', 'It replays your commits on top of origin/main.', 'forEach does not await the async callback, so total is 0.', '120'];
  const misjudged = QUESTIONS.flatMap((_, i) => (score(i, right[i]) && !score(i, 'I am not sure.') ? [] : [i + 1]));
  ok('the 20 bake-off questions are judged right', QUESTIONS.length === 20 && misjudged.length === 0, `questions ${misjudged}`);
  ok('a wrong bake-off answer scores nothing', !score(0, '[2, 4]') && !score(3, '1 2 3 4') && !score(9, '12ab') && !score(15, 'no'));

  // The code map and the ask tool (step 3), on the little repository.
  const { codeFiles, staleFiles, mapOne, describe, find } = await load('code-map.mjs');
  const { handle } = await load('mcp.mjs');
  put(join(repo, 'app/lib/sum.ts'), "import { add } from '../plain';\nexport const sum = (xs: number[]) => xs.reduce(add, 0);\n");
  const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=c', '-c', 'user.email=c@example.test', ...args], { stdio: 'pipe' });
  git('add', 'app/plain.ts', 'app/lib/sum.ts', 'app/leaky.ts');
  git('commit', '-qm', 'x');
  const mapState = makeState(join(base, 'state3'));
  const prompts = [];
  const mapper = { name: 'local', outside: false, available: () => null, ask: async (r) => (prompts.push(r.prompt), { text: 'Adds up a list of numbers.\nUses add.', model: 'stand-in', tokensIn: 100, tokensOut: 9 }) };
  const board = makeSwitchboard({ root: repo, state: mapState, secrets, providers: [mapper] });
  ok('the code map sees the committed code files', codeFiles(repo).map((f) => f.path).sort().join() === 'app/leaky.ts,app/lib/sum.ts,app/plain.ts');
  const results = [];
  for (const file of staleFiles(mapState, repo)) results.push([file.path, await mapOne(board, file, repo)]);
  ok('every file gets an entry, and a file holding a key reaches no model', results.length === 3 && results.find(([p]) => p === 'app/leaky.ts')[1] === 'skipped' && prompts.length === 2 && !prompts.join().includes(madeUpKey), JSON.stringify(results));
  ok('nothing is stale afterwards', staleFiles(mapState, repo).length === 0);
  const plainEntry = describe(mapState, 'app/plain.ts', repo);
  ok('an entry says what uses the file, read from the code', plainEntry.includes('Used by: app/lib/sum.ts') && plainEntry.includes('Adds up a list'), plainEntry);
  put(join(repo, 'app/plain.ts'), 'export const add = (a: number, b: number) => a + b + 0;\n');
  ok('a changed file says its entry is out of date', describe(mapState, 'app/plain.ts', repo).includes('OUT OF DATE'));
  // R1130-32: the worktree still holds the mapped version, so read there it is current, under its repository name.
  const treeEntry = describe(mapState, join(tree, 'app/plain.ts'), repo);
  ok("fm_map reads an absolute path in a session's worktree there", treeEntry.startsWith('app/plain.ts (') && !treeEntry.includes('OUT OF DATE'), treeEntry);
  ok('find points at the file the words are about', find(mapState, 'adds up numbers', repo).includes('app/lib/sum.ts'));

  // While a game has the card (R1130-27): said once each way, and the code map borrows half of the free hosted day.
  const { gameOn, gameMapRound, halfOnly, halfSpent, mayGoOut, borrowed } = await load('filler.mjs');
  ok('a game is a League match, Crimson Desert or the guard saying so (not any other Steam game), not a PC out of reach', gameOn({ league: true }) === 'a League match' && gameOn({ crimson: true }) === 'Crimson Desert' && gameOn({ steam: 570 }) === '' && gameOn({ guard: { state: 'paused-for-game', age: 1 } }) === 'a game' && gameOn({ guard: { state: 'paused-for-game', age: 90 } }) === '' && gameOn({ guard: { state: 'idle', age: 1 } }) === '' && gameOn(null) === '');

  const gameState = makeState(join(base, 'state6'));
  const sentOut = [];
  const standGroq = { name: 'groq', outside: true, available: () => null, ask: async () => (sentOut.push(1), { text: 'A note from outside.', model: 'stand-in', tokensIn: 900, tokensOut: 40 }) };
  process.env.FM_CALLER = 'filler';
  const hostedBoard = makeSwitchboard({ root: repo, state: gameState, secrets, providers: [halfOnly(standGroq, gameState)] });
  delete process.env.FM_CALLER;
  const leftForCard = new Set();
  const round6 = () => gameMapRound({ board: hostedBoard, root: repo, passed: leftForCard });
  const idle = { guard: { state: 'idle', age: 1 } };
  const match = { league: true, guard: { state: 'paused-for-game', age: 1 } };
  const looks = [idle, match, match, null, idle];
  const said = [];
  const gameFill = makeState(join(base, 'state7'));
  await fill({ state: gameFill, pc: { probe: async () => looks.shift() }, jobs: [{ name: 'j', holdsCard: false, restMinutes: 1, run: async () => true }], duringGame: round6, rounds: 5, pause: async () => {}, say: (line) => said.push(line) });
  const taken = said.filter((line) => /a League match has taken the card/.test(line));
  const back = said.filter((line) => /the game has given the card back/.test(line));
  ok('the filler says once that a game has the card, and once that it has it back', taken.length === 1 && back.length === 1 && said.indexOf(taken[0]) < said.indexOf(back[0]), said.join(' | '));
  const lines = gameState.ledger().filter((line) => line.ok);
  ok('during the game one file a minute is mapped by a hosted model, and the ledger names it', sentOut.length === 2 && lines.length === 2 && lines.every((line) => line.provider === 'groq' && line.caller === 'filler' && line.privacy === 'outside-ok') && staleFiles(gameState, repo).length === 0, `${sentOut.length} ${JSON.stringify(gameState.ledger())}`);

  // The coordinator (2026-12-01): the hosted code map is a new caller of the real borrowed hosts. With fetch stood in for
  // (nothing leaves this machine), every request to OpenRouter carries a ':free' id and a top price of 0.
  {
    const realFetch = globalThis.fetch;
    const outCalls = [];
    globalThis.fetch = async (url, init = {}) => {
      outCalls.push({ url: String(url), body: init.body ? JSON.parse(init.body) : null });
      const chatAnswer = { choices: [{ message: { content: 'A note from outside.' } }], usage: { prompt_tokens: 900, completion_tokens: 40 } };
      return String(url).includes('openrouter.ai') ? new Response(JSON.stringify(chatAnswer), { status: 200, headers: { 'Content-Type': 'application/json' } }) : new Response('{}', { status: 503 });
    };
    try {
      const lendState = makeState(join(base, 'state6b'));
      process.env.FM_CALLER = 'filler';
      const lentBoard = makeSwitchboard({ root: repo, state: lendState, secrets, providers: borrowed(lendState, () => 'stand-in') });
      delete process.env.FM_CALLER;
      const mappedOut = await gameMapRound({ board: lentBoard, root: repo, passed: new Set() });
      const toOr = outCalls.filter((call) => call.url.includes('openrouter.ai'));
      ok('the hosted code map (the real borrowed hosts) sends OpenRouter only :free ids at a top price of 0, and counts them', mappedOut === true && toOr.length >= 1 && toOr.every((call) => call.body.model.endsWith(':free') && call.body.provider?.max_price?.prompt === 0 && call.body.provider?.max_price?.completion === 0) && JSON.parse(require('node:fs').readFileSync(join(lendState.dir, 'openrouter-requests.json'), 'utf8')).requests === toOr.length, `${mappedOut} ${JSON.stringify(toOr.map((call) => [call.body.model, call.body.provider]))}`);
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  // R1130-75 (5): the hosted code map runs at all hours, not only in a game: the PC off, and beside free-card work (once a minute).
  const allHours = [];
  const hoursLooks = [null, { guard: { state: 'idle', age: 1 } }, { guard: { state: 'idle', age: 1 } }];
  await fill({ state: makeState(join(base, 'state7c')), pc: { probe: async () => hoursLooks.shift() }, jobs: [{ name: 'j', holdsCard: false, restMinutes: 1, run: async () => true }], duringGame: async () => (allHours.push(1), false), rounds: 3, pause: async () => {}, say: () => {} });
  ok('the hosted code map is tried with the PC out of reach, then not again within the minute', allHours.length === 1, String(allHours.length));
  const freeOnly = [];
  await fill({ state: makeState(join(base, 'state7d')), pc: { probe: async () => ({ guard: { state: 'idle', age: 1 } }) }, jobs: [{ name: 'j', holdsCard: false, restMinutes: 1, run: async () => true }], duringGame: async () => (freeOnly.push(1), false), rounds: 4, pause: async () => {}, say: () => {} });
  ok('with the card free all along it is still tried, once (a minute has not passed)', freeOnly.length === 1, String(freeOnly.length));

  // The heavy-step lane's jobs (R1130-36): two or more jobs on the PC, or the lane's two-minute hold after it unloaded the
  // model for a waiting job, count as a game: no card work, said once each way. One job alone does not.
  ok('two lane jobs, or the lane\'s hold, keep the filler off the card; one job does not', !cardFree({ ...idle, jobs: 2 }) && !cardFree({ ...idle, jobs: 1, awayLeft: 30 }) && cardFree({ ...idle, jobs: 1, awayLeft: 0 }) && /heavy-step lane \(2 jobs/.test(gameOn({ ...idle, jobs: 2 })) && /gave way/.test(gameOn({ ...idle, awayLeft: 5 })) && gameOn({ ...idle, jobs: 1 }) === '');
  const laneLooks = [idle, { ...idle, jobs: 2 }, { ...idle, jobs: 3 }, { ...idle, jobs: 1 }];
  const laneSaid = [];
  const laneRuns = [];
  await fill({ state: makeState(join(base, 'state7b')), pc: { probe: async () => laneLooks.shift() }, jobs: [{ name: 'j', holdsCard: false, restMinutes: 1, run: async () => (laneRuns.push(1), true) }], duringGame: async () => false, rounds: 4, pause: async () => {}, say: (line) => laneSaid.push(line) });
  ok('the filler says once that the lane has the card, does no card work meanwhile, and says once that it has it back', laneSaid.filter((l) => /heavy-step lane \(2 jobs on the PC\) has taken the card/.test(l)).length === 1 && laneSaid.filter((l) => /the heavy-step lane has given the card back/.test(l)).length === 1 && laneRuns.length === 2, laneSaid.join(' | '));

  const shareState = makeState(join(base, 'state8'));
  const today = new Date().toISOString().slice(0, 10);
  const lineFor = (provider, more = {}) => shareState.record({ provider, ok: true, tokensIn: 0, tokensOut: 0, ...more });
  // OpenRouter's day is 1,000 (its key endpoint for the site's key, 2026-11-30): the filler stops at 500.
  for (let n = 0; n < 499; n += 1) lineFor('openrouter');
  const under = halfSpent('openrouter', shareState);
  lineFor('openrouter');
  ok('it stops at half the free requests of a day (OpenRouter: 500 of its 1,000)', under === false && halfSpent('openrouter', shareState) === true && halfSpent('openrouter', shareState, 0, new Date(Date.now() + 86_400_000)) === false);
  lineFor('groq', { tokensIn: 90_000, tokensOut: 5_000 });
  ok('and at half the free tokens, counting what the file would add', halfSpent('groq', shareState, 4000) === false && halfSpent('groq', shareState, 6000) === true);
  writeFileSync(join(shareState.dir, 'gemini-day.json'), JSON.stringify({ day: today, requests: 30, tokensIn: 1000 }));
  ok('Gemini\'s own day count is read too, and a provider with no listed free day is never borrowed', halfSpent('gemini', shareState) === true && halfSpent('ollama-cloud', shareState) === true && halfSpent('local', shareState) === true);

  put(join(repo, 'app/lib/more.ts'), 'export const more = 1;\n');
  git('add', 'app/lib/more.ts');
  git('commit', '-qm', 'y');
  for (let n = 0; n < 500; n += 1) gameState.record({ provider: 'groq', ok: true });
  sentOut.length = 0;
  const atHalf = await round6();
  ok('with half the day used the filler asks no hosted model and the file waits', atHalf === false && sentOut.length === 0 && staleFiles(gameState, repo).length === 1);
  ok('only program code goes out: no SQL, no made-up site data', mayGoOut({ path: 'app/lib/sum.ts' }) && mayGoOut({ path: 'extension/background.js' }) && !mayGoOut({ path: 'supabase/cleanup/a.sql' }) && !mayGoOut({ path: 'supabase/functions/f.ts' }) && !mayGoOut({ path: 'app/lib/ops/fixtures/a.ts' }) && !mayGoOut({ path: 'app/lib/forum/mock-repository.ts' }) && !mayGoOut({ path: 'scripts/db.sql' }));
  ok('the filler borrows Groq, Gemini and OpenRouter only', borrowed(shareState, () => '').map((p) => p.name).join() === 'groq,gemini,openrouter');

  const rpc = (id, method, params) => handle(board, { jsonrpc: '2.0', id, method, params });
  ok('the ask tool offers its four tools', (await rpc(1, 'tools/list')).result.tools.map((t) => t.name).join() === 'fm_map,fm_find,fm_explain,fm_summarise' && (await handle(board, { method: 'notifications/initialized' })) === null);
  const cloudSaw = [];
  const outsideOnly = makeSwitchboard({ root: repo, state: mapState, secrets, providers: [{ name: 'ollama-cloud', outside: true, available: () => null, ask: async () => (cloudSaw.push(1), { text: 't', model: 'm', tokensIn: 1, tokensOut: 1 }) }] });
  const told = await handle(outsideOnly, { id: 2, method: 'tools/call', params: { name: 'fm_summarise', arguments: { text: 'a post someone wrote' } } });
  ok('the ask tool keeps unmarked text at home', cloudSaw.length === 0 && told.result.content[0].text.startsWith('No free model available'));
  const denied = await rpc(3, 'tools/call', { name: 'fm_explain', arguments: { paths: [join(repo, '.env.local')], question: 'q' } });
  ok('the ask tool refuses an env file', denied.result.isError === true && denied.result.content[0].text.startsWith('Refused'));

  // Ollama Cloud against a stand-in.
  ok('no key means absent', /OLLAMA_API_KEY/.test(ollamaCloudProvider({ key: '' }).available() ?? ''));
  const cloud = ollamaCloudProvider({ key: 'stand-in', base: url, allowPaid: false, models: ['m1', 'm2'] });
  behaviour = (path) => (path === '/api/balance' ? { body: { purchased: { balance_usd: 25 } } } : chat);
  hits.length = 0;
  ok('an account holding only paid credit is not used', /paid credit/.test(await skipWhy(cloud)) && !hits.some((h) => h.url === '/api/chat'));
  behaviour = (path) => (path === '/api/balance' ? { body: { included: { balance_usd: 1 }, purchased: { balance_usd: 5 } } } : chat);
  hits.length = 0;
  ok('nor one holding paid credit beside free usage', /paid credit/.test(await skipWhy(cloud)) && !hits.some((h) => h.url === '/api/chat'));
  behaviour = (path) => (path === '/api/balance' ? { body: { included: { balance_usd: 0, period: { until: new Date(Date.now() + 7 * 86_400_000).toISOString() } }, purchased: { balance_usd: 0 } } } : chat);
  hits.length = 0;
  const usedUp = await cloud.ask(request).then(() => null, (error) => error);
  ok('used-up free usage backs off until it resets (looking daily) and asks no model', /used up/.test(usedUp?.message) && usedUp.forSeconds === 86_400 && !hits.some((h) => h.url === '/api/chat'), `${usedUp?.message} ${usedUp?.forSeconds}`);
  behaviour = (path) => (path === '/api/balance' ? { body: { included: { balance_usd: 0, allowance_usd: 0 }, purchased: { balance_usd: 0 } } } : chat);
  ok('an account with no free allowance at all says so', /no free allowance/.test(await skipWhy(cloud)));
  behaviour = (path, body) => (path === '/api/balance' ? { body: { included: { balance_usd: 4 } } } : JSON.parse(body).model === 'm1' ? { status: 403 } : chat);
  hits.length = 0;
  const hosted = await cloud.ask(request);
  ok('with free usage left it answers, falling to the next model', hosted.text === 'an answer' && hosted.model === 'm2' && hits.every((h) => h.auth === 'Bearer stand-in'));
  hits.length = 0;
  await cloud.ask(request);
  ok('a model the free plan turned down is not asked again', hits.filter((h) => h.url === '/api/chat').length === 1);
  behaviour = (path, body) => (path === '/api/balance' ? { body: { included: { balance_usd: 4 } } } : JSON.parse(body).model === 'm1' ? { status: 402 } : chat);
  const keptDir = join(base, 'state4');
  makeState(keptDir);
  const probed = await ollamaCloudProvider({ key: 'stand-in', base: url, allowPaid: false, models: ['m1', 'm2'], stateDir: keptDir }).probe();
  const kept = JSON.parse(readFileSync(join(keptDir, 'ollama-models.json'), 'utf8'));
  ok('the probe says which models are free and keeps the answer', probed.map((p) => `${p.model}:${p.answered}`).join() === 'm1:false,m2:true' && kept.answered.join() === 'm2' && !!kept.refused.m1, JSON.stringify(probed));
  behaviour = (path) => (path === '/api/balance' ? { body: { included: { balance_usd: 4 } } } : { status: 429, headers: { 'retry-after': '77' } });
  const limited = makeSwitchboard({ root: repo, state: makeState(join(base, 'state2')), secrets, providers: [cloud] });
  await limited.ask('explain', { files: ['app/plain.ts'], cwd: repo });
  hits.length = 0;
  const again = await limited.ask('explain', { files: ['app/plain.ts'], cwd: repo });
  const block = limited.state.blocked('ollama-cloud');
  ok('a rate limit is remembered and the provider skipped until it resets', again.ok === false && hits.length === 0 && block && block.until - Date.now() > 60_000 && block.until - Date.now() <= 77_000);
  behaviour = (path) => (path === '/api/balance' ? { body: { included: { balance_usd: 4 } } } : 'hang');
  const before = Date.now();
  ok('a silent provider times out', /no answer in/.test(await skipWhy(cloud, { maxMs: 1500 })) && Date.now() - before < 6000);

  server.closeAllConnections();
  server.close();
  rmSync(base, { recursive: true, force: true });
  console.log(`free models: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.stack}`);
  process.exit(1);
});
