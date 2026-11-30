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

  ok('plain repository code may go outside', see({ files: ['app/plain.ts'] }).privacy === 'outside-ok');
  ok('a git-ignored file stays home', see({ files: ['private/notes.md'], wanted: 'outside-ok' }).privacy === 'local-only');
  ok('a file outside the repository stays home', see({ files: [join(base, 'outside.md')], wanted: 'outside-ok' }).privacy === 'local-only');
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
  ok('the ledger holds no words sent or answered', !ledgerText.includes('from the cloud') && !ledgerText.includes('add = (a') && !ledgerText.includes(madeUpKey));

  // The gaming PC's provider, with a stand-in PC.
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (c) => (body += c));
    request.on('end', () => {
      hits.push({ url: request.url, auth: request.headers.authorization ?? '', body });
      const reply = behaviour(request.url, body);
      if (reply === 'hang') return;
      response.writeHead(reply.status ?? 200, { 'Content-Type': 'application/json', ...(reply.headers ?? {}) });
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
    ['a Steam game', { steam: 570 }, /Steam game/],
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

  // Ollama Cloud against a stand-in.
  ok('no key means absent', /OLLAMA_API_KEY/.test(ollamaCloudProvider({ key: '' }).available() ?? ''));
  const cloud = ollamaCloudProvider({ key: 'stand-in', base: url, allowPaid: false, models: ['m1', 'm2'] });
  behaviour = (path) => (path === '/api/balance' ? { body: { purchased: { balance_usd: 25 } } } : chat);
  hits.length = 0;
  ok('paid credits are never spent', /paid credits are not used/.test(await skipWhy(cloud)) && !hits.some((h) => h.url === '/api/chat'));
  behaviour = (path, body) => (path === '/api/balance' ? { body: { included: { balance_usd: 4 } } } : JSON.parse(body).model === 'm1' ? { status: 403 } : chat);
  hits.length = 0;
  const hosted = await cloud.ask(request);
  ok('with free usage left it answers, falling to the next model', hosted.text === 'an answer' && hosted.model === 'm2' && hits.every((h) => h.auth === 'Bearer stand-in'));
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
