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
function hosted({ name, keyName, key, models, modelsFor, request, read, most, guard, stateDir, dayRequests }) {
  const bench = benches(stateDir, name);
  const counter = dayCounter(stateDir, name, dayRequests);
  return {
    name,
    outside: true,
    available: () => (key ? (guard?.held() ?? null) : `no ${keyName} in .env.local`),
    /** Whether an ask this size fits the host's free limit at all (Groq: about 5,500 tokens), so it can be passed over unasked. */
    fits: (estTokens) => !most || estTokens + ANSWER_ROOM <= most,
    async ask({ system, prompt, maxMs, estTokens, signal, kind }) {
      if (most && estTokens + ANSWER_ROOM > most) throw new Skip(`too long for its free limit (about ${estTokens} tokens, it takes ${most - ANSWER_ROOM})`);
      const hold = guard?.held();
      if (hold) throw new Skip(hold, 3600);
      let last = new Skip('no model of the list answered', 600);
      const until = Date.now() + maxMs;
      // R1204-27: a host may keep some of its models for some kinds of job (Cloudflare's DeepSeek distill: second opinions only).
      const use = modelsFor ? modelsFor(kind) : models;
      if (use.length === 0) throw new Skip('it has no model for this kind of job');
      const benched = use.map((model) => bench.left(model));
      if (use.length && benched.every((seconds) => seconds > 0)) throw new Skip('every model is rate limited', Math.min(...benched));
      const open = use.filter((_, index) => !benched[index]);
      for (const [index, model] of open.entries()) {
        // A model that hangs must not spend the whole job's time: each gets a share of what is left.
        const left = until - Date.now();
        if (left < 1000) break;
        if (signal?.aborted) throw new Skip('called off: the other answered first');
        guard?.before(estTokens, model);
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
            guard?.used({ ...answer, model });
            return { ...answer, model };
          }
          last = new Skip(`${model} answered nothing`);
          continue;
        }
        // A server's own trouble (5xx) says nothing about the account.
        if (response.status < 500) guard?.refused(text, response.status);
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
      const now = use.map((model) => bench.left(model));
      if (use.length && now.every((seconds) => seconds > 0)) throw new Skip('rate limited', Math.min(...now));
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
    // The `gpt` second opinion is OpenAI's gpt-oss only (R1204-27): never the Qwen behind it.
    modelsFor: (kind) => (kind === 'gpt' ? models.filter((model) => model.includes('gpt-oss')) : models),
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

/*
 * CLOUDFLARE WORKERS AI (R1204-27; Luke, 2026-12-04: "add chatgpt and deepseek free questions to the free pool"). Read on
 * Cloudflare's own pages 2026-12-04 (developers.cloudflare.com/workers-ai/platform/pricing, /limits, /data-usage):
 *   The Workers Free plan has 10,000 Neurons a day, reset 00:00 UTC; used up, "further operations will fail with an error",
 *   not a charge. Text models that are not paid-only: 300 requests a minute. Zero data retention, no training.
 *   Free: OpenAI's gpt-oss-120b and gpt-oss-20b (the open models, NOT ChatGPT) and DeepSeek-R1 distilled into Qwen 32B.
 *   PAID ONLY ("Workers Paid or prepaid AI Gateway credits"): deepseek-v4.1-flash and deepseek-v4-pro. They are not named
 *   anywhere in the list a call can use: whatever a caller passes in, only CLOUDFLARE_FREE is ever sent.
 * The coordinator's rules (2026-12-04): our own ceiling of 8,000 Neurons a day, counted from the tokens each answer reports
 * and from the most the next one could cost, so a call that could pass it is never sent (under the free 10,000 on either
 * plan); an answer naming billing holds Cloudflare back until someone deletes cloudflare-hold.json; the distill answers
 * second opinions only; the idle filler never uses this provider (switchboard.mjs).
 */
export const CLOUDFLARE_GPT_120B = '@cf/openai/gpt-oss-120b';
export const CLOUDFLARE_GPT_20B = '@cf/openai/gpt-oss-20b';
export const CLOUDFLARE_R1 = '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b';
/** Neurons per million tokens, [in, out], from Cloudflare's pricing page of 2026-12-04. Its keys are the whole free list. */
const CLOUDFLARE_NEURONS = {
  [CLOUDFLARE_GPT_120B]: [31_818, 68_182],
  [CLOUDFLARE_GPT_20B]: [18_182, 27_273],
  [CLOUDFLARE_R1]: [45_170, 443_756],
};
export const CLOUDFLARE_FREE = Object.keys(CLOUDFLARE_NEURONS);
export const CLOUDFLARE_DAY = { neurons: 8000 };
/** The distill reasons at length before it answers, so it is given more room (and its cost is counted at that most). */
const cloudflareRoom = (model) => (model === CLOUDFLARE_R1 ? 3500 : ANSWER_ROOM);
const cloudflareCost = (model, tokensIn, tokensOut) => {
  // A name with no price here is counted at the dearest, never at nothing.
  const [pin, pout] = CLOUDFLARE_NEURONS[model] ?? CLOUDFLARE_NEURONS[CLOUDFLARE_R1];
  return (tokensIn * pin + tokensOut * pout) / 1e6;
};
const untilMidnight = () => {
  const midnight = new Date();
  midnight.setUTCHours(24, 0, 0, 0);
  return Math.max(120, Math.ceil((midnight.getTime() - Date.now()) / 1000));
};

/** Cloudflare's day in Neurons (cloudflare-neurons.json) and the hold (cloudflare-hold.json). Same shape as moneyGuard. */
function neuronGuard(stateDir, most) {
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
    try {
      mkdirSync(stateDir, { recursive: true });
      writeFileSync(join(stateDir, file), JSON.stringify(value));
    } catch {
      // Not worth failing a call over.
    }
  };
  const today = () => {
    const day = new Date().toISOString().slice(0, 10);
    const kept = read('cloudflare-neurons.json');
    return kept?.day === day ? kept : { day, neurons: 0 };
  };
  let lastEstimate = 0;
  return {
    held() {
      const hold = read('cloudflare-hold.json');
      return hold ? `held back since ${hold.at}: ${hold.why}. Check the Cloudflare account's billing, then delete cloudflare-hold.json` : null;
    },
    before(estTokens, model) {
      lastEstimate = estTokens;
      if (today().neurons + cloudflareCost(model, estTokens, cloudflareRoom(model)) > most.neurons) throw new Skip('our own daily ceiling for it is reached', 3600);
    },
    used(answer) {
      const spent = today();
      // An answer that reports no tokens is counted at what was sent and the room given, never at nothing.
      const reported = answer.tokensIn || answer.tokensOut;
      const cost = reported ? cloudflareCost(answer.model, answer.tokensIn, answer.tokensOut) : cloudflareCost(answer.model, lastEstimate, cloudflareRoom(answer.model));
      write('cloudflare-neurons.json', { day: spent.day, neurons: spent.neurons + cost });
    },
    refused(text, status) {
      if (/daily free allocation|free allocation|used up/i.test(text)) {
        // Cloudflare says the free day is gone: nothing more is sent until it resets.
        write('cloudflare-neurons.json', { day: today().day, neurons: Math.max(today().neurons, most.neurons) });
        throw new Skip('its free day is used up', untilMidnight());
      }
      // A model that wants a paid plan is only passed over (hosted() tries the next one).
      if (/workers paid|paid (plan|access)|requires? .*(paid|prepaid|credits)|not available .*free/i.test(text)) return;
      // Only an account-level refusal (402, 403) can hold it: a 400 or 413 may echo the question's own words.
      if ([402, 403].includes(status) && /billing|invoice|payment|charge|spending|prepaid|subscription|overdue/i.test(text)) {
        write('cloudflare-hold.json', { at: new Date().toISOString(), why: 'a refusal that mentions billing' });
        throw new Skip('held back: a refusal that mentions billing', 6 * 3600);
      }
    },
  };
}

/** `token` and `account` come from .env.local (CLOUDFLARE_AI_TOKEN, CLOUDFLARE_ACCOUNT_ID); either missing, the provider is simply absent. */
export function cloudflareProvider({ token, account, base = 'https://api.cloudflare.com', models = CLOUDFLARE_FREE, stateDir, day = CLOUDFLARE_DAY } = {}) {
  // The account id goes into the address: only a real one (32 hex characters) is ever used.
  const goodAccount = /^[0-9a-f]{32}$/i.test(String(account ?? ''));
  const free = models.filter((model) => CLOUDFLARE_FREE.includes(model));
  return hosted({
    guard: neuronGuard(stateDir, day),
    stateDir,
    name: 'cloudflare',
    keyName: !token ? 'CLOUDFLARE_AI_TOKEN' : 'CLOUDFLARE_ACCOUNT_ID',
    key: token && goodAccount ? token : '',
    models: free,
    // The DeepSeek-R1 distill answers the `deepseek` second opinion and nothing else; every other kind (the `gpt` second opinion included) gets gpt-oss.
    modelsFor: (kind) => free.filter((model) => (kind === 'deepseek') === (model === CLOUDFLARE_R1)),
    most: 100_000,
    request: (model, system, prompt) => ({
      url: `${base}/client/v4/accounts/${account}/ai/v1/chat/completions`,
      headers: { Authorization: `Bearer ${token}` },
      body: { model, messages: turns(system, prompt), max_tokens: cloudflareRoom(model) },
    }),
    read: (body) => ({
      // The distill may put its reasoning in the answer between <think> tags: that is not the answer.
      text: String(body.choices?.[0]?.message?.content ?? '')
        .replace(/<think>[\s\S]*?<\/think>/g, '')
        .replace(/<think>[\s\S]*$/, '') // cut off while still reasoning: no answer yet
        .replace(/^[\s\S]*<\/think>/, '') // only the closing tag came: the reasoning is above it
        .trim(),
      tokensIn: Number(body.usage?.prompt_tokens) || 0,
      tokensOut: Number(body.usage?.completion_tokens) || 0,
    }),
  });
}
