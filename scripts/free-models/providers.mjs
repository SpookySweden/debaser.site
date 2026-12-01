/*
 * FREE MODELS: the providers. Each is `{ name, outside, available(), ask(request) }`.
 *   available(): null when it can be tried, else why not (no key = simply absent).
 *   ask({ system, prompt, maxMs, estTokens }): `{ text, model, tokensIn, tokensOut }`, or throws `Skip` (try the next one).
 */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gamingPc } from './pc.mjs';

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
        // With the GPU guard running (step 2) Ollama is its to start and stop; the guard says whether the card is ours.
        const guard = state.guard && state.guard.age < 20 ? state.guard.state : null;
        if (guard === 'paused-for-game') throw new Skip('a game is on', 60);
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
        return { ...(await chatBody(response)), model };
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
