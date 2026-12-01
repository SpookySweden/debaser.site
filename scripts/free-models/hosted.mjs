/*
 * FREE MODELS: Gemini, Groq and OpenRouter, on their free allowances only. Same shape as the providers in providers.mjs.
 * Limits read 2026-11-30:
 *   Gemini     ai.google.dev/gemini-api/docs/pricing: the Flash models are "free of charge" on a project with no billing.
 *   Groq       console.groq.com/docs/rate-limits: 30 requests a minute, 1000 a day, 8000 tokens a minute, 200k a day.
 *   OpenRouter only ids ending ':free' (Luke, 2026-11-30: "Free models, higher limit (Recommended)"): the account's
 *              balance is never spent. The request also says the most it may cost is nothing.
 * Gemini and money (Luke, 2026-11-30: "Keep billing off (Recommended)"): an answer that succeeds says nothing about
 * billing (checked 2026-11-30: no quota headers, only "serviceTier: standard"), so (1) a refusal naming a quota that is
 * not the free tier's, or billing, holds Gemini back until someone deletes gemini-hold.json, and (2) a small daily
 * ceiling of our own bounds what a billed key could ever spend.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Skip } from './providers.mjs';

const MODELS = {
  gemini: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemma-4-31b-it'],
  groq: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'],
  openrouter: ['nvidia/nemotron-3-ultra-550b-a55b:free', 'google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free'],
};
/**
 * `review` (R1201-17), the second opinion, asks these in turn, the newest free one first. gemini-4-hydrogen is on the
 * key's own model list and on Google's free list (2026-12-01); the paid Gemini 4 models are never named here.
 */
export const REVIEW_MODELS = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash'];
const GROQ_MOST = 7500;
const ANSWER_ROOM = 2000;
export const GEMINI_DAY = { requests: 60, tokensIn: 400_000 };
/**
 * OpenRouter's ':free' models: 1,000 requests a day for this account, as its own key endpoint (api/v1/key,
 * free_model_daily_requests.limit) answered on 2026-11-30 23:3xZ; the key's credit limit is 0, so nothing can be spent.
 * Every request sent counts, a refused one too (whether OpenRouter counts those is not published).
 */
export const OPENROUTER_DAY = { requests: 1000 };

/** What in a refusal shows the project is not on the free tier, or null. */
export function paidSign(text) {
  const quotas = [...text.matchAll(/"quotaId":\s*"([^"]+)"/g)].map((match) => match[1]);
  // The free tier's own refusals also say "check your plan and billing details": the quota's name decides.
  if (quotas.length) {
    const other = quotas.find((id) => !/FreeTier/i.test(id));
    return other ? `a quota that is not the free tier's (${other})` : null;
  }
  return /billing|spending|prepay|paid tier/i.test(text) ? 'a refusal that mentions billing' : null;
}

function moneyGuard(stateDir, most) {
  const memory = {};
  const read = (file) => {
    if (!stateDir) return memory[file] ?? null;
    try {
      return JSON.parse(readFileSync(join(stateDir, file), 'utf8'));
    } catch {
      return null;
    }
  };
  const write = (file, value) => {
    memory[file] = value;
    if (!stateDir) return;
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(join(stateDir, file), JSON.stringify(value));
  };
  const today = () => {
    const day = new Date().toISOString().slice(0, 10);
    const kept = read('gemini-day.json');
    return kept?.day === day ? kept : { day, requests: 0, tokensIn: 0 };
  };
  return {
    held() {
      const hold = read('gemini-hold.json');
      return hold ? `held back since ${hold.at}: ${hold.why}. Check billing in AI Studio, then delete gemini-hold.json` : null;
    },
    before(estTokens) {
      const spent = today();
      if (spent.requests >= most.requests || spent.tokensIn + estTokens > most.tokensIn) throw new Skip('our own daily ceiling for it is reached', 3600);
    },
    used(answer) {
      const spent = today();
      write('gemini-day.json', { day: spent.day, requests: spent.requests + 1, tokensIn: spent.tokensIn + answer.tokensIn });
    },
    refused(text) {
      const why = paidSign(text);
      if (!why) return;
      write('gemini-hold.json', { at: new Date().toISOString(), why });
      throw new Skip(`held back: ${why}`, 6 * 3600);
    },
  };
}

/*
 * Benches, one per MODEL (R1130-75 step 1): a rate limit on one model sets that model aside until it lifts, and the
 * host's other models keep working. The switchboard sets the whole host aside only when every model is benched, and only
 * until the first one comes back. Kept in benches.json beside limits.json, so every session sees them.
 */
function benches(stateDir, host) {
  const memory = {};
  const file = stateDir ? join(stateDir, 'benches.json') : null;
  const read = () => {
    if (!file) return memory;
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return {};
    }
  };
  return {
    /** Seconds left on the model's bench, or 0. */
    left(model, now = Date.now()) {
      const until = read()[`${host}|${model}`]?.until ?? 0;
      return until > now ? Math.ceil((until - now) / 1000) : 0;
    },
    bench(model, seconds, why) {
      const all = read();
      const now = Date.now();
      for (const [key, value] of Object.entries(all)) if (!(value.until > now)) delete all[key];
      all[`${host}|${model}`] = { until: now + Math.max(1, seconds) * 1000, why };
      if (!file) return Object.assign(memory, all);
      try {
        mkdirSync(stateDir, { recursive: true });
        writeFileSync(file, JSON.stringify(all, null, 2));
      } catch {
        // Not worth failing a call over.
      }
    },
  };
}

/** Requests sent today (UTC) to one host, in <host>-requests.json; past `most` nothing more is sent until midnight UTC. */
function dayCounter(stateDir, host, most) {
  const memory = {};
  const file = stateDir ? join(stateDir, `${host}-requests.json`) : null;
  const today = () => {
    const day = new Date().toISOString().slice(0, 10);
    let kept = memory.value ?? null;
    if (file) {
      try {
        kept = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        kept = null;
      }
    }
    return kept?.day === day ? kept : { day, requests: 0 };
  };
  return {
    before() {
      if (!most || today().requests < most) return;
      const midnight = new Date();
      midnight.setUTCHours(24, 0, 0, 0);
      throw new Skip(`its free day is used (${most} requests)`, Math.ceil((midnight.getTime() - Date.now()) / 1000));
    },
    sent() {
      const value = { ...today() };
      value.requests += 1;
      memory.value = value;
      if (!file) return;
      try {
        mkdirSync(stateDir, { recursive: true });
        writeFileSync(file, JSON.stringify(value));
      } catch {
        // Not worth failing a call over.
      }
    },
  };
}

/** Seconds until a refusal lifts: the header, or what the body says, else `fallback`. */
function liftsIn(response, body, fallback) {
  const header = Number(response.headers.get('retry-after'));
  if (Number.isFinite(header) && header > 0) return Math.min(header, 86_400);
  const said = /"retryDelay":\s*"(\d+)(?:\.\d+)?s"/.exec(body) ?? /try again in (\d+)(?:\.\d+)?s/i.exec(body);
  return said ? Math.max(Number(said[1]), 5) : fallback;
}

async function call(url, headers, body, maxMs, signal) {
  try {
    const response = await fetch(url, { method: 'POST', signal: signal ? AbortSignal.any([AbortSignal.timeout(maxMs), signal]) : AbortSignal.timeout(maxMs), headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    return { response, text: await response.text() };
  } catch (error) {
    if (signal?.aborted) throw new Skip('called off: the other answered first');
    if (error?.name === 'TimeoutError') throw new Skip(`no answer in ${Math.round(maxMs / 1000)} s`);
    throw new Skip('could not be reached', 60);
  }
}

/** Tries each model in turn: a model that is gone, refused or over its own limit gives way to the next. */
function hosted({ name, keyName, key, models, request, read, most, guard, stateDir, dayRequests }) {
  const bench = benches(stateDir, name);
  const counter = dayCounter(stateDir, name, dayRequests);
  return {
    name,
    outside: true,
    available: () => (key ? (guard?.held() ?? null) : `no ${keyName} in .env.local`),
    /** Whether an ask this size fits the host's free limit at all (Groq: about 5,500 tokens), so it can be passed over unasked. */
    fits: (estTokens) => !most || estTokens + ANSWER_ROOM <= most,
    async ask({ system, prompt, maxMs, estTokens, signal }) {
      if (most && estTokens + ANSWER_ROOM > most) throw new Skip(`too long for its free limit (about ${estTokens} tokens, it takes ${most - ANSWER_ROOM})`);
      const hold = guard?.held();
      if (hold) throw new Skip(hold, 3600);
      let last = new Skip('no model of the list answered', 600);
      const until = Date.now() + maxMs;
      const benched = models.map((model) => bench.left(model));
      if (models.length && benched.every((seconds) => seconds > 0)) throw new Skip('every model is rate limited', Math.min(...benched));
      const open = models.filter((_, index) => !benched[index]);
      for (const [index, model] of open.entries()) {
        // A model that hangs must not spend the whole job's time: each gets a share of what is left.
        const left = until - Date.now();
        if (left < 1000) break;
        if (signal?.aborted) throw new Skip('called off: the other answered first');
        guard?.before(estTokens);
        counter.before();
        const { url, headers, body } = request(model, system, prompt);
        counter.sent();
        let reply;
        try {
          reply = await call(url, headers, body, Math.ceil(left / Math.min(3, open.length - index)), signal);
        } catch (error) {
          if (signal?.aborted) throw error;
          last = error;
          continue;
        }
        const { response, text } = reply;
        if (response.ok) {
          let answer = null;
          try {
            answer = read(JSON.parse(text));
          } catch {
            answer = null;
          }
          if (answer?.text) {
            guard?.used(answer);
            return { ...answer, model };
          }
          last = new Skip(`${model} answered nothing`);
          continue;
        }
        // A server's own trouble (5xx) says nothing about the account.
        if (response.status < 500) guard?.refused(text);
        if (response.status === 401) throw new Skip('the key was refused', 3600);
        if (response.status === 402) throw new Skip('no free usage left', 6 * 3600);
        if (response.status === 429) {
          // This model only: the others of the host are still asked, now and in later calls.
          const seconds = liftsIn(response, text, 900);
          bench.bench(model, seconds, 'rate limited');
          last = new Skip('rate limited', Math.min(seconds, 60));
        } else if ([400, 403, 404, 413].includes(response.status)) last = new Skip(`${model} refused the request (${response.status})`, 600);
        else last = new Skip(`it answered ${response.status}`, 60);
      }
      // Every model now benched: the host waits only until the first comes back.
      const now = models.map((model) => bench.left(model));
      if (models.length && now.every((seconds) => seconds > 0)) throw new Skip('rate limited', Math.min(...now));
      throw last;
    },
  };
}

/** The OpenAI-shaped chat both Groq and OpenRouter speak. */
const chat = (body) => ({
  text: String(body.choices?.[0]?.message?.content ?? '').trim(),
  tokensIn: Number(body.usage?.prompt_tokens) || 0,
  tokensOut: Number(body.usage?.completion_tokens) || 0,
});
const turns = (system, prompt) => [{ role: 'system', content: system }, { role: 'user', content: prompt }];

export function geminiProvider({ key, base = 'https://generativelanguage.googleapis.com', models = MODELS.gemini, stateDir, day = GEMINI_DAY } = {}) {
  return hosted({
    guard: moneyGuard(stateDir, day),
    stateDir,
    name: 'gemini',
    keyName: 'GEMINI_API_KEY',
    key,
    models,
    request: (model, system, prompt) => ({
      url: `${base}/v1beta/models/${model}:generateContent`,
      headers: { 'x-goog-api-key': key },
      // Gemma takes no separate instruction: it goes in front of the question.
      body: model.startsWith('gemma') ? { contents: [{ role: 'user', parts: [{ text: `${system}\n\n${prompt}` }] }] } : { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }] },
    }),
    read: (body) => ({
      text: (body.candidates?.[0]?.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('').trim(),
      tokensIn: Number(body.usageMetadata?.promptTokenCount) || 0,
      tokensOut: Number(body.usageMetadata?.candidatesTokenCount) || 0,
    }),
  });
}

export function groqProvider({ key, base = 'https://api.groq.com', models = MODELS.groq, stateDir } = {}) {
  return hosted({
    stateDir,
    name: 'groq',
    keyName: 'GROQ_API_KEY',
    key,
    models,
    most: GROQ_MOST,
    request: (model, system, prompt) => ({
      url: `${base}/openai/v1/chat/completions`,
      headers: { Authorization: `Bearer ${key}` },
      body: { model, messages: turns(system, prompt), max_completion_tokens: ANSWER_ROOM, ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}) },
    }),
    read: chat,
  });
}

export function openRouterProvider({ key, base = 'https://openrouter.ai', models = MODELS.openrouter, stateDir, day = OPENROUTER_DAY } = {}) {
  return hosted({
    stateDir,
    dayRequests: day.requests,
    name: 'openrouter',
    keyName: 'OPENROUTER_API_KEY',
    key,
    // Whatever a caller puts in the list, only free ids are ever asked.
    models: models.filter((model) => model.endsWith(':free')),
    request: (model, system, prompt) => ({
      url: `${base}/api/v1/chat/completions`,
      headers: { Authorization: `Bearer ${key}` },
      body: { model, messages: turns(system, prompt), provider: { max_price: { prompt: 0, completion: 0 } } },
    }),
    read: chat,
  });
}
