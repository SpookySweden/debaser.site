/*
 * FREE MODELS: the providers. Each is `{ name, outside, available(), ask(request) }`.
 *   available(): null when it can be tried, else why not (no key = simply absent).
 *   ask({ system, prompt, maxMs, estTokens }): `{ text, model, tokensIn, tokensOut }`, or throws `Skip` (try the next one).
 */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cardTooHot, gamingPc } from './pc.mjs';

export const LOCAL_MODEL = 'gemma4:12b';
const LOCAL_CTX = 12288;
const ANSWER_ROOM = 1500;
const MAX_VRAM_MB = 3000;
// Tried in this order. Ollama does not publish which models its free plan covers, so the account itself says: a model it
// turns down is remembered and passed over.
const CLOUD_MODELS = ['gpt-oss:120b', 'gemma4:31b', 'nemotron-3-super', 'gpt-oss:20b', 'glm-5.3-flash', 'deepseek-v4.1-flash', 'minimax-m3.1-flash', 'mimo-v2.6-flash'];

/** "Not this one, now": `forSeconds` also skips it for later calls. */
export class Skip extends Error {
  constructor(why, forSeconds = 0) {
    super(why);
    this.name = 'Skip';
    this.forSeconds = forSeconds;
  }
}

const messages = (system, prompt) => [{ role: 'system', content: system }, { role: 'user', content: prompt }];

/** `signal`: the switchboard's race (R1130-75 step 4) calls the slower of two off once the other has answered. */
async function post(url, body, headers, maxMs, signal) {
  try {
    return await fetch(url, { method: 'POST', signal: signal ? AbortSignal.any([AbortSignal.timeout(maxMs), signal]) : AbortSignal.timeout(maxMs), headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  } catch (error) {
    if (signal?.aborted) throw new Skip('called off: the other answered first');
    if (error?.name === 'TimeoutError') throw new Skip(`no answer in ${Math.round(maxMs / 1000)} s`);
    throw new Skip('could not be reached', 60);
  }
}

async function chatBody(response) {
  const body = await response.json().catch(() => null);
  const text = String(body?.message?.content ?? '').trim();
  if (!text) throw new Skip('it answered nothing');
  return { text, tokensIn: Number(body.prompt_eval_count) || 0, tokensOut: Number(body.eval_count) || 0 };
}

/** Waits up to `waitMs` for the card, so one short question does not lose its turn to another. */
async function waitForGpu(dir, waitMs, signal) {
  const until = Date.now() + waitMs;
  for (;;) {
    // Called off (the race's other answer came first): stop waiting at once.
    if (signal?.aborted) return null;
    const release = takeGpu(dir);
    if (release || Date.now() >= until) return release;
    await new Promise((done) => setTimeout(done, 1000));
  }
}

/** One job on the graphics card at a time, across every session on SERVER. */
export function takeGpu(dir, now = Date.now()) {
  const lock = join(dir, 'gpu.lock');
  if (existsSync(lock)) {
    let held = false;
    try {
      const { pid } = JSON.parse(readFileSync(lock, 'utf8'));
      process.kill(pid, 0);
      held = now - statSync(lock).mtimeMs < 10 * 60_000;
    } catch {
      held = false;
    }
    if (held) return null;
    rmSync(lock, { force: true });
  }
  try {
    writeFileSync(lock, JSON.stringify({ pid: process.pid }), { flag: 'wx' });
  } catch {
    return null;
  }
  return () => rmSync(lock, { force: true });
}

/** The model the bake-off kept (`local-model.json` in the state folder), else the first one installed. */
export function localModel(stateDir) {
  if (process.env.FM_LOCAL_MODEL) return process.env.FM_LOCAL_MODEL;
  try {
    return JSON.parse(readFileSync(join(stateDir, 'local-model.json'), 'utf8')).model || LOCAL_MODEL;
  } catch {
    return LOCAL_MODEL;
  }
}

export function localProvider({ pc = gamingPc, stateDir, model = localModel(stateDir), gpuWaitMs = 45_000 } = {}) {
  return {
    name: 'local',
    outside: false,
    available: () => null,
    async ask({ system, prompt, maxMs, estTokens, signal }) {
      if (estTokens + ANSWER_ROOM > LOCAL_CTX) throw new Skip(`too long for the local model (about ${estTokens} tokens, it holds ${LOCAL_CTX - ANSWER_ROOM})`);
      const release = await waitForGpu(stateDir, gpuWaitMs, signal);
      if (signal?.aborted) {
        release?.();
        throw new Skip('called off: the other answered first');
      }
      if (!release) throw new Skip('the graphics card is on another question');
      let started = false;
      let tunnel = null;
      try {
        const state = await pc.probe();
        // Not worth starting Ollama on the PC for an answer nobody wants any more.
        if (signal?.aborted) throw new Skip('called off: the other answered first');
        if (!state) throw new Skip('the gaming PC is off, asleep or unreachable', 120);
        if (state.league) throw new Skip('a League match is on', 120);
        if (state.steam) throw new Skip('a Steam game is running', 120);
        // Luke 2026-12-18: Crimson Desert (a Steam game, but named here so it counts however it was started) and Hearthstone pause the PC's work like a League match; the League client alone does not.
        if (state.crimson) throw new Skip('Crimson Desert is running', 120);
        if (state.hearth) throw new Skip('Hearthstone is running', 120);
        // With the GPU guard running (step 2) Ollama is its to start and stop; the guard says whether the card is ours.
        const guard = state.guard && state.guard.age < 20 ? state.guard.state : null;
        if (guard === 'paused-for-game') throw new Skip('a game is on', 60);
        // The card's heat (2026-12-04): the guard's own pause, or, guard or not, the card read by the probe.
        if (guard === 'paused-for-heat') throw new Skip('the graphics card on the PC is too hot', 300);
        const hot = cardTooHot(state);
        if (hot) throw new Skip(hot, 300);
        if (guard === 'off') throw new Skip('free-models.off is set on the PC', 300);
        if (guard === 'lent') throw new Skip('another job is using the local model', 30);
        if (guard) {
          if (!state.ollama) throw new Skip('Ollama is just starting on the PC', 15);
        } else {
          // No guard: Ollama already up means another job has the card (LOCAL-TAGGING stops it when it ends): leave it.
          if (state.ollama) throw new Skip('another job is using the local model', 30);
          if (state.vram > MAX_VRAM_MB) throw new Skip(`the graphics card already holds ${state.vram} MiB`, 120);
          started = await pc.start();
          if (!started) throw new Skip('Ollama did not start on the PC', 120);
        }
        tunnel = await pc.tunnel();
        if (signal?.aborted) throw new Skip('called off: the other answered first');
        if (!tunnel) throw new Skip('the tunnel to the PC never answered', 60);
        const response = await post(
          `${tunnel.url}/api/chat`,
          // The newer models "think" out loud first, which takes minutes on this card: switched off where it exists.
          { model, stream: false, keep_alive: '5m', ...(/^(qwen3|gemma4|deepseek|nemotron)/.test(model) ? { think: false } : {}), options: { temperature: 0.2, num_ctx: LOCAL_CTX, num_predict: ANSWER_ROOM }, messages: messages(system, prompt) },
          {},
          maxMs,
          signal,
        );
        if (!response.ok) throw new Skip(`the local model answered ${response.status}`, 60);
        // The card's heat as the probe read it before the answer, for the ledger line (2026-12-04).
        return { ...(await chatBody(response)), model, ...(typeof state.gpuTemp === 'number' ? { gpu: { temp: state.gpuTemp, fan: state.gpuFan ?? null } } : {}) };
      } finally {
        if (tunnel) tunnel.close();
        if (started) await pc.stop();
        release();
      }
    },
  };
}

/** Seconds a refusal says to wait. */
const retryAfter = (response, fallback) => {
  const value = Number(response.headers.get('retry-after'));
  return Number.isFinite(value) && value > 0 ? Math.min(value, 86_400) : fallback;
};

/**
 * Ollama's hosted models, called directly with `OLLAMA_API_KEY`. The free plan includes a small monthly amount of usage
 * for "starter models" (ollama.com/blog/transparent-pricing, 2026-08-31; Luke, 2026-11-30: "please use those free cloud
 * hosted ones"). Only that included usage is spent: an account holding purchased credit is left alone, because a call
 * could draw on it, unless FM_ALLOW_PAID=1 (Luke's call). What each model answered is kept in `ollama-models.json`.
 */
export function ollamaCloudProvider({ key, base = 'https://ollama.com', stateDir, allowPaid = process.env.FM_ALLOW_PAID === '1', models = process.env.FM_OLLAMA_CLOUD_MODEL ? [process.env.FM_OLLAMA_CLOUD_MODEL] : CLOUD_MODELS } = {}) {
  const auth = { Authorization: `Bearer ${key}` };
  const file = stateDir ? join(stateDir, 'ollama-models.json') : null;
  let seen = { answered: [], refused: {} };
  try {
    seen = { ...seen, ...JSON.parse(readFileSync(file, 'utf8')) };
  } catch {
    // nothing kept yet
  }
  const remember = (model, ok) => {
    seen.answered = ok ? [...new Set([...seen.answered, model])] : seen.answered.filter((m) => m !== model);
    if (ok) delete seen.refused[model];
    else seen.refused[model] = Date.now() + 24 * 3600_000;
    if (file) writeFileSync(file, JSON.stringify(seen));
  };
  /** The ones that have answered before come first; one turned down in the last day is left out. */
  const order = () => [...models.filter((m) => seen.answered.includes(m)), ...models.filter((m) => !seen.answered.includes(m) && !(seen.refused[m] > Date.now()))];

  async function mayAsk() {
    if (allowPaid) return;
    let response;
    try {
      response = await fetch(`${base}/api/balance`, { headers: auth, signal: AbortSignal.timeout(8000) });
    } catch {
      throw new Skip('its balance could not be read, so nothing was spent', 60);
    }
    if (response.status === 401 || response.status === 403) throw new Skip('the key was refused', 3600);
    if (response.status === 429) throw new Skip('rate limited', retryAfter(response, 120));
    const body = response.ok ? await response.json().catch(() => null) : null;
    if (!body) throw new Skip('its balance could not be read, so nothing was spent', 300);
    if (Number(body.purchased?.balance_usd) > 0) throw new Skip('the account holds paid credit, which a call could draw on: not used', 3600);
    const included = body.included;
    const left =
      Number(included?.balance_usd) > 0 ||
      (included?.session !== undefined && Number(included.session.remaining_percent) > 0 && Number(included.weekly?.remaining_percent ?? 100) > 0);
    if (left) return;
    // Back off until it fills again, looking at least once a day.
    const until = Date.parse(included?.period?.until ?? included?.weekly?.resets_at ?? '');
    const wait = Number.isFinite(until) ? Math.min(Math.max((until - Date.now()) / 1000, 3600), 86_400) : 3600;
    throw new Skip(Number(included?.allowance_usd) === 0 ? 'the account has no free allowance (looked again later)' : 'the free usage is used up until it resets', Math.round(wait));
  }

  async function chat(model, system, prompt, maxMs) {
    const response = await post(`${base}/api/chat`, { model, stream: false, ...(model.startsWith('gpt-oss') ? { think: 'low' } : {}), messages: messages(system, prompt) }, auth, maxMs);
    if (response.ok) return { ...(await chatBody(response)), model };
    if (response.status === 429) throw new Skip('rate limited', retryAfter(response, 900));
    if (response.status === 401) throw new Skip('the key was refused', 3600);
    // Not one the free plan covers (or not offered at all): the caller tries the next.
    if ([402, 403, 404].includes(response.status)) return { turnedDown: response.status };
    throw new Skip(`it answered ${response.status}`, 60);
  }

  return {
    name: 'ollama-cloud',
    outside: true,
    available: () => (key ? null : 'no OLLAMA_API_KEY in .env.local'),
    async ask({ system, prompt, maxMs }) {
      await mayAsk();
      for (const model of order()) {
        const answer = await chat(model, system, prompt, maxMs);
        remember(model, !answer.turnedDown);
        if (!answer.turnedDown) return answer;
      }
      throw new Skip('the free plan turned down every model on the list', 3600);
    },
    /** One tiny request to each model: which of them the free plan covers. `[{ model, answered, why }]` */
    async probe() {
      const found = [];
      for (const model of models) {
        try {
          await mayAsk();
          const answer = await chat(model, 'Answer with one word.', 'Reply with the word OK.', 60_000);
          remember(model, !answer.turnedDown);
          found.push({ model, answered: !answer.turnedDown, why: answer.turnedDown ? `turned down (${answer.turnedDown})` : 'answered' });
        } catch (error) {
          if (!(error instanceof Skip)) throw error;
          found.push({ model, answered: false, why: error.message });
          if (/used up|no free allowance|paid credit|key was refused|balance/.test(error.message)) break;
        }
      }
      return found;
    },
  };
}

/*
 * THE CLAUDE RUNG (R1202-09; Luke, 2026-12-02: "use every single one of these credits"): his Anthropic API credit,
 * $131.75, gone on 30 Dec 2026. It pays for calls made here with the key, not for Claude Code sessions. It sits behind the
 * free providers for reading (so it answers when they Skip, time out or decline: never a wait or a retry loop), first for
 * drafts and reviews where quality matters. Haiku reads, Sonnet writes. The key lives in site.env and is read at the moment
 * of a call: it is never held in a message, a ledger line, a file or an error.
 */
export const CLAUDE_MODELS = { read: 'claude-haiku-5-5', write: 'claude-sonnet-5-5' };
export const CLAUDE_ENV_FILE = 'G:\\DEBASER-HOST\\site.env';
/** The kinds of job that go to Sonnet; every other kind (explain, summarise, question) is a read for Haiku. */
const WRITING = new Set(['code', 'review', 'gemini', 'plan']);
export const claudeModelFor = (kind) => (WRITING.has(kind) ? CLAUDE_MODELS.write : CLAUDE_MODELS.read);
/** How hard it thinks: a read stays cheap, a review gets the model's full care. Thinking tokens bill as output. */
const effortFor = (kind) => (kind === 'review' || kind === 'gemini' || kind === 'plan' ? 'high' : kind === 'code' ? 'medium' : 'low');
/**
 * The answer room, thinking included. At high effort on a long diff the thinking alone passed 16,000 (2026-12-06: an 80,000-token
 * review spent its 16,000 thinking and was cut off after one line, $0.32 for nothing), so the high-effort kinds get 32,000.
 * Over the SDK's non-streaming limit, which it only enforces when no timeout is given: the provider always gives one.
 */
const maxTokensFor = (kind) => (effortFor(kind) === 'high' ? CLAUDE_HIGH_ROOM : WRITING.has(kind) ? 16_000 : 8_000);
export const CLAUDE_HIGH_ROOM = 32_000;

/** The model, answer room and thinking effort for a kind of job: shared by the one-by-one provider and the batches. */
export const claudeParamsFor = (kind, models = CLAUDE_MODELS) => ({ model: WRITING.has(kind) ? models.write : models.read, max_tokens: maxTokensFor(kind), output_config: { effort: effortFor(kind) } });

/**
 * Dollars per million tokens, the Claude API skill's table of 2026-12-02. `cacheRead` is what a token read from the cache
 * costs; a token written to it costs `cacheWrite`x the input price (1.25x for five minutes, 2x for an hour). Haiku's
 * dearer rate is for prompts over `longFrom` tokens. Haiku's cache read is not in the table: counted at a tenth (dearer than
 * the others' twentieth), so the ledger never under-counts.
 */
export const CLAUDE_PRICES = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, longFrom: 100_000, longInput: 0.5, longOutput: 2.5 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2 },
};

/** Dollars for one answer's `usage`; a model with no price here is counted at the dearest, never at nothing. */
export function claudeCost(model, usage = {}, { batch = false, cacheWrite = 1.25 } = {}) {
  const price = CLAUDE_PRICES[model] ?? CLAUDE_PRICES['claude-opus-5-5'];
  const plain = Number(usage.input_tokens) || 0;
  const read = Number(usage.cache_read_input_tokens) || 0;
  const wrote = Number(usage.cache_creation_input_tokens) || 0;
  const long = price.longFrom !== undefined && plain + read + wrote > price.longFrom;
  const input = long ? price.longInput : price.input;
  const output = long ? price.longOutput : price.output;
  const sum = plain * input + wrote * input * cacheWrite + read * price.cacheRead + (Number(usage.output_tokens) || 0) * output;
  return (sum / 1e6) * (batch ? 0.5 : 1);
}

/** The ANTHROPIC_API_KEY line of site.env (the way leaguebot-advice-batch.mjs reads it), or ''. Never printed. */
export function readClaudeKey(file = process.env.FM_CLAUDE_ENV || CLAUDE_ENV_FILE) {
  try {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*ANTHROPIC_API_KEY\s*=\s*(.*?)\s*$/.exec(line);
      if (match) return match[1].replace(/^["']|["']$/g, '').trim();
    }
  } catch {
    // no file: no key
  }
  return '';
}

/** The SDK's client, built only when a call is made. The address and the key are fixed here, so no environment variable redirects the key. */
export async function claudeClient(key) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  return new Anthropic({ apiKey: key, authToken: null, baseURL: 'https://api.anthropic.com', maxRetries: 0 });
}

/** What an SDK error means for the chain. Says nothing of the error's own words: they could carry the key. */
export function claudeSkip(error, maxMs, signal) {
  if (error instanceof Skip) return error;
  if (signal?.aborted || error?.name === 'APIUserAbortError') return new Skip('called off: the other answered first');
  if (error?.name === 'APIConnectionTimeoutError' || error?.name === 'TimeoutError') return new Skip(`no answer in ${Math.round(maxMs / 1000)} s`);
  const status = Number(error?.status);
  if (status === 401 || status === 403) return new Skip('the key was refused', 3600);
  if (status === 402 || /credit balance|billing|payment/i.test(String(error?.message))) return new Skip('the credit is used up or not usable', 3600);
  if (status === 429) return new Skip('rate limited', retryAfter({ headers: { get: (name) => error?.headers?.get?.(name) ?? null } }, 120));
  if (status >= 500) return new Skip(`it answered ${status}`, 60);
  if (Number.isFinite(status) && status > 0) return new Skip(`it answered ${status}`, status === 400 ? 0 : 60);
  return new Skip('could not be reached', 60);
}

/** The text of an answer, or a Skip for a refusal or nothing. `max_tokens`: the words so far, said to be cut. */
export function claudeText(response) {
  if (response?.stop_reason === 'refusal') throw new Skip('it declined this one');
  const text = (response?.content ?? []).filter((block) => block.type === 'text').map((block) => block.text).join('').trim();
  if (!text) throw new Skip('it answered nothing');
  return response.stop_reason === 'max_tokens' ? `${text}\n\n[cut off at the answer limit]` : text;
}

/**
 * `client`: a stand-in for the SDK's, for the check. `file`: the env file holding the key (site.env).
 * Throws `Skip` for a refused key (an hour), a rate limit (as long as it says), an empty credit (an hour), a refusal,
 * a timeout or a server in trouble; the chain carries on without it.
 */
export function claudeProvider({ file, client, models = CLAUDE_MODELS } = {}) {
  const key = () => readClaudeKey(file);
  return {
    name: 'claude',
    outside: true,
    available: () => (key() ? null : 'no ANTHROPIC_API_KEY in site.env'),
    async ask({ system, prompt, maxMs, signal, kind = 'question' }) {
      const secret = key();
      if (!secret) throw new Skip('no ANTHROPIC_API_KEY in site.env', 3600);
      if (prompt.includes(secret) || system.includes(secret)) throw new Skip('the words held the key itself: not sent');
      const params = claudeParamsFor(kind, models);
      const { model } = params;
      let response;
      try {
        const api = client ?? (await claudeClient(secret));
        response = await api.messages.create(
          { ...params, system, messages: [{ role: 'user', content: prompt }] },
          { timeout: maxMs, maxRetries: 0, ...(signal ? { signal } : {}) },
        );
      } catch (error) {
        throw claudeSkip(error, maxMs, signal);
      }
      const text = claudeText(response);
      const usage = response.usage ?? {};
      const tokensIn = (Number(usage.input_tokens) || 0) + (Number(usage.cache_read_input_tokens) || 0) + (Number(usage.cache_creation_input_tokens) || 0);
      return { text, model, tokensIn, tokensOut: Number(usage.output_tokens) || 0, usd: claudeCost(model, usage) };
    },
  };
}
