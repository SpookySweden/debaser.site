/*
 * FREE MODELS step 5: Gemini, Groq and OpenRouter against a stand-in on this machine (no key, no outside call).
 * What matters: only free things are ever asked, a busy model gives way to the next, limits are honoured.
 */
const { mkdtempSync } = require('node:fs');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
const ok = (name, truth, detail = '') => {
  if (truth) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
};

async function main() {
  const { geminiProvider, groqProvider, openRouterProvider } = await load('hosted.mjs');
  const hits = [];
  let behaviour = () => ({ status: 500 });
  const server = createServer((request, response) => {
    let raw = '';
    request.on('data', (chunk) => (raw += chunk));
    request.on('end', () => {
      const hit = { url: request.url, headers: request.headers, body: JSON.parse(raw || '{}') };
      hits.push(hit);
      const answer = behaviour(hit);
      if (answer.hang) return;
      response.writeHead(answer.status ?? 200, { 'Content-Type': 'application/json', ...(answer.headers ?? {}) });
      response.end(JSON.stringify(answer.body ?? {}));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = { system: 'Be brief.', prompt: 'a question', maxMs: 5000, estTokens: 20 };
  const why = (provider, more) => provider.ask({ ...request, ...more }).then(() => null, (error) => error);

  ok('no key means absent, each by its own line name', /GEMINI_API_KEY/.test(geminiProvider({ key: '' }).available()) && /GROQ_API_KEY/.test(groqProvider({ key: '' }).available()) && /OPENROUTER_API_KEY/.test(openRouterProvider({ key: '' }).available()));
  ok('all three are marked as outside the house', [geminiProvider({}), groqProvider({}), openRouterProvider({})].every((p) => p.outside === true));

  const gem = { candidates: [{ content: { parts: [{ text: 'thinking...', thought: true }, { text: 'an answer' }] } }], usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 3 } };
  behaviour = (hit) => (hit.url.includes('gemini-a') ? { status: 503 } : { body: gem });
  const g = await geminiProvider({ key: 'stand-in', base, models: ['gemini-a', 'gemma-b'] }).ask(request);
  ok('a busy Gemini model gives way to the next; thinking is left out', g.text === 'an answer' && g.model === 'gemma-b' && g.tokensIn === 7 && g.tokensOut === 3, JSON.stringify(g));
  ok('Gemini gets the key as a header, never in the address', hits.every((h) => h.headers['x-goog-api-key'] === 'stand-in' && !h.url.includes('stand-in')));
  ok('Gemma gets the instruction in front of the question', !hits[1].body.systemInstruction && hits[1].body.contents[0].parts[0].text.startsWith('Be brief.') && !!hits[0].body.systemInstruction);

  behaviour = (hit) => (hit.url.includes('slow') ? { hang: true } : { body: gem });
  const second = await geminiProvider({ key: 'stand-in', base, models: ['slow', 'quick'] }).ask({ ...request, maxMs: 4000 }).catch((error) => error);
  ok('a model that hangs gives way to the next, inside the same job', second.model === 'quick', second.message);

  const chat = { choices: [{ message: { content: 'an answer' } }], usage: { prompt_tokens: 5, completion_tokens: 2 } };
  hits.length = 0;
  behaviour = () => ({ body: chat });
  const long = await why(groqProvider({ key: 'stand-in', base }), { estTokens: 9000 });
  ok('Groq is not sent more than its free limit takes', /too long/.test(long?.message) && hits.length === 0);
  const q = await groqProvider({ key: 'stand-in', base, models: ['m1'] }).ask(request);
  ok('Groq answers through its chat shape', q.text === 'an answer' && q.tokensIn === 5 && hits[0].headers.authorization === 'Bearer stand-in' && hits[0].url === '/openai/v1/chat/completions');
  behaviour = () => ({ status: 429, headers: { 'retry-after': '33' } });
  const limited = await why(groqProvider({ key: 'stand-in', base, models: ['m1', 'm2'] }));
  ok('a rate limit says how long to leave it alone', limited?.message === 'rate limited' && limited.forSeconds === 33, `${limited?.message} ${limited?.forSeconds}`);
  behaviour = () => ({ status: 401 });
  hits.length = 0;
  const refused = await why(groqProvider({ key: 'stand-in', base, models: ['m1', 'm2'] }));
  ok('a refused key stops at once', /key was refused/.test(refused?.message) && hits.length === 1);

  // R1130-75 (1): a rate limit benches that MODEL, not the host; the host waits only when every model is benched.
  const benchDir = mkdtempSync(join(tmpdir(), 'fm-bench-'));
  const pair = () => openRouterProvider({ key: 'stand-in', base, models: ['vendor/a:free', 'vendor/b:free'], stateDir: benchDir });
  behaviour = (hit) => (hit.body.model === 'vendor/a:free' ? { status: 429, headers: { 'retry-after': '300' } } : { body: chat });
  hits.length = 0;
  const firstGo = await pair().ask(request);
  ok('a 429 on model A: model B of the same host answers', firstGo.model === 'vendor/b:free' && hits.length === 2, `${firstGo.model} ${hits.length}`);
  hits.length = 0;
  const secondGo = await pair().ask(request);
  ok('and later calls (any session) skip A until its limit lifts, asking B straight away', secondGo.model === 'vendor/b:free' && hits.length === 1 && hits[0].body.model === 'vendor/b:free', hits.map((h) => h.body.model).join());
  behaviour = () => ({ status: 429, headers: { 'retry-after': '40' } });
  hits.length = 0;
  const allBenched = await why(pair());
  ok('when the last open model is limited too, the host waits only until the first comes back', allBenched?.message === 'rate limited' && allBenched.forSeconds === 40 && hits.length === 1, `${allBenched?.message} ${allBenched?.forSeconds} ${hits.length}`);
  hits.length = 0;
  const nothingOpen = await why(pair());
  ok('with every model benched nothing is sent', /every model/.test(nothingOpen?.message) && nothingOpen.forSeconds > 0 && nothingOpen.forSeconds <= 40 && hits.length === 0, `${nothingOpen?.message} ${nothingOpen?.forSeconds} ${hits.length}`);
  behaviour = (hit) => (hit.body.model === 'vendor/c:free' ? { status: 429, headers: { 'retry-after': '900' } } : { status: 503 });
  const mixed = await why(openRouterProvider({ key: 'stand-in', base, models: ['vendor/d:free', 'vendor/c:free'] }));
  ok('one model limited and another merely down: the host is not set aside for the long limit', mixed?.forSeconds <= 60, `${mixed?.message} ${mixed?.forSeconds}`);

  hits.length = 0;
  behaviour = () => ({ body: chat });
  const o = await openRouterProvider({ key: 'stand-in', base, models: ['vendor/paid-model', 'vendor/model:free'] }).ask(request);
  ok('OpenRouter is only ever asked for a free model', o.model === 'vendor/model:free' && hits.length === 1 && hits[0].body.model === 'vendor/model:free');
  ok('and is told it may cost nothing', hits[0].body.provider?.max_price?.prompt === 0 && hits[0].body.provider?.max_price?.completion === 0);
  hits.length = 0;
  const nothing = await why(openRouterProvider({ key: 'stand-in', base, models: ['vendor/paid-model'] }));
  ok('with no free model listed nothing is asked', !!nothing && hits.length === 0);

  // Money: the free tier's own refusal is only a limit; anything else about quota or billing holds Gemini back.
  const quota = (id) => ({ status: 429, body: { error: { message: 'You exceeded your current quota, please check your plan and billing details.', details: [{ violations: [{ quotaId: id }] }] } } });
  const fresh = () => mkdtempSync(join(tmpdir(), 'fm-hosted-'));
  const gemini = (stateDir, more) => geminiProvider({ key: 'stand-in', base, models: ['g1', 'g2'], stateDir, ...more });
  let dir = fresh();
  behaviour = () => quota('GenerateRequestsPerDayPerProjectPerModel-FreeTier');
  const free = await why(gemini(dir));
  ok('a free-tier limit is just a limit, billing words and all', free?.message === 'rate limited' && gemini(dir).available() === null, free?.message);
  behaviour = () => quota('GenerateRequestsPerDayPerProjectPerModel-PaidTier1');
  dir = fresh(); // the free-tier refusal above benched both models there
  hits.length = 0;
  const paid = await why(gemini(dir));
  ok('a quota that is not the free tier\'s stops at once', /held back/.test(paid?.message) && hits.length === 1, paid?.message);
  hits.length = 0;
  behaviour = () => ({ body: gem });
  const after = await why(gemini(dir));
  ok('and stays held, for every later session, with nothing sent', /held back/.test(after?.message) && /held back/.test(gemini(dir).available()) && hits.length === 0, after?.message);
  behaviour = () => ({ status: 400, body: { error: { message: 'Please enable billing on your project.' } } });
  dir = fresh();
  await why(gemini(dir));
  ok('a refusal that mentions billing holds it too', /held back/.test(gemini(dir).available()));
  behaviour = () => ({ status: 503, body: { error: { message: 'billing service is busy' } } });
  dir = fresh();
  await why(gemini(dir));
  ok('a server fault holds nothing', gemini(dir).available() === null);
  dir = fresh();
  behaviour = () => ({ body: gem });
  await gemini(dir, { day: { requests: 1, tokensIn: 1000 } }).ask(request);
  hits.length = 0;
  const capped = await why(gemini(dir, { day: { requests: 1, tokensIn: 1000 } }));
  ok('past our own daily ceiling nothing is sent', /daily ceiling/.test(capped?.message) && hits.length === 0, capped?.message);

  const { CHAINS } = await load('switchboard.mjs');
  ok('every kind of job can reach all three', Object.values(CHAINS).every((chain) => ['gemini', 'groq', 'openrouter'].every((name) => chain.includes(name))));
  const { makeSwitchboard } = await load('switchboard.mjs');
  const names = makeSwitchboard({ secrets: [], state: { record() {}, blocked: () => null, dir: require('node:os').tmpdir() } }).providers.map((p) => p.name);
  ok('the switchboard has all five', ['local', 'ollama-cloud', 'gemini', 'groq', 'openrouter'].every((n) => names.includes(n)), names.join());

  // R1130-75 (2): OpenRouter is asked second, right after local, for the reading jobs; drafting keeps its order.
  const orderOf = async (kind, words = 20) => {
    const seenOrder = [];
    const failing = (name) => ({ name, outside: name !== 'local', available: () => null, ask: async () => { seenOrder.push(name); throw new (await load('providers.mjs')).Skip('busy'); } });
    const sb = makeSwitchboard({ secrets: [], providers: ['local', 'ollama-cloud', 'gemini', 'groq', 'openrouter'].map(failing), state: { record() {}, blocked: () => null, block() {} } });
    await sb.ask(kind, { text: 'word '.repeat(words), privacy: 'outside-ok' });
    return seenOrder;
  };
  const reading = await Promise.all(['explain', 'summarise', 'question'].map((kind) => orderOf(kind)));
  ok('a SHORT explain, summarise or question that may leave asks Groq first (R1205-29), then Gemini, local, OpenRouter (Luke, 2026-12-01)', reading.every((o) => o[0] === 'groq' && o[1] === 'gemini' && o[2] === 'local' && o[3] === 'openrouter' && o.length === 5), reading.map((o) => o.join('>')).join(' | '));
  // 5,000 tokens is Groq's front-of-queue limit: a read just over it (about 6,000 tokens) keeps Luke's order, Gemini first.
  const overLimit = await Promise.all(['explain', 'summarise', 'question'].map((kind) => orderOf(kind, 4_200)));
  ok('a read over 5,000 tokens keeps Luke\'s order: Gemini, local, OpenRouter, Groq later', overLimit.every((o) => o[0] === 'gemini' && o[1] === 'local' && o.indexOf('groq') > 1 && o.length === 5), overLimit.map((o) => o.join('>')).join(' | '));
  // The idle filler's calls and the other kinds never get the front of Groq's queue.
  const fillerOrder = await (async () => {
    const seenOrder = [];
    const failing = (name) => ({ name, outside: name !== 'local', available: () => null, ask: async () => { seenOrder.push(name); throw new (await load('providers.mjs')).Skip('busy'); } });
    const before = process.env.FM_CALLER;
    process.env.FM_CALLER = 'filler';
    const sb = makeSwitchboard({ secrets: [], providers: ['local', 'ollama-cloud', 'gemini', 'groq', 'openrouter'].map(failing), state: { record() {}, blocked: () => null, block() {} } });
    try { await sb.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok' }); } finally { if (before === undefined) delete process.env.FM_CALLER; else process.env.FM_CALLER = before; }
    return seenOrder;
  })();
  ok('the idle filler does not get Groq first', fillerOrder[0] !== 'groq' && fillerOrder.includes('groq'), fillerOrder.join('>'));
  const draftOrder = await orderOf('code');
  ok('code drafting never starts with Groq', draftOrder[0] !== 'groq', draftOrder.join('>'));
  const drafting = await orderOf('code');
  ok('code drafting keeps its own order (Ollama Cloud first)', drafting[0] === 'ollama-cloud', drafting.join('>'));
  // The daily request counter: every request sent counts; past the day's number nothing more is sent.
  const dayDir = mkdtempSync(join(tmpdir(), 'fm-day-'));
  const counted = () => openRouterProvider({ key: 'stand-in', base, models: ['vendor/a:free', 'vendor/b:free'], stateDir: dayDir, day: { requests: 3 } });
  behaviour = (hit) => (hit.body.model === 'vendor/a:free' ? { status: 503 } : { body: chat });
  hits.length = 0;
  await counted().ask(request); // two requests: a (down), then b
  await why(counted()); // two more would pass 3: a is sent (the 3rd), b is not
  const dayFile = (() => { try { return JSON.parse(require('node:fs').readFileSync(join(dayDir, 'openrouter-requests.json'), 'utf8')); } catch { return null; } })();
  hits.length = 0;
  const overDay = await why(counted());
  ok('OpenRouter counts every request sent today, a refused one too', dayFile?.requests === 3, JSON.stringify(dayFile));
  ok('past its day nothing is sent, until midnight UTC', /free day is used/.test(overDay?.message) && overDay.forSeconds > 0 && overDay.forSeconds <= 86_400 && hits.length === 0, `${overDay?.message} ${overDay?.forSeconds} ${hits.length}`);
  const { halfSpent } = await load('filler.mjs');
  const counterState = (n) => {
    const d = mkdtempSync(join(tmpdir(), 'fm-half-'));
    require('node:fs').writeFileSync(join(d, 'openrouter-requests.json'), JSON.stringify({ day: new Date().toISOString().slice(0, 10), requests: n }));
    return { dir: d, ledger: () => [] };
  };
  ok('the filler reads that counter: half of OpenRouter\'s day is 500 requests, not ledger lines', halfSpent('openrouter', counterState(500)) === true && halfSpent('openrouter', counterState(499)) === false);

  // R1130-75 (3): a 6,000-token ask never goes to Groq, and leaves no line in its day; Gemini gets 40 s for a big ask.
  {
    const rows = [];
    const budgets = [];
    const { Skip } = await load('providers.mjs');
    const failLocal = { name: 'local', outside: false, available: () => null, ask: async () => { throw new Skip('busy'); } };
    const gem2 = { name: 'gemini', outside: true, available: () => null, ask: async (r) => { budgets.push(r.maxMs); throw new Skip('busy'); } };
    const orFake = { name: 'openrouter', outside: true, available: () => null, ask: async () => ({ text: 'x', model: 'vendor/nemotron:free', tokensIn: 1, tokensOut: 1 }) };
    const sizeBoard = makeSwitchboard({ secrets: [], providers: [failLocal, groqProvider({ key: 'stand-in', base }), gem2, orFake], state: { record: (row) => rows.push(row), blocked: () => null, block() {} } });
    hits.length = 0;
    behaviour = () => ({ body: chat });
    // 'code' asks Groq before OpenRouter, so a Groq try would show.
    const bigAsk = await sizeBoard.ask('code', { text: 'w'.repeat(21_000), privacy: 'outside-ok' });
    budgets.length = 0;
    ok('a 6,000-token ask never goes to Groq, and leaves no line in its day', bigAsk.provider === 'openrouter' && hits.length === 0 && !rows.some((row) => row.provider === 'groq'), `${bigAsk.provider} hits ${hits.length} rows ${rows.map((row) => row.provider).join()}`);
    rows.length = 0;
    const gemFirst = makeSwitchboard({ secrets: [], providers: [failLocal, gem2, orFake], state: { record: (row) => rows.push(row), blocked: () => null, block() {} } });
    await gemFirst.ask('code', { text: 'w'.repeat(21_000), privacy: 'outside-ok' });
    await gemFirst.ask('code', { text: 'w'.repeat(3_500), privacy: 'outside-ok' });
    ok('Gemini gets 40 s for an ask over 5,500 tokens, 60 s for a small one', budgets[0] === 40_000 && budgets[1] === 60_000, budgets.join());
    const smallAsk = await sizeBoard.ask('code', { text: 'w'.repeat(3_500), privacy: 'outside-ok' });
    ok('a small ask still reaches Groq', smallAsk.provider === 'groq' || hits.length > 0, `${smallAsk.provider} ${hits.length}`);
  }

  // R1130-75 (4): two pretend hosts raced for the interactive explain: the slower is called off, one answered row.
  {
    const rows = [];
    hits.length = 0;
    behaviour = (hit) => (hit.url.startsWith('/api/v1/') ? { hang: true } : { body: chat });
    const raceBoard = makeSwitchboard({ secrets: [], providers: [openRouterProvider({ key: 'stand-in', base, models: ['vendor/slow:free'] }), groqProvider({ key: 'stand-in', base, models: ['quick'] })], state: { record: (row) => rows.push(row), blocked: () => null, block() {} } });
    const at = Date.now();
    const raced = await raceBoard.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok', maxMs: 3000, race: true });
    const took = Date.now() - at;
    ok('raced: the quicker host answers without waiting on the slower', raced.ok && raced.provider === 'groq' && took < 2500, `${raced.provider} ${took} ms`);
    ok('the slower is called off, and the ledger has one answered row', rows.filter((row) => row.ok).length === 1 && rows.some((row) => row.provider === 'openrouter' && !row.ok && /called off/.test(row.why)), JSON.stringify(rows.map((row) => [row.provider, row.ok, row.why])));
    // A long read is not raced: one at a time, as before.
    let inFlight = 0;
    let most = 0;
    const slowFail = (name) => ({ name, outside: true, available: () => null, ask: async () => { inFlight += 1; most = Math.max(most, inFlight); await new Promise((done) => setTimeout(done, 30)); inFlight -= 1; return { text: 'x', model: name, tokensIn: 1, tokensOut: 1 }; } });
    const longBoard = makeSwitchboard({ secrets: [], providers: [slowFail('openrouter'), slowFail('groq'), slowFail('gemini')], state: { record() {}, blocked: () => null, block() {} } });
    await longBoard.ask('explain', { text: 'w'.repeat(40_000), privacy: 'outside-ok', race: true });
    const smallMost = most;
    most = 0;
    await longBoard.ask('explain', { text: 'w'.repeat(400), privacy: 'outside-ok', race: true });
    ok('only asks of 10,000 tokens or fewer are raced', smallMost === 1 && most === 2, `long ${smallMost} small ${most}`);
    // The coordinator (2026-12-01): the race is a new caller: OpenRouter still gets only ':free' ids at a price of 0, and
    // its 1,000-a-day counter stops the race's second leg too.
    hits.length = 0;
    behaviour = () => ({ body: chat });
    const paidListed = makeSwitchboard({ secrets: [], providers: [openRouterProvider({ key: 'stand-in', base, models: ['vendor/paid-model', 'vendor/x:free'] }), groqProvider({ key: 'stand-in', base, models: ['quick'] })], state: { record() {}, blocked: () => null, block() {} } });
    await paidListed.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok', race: true });
    const orHits = hits.filter((hit) => hit.url.startsWith('/api/v1/'));
    ok('raced: OpenRouter is still sent only a :free id, at a top price of 0', orHits.length >= 1 && orHits.every((hit) => hit.body.model.endsWith(':free') && hit.body.provider?.max_price?.prompt === 0 && hit.body.provider?.max_price?.completion === 0), JSON.stringify(orHits.map((hit) => [hit.body.model, hit.body.provider])));
    const fullDay = mkdtempSync(join(tmpdir(), 'fm-fullday-'));
    require('node:fs').writeFileSync(join(fullDay, 'openrouter-requests.json'), JSON.stringify({ day: new Date().toISOString().slice(0, 10), requests: 1000 }));
    hits.length = 0;
    const dayRows = [];
    const dayBoard = makeSwitchboard({ secrets: [], providers: [openRouterProvider({ key: 'stand-in', base, stateDir: fullDay }), groqProvider({ key: 'stand-in', base, models: ['quick'] })], state: { record: (row) => dayRows.push(row), blocked: () => null, block() {} } });
    const dayRace = await dayBoard.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok', race: true });
    ok('with OpenRouter\'s 1,000 used today, the race sends it nothing and the other leg answers', dayRace.provider === 'groq' && !hits.some((hit) => hit.url.startsWith('/api/v1/')) && dayRows.some((row) => row.provider === 'openrouter' && /free day is used/.test(row.why)), `${dayRace.provider} ${hits.map((hit) => hit.url).join()}`);

    // The code review (2026-12-01): a loser that does not hear the call-off must not hold the winner's answer back.
    const deaf = { name: 'local', outside: false, available: () => null, ask: () => new Promise((done) => setTimeout(() => done({ text: 'late', model: 'deaf', tokensIn: 1, tokensOut: 1 }), 4000)) };
    const quick = { name: 'openrouter', outside: true, available: () => null, ask: async () => ({ text: 'x', model: 'quick', tokensIn: 1, tokensOut: 1 }) };
    const deafBoard = makeSwitchboard({ secrets: [], providers: [deaf, quick], state: { record() {}, blocked: () => null, block() {} } });
    const deafAt = Date.now();
    const deafRace = await deafBoard.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok', race: true });
    ok('a loser deaf to the call-off holds the answer back at most 2 s', deafRace.provider === 'openrouter' && Date.now() - deafAt < 3000, `${deafRace.provider} ${Date.now() - deafAt} ms`);
    // And the PC's model, called off while it waits for the graphics card another job holds, stops waiting at once.
    const { localProvider } = await load('providers.mjs');
    const gpuDir = mkdtempSync(join(tmpdir(), 'fm-gpu-'));
    require('node:fs').writeFileSync(join(gpuDir, 'gpu.lock'), JSON.stringify({ pid: process.pid }));
    const off = new AbortController();
    setTimeout(() => off.abort(), 200);
    const gpuAt = Date.now();
    const waited = await localProvider({ stateDir: gpuDir, gpuWaitMs: 6000, pc: {} }).ask({ system: 's', prompt: 'p', maxMs: 5000, estTokens: 10, signal: off.signal }).then(() => null, (error) => error);
    ok('the PC\'s model stops waiting for the card as soon as it is called off', /called off/.test(waited?.message) && Date.now() - gpuAt < 2500, `${waited?.message} ${Date.now() - gpuAt} ms`);
  }

  // A long read goes to Gemini first; a short one keeps the usual order; local-only work never leaves.
  const asked = [];
  const fake = (name, outside) => ({ name, outside, available: () => null, ask: async () => (asked.push(name), { text: 'x', model: 'm', tokensIn: 1, tokensOut: 1 }) });
  const board = makeSwitchboard({ secrets: [], providers: [fake('local', false), fake('gemini', true), fake('groq', true)], state: { record() {}, blocked: () => null, block() {} } });
  await board.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok' });
  await board.ask('explain', { text: 'word '.repeat(20_000), privacy: 'outside-ok' });
  await board.ask('explain', { text: 'word '.repeat(20_000) });
  // R1205-29: a SHORT session read asks Groq first (the stand-in Groq answers), a long one still Gemini first.
  ok('reads that may leave go to Groq (short) or Gemini (long), private ones stay home', asked.join() === 'groq,gemini,local', asked.join());

  // Luke, 2026-12-01 (fleet rules): "also make it start using my direct gemini for extra, and when we start to get low, use the local model on the pc
  // again too"; "Low on what?": "Claude's weekly limit". A reading job that MAY leave the house asks Google's tool (agy, where its route is on),
  // then the free Gemini key, then the PC's model; what may not leave, the idle filler's own map and drafting stay as they were.
  {
    const { Skip } = await load('providers.mjs');
    const went = [];
    let heldBy = null;
    const fakeOf = (name, outside) => ({ name, outside, available: () => (heldBy === name ? 'held for the day' : null), ask: async () => { went.push(name); return { text: 'x', model: 'm', tokensIn: 100, tokensOut: 10 }; } });
    const allOf = () => [fakeOf('local', false), fakeOf('gemini', true), fakeOf('openrouter', true), fakeOf('agy', true)];
    const rowsOf = [];
    const stateOf = { record: (row) => rowsOf.push(row), blocked: () => null, block() {} };
    const boardOf = (more = {}) => makeSwitchboard({ secrets: [], providers: allOf(), state: stateOf, agyRoute: false, ...more });
    const said = async (b, kind, more = {}) => { went.length = 0; const answer = await b.ask(kind, { text: 'word '.repeat(20), privacy: 'outside-ok', ...more }); return { answer, went: went.join() }; };
    for (const kind of ['explain', 'summarise', 'question']) {
      const first = await said(boardOf(), kind);
      ok(`a ${kind} that may leave asks Gemini first`, first.answer.ok && first.went === 'gemini' && first.answer.provider === 'gemini', first.went);
      const withAgy = await said(boardOf({ agyRoute: true }), kind);
      ok(`a ${kind} asks Google's own tool first where its route is on, the free key behind it`, withAgy.went === 'agy', withAgy.went);
    }
    heldBy = 'gemini';
    const held = await said(boardOf(), 'explain');
    ok('Gemini held (a hold, the ceiling, a refusal or a bench): the PC\'s model answers', held.answer.ok && held.went === 'local' && held.answer.provider === 'local', held.went);
    const heldAgy = await said(boardOf({ agyRoute: true }), 'explain');
    ok('Google\'s tool answering and the key held: still the tool, once', heldAgy.went === 'agy', heldAgy.went);
    heldBy = null;
    const failAgy = boardOf({ agyRoute: true, providers: [fakeOf('local', false), fakeOf('gemini', true), { ...fakeOf('agy', true), ask: async () => { went.push('agy'); throw new Skip('no answer in 80 s'); } }] });
    const afterAgy = await said(failAgy, 'explain');
    ok('Google\'s tool failing: the free key next, then the PC', afterAgy.went === 'agy,gemini', afterAgy.went);
    const rested = [];
    const restBoard = makeSwitchboard({ secrets: [], agyRoute: true, providers: [fakeOf('local', false), fakeOf('gemini', true), { ...fakeOf('agy', true), ask: async () => { throw new Skip('no answer in 80 s'); } }], state: { record() {}, blocked: () => null, block: (name, seconds) => rested.push([name, seconds]) } });
    await said(restBoard, 'explain');
    ok('a Google tool that gave no answer on a routine read is left alone for 10 minutes, not asked again by the next read', rested.length === 1 && rested[0][0] === 'agy' && rested[0][1] === 600, JSON.stringify(rested));
    const down = boardOf({ providers: [fakeOf('local', false), { ...fakeOf('gemini', true), ask: async () => { went.push('gemini'); throw new Skip('busy'); } }, fakeOf('openrouter', true)] });
    const afterGemini = await said(down, 'explain');
    ok('Gemini failing: the PC\'s model before the other hosts', afterGemini.went === 'gemini,local', afterGemini.went);
    // What may not leave never asks Gemini or Google's tool, even asked to.
    const homeOnly = await said(boardOf({ agyRoute: true }), 'explain', { privacy: undefined });
    ok('a local-only job never asks Gemini or Google\'s tool', homeOnly.went === 'local' && homeOnly.answer.ok, homeOnly.went);
    const stricter = await said(boardOf({ agyRoute: true }), 'explain', { privacy: 'local-only' });
    ok('and a caller who says local-only is kept home', stricter.went === 'local', stricter.went);
    // The filler's own map calls and drafting stay as they were: they would spend the day the reading jobs now share.
    process.env.FM_CALLER = 'filler';
    const filler = await said(boardOf({ agyRoute: true }), 'explain');
    delete process.env.FM_CALLER;
    ok('the idle filler\'s calls keep the PC first', filler.went === 'local', filler.went);
    const drafted = await said(boardOf(), 'code');
    ok('drafting never asks Google\'s tool', !(await said(boardOf({ agyRoute: true }), 'code')).went.includes('agy') && drafted.answer.ok);
    // Interactive: the race has Google as one leg (its tool or its key, not both) against the PC.
    const raceWent = [];
    const legs = (name, outside) => ({ name, outside, available: () => null, ask: async () => { raceWent.push(name); await new Promise((done) => setTimeout(done, 20)); return { text: 'x', model: name, tokensIn: 1, tokensOut: 1 }; } });
    const raceBoard = makeSwitchboard({ secrets: [], providers: [legs('local', false), legs('gemini', true), legs('agy', true), legs('openrouter', true)], state: stateOf, agyRoute: true });
    await raceBoard.ask('explain', { text: 'word '.repeat(20), privacy: 'outside-ok', race: true });
    ok('raced: Google is one leg and the PC the other; the key is not raced against its own tool', raceWent.sort().join() === 'agy,local', raceWent.join());
    ok('the ledger says which answered, with the saving', rowsOf.some((row) => row.provider === 'gemini' && row.ok && row.savedClaudeTokens === 90));
  }

  server.closeAllConnections();
  server.close();
  console.log(`free models (hosted): ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.stack}`);
  process.exit(1);
});
