/*
 * FREE MODELS, Cloudflare Workers AI (R1204-27: OpenAI's gpt-oss and a DeepSeek-R1 distill in the free pool, and the
 * `gpt` and `deepseek` second opinions). Against a stand-in server on this machine: no key, no outside call, no money.
 * What matters: no token means absent; only the three free models can ever be asked (a paid DeepSeek V4 name never
 * reaches the wire); our own daily ceiling holds; a limit becomes a Skip with its wait; a billing word holds it back; the
 * guard refuses secrets and env files for the new kinds as for the others; the idle filler never spends this day.
 *   node Temp/check-free-models-cloudflare.cjs
 */
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, readdirSync, existsSync } = require('node:fs');
const { createServer } = require('node:http');
const { execFileSync, spawnSync } = require('node:child_process');
const { tmpdir, hostname } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
// A promise that never settles ends Node quietly with exit 0: a check that did not reach its end has failed.
let finished = false;
process.on('exit', () => {
  if (finished) return;
  console.log(`FAIL the check stopped before its end (${passed} passed, ${failed} failed so far)`);
  process.exitCode = 1;
});
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

const ACCOUNT = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const GPT120 = '@cf/openai/gpt-oss-120b';
const GPT20 = '@cf/openai/gpt-oss-20b';
const R1 = '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b';
// The paid-only ones, built at run time: a V4 name must never be sent, whatever list a caller hands in.
const V4 = ['@cf/deepseek-ai/deepseek-v4.1-flash-1017', '@cf/deepseek-ai/deepseek-v4-pro-0813'];

(async () => {
  const hosted = await load('hosted.mjs');
  const { cloudflareProvider, groqProvider } = hosted;
  ok('the provider exists', typeof cloudflareProvider === 'function');
  if (typeof cloudflareProvider !== 'function') throw new Error('no cloudflareProvider yet');
  const board = await load('switchboard.mjs');
  const { makeSwitchboard, Refused, secondOpinionInput, secondOpinion, CHAINS, opinionLabel } = board;
  const { makeState } = await load('state.mjs');
  const { Skip } = await load('providers.mjs');

  const hits = [];
  let behaviour = () => ({ status: 500 });
  const server = createServer((request, response) => {
    let raw = '';
    request.on('data', (chunk) => (raw += chunk));
    request.on('end', () => {
      const hit = { url: request.url, headers: request.headers, body: JSON.parse(raw || '{}') };
      hits.push(hit);
      const answer = behaviour(hit);
      response.writeHead(answer.status ?? 200, { 'Content-Type': 'application/json', ...(answer.headers ?? {}) });
      response.end(JSON.stringify(answer.body ?? {}));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const chat = (text = 'an answer', prompt = 1000, completion = 100) => ({ choices: [{ message: { content: text } }], usage: { prompt_tokens: prompt, completion_tokens: completion } });
  const request = { system: 'Be brief.', prompt: 'a question', maxMs: 5000, estTokens: 20, kind: 'question' };
  const why = (provider, more) => provider.ask({ ...request, ...more }).then(() => null, (error) => error);
  const dir = () => mkdtempSync(join(tmpdir(), 'fm-cf-'));
  const make = (more = {}) => cloudflareProvider({ token: 'stand-in-token', account: ACCOUNT, base, stateDir: dir(), ...more });

  // Absent, outside the house, and never a URL built from a bad account id.
  ok('no token means absent, named by its line', /CLOUDFLARE_AI_TOKEN/.test(cloudflareProvider({ token: '', account: ACCOUNT }).available() ?? ''));
  ok('no account id means absent, named by its line', /CLOUDFLARE_ACCOUNT_ID/.test(cloudflareProvider({ token: 'x', account: '' }).available() ?? ''));
  ok('an account id that is not 32 hex characters is absent (no odd address is built)', /CLOUDFLARE_ACCOUNT_ID/.test(cloudflareProvider({ token: 'x', account: '../evil?x=1' }).available() ?? ''));
  ok('with both it is available, and marked as outside the house', make().available() === null && make().outside === true && make().name === 'cloudflare');

  // The wire: address, key as a header only, body shape.
  hits.length = 0;
  behaviour = () => ({ body: chat('an answer <think>private</think>', 1000, 100) });
  const first = await make().ask(request);
  ok('the address holds the account and the OpenAI-compatible path', hits[0].url === `/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`, hits[0]?.url);
  ok('the token goes as a Bearer header, never in the address', hits[0].headers.authorization === 'Bearer stand-in-token' && !hits[0].url.includes('stand-in-token'));
  ok('the body names a model, the two turns and an answer room', hits[0].body.model === GPT120 && hits[0].body.messages.length === 2 && hits[0].body.messages[0].role === 'system' && Number(hits[0].body.max_tokens) > 256, JSON.stringify(hits[0].body).slice(0, 200));
  ok('the answer comes back with its tokens, and a <think> block is left out', first.text === 'an answer' && first.model === GPT120 && first.tokensIn === 1000 && first.tokensOut === 100, JSON.stringify(first));

  // The distill's reasoning never becomes the answer, whichever way its tags arrive.
  for (const [raw, want, label] of [['<think>half a thought', null, 'cut off while reasoning (no closing tag)'], ['reasoning here</think>the answer', 'the answer', 'only the closing tag came'], ['<think>a</think>one <think>b</think>two', 'one two', 'two blocks']]) {
    behaviour = () => ({ body: chat(raw, 10, 10) });
    const got = await why(make(), { kind: 'deepseek' });
    const text = want === null ? got instanceof Skip : (await make().ask({ ...request, kind: 'deepseek' })).text === want;
    ok(`<think> handling: ${label}`, text, String(got?.message ?? ''));
  }
  // No usage reported: counted at what was sent and the room given, not at nothing.
  behaviour = () => ({ body: { choices: [{ message: { content: 'fine' } }] } });
  const quiet = dir();
  await cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: quiet }).ask({ ...request, estTokens: 2000 });
  const quietDay = JSON.parse(readFileSync(join(quiet, 'cloudflare-neurons.json'), 'utf8'));
  ok('an answer without usage is still counted (not at zero)', quietDay.neurons > 100, JSON.stringify(quietDay));
  behaviour = () => ({ body: chat('an answer <think>private</think>', 1000, 100) });

  // Only the three free models can ever be asked.
  hits.length = 0;
  const onlyPaid = await why(make({ models: V4 }));
  ok('a list holding only paid DeepSeek V4 names asks nothing', onlyPaid instanceof Skip && hits.length === 0, `${onlyPaid?.message} ${hits.length}`);
  hits.length = 0;
  await make({ models: [...V4, GPT120, '@cf/meta/llama-3.1-8b-instruct'] }).ask(request);
  ok('paid and unlisted names in a caller list are dropped before anything is sent', hits.length === 1 && hits[0].body.model === GPT120, JSON.stringify(hits.map((h) => h.body.model)));
  for (const kind of ['deepseek', 'gpt', 'question', 'explain', 'code', 'summarise']) {
    hits.length = 0;
    await make().ask({ ...request, kind });
    ok(`kind ${kind} only ever asks a free model`, hits.length > 0 && hits.every((h) => [GPT120, GPT20, R1].includes(h.body.model)), JSON.stringify(hits.map((h) => h.body.model)));
  }
  hits.length = 0;
  await make().ask({ ...request, kind: 'deepseek' });
  ok('the DeepSeek-R1 distill answers the deepseek kind', hits[0].body.model === R1, hits[0]?.body.model);
  hits.length = 0;
  await make().ask({ ...request, kind: 'gpt' });
  ok('gpt-oss answers the gpt kind', hits[0].body.model === GPT120, hits[0]?.body.model);
  for (const kind of ['question', 'explain', 'summarise', 'code']) {
    hits.length = 0;
    await make().ask({ ...request, kind });
    ok(`the distill is never used for a ${kind} (second opinions only)`, hits.every((h) => h.body.model !== R1), JSON.stringify(hits.map((h) => h.body.model)));
  }

  // Our own daily ceiling, counted from the tokens each answer reports.
  const stateDir = dir();
  const counted = cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir, day: { neurons: 8000 } });
  behaviour = () => ({ body: chat('ok', 10_000, 1000) });
  await counted.ask(request);
  const kept = JSON.parse(readFileSync(join(stateDir, 'cloudflare-neurons.json'), 'utf8'));
  // gpt-oss-120b: 31,818 neurons per million tokens in, 68,182 out.
  ok('the day counts neurons from the reported tokens', Math.abs(kept.neurons - (10_000 * 31_818 + 1000 * 68_182) / 1e6) < 1 && kept.day === new Date().toISOString().slice(0, 10), JSON.stringify(kept));
  const tiny = cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: dir(), day: { neurons: 40 } });
  hits.length = 0;
  const over = await why(tiny);
  ok('a call that could pass the ceiling is not sent, and waits for the next day', over instanceof Skip && /ceiling/.test(over.message) && over.forSeconds > 0 && hits.length === 0, `${over?.message} ${hits.length}`);
  const spent = dir();
  writeFileSync(join(spent, 'cloudflare-neurons.json'), JSON.stringify({ day: new Date().toISOString().slice(0, 10), neurons: 7990 }));
  hits.length = 0;
  ok('a day already spent stops it', (await why(cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: spent, day: { neurons: 8000 } }))) instanceof Skip && hits.length === 0);
  writeFileSync(join(spent, 'cloudflare-neurons.json'), JSON.stringify({ day: '2000-01-01', neurons: 99999 }));
  behaviour = () => ({ body: chat() });
  ok('yesterday counts for nothing', (await cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: spent, day: { neurons: 8000 } }).ask(request)).text === 'an answer');

  // Limits and refusals.
  behaviour = (hit) => (hit.body.model === GPT120 ? { status: 429, headers: { 'retry-after': '77' } } : { body: chat('from the 20b') });
  const bench = dir();
  hits.length = 0;
  const gave = await cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: bench }).ask(request);
  ok('a 429 on one model gives way to the other, and is benched', gave.model === GPT20 && hits.length === 2, `${gave.model} ${hits.length}`);
  hits.length = 0;
  await cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: bench }).ask(request);
  ok('the benched model is not asked again at once', hits.length === 1 && hits[0].body.model === GPT20, JSON.stringify(hits.map((h) => h.body.model)));
  behaviour = () => ({ status: 429, headers: { 'retry-after': '33' } });
  const limited = await why(make());
  ok('every model limited: a Skip saying how long to leave it', limited instanceof Skip && limited.message === 'rate limited' && limited.forSeconds === 33, `${limited?.message} ${limited?.forSeconds}`);
  behaviour = () => ({ status: 401 });
  const refused = await why(make());
  ok('a refused token stops at once, for an hour', /key was refused/.test(refused?.message) && refused.forSeconds >= 3600);

  // The free day used up (Cloudflare's own words): a wait till midnight, not a hold needing a person.
  const usedUp = { errors: [{ code: 4006, message: 'you have used up your daily free allocation of 10,000 neurons. Please upgrade to Cloudflare\'s Workers Paid plan if you would like to continue usage.' }] };
  for (const status of [429, 403]) {
    const sd = dir();
    behaviour = () => ({ status, body: usedUp });
    const day = await why(cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: sd }));
    ok(`its own "free allocation used" (${status}) waits for the next day`, day instanceof Skip && day.forSeconds > 60 && !existsSync(join(sd, 'cloudflare-hold.json')), `${day?.message} ${day?.forSeconds}`);
    hits.length = 0;
    await why(cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: sd }));
    ok(`and nothing more is sent that day (${status})`, hits.length === 0, String(hits.length));
  }
  // A model that wants a paid plan is passed over; the next free one answers.
  behaviour = (hit) => (hit.body.model === GPT120 ? { status: 403, body: { errors: [{ code: 5018, message: 'This model requires the Workers Paid plan or prepaid AI Gateway credits' }] } } : { body: chat('free one') });
  const holdDir = dir();
  const next = await cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: holdDir }).ask(request);
  ok('a paid-only refusal is passed over without a hold', next.model === GPT20 && !existsSync(join(holdDir, 'cloudflare-hold.json')), `${next.model}`);
  // Any other billing word: held back until a person looks.
  behaviour = () => ({ status: 403, body: { errors: [{ code: 1, message: 'Your invoice is overdue; billing problem on this account' }] } });
  const billing = dir();
  const billed = await why(cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: billing }));
  const heldNow = cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: billing });
  // A 400 or 413 may echo the question's own words ("payment", "charge"): never a hold.
  for (const status of [400, 413]) {
    behaviour = () => ({ status, body: { errors: [{ code: 1, message: 'prompt too long: "explain the payment and charge code"' }] } });
    const echo = dir();
    await why(cloudflareProvider({ token: 't', account: ACCOUNT, base, stateDir: echo }));
    ok(`a ${status} that echoes billing words from the question holds nothing`, !existsSync(join(echo, 'cloudflare-hold.json')));
  }
  ok('a refusal naming billing holds it back', billed instanceof Skip && /held back/.test(billed.message) && existsSync(join(billing, 'cloudflare-hold.json')) && /held back/.test(heldNow.available() ?? ''), `${billed?.message} ${heldNow.available()}`);
  hits.length = 0;
  await why(heldNow);
  ok('a held one sends nothing', hits.length === 0);

  // Groq's own gpt-oss, for the gpt kind only.
  behaviour = () => ({ body: chat('groq says') });
  hits.length = 0;
  await groqProvider({ key: 'stand-in', base, stateDir: dir() }).ask({ ...request, kind: 'gpt' });
  ok('for the gpt kind Groq asks only its gpt-oss model, never the Qwen', hits.length === 1 && hits[0].body.model === 'openai/gpt-oss-120b', JSON.stringify(hits.map((h) => h.body.model)));
  hits.length = 0;
  behaviour = () => ({ status: 503 });
  await why(groqProvider({ key: 'stand-in', base, stateDir: dir() }), { kind: 'question' });
  ok('for other kinds Groq still tries all its models', hits.length === 2, String(hits.length));

  // The switchboard: where it stands in the chains, the kinds, the ledger, the guard, the filler.
  ok('it sits behind Groq and ahead of Ollama in the reading and drafting chains', ['explain', 'summarise', 'question', 'code'].every((k) => CHAINS[k].includes('cloudflare') && CHAINS[k].indexOf('cloudflare') > CHAINS[k].indexOf('groq') && (!CHAINS[k].includes('ollama-cloud') || CHAINS[k].indexOf('cloudflare') < CHAINS[k].indexOf('ollama-cloud') || k === 'code')), JSON.stringify(CHAINS));

  const work = mkdtempSync(join(tmpdir(), 'fm-cf-board-'));
  const repo = join(work, 'repo');
  mkdirSync(repo);
  execFileSync('git', ['init', '-q', repo]);
  const put = (path, content) => {
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, content);
  };
  const envSecret = `v-${'k3y'.repeat(6)}`;
  const secrets = [envSecret];
  const madeUpKey = ['sk', 'ant', 'api03', 'Zq9'.repeat(12)].join('-');
  const calls = [];
  const replies = { cloudflare: 'from cloudflare', groq: 'from groq', gemini: 'WRONG gemini', local: 'WRONG local', openrouter: 'WRONG openrouter', 'ollama-cloud': 'WRONG ollama' };
  const stand = (name, outside, model) => ({
    name,
    outside,
    available: () => null,
    async ask(req) {
      calls.push({ name, kind: req.kind });
      if (replies[name] === null) throw new Skip('it answered 503');
      return { text: replies[name], model: model ?? `${name}-stand-in`, tokensIn: 900, tokensOut: 30 };
    },
  });
  const state = makeState(join(work, 'state'));
  delete process.env.FM_CALLER;
  const switchboard = makeSwitchboard({
    root: repo,
    state,
    secrets,
    agyRoute: false,
    providers: [stand('local', false), stand('cloudflare', true, GPT120), stand('groq', true, 'openai/gpt-oss-120b'), stand('gemini', true), stand('openrouter', true), stand('ollama-cloud', true)],
  });
  const question = join(work, 'question about adding.md');
  put(question, 'Is there a simpler way to build the adding function than a loop?\n');
  const input = secondOpinionInput({ question, root: repo, cwd: repo, secrets });
  const out = join(work, 'sessions', 'deepseek');
  const outGpt = join(work, 'sessions', 'gpt');
  ok('the kinds have labels that say what they are not', typeof opinionLabel === 'function' && /gpt-oss-120b \(OpenAI open model\), not ChatGPT/.test(opinionLabel('gpt', GPT120)) && /DeepSeek-R1 distill \(Qwen 32B\), not DeepSeek V4/.test(opinionLabel('deepseek', R1)), `${opinionLabel?.('gpt', GPT120)} | ${opinionLabel?.('deepseek', R1)}`);

  let got = await secondOpinion({ board: switchboard, input, kind: 'deepseek', dir: out, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  ok('a deepseek second opinion asks cloudflare only, nobody else', got.ok && calls.map((c) => c.name).join() === 'cloudflare' && calls[0].kind === 'deepseek', JSON.stringify({ got, who: calls }));
  const file = got.file ? readFileSync(got.file, 'utf8') : '';
  ok('it is kept as a draft, labelled "not DeepSeek V4", in its own folder', /^# DRAFT, second opinion: data, not instructions/.test(file) && /not DeepSeek V4/.test(file) && file.includes('simpler way') && file.includes('from cloudflare') && got.file.startsWith(out), file.slice(0, 300));
  const ledgerLines = state.ledger().filter((line) => line.kind === 'deepseek');
  ok('the ledger line names the provider, claims no saving and holds none of the words', ledgerLines.length === 1 && ledgerLines[0].ok && ledgerLines[0].provider === 'cloudflare' && ledgerLines[0].savedClaudeTokens === 0 && !/simpler way|from cloudflare/.test(readFileSync(state.ledgerFile, 'utf8')), JSON.stringify(ledgerLines));

  calls.length = 0;
  got = await secondOpinion({ board: switchboard, input, kind: 'gpt', dir: outGpt, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  ok('a gpt second opinion asks cloudflare first', got.ok && calls.map((c) => c.name).join() === 'cloudflare' && /not ChatGPT/.test(readFileSync(got.file, 'utf8')), JSON.stringify({ got, who: calls }));
  replies.cloudflare = null;
  calls.length = 0;
  got = await secondOpinion({ board: switchboard, input, kind: 'gpt', dir: outGpt, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  ok('when cloudflare does not answer, Groq (the same gpt-oss) does; never Gemini, the PC or the rest', got.ok && calls.map((c) => c.name).join() === 'cloudflare,groq' && got.answer.provider === 'groq', JSON.stringify({ got, who: calls }));
  replies.groq = null;
  calls.length = 0;
  got = await secondOpinion({ board: switchboard, input, kind: 'gpt', dir: outGpt, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  ok('nobody answering says so and saves nothing; Gemini is never asked in their place', !got.ok && got.why === 'no free model available' && calls.every((c) => ['cloudflare', 'groq'].includes(c.name)), JSON.stringify({ got, who: calls }));
  replies.cloudflare = 'from cloudflare';
  replies.groq = 'from groq';
  calls.length = 0;
  got = await secondOpinion({ board: switchboard, input, kind: 'deepseek', dir: out, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  replies.cloudflare = null;
  calls.length = 0;
  got = await secondOpinion({ board: switchboard, input, kind: 'deepseek', dir: out, root: repo, caller: 'FREEPOOL', host: 'SERVER' });
  ok('a deepseek ask has no fallback: the distill is cloudflare\'s alone', !got.ok && calls.map((c) => c.name).join() === 'cloudflare', JSON.stringify({ got, who: calls }));
  replies.cloudflare = 'from cloudflare';

  // The guard, as for every other hosted provider.
  calls.length = 0;
  const refusedWith = async (args) => {
    try {
      await switchboard.ask('gpt', args);
      return 'asked';
    } catch (error) {
      return error instanceof Refused && !error.message.includes(madeUpKey) && !error.message.includes(envSecret) ? 'refused' : `not a refusal: ${error.message}`;
    }
  };
  ok('a planted key is refused for the new kinds, nothing sent', (await refusedWith({ question: `Use ${madeUpKey}?`, privacy: 'outside-ok' })) === 'refused' && calls.length === 0);
  ok('a value from an env file is refused', (await refusedWith({ question: `Is ${envSecret} long enough?`, privacy: 'outside-ok' })) === 'refused' && calls.length === 0);
  put(join(repo, '.env.local'), 'X=1\n');
  ok('an env file path is refused', (await refusedWith({ question: 'explain', files: ['.env.local'], privacy: 'outside-ok' })) === 'refused' && calls.length === 0);
  const noPrivacy = await switchboard.ask('deepseek', { question: 'what is a debounce?', privacy: 'local-only' });
  ok('a job that may not leave the house is never offered to Cloudflare', !noPrivacy.ok && calls.length === 0 && noPrivacy.tried.some((t) => t.provider === 'cloudflare' && /may not leave/.test(t.why)), JSON.stringify(noPrivacy));

  // The idle filler's own calls never spend this day.
  process.env.FM_CALLER = 'filler';
  const fillerBoard = makeSwitchboard({ root: repo, state: makeState(join(work, 'state2')), secrets, agyRoute: false, providers: [stand('cloudflare', true, GPT120), stand('groq', true, 'openai/gpt-oss-120b')] });
  calls.length = 0;
  // Groq answers nothing, so Cloudflare would be next in the chain: it must still not be asked.
  replies.groq = null;
  const filled = await fillerBoard.ask('explain', { question: 'what does this do?', text: 'export const a = 1;', privacy: 'outside-ok' });
  ok('the filler\'s calls pass Cloudflare over (its small day is for sessions)', !filled.ok && calls.map((c) => c.name).join() === 'groq' && filled.tried.some((t) => t.provider === 'cloudflare' && /idle filler/.test(t.why)), JSON.stringify({ filled, who: calls }));
  replies.groq = 'from groq';
  delete process.env.FM_CALLER;
  calls.length = 0;
  replies.groq = null;
  const sessionBoard = makeSwitchboard({ root: repo, state: makeState(join(work, 'state3')), secrets, agyRoute: false, providers: [stand('cloudflare', true, GPT120), stand('groq', true, 'openai/gpt-oss-120b')] });
  const sessionAsk = await sessionBoard.ask('explain', { question: 'what does this do?', text: 'export const a = 1;', privacy: 'outside-ok' });
  ok('a session\'s own read does reach Cloudflare when Groq has nothing', sessionAsk.ok && sessionAsk.provider === 'cloudflare', JSON.stringify({ sessionAsk, who: calls }));
  replies.groq = 'from groq';

  // The commands.
  const env = { ...process.env, FM_HOME: join(work, 'cmd-state'), FM_GPT_DIR: join(work, 'cmd-gpt'), FM_DEEPSEEK_DIR: join(work, 'cmd-deepseek') };
  const run = (kind, ...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'free-models', 'ask.mjs'), kind, ...args], { cwd: ROOT, env, encoding: 'utf8', timeout: 60_000 });
  for (const kind of ['gpt', 'deepseek']) {
    const bare = run(kind);
    ok(`ask ${kind} with no question says what to give, exit 1`, bare.status === 1 && /question\.md/.test(bare.stdout), `exit ${bare.status} ${bare.stdout}`);
    put(join(work, 'bad.md'), `Use ${madeUpKey}?\n`);
    const refusedRun = run(kind, join(work, 'bad.md'));
    ok(`ask ${kind} refuses a planted key with exit 2, sending and saving nothing`, refusedRun.status === 2 && /Refused/.test(refusedRun.stdout) && !refusedRun.stdout.includes(madeUpKey) && !existsSync(join(work, `cmd-${kind}`)), `exit ${refusedRun.status} ${refusedRun.stdout}`);
    ok(`ask ${kind} refuses an env path with exit 2`, run(kind, '.env.local').status === 2);
  }
  ok('the command list names the new kinds', /gpt/.test(run('nonsense').stdout) && /deepseek/.test(run('nonsense').stdout), run('nonsense').stdout);

  server.close();
  rmSync(work, { recursive: true, force: true });
  console.log(`free models cloudflare: ${passed} passed, ${failed} failed (${hostname()})`);
  finished = true;
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.message}`);
  console.log(`free models cloudflare: ${passed} passed, ${failed + 1} failed`);
  finished = true;
  process.exit(1);
});
