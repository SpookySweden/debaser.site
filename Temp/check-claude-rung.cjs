/*
 * FREE MODELS, the Claude rung (R1202-09, Luke's Anthropic API credit): the `claude` provider, its dollars in the ledger,
 * `review` through Claude Sonnet, and the Message Batches route for the night's bulk reading. No network: a stand-in client
 * takes the place of the SDK, and a made-up key sits in a made-up env file.
 * Proves: the key is in no output, ledger, file or batch record; what the guard refuses never reaches the client; a Skip
 * from the free providers falls through to Claude; the prices and the $120 warning add up; a batch is keyed by custom_id.
 *   node Temp/check-claude-rung.cjs          (FM_RUNG_DIR=<a copy of scripts/free-models> tries a mutated copy)
 */
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, readdirSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const FM = process.env.FM_RUNG_DIR || join(ROOT, 'scripts', 'free-models');
const load = (name) => import(pathToFileURL(join(FM, name)).href);

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

// Built at run time, so this file holds nothing a scanner would stop at.
const KEY = ['sk', 'ant', 'api03', 'Qx7'.repeat(14)].join('-');
const base = mkdtempSync(join(tmpdir(), 'fm-rung-'));
const envFile = join(base, 'site.env');
writeFileSync(envFile, `OTHER=1\r\nANTHROPIC_API_KEY=${KEY}\r\nMORE=2\r\n`);
const noKeyFile = join(base, 'empty.env');
writeFileSync(noKeyFile, 'OTHER=1\n');

/** Everything that was ever shown or written: the key must be in none of it. */
const seen = [];

const reply = (text = 'an answer', usage = {}, more = {}) => ({
  model: 'claude-x',
  content: [{ type: 'text', text }],
  stop_reason: 'end_turn',
  usage: { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, ...usage },
  ...more,
});

/** A stand-in for the SDK's client. `script.next` is what the next create() gives (a function, a value, or an error to throw). */
const fakeClient = (script = {}) => {
  const log = { create: [], batchCreate: [], retrieved: [] };
  let made = 0;
  script.next = script.next ?? (() => reply());
  const client = {
    log,
    script,
    messages: {
      async create(params, options) {
        log.create.push({ params, options });
        const next = typeof script.next === 'function' ? script.next(params) : script.next;
        if (next instanceof Error || next?.__throw) throw next.__throw ?? next;
        return next;
      },
      batches: {
        async create(params) {
          log.batchCreate.push(params);
          made += 1;
          return { id: `msgbatch_test${made}`, processing_status: 'in_progress' };
        },
        async retrieve(id) {
          log.retrieved.push(id);
          return { id, processing_status: script.batchStatus ?? 'ended', request_counts: { succeeded: 2, errored: 0 } };
        },
        async results() {
          const rows = script.batchRows ?? [];
          return (async function* () {
            for (const row of rows) yield row;
          })();
        },
      },
    },
  };
  return client;
};
const failure = (status, message = 'x', headers = {}) => Object.assign(new Error(message), { status, headers: { get: (name) => headers[name] ?? null } });

(async () => {
  const providers = await load('providers.mjs');
  const stateMod = await load('state.mjs');
  const board = await load('switchboard.mjs');
  const { Skip, claudeProvider, claudeCost, CLAUDE_MODELS } = providers;
  const { makeState, claudeSpendLines, CLAUDE_CREDIT } = stateMod;
  const { makeSwitchboard, Refused, saveReview } = board;

  ok('the pieces exist', typeof claudeProvider === 'function' && typeof claudeCost === 'function' && typeof claudeSpendLines === 'function' && typeof saveReview === 'function');
  if (typeof claudeProvider !== 'function') throw new Error('no claudeProvider yet');
  ok('Haiku reads, Sonnet writes, the newest ones', CLAUDE_MODELS.read === 'claude-haiku-5-5' && CLAUDE_MODELS.write === 'claude-sonnet-5-5', JSON.stringify(CLAUDE_MODELS));

  // ---- the provider on its own -------------------------------------------------------------------------------------
  const make = (script, more = {}) => {
    const client = fakeClient(script);
    return { client, provider: claudeProvider({ file: envFile, client, ...more }) };
  };
  {
    const { client, provider } = make();
    ok('with the key in the env file it can be tried', provider.name === 'claude' && provider.outside === true && provider.available() === null, String(provider.available()));
    const read = await provider.ask({ system: 'S', prompt: 'P', maxMs: 30_000, kind: 'explain' });
    ok('a read goes to Haiku, one try, no retry, a time limit, the words as given', client.log.create.length === 1 && client.log.create[0].params.model === 'claude-haiku-5-5' && client.log.create[0].options.maxRetries === 0 && client.log.create[0].options.timeout === 30_000 && client.log.create[0].params.messages[0].content === 'P', JSON.stringify(client.log.create[0]?.params?.model));
    ok('the answer carries its words, tokens and dollars (Haiku: 1000 in, 500 out)', read.text === 'an answer' && read.tokensIn === 1000 && read.tokensOut === 500 && near(read.usd, 0.00035), JSON.stringify(read));
    await provider.ask({ system: 'S', prompt: 'P', maxMs: 30_000, kind: 'code' });
    await provider.ask({ system: 'S', prompt: 'P', maxMs: 30_000, kind: 'review' });
    ok('drafts and reviews go to Sonnet', client.log.create[1].params.model === 'claude-sonnet-5-5' && client.log.create[2].params.model === 'claude-sonnet-5-5');
    // 2026-12-06: a review's high-effort thinking spent all 16,000 and the answer was cut after one line. Room past that, and
    // a timeout always given (without one the SDK refuses a non-streaming request this large).
    const room = client.log.create[2];
    ok('a review has room past 16,000 for its thinking and its answer, with a time limit given', room.params.max_tokens >= 32_000 && room.params.output_config.effort === 'high' && room.options.timeout === 30_000, JSON.stringify(room.params.max_tokens));
    // The key is read at the moment of a call and never put in any request but the SDK's own header.
    ok('the key is not in what was sent as words', !JSON.stringify(client.log.create).includes(KEY));

    const asking = (what) => provider.ask({ system: 'S', prompt: 'P', maxMs: 30_000, kind: 'explain', ...what });
    const skipOf = async (script) => {
      client.script.next = script;
      try {
        await asking();
        return null;
      } catch (error) {
        seen.push(error.message);
        return error;
      }
    };
    let skip = await skipOf(failure(401, `invalid x-api-key ${KEY}`));
    ok('a refused key is a Skip that benches Claude for an hour, and never says the key', skip instanceof Skip && skip.forSeconds === 3600 && !skip.message.includes(KEY), skip && skip.message);
    skip = await skipOf(failure(429, 'slow down', { 'retry-after': '77' }));
    ok('a rate limit is a Skip for as long as the answer says', skip instanceof Skip && skip.forSeconds === 77, skip && `${skip.forSeconds}`);
    skip = await skipOf(failure(400, 'Your credit balance is too low to access the Anthropic API'));
    ok('an empty credit is a Skip for an hour, in plain words', skip instanceof Skip && skip.forSeconds === 3600 && /credit/.test(skip.message), skip && skip.message);
    skip = await skipOf(failure(529, 'overloaded'));
    ok('an overloaded server is a short Skip', skip instanceof Skip && skip.forSeconds > 0 && skip.forSeconds <= 120, skip && `${skip.forSeconds}`);
    skip = await skipOf(Object.assign(new Error('timed out'), { name: 'APIConnectionTimeoutError' }));
    ok('no answer in time is a Skip', skip instanceof Skip && /no answer in 30 s/.test(skip.message), skip && skip.message);
    skip = await skipOf(reply('', {}, { stop_reason: 'refusal', content: [] }));
    ok('a refusal is a Skip, not an answer', skip instanceof Skip && /declin|refus/i.test(skip.message), skip && skip.message);
    skip = await skipOf(reply('   '));
    ok('an empty answer is a Skip', skip instanceof Skip && /nothing/.test(skip.message), skip && skip.message);
    client.script.next = () => reply('half an answ', {}, { stop_reason: 'max_tokens' });
    const cut = await asking();
    ok('an answer cut at the limit says so', /cut off/i.test(cut.text) && cut.text.startsWith('half an answ'), cut.text);

    const before = client.log.create.length;
    client.script.next = () => reply();
    try {
      await asking({ prompt: `look at ${KEY} please` });
      ok('words holding the key itself are not sent', false, 'it answered');
    } catch (error) {
      seen.push(error.message);
      ok('words holding the key itself are not sent', error instanceof Skip && client.log.create.length === before && !error.message.includes(KEY), error.message);
    }
  }
  {
    const { client, provider } = make({}, { file: noKeyFile });
    ok('with no key line it is simply absent', typeof provider.available() === 'string' && /ANTHROPIC_API_KEY/.test(provider.available()), String(provider.available()));
    let skipped = false;
    try {
      await provider.ask({ system: 'S', prompt: 'P', maxMs: 1000, kind: 'explain' });
    } catch (error) {
      skipped = error instanceof Skip;
    }
    ok('and asking it never reaches the client', skipped && client.log.create.length === 0);
    ok('a file that is not there is also absent', typeof claudeProvider({ file: join(base, 'nothing.env'), client }).available() === 'string');
  }

  // ---- the dollars ------------------------------------------------------------------------------------------------
  ok('Sonnet: a million in and a million out is 12 dollars', near(claudeCost('claude-sonnet-5-5', { input_tokens: 1e6, output_tokens: 1e6 }), 12));
  ok('Haiku: 50,000 in and 50,000 out is 3 cents', near(claudeCost('claude-haiku-5-5', { input_tokens: 5e4, output_tokens: 5e4 }), 0.03));
  ok('a batch costs half', near(claudeCost('claude-sonnet-5-5', { input_tokens: 1e6, output_tokens: 1e6 }, { batch: true }), 6));
  ok('a million tokens read from the cache cost 0.10 on Sonnet', near(claudeCost('claude-sonnet-5-5', { cache_read_input_tokens: 1e6 }), 0.1));
  ok('a million tokens written to the cache cost 2.50 on Sonnet (five minutes)', near(claudeCost('claude-sonnet-5-5', { cache_creation_input_tokens: 1e6 }), 2.5));
  ok('Haiku over 100,000 tokens of prompt is on the dearer rate', near(claudeCost('claude-haiku-5-5', { input_tokens: 200_000 }), 0.1), String(claudeCost('claude-haiku-5-5', { input_tokens: 200_000 })));
  ok('a model it has no price for is counted at the dearest, never at nothing', claudeCost('claude-made-up-9', { input_tokens: 1e6, output_tokens: 1e6 }) >= 12);

  const day = new Date().toISOString().slice(0, 10);
  const lines = (...usd) => usd.map((n, i) => ({ at: i === usd.length - 1 ? `${day}T10:00:00Z` : `${CLAUDE_CREDIT.from}T10:00:00Z`, provider: 'claude', ok: true, usd: n }));
  const warned = (rows) => claudeSpendLines(rows).some((line) => /WARNING/.test(line));
  const textSome = claudeSpendLines(lines(10, 5, 0.5)).join('\n');
  ok('the spend line says today and in all, from the lines that carry dollars', /\$0\.50 today/.test(textSome) && /\$15\.50 in all/.test(textSome) && /of \$200\.00/.test(textSome), textSome);
  ok('no warning below 180 dollars', !warned(lines(160, 19.9)), claudeSpendLines(lines(160, 19.9)).join('|'));
  ok('a warning past 180 dollars, naming what is left', warned(lines(160, 20.01)) && /\$(19|20)\.\d\d left/.test(claudeSpendLines(lines(160, 20.01)).join(' ')), claudeSpendLines(lines(160, 20.01)).join('|'));
  const old = [{ at: '2026-12-19T23:52:20Z', provider: 'claude', ok: true, usd: 128.83 }, ...lines(3, 2)];
  ok('what an earlier credit paid for does not count against this one', /\$5\.00 in all \(2 calls\)/.test(claudeSpendLines(old).join('|')), claudeSpendLines(old).join('|'));
  ok('lines with no dollars count for nothing', claudeSpendLines([{ provider: 'gemini', ok: true }, { provider: 'claude', ok: false }]).join('|').includes('$0.00 in all'));

  // ---- the switchboard ---------------------------------------------------------------------------------------------
  const stand = (name, outside, how) => {
    const calls = [];
    return {
      name,
      outside,
      calls,
      available: () => null,
      async ask(request) {
        calls.push(request);
        if (how === 'skip') throw new Skip(`${name} said no`);
        return { text: `${name} answered`, model: `${name}-model`, tokensIn: 100, tokensOut: 20 };
      },
    };
  };
  const rig = (free, script, { secrets = [], caller } = {}) => {
    const oldCaller = process.env.FM_CALLER;
    if (caller === undefined) delete process.env.FM_CALLER;
    else process.env.FM_CALLER = caller;
    const state = makeState(mkdtempSync(join(base, 'state-')));
    const { client, provider } = make(script);
    const names = ['local', 'openrouter', 'groq', 'ollama-cloud', 'gemini'];
    const standIns = names.map((name) => stand(name, name !== 'local', free));
    const sb = makeSwitchboard({ root: ROOT, state, secrets, providers: [...standIns, provider], agyRoute: false });
    if (oldCaller === undefined) delete process.env.FM_CALLER;
    else process.env.FM_CALLER = oldCaller;
    return { sb, state, client, standIns: Object.fromEntries(standIns.map((s) => [s.name, s])) };
  };
  const ledgerText = (state) => (existsSync(state.ledgerFile) ? readFileSync(state.ledgerFile, 'utf8') : '');

  {
    const { sb, state, client } = rig('skip');
    const answer = await sb.ask('explain', { question: 'what is this?', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('when every free provider skips, Claude answers a read (Haiku)', answer.ok && answer.provider === 'claude' && client.log.create.length === 1 && client.log.create[0].params.model === 'claude-haiku-5-5', JSON.stringify(answer));
    const line = state.ledger().find((l) => l.provider === 'claude' && l.ok);
    ok('its ledger line carries dollars and no words', line && near(line.usd, 0.00035) && !ledgerText(state).includes('const a = 1'), JSON.stringify(line));
    ok('and the answer says what it cost', near(answer.usd, 0.00035), String(answer.usd));
    seen.push(ledgerText(state));
  }
  {
    const { sb, client, standIns } = rig('answer');
    const answer = await sb.ask('explain', { question: 'what is this?', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('free first: when a free provider answers, Claude is not asked', answer.ok && answer.provider !== 'claude' && client.log.create.length === 0 && Object.values(standIns).some((s) => s.calls.length > 0), answer.provider);
  }
  {
    const { sb, client } = rig('skip', { next: () => reply('draft', { input_tokens: 2000, output_tokens: 1000 }) });
    const answer = await sb.ask('code', { question: 'write a test', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('a draft (code) is Sonnet\'s, asked first', answer.ok && answer.provider === 'claude' && client.log.create[0].params.model === 'claude-sonnet-5-5' && near(answer.usd, 0.014), `${answer.provider} ${answer.usd}`);
  }
  {
    const { sb, client, standIns } = rig('answer', { next: failure(529, 'overloaded') });
    const answer = await sb.ask('code', { question: 'write a test', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('a draft Claude cannot do is passed on to the free ones', answer.ok && answer.provider !== 'claude' && client.log.create.length === 1 && Object.values(standIns).some((s) => s.calls.length > 0), answer.provider);
  }
  {
    const { sb, client, state } = rig('skip');
    const answer = await sb.ask('explain', { question: 'what is this?', text: 'const a = 1;', privacy: 'local-only' });
    ok('what may not leave the house never reaches Claude', !answer.ok && client.log.create.length === 0 && answer.tried.some((t) => t.provider === 'claude' && /may not leave/.test(t.why)), JSON.stringify(answer.tried));
    seen.push(ledgerText(state));
  }
  {
    const { sb, client, state } = rig('skip', {}, { secrets: [`v-${'k3y'.repeat(6)}`] });
    let refused = false;
    try {
      await sb.ask('explain', { question: 'what is this?', text: `const a = '${KEY}';`, privacy: 'outside-ok' });
    } catch (error) {
      refused = error instanceof Refused && !error.message.includes(KEY);
      seen.push(error.message);
    }
    let envRefused = false;
    try {
      await sb.ask('explain', { question: 'what is this?', text: `const a = 'v-${'k3y'.repeat(6)}';`, privacy: 'outside-ok' });
    } catch (error) {
      envRefused = error instanceof Refused;
    }
    ok('a key-shaped string, or a value from an env file, is refused before any provider, Claude\'s too', refused && envRefused && client.log.create.length === 0);
    seen.push(ledgerText(state));
  }
  {
    const { sb, client } = rig('skip', {}, { caller: 'filler' });
    const answer = await sb.ask('explain', { question: 'what is this?', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('the idle filler\'s own calls never spend the credit', !answer.ok && client.log.create.length === 0, JSON.stringify(answer.tried));
  }
  {
    const { sb, client, state } = rig('skip', { next: failure(401, `bad key ${KEY}`) });
    await sb.ask('explain', { question: 'q', text: 'const a = 1;', privacy: 'outside-ok' });
    const again = await sb.ask('explain', { question: 'q', text: 'const a = 1;', privacy: 'outside-ok' });
    ok('a refused key sets Claude aside: the next ask does not try it', client.log.create.length === 1 && state.blocked('claude') && again.tried.some((t) => t.provider === 'claude' && /skipped until/.test(t.why)), JSON.stringify(state.blocked('claude')));
    seen.push(ledgerText(state), JSON.stringify(again.tried), existsSync(join(state.dir, 'limits.json')) ? readFileSync(join(state.dir, 'limits.json'), 'utf8') : '');
  }
  {
    // review: Claude first, Gemini behind it, Claude's own share not the 10 a day.
    const { sb, client, state, standIns } = rig('answer', { next: () => reply('one problem: line 1', { input_tokens: 5000, output_tokens: 800 }) });
    for (let i = 0; i < 10; i += 1) state.record({ kind: 'review', provider: 'gemini', ok: true });
    for (let i = 0; i < 10; i += 1) state.record({ kind: 'review', provider: 'claude', ok: true });
    let answer = await sb.ask('review', { text: 'diff --git a/x b/x\n-a\n+b', privacy: 'outside-ok' });
    ok('review asks Claude first, on Sonnet, with the reviewer\'s instruction, and past ten a day', answer.ok && answer.provider === 'claude' && /second reviewer/.test(client.log.create[0].params.system) && client.log.create[0].params.model === 'claude-sonnet-5-5' && standIns.gemini.calls.length === 0, JSON.stringify(answer.tried));
    ok('a review claims no saving and carries dollars', state.ledger().filter((l) => l.kind === 'review' && l.provider === 'claude' && l.usd > 0).every((l) => l.savedClaudeTokens === 0) && answer.usd > 0);
    client.script.next = failure(503, 'down');
    answer = await sb.ask('review', { text: 'diff --git a/x b/x\n-a\n+b', privacy: 'outside-ok' });
    ok('when Claude cannot, Gemini still gives its opinion (if it has its share left)', !answer.ok || answer.provider === 'gemini', JSON.stringify(answer.tried));
  }
  {
    const { sb, client, state, standIns } = rig('answer', { next: failure(503, 'down') });
    const answer = await sb.ask('review', { text: 'diff --git a/x b/x\n-a\n+b', privacy: 'outside-ok' });
    ok('review falls back to Gemini when Claude skips', answer.ok && answer.provider === 'gemini' && standIns.gemini.calls.length === 1 && client.log.create.length === 1 && answer.tried.some((t) => t.provider === 'claude'), JSON.stringify(answer.tried));
  }
  {
    // A refused key benches Claude even when the ask is a review (a second look keeps its other models' limits apart).
    const { sb, state } = rig('answer', { next: failure(401, `bad key ${KEY}`) });
    await sb.ask('review', { text: 'diff --git a/x b/x\n-a\n+b', privacy: 'outside-ok' });
    ok('a refused key benches Claude from a review too', !!state.blocked('claude'));
  }
  {
    // The old chain is untouched: a board with no Claude behaves as before.
    const state = makeState(mkdtempSync(join(base, 'state-')));
    const g = stand('gemini', true, 'answer');
    const sb = makeSwitchboard({ root: ROOT, state, secrets: [], providers: [stand('local', false, 'skip'), g], agyRoute: false });
    const answer = await sb.ask('review', { text: 'diff --git a/x b/x\n-a\n+b', privacy: 'outside-ok' });
    ok('without a claude provider the review is Gemini\'s alone, as before', answer.ok && answer.provider === 'gemini' && board.REVIEW_CHAIN.join() === 'gemini');
  }

  // ---- the saved review ------------------------------------------------------------------------------------------
  {
    const dir = join(base, 'reviews');
    const input = { what: 'diff', text: 'diff --git a/x b/x', files: ['app/plain.ts'], left: ['docs/a.md'] };
    const answer = { ok: true, text: 'one problem: line 1', provider: 'claude', model: 'claude-sonnet-5-5', seconds: 4.2, usd: 0.0123, tried: [{ provider: 'gemini', why: 'x' }] };
    const saved = saveReview({ target: 'HEAD~1..HEAD', input, answer, dir, caller: 'claude-rung', root: ROOT });
    const content = saved.file ? readFileSync(saved.file, 'utf8') : '';
    seen.push(content);
    ok('a review is kept as a draft under the reviews folder, with who answered and what it cost', saved.file && saved.file.startsWith(dir) && /DRAFT/.test(content) && /one problem: line 1/.test(content) && /claude-sonnet-5-5/.test(content) && /\$0\.0123/.test(content) && /app\/plain\.ts/.test(content), saved.file);
    ok('the file name says who asked', saved.file && /claude-rung/.test(saved.file));
    const inside = saveReview({ target: 'HEAD', input, answer, dir: join(ROOT, 'Temp', 'reviews-should-not-exist'), caller: 'x', root: ROOT });
    ok('a folder inside the repository is refused, and nothing is written', !inside.file && !existsSync(join(ROOT, 'Temp', 'reviews-should-not-exist')));
  }

  // ---- the batches ------------------------------------------------------------------------------------------------
  {
    const { claudeBatches } = await load('claude-batch.mjs');
    const state = makeState(mkdtempSync(join(base, 'state-')));
    const script = {};
    const client = fakeClient(script);
    const batches = claudeBatches({ state, file: envFile, client, secrets: [], root: ROOT });
    ok('batches can be tried with the key in the env file', batches.available() === null);
    const jobs = [
      { id: 'job-a', kind: 'question', prompt: 'look at file a' },
      { id: 'job-b', kind: 'code', prompt: 'look at file b' },
      { id: 'job-c', kind: 'question', prompt: `look at ${KEY}` },
    ];
    const sent = await batches.submit({ jobs, system: 'SHARED RULES '.repeat(50), label: 'test' });
    const req = client.log.batchCreate[0]?.requests ?? [];
    ok('two jobs go, the one holding a key is refused and never sent', sent.id === 'msgbatch_test1' && req.length === 2 && sent.refused.length === 1 && sent.refused[0].id === 'job-c' && !JSON.stringify(client.log.batchCreate).includes(KEY), JSON.stringify({ n: req.length, refused: sent.refused }));
    ok('each job asks the model for its kind, the shared words first and cached', req[0].params.model === 'claude-haiku-5-5' && req[1].params.model === 'claude-sonnet-5-5' && req.every((r) => Array.isArray(r.params.system) && r.params.system[0].cache_control?.type === 'ephemeral' && r.params.system[0].text.startsWith('SHARED RULES')), JSON.stringify(req[0]?.params?.system?.[0]?.cache_control));
    ok('custom ids are the callers\' ids', req.map((r) => r.custom_id).join() === 'job-a,job-b');
    const record = readFileSync(join(state.dir, 'claude-batches.json'), 'utf8');
    seen.push(record);
    ok('what is kept of a batch is ids and counts, not the words', record.includes('msgbatch_test1') && !record.includes('look at file a') && !record.includes('SHARED RULES'));

    script.batchStatus = 'in_progress';
    const waiting = await batches.collect('msgbatch_test1');
    ok('a batch still running gives nothing yet and is not charged', waiting.done === false && state.ledger().filter((l) => l.kind === 'batch').length === 0);

    script.batchStatus = 'ended';
    const msg = (text, usage) => reply(text, usage);
    // Results come back in any order: they are matched by custom_id.
    script.batchRows = [
      { custom_id: 'job-b', result: { type: 'succeeded', message: msg('B answer', { input_tokens: 2000, output_tokens: 1000, cache_read_input_tokens: 500 }) } },
      { custom_id: 'job-a', result: { type: 'succeeded', message: msg('A answer', { input_tokens: 1000, output_tokens: 500 }) } },
    ];
    const done = await batches.collect('msgbatch_test1');
    ok('results are matched by custom id, not by position', done.done === true && done.results.get('job-a').text === 'A answer' && done.results.get('job-b').text === 'B answer', JSON.stringify([...done.results.keys()]));
    const spent = state.ledger().filter((l) => l.kind === 'batch');
    // job-a: Haiku 1000 in 500 out, half; job-b: Sonnet 2000 in 1000 out + 500 cached, half.
    const want = (1000 * 0.1 + 500 * 0.5) / 1e6 / 2 + ((2000 * 2 + 1000 * 10 + 500 * 0.1) / 1e6) / 2;
    ok('the ledger takes half price for each result', spent.length === 2 && near(spent.reduce((s, l) => s + l.usd, 0), want) && spent.every((l) => l.provider === 'claude' && l.ok), JSON.stringify(spent));
    await batches.collect('msgbatch_test1');
    ok('collecting again does not charge twice', state.ledger().filter((l) => l.kind === 'batch').length === 2);
    seen.push(ledgerText(state));
    for (const file of readdirSync(state.dir, { recursive: true })) {
      const full = join(state.dir, file);
      try {
        seen.push(readFileSync(full, 'utf8'));
      } catch {
        // a folder
      }
    }

    // One that fails or runs out of time is a failed result, never a charge or an answer.
    script.batchRows = [{ custom_id: 'job-x', result: { type: 'errored', error: { type: 'error', error: { type: 'overloaded_error', message: 'x' } } } }];
    const sent2 = await batches.submit({ jobs: [{ id: 'job-x', kind: 'question', prompt: 'x' }], system: 'S', label: 't2' });
    const failedRun = await batches.collect(sent2.id);
    ok('an errored request is reported as failed and costs nothing', failedRun.results.get('job-x').ok === false && state.ledger().filter((l) => l.kind === 'batch' && l.usd > 0).length === 2);
  }

  // ---- the night's bug hunt through a batch -------------------------------------------------------------------------
  {
    const { bugHunt, claudeBatchFor } = await load('nightly.mjs');
    ok('the bug hunt can go through a batch', typeof bugHunt === 'function' && typeof claudeBatchFor === 'function');
    const { claudeBatches } = await load('claude-batch.mjs');
    const state = makeState(mkdtempSync(join(base, 'state-')));
    const script = {};
    const client = fakeClient(script);
    const batch = claudeBatches({ state, file: envFile, client, secrets: [], root: ROOT });
    const sb = makeSwitchboard({ root: ROOT, state, secrets: [], providers: [stand('local', false, 'skip'), claudeProvider({ file: envFile, client })], agyRoute: false });
    const log = (root, ...args) => {
      if (args[0] === 'rev-parse') return 'headsha\n';
      if (args[0] === 'rev-list') return 'basesha\n';
      if (args[0] === 'diff' && args.includes('--name-only')) return 'app/a.ts\napp/b.ts\n';
      if (args[0] === 'diff') return `diff --git a/${args.at(-1)} b/${args.at(-1)}\n-old\n+new\n`;
      if (args[0] === 'show') return 'export const whole = 1;\n';
      return '';
    };
    const now = new Date('2026-12-02T03:00:00Z');
    const first = await bugHunt({ board: sb, root: ROOT, now, log, batch });
    ok('the hunt sends one request per changed file in one batch and goes away', first === true && client.log.batchCreate.length === 1 && client.log.batchCreate[0].requests.length === 2, JSON.stringify(client.log.batchCreate[0]?.requests?.length));
    ok('and nothing local was asked', client.log.create.length === 0);
    script.batchStatus = 'in_progress';
    const waiting = await bugHunt({ board: sb, root: ROOT, now, log, batch });
    ok('while the batch runs the next turn waits (and sends no second batch)', waiting === false && client.log.batchCreate.length === 1);
    script.batchStatus = 'ended';
    script.batchRows = [
      { custom_id: 'app/b.ts', result: { type: 'succeeded', message: reply('NONE') } },
      { custom_id: 'app/a.ts', result: { type: 'succeeded', message: reply('app/a.ts: the loop never ends when the list is empty, because i is not advanced.') } },
    ];
    const last = await bugHunt({ board: sb, root: ROOT, now, log, batch });
    const listed = JSON.parse(readFileSync(join(state.dir, 'bughunt', '2026-12-02.json'), 'utf8')).lines;
    ok('when it has ended the claims are listed and NONE is not', last === true && listed.length === 1 && /never ends/.test(listed[0]), JSON.stringify(listed));
    const done = JSON.parse(readFileSync(join(state.dir, 'bughunt', 'done.json'), 'utf8'));
    ok('the day is marked done up to the commit it read', done.date === '2026-12-02' && done.upto === 'headsha', JSON.stringify(done));
  }

  // ---- the key, in everything --------------------------------------------------------------------------------------
  const everything = seen.join('\n');
  ok('the key is in no message, ledger, limit file, review or batch record', !everything.includes(KEY) && everything.length > 200, `${everything.length} characters looked at`);

  rmSync(base, { recursive: true, force: true });
  console.log(`claude rung: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${String(error.message).replace(KEY, '[key]')}`);
  console.log(`claude rung: ${passed} passed, ${failed + 1} failed`);
  rmSync(base, { recursive: true, force: true });
  process.exit(1);
});
