/*
 * FREE MODELS: the providers. Each is `{ name, outside, available(), ask(request) }`.
 *   available(): null when it can be tried, else why not (no key = simply absent).
 *   ask({ system, prompt, maxMs, estTokens }): `{ text, model, tokensIn, tokensOut }`, or throws `Skip` (try the next one).
 */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gamingPc } from './pc.mjs';

export const LOCAL_MODEL = 'qwen2.5-coder:14b';
const LOCAL_CTX = 12288;
const ANSWER_ROOM = 1500;
const MAX_VRAM_MB = 3000;
const CLOUD_MODELS = ['gpt-oss:120b', 'gpt-oss:20b'];

/** "Not this one, now": `forSeconds` also skips it for later calls. */
export class Skip extends Error {
  constructor(why, forSeconds = 0) {
    super(why);
    this.name = 'Skip';
    this.forSeconds = forSeconds;
  }
}

const messages = (system, prompt) => [{ role: 'system', content: system }, { role: 'user', content: prompt }];

async function post(url, body, headers, maxMs) {
  try {
    return await fetch(url, { method: 'POST', signal: AbortSignal.timeout(maxMs), headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  } catch (error) {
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

/** One job on the graphics card at a time, across every session on SERVER. */
function takeGpu(dir, now = Date.now()) {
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

export function localProvider({ pc = gamingPc, stateDir, model = process.env.FM_LOCAL_MODEL ?? LOCAL_MODEL } = {}) {
  return {
    name: 'local',
    outside: false,
    available: () => null,
    async ask({ system, prompt, maxMs, estTokens }) {
      if (estTokens + ANSWER_ROOM > LOCAL_CTX) throw new Skip(`too long for the local model (about ${estTokens} tokens, it holds ${LOCAL_CTX - ANSWER_ROOM})`);
      const release = takeGpu(stateDir);
      if (!release) throw new Skip('the graphics card is on another question');
      let started = false;
      let tunnel = null;
      try {
        const state = await pc.probe();
        if (!state) throw new Skip('the gaming PC is off, asleep or unreachable', 120);
        if (state.league) throw new Skip('a League match is on', 120);
        if (state.steam) throw new Skip('a Steam game is running', 120);
        // Ollama already up means another job has the card (LOCAL-TAGGING stops it when it ends): leave it alone.
        if (state.ollama) throw new Skip('another job is using the local model', 30);
        if (state.vram > MAX_VRAM_MB) throw new Skip(`the graphics card already holds ${state.vram} MiB`, 120);
        started = await pc.start();
        if (!started) throw new Skip('Ollama did not start on the PC', 120);
        tunnel = await pc.tunnel();
        if (!tunnel) throw new Skip('the tunnel to the PC never answered', 60);
        const response = await post(
          `${tunnel.url}/api/chat`,
          { model, stream: false, keep_alive: '5m', options: { temperature: 0.2, num_ctx: LOCAL_CTX, num_predict: ANSWER_ROOM }, messages: messages(system, prompt) },
          {},
          maxMs,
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
 * Ollama's hosted models, called directly with `OLLAMA_API_KEY`. Their pricing page (read 2026-11-30) has no free tier:
 * an account holds "included" usage (a plan's) and "purchased" credits. Only included usage is ever spent here; paid
 * credits need FM_ALLOW_PAID=1, which is Luke's call.
 */
export function ollamaCloudProvider({ key, base = 'https://ollama.com', allowPaid = process.env.FM_ALLOW_PAID === '1', models = process.env.FM_OLLAMA_CLOUD_MODEL ? [process.env.FM_OLLAMA_CLOUD_MODEL] : CLOUD_MODELS } = {}) {
  const auth = { Authorization: `Bearer ${key}` };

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
    const included = body?.included;
    const left =
      Number(included?.balance_usd) > 0 ||
      (included?.session !== undefined && Number(included.session.remaining_percent) > 0 && Number(included.weekly?.remaining_percent ?? 100) > 0);
    if (!left) throw new Skip('no included (free) usage is left on the account; paid credits are not used', 3600);
  }

  return {
    name: 'ollama-cloud',
    outside: true,
    available: () => (key ? null : 'no OLLAMA_API_KEY in .env.local'),
    async ask({ system, prompt, maxMs }) {
      await mayAsk();
      let last = new Skip('no model of the list is offered', 3600);
      for (const model of models) {
        const response = await post(`${base}/api/chat`, { model, stream: false, ...(model.startsWith('gpt-oss') ? { think: 'low' } : {}), messages: messages(system, prompt) }, auth, maxMs);
        if (response.ok) return { ...(await chatBody(response)), model };
        if (response.status === 429) throw new Skip('rate limited', retryAfter(response, 900));
        if (response.status === 401) throw new Skip('the key was refused', 3600);
        if (response.status === 402) throw new Skip('no usage left', 6 * 3600);
        // This model is not offered to this account: try the next one.
        if (response.status === 403 || response.status === 404) {
          last = new Skip(`${model} is not offered to this account`, 3600);
          continue;
        }
        throw new Skip(`it answered ${response.status}`, 60);
      }
      throw last;
    },
  };
}
