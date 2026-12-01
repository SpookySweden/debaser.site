/*
 * FREE MODELS: the switchboard (SPEC-free-models.md "The shape"). One `ask()`: the guard settles the privacy, the job's
 * chain is tried in order, every try is written in the ledger, and when nobody answers it says so and the caller goes on.
 * Free models only ever answer in words here: nothing is edited, committed or run.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { envFiles, inspect, knownSecrets, Refused } from './guard.mjs';
import { geminiProvider, groqProvider, openRouterProvider } from './hosted.mjs';
import { localProvider, ollamaCloudProvider, Skip } from './providers.mjs';
import { makeState } from './state.mjs';

export { Refused };
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The order tried, per kind of job. A provider with no key in .env.local is passed over. OpenRouter is second for the
 * reading jobs (R1130-75 step 2): 1,000 free requests a day, counted in openrouter-requests.json (hosted.mjs).
 */
export const CHAINS = {
  explain: ['local', 'openrouter', 'groq', 'ollama-cloud', 'gemini'],
  summarise: ['local', 'openrouter', 'groq', 'ollama-cloud', 'gemini'],
  question: ['local', 'openrouter', 'groq', 'ollama-cloud', 'gemini'],
  code: ['ollama-cloud', 'gemini', 'local', 'groq', 'openrouter'],
};
/** A longer read than this goes to Gemini first (SPEC: long multi-file reads), when it may leave the house. */
export const LONG_TOKENS = 10_000;
/**
 * A big ask (R1130-75 step 3): over this, Gemini gets 40 s instead of 60 (its slowest good answer over 5,500 tokens in the
 * ledger by 2026-11-30 took 34.8 s; one hung the full 60), and a host it cannot fit (Groq) is passed over without a ledger
 * line, so it costs nothing of that host's day.
 */
export const BIG_TOKENS = 5_500;
const BIG_GEMINI_MS = 40_000;

const SYSTEMS = {
  explain: 'You explain code and documents to a busy engineer. Be brief and concrete: what it does, what calls it or what it touches, anything surprising. Name line numbers when they help. Say "not sure" rather than guess.',
  summarise: 'You summarise for a busy engineer. Short, plain English, the facts that change what someone would do first. Invent nothing.',
  question: 'You are a careful engineer. Answer briefly and concretely. Say "not sure" rather than guess.',
  code: 'You are a careful engineer drafting a change another engineer will review. Give only the code or text asked for, in the file\'s own style, then one short note on anything you were unsure of.',
};

/** The main checkout (where Luke pastes keys), even when this runs from a session's worktree. */
export function mainRoot(root = ROOT) {
  const out = spawnSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', windowsHide: true, timeout: 10_000 });
  return out.status === 0 ? dirname(out.stdout.trim()) : root;
}

/** One named line from .env.local (main checkout first). Never printed. */
export function envValue(name, root = ROOT) {
  if (process.env[name]) return process.env[name];
  for (const dir of [mainRoot(root), root]) {
    const file = join(dir, '.env.local');
    if (!existsSync(file)) continue;
    const match = new RegExp(`^\\s*${name}\\s*=\\s*(.*)$`, 'm').exec(readFileSync(file, 'utf8'));
    const value = match?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
    if (value) return value;
  }
  return '';
}

const estimateTokens = (text) => Math.ceil(text.length / 3.5);
const numbered = (content) => content.split('\n').map((line, i) => `${i + 1}\t${line}`).join('\n');

export function makeSwitchboard({ root = ROOT, state = makeState(), providers, secrets } = {}) {
  const all = providers ?? [
    localProvider({ stateDir: state.dir }),
    ollamaCloudProvider({ key: envValue('OLLAMA_API_KEY', root), stateDir: state.dir }),
    geminiProvider({ key: envValue('GEMINI_API_KEY', root), stateDir: state.dir }),
    groqProvider({ key: envValue('GROQ_API_KEY', root), stateDir: state.dir }),
    openRouterProvider({ key: envValue('OPENROUTER_API_KEY', root), stateDir: state.dir }),
  ];
  const byName = new Map(all.map((provider) => [provider.name, provider]));
  const known = secrets ?? knownSecrets(envFiles(root, mainRoot(root)));
  const caller = process.env.FM_CALLER ?? '';

  return {
    state,
    providers: all,
    /**
     * `{ ok: true, text, provider, model, seconds, privacy }` or `{ ok: false, why: 'no free model available', tried }`.
     * Throws `Refused` when the guard will not have it given to any model.
     */
    async ask(kind, { question = '', text = '', files = [], privacy, cwd, maxMs, totalMs = 240_000, race = false } = {}) {
      const chain = CHAINS[kind];
      if (!chain) throw new Error(`unknown kind "${kind}" (${Object.keys(CHAINS).join(', ')})`);
      let seen;
      try {
        seen = inspect({ files, text, question, wanted: privacy, root, cwd, secrets: known });
      } catch (error) {
        if (error instanceof Refused) state.record({ kind, caller, ok: false, why: 'refused by the guard' });
        throw error;
      }

      const prompt = [question, text, ...seen.files.map((file) => `--- ${file.name} ---\n${numbered(file.content)}`)].filter(Boolean).join('\n\n');
      if (!prompt.trim()) throw new Error('nothing to ask');
      const system = SYSTEMS[kind];
      const estTokens = estimateTokens(system + prompt);
      const started = Date.now();
      const tried = [];

      const order = estTokens > LONG_TOKENS ? ['gemini', ...chain.filter((name) => name !== 'gemini')] : chain;
      /** The provider if it may be asked now; else null, with the reason put in `tried`. */
      const usable = (name) => {
        const provider = byName.get(name);
        if (!provider) return null;
        // The guard's word is final: nothing hosted sees local-only work, whatever the caller asked.
        if (provider.outside && seen.privacy !== 'outside-ok') {
          tried.push({ provider: name, why: 'this job may not leave the house' });
          return null;
        }
        if (provider.fits && !provider.fits(estTokens)) {
          tried.push({ provider: name, why: `too long for its free limit (about ${estTokens} tokens)` });
          return null;
        }
        const absent = provider.available();
        const limit = state.blocked(name);
        if (absent || limit) {
          tried.push({ provider: name, why: absent ?? `skipped until ${new Date(limit.until).toISOString().slice(11, 16)}Z: ${limit.why}` });
          return null;
        }
        return provider;
      };
      /** One try, written in the ledger: the answer as ask() returns it, or null. `claim`: false once a race is won. */
      const attempt = async (name, provider, signal, claim = () => true) => {
        const left = totalMs - (Date.now() - started);
        if (left < 5000) {
          tried.push({ provider: name, why: 'out of time' });
          return null;
        }
        const at = Date.now();
        const entry = { kind, caller, provider: name, privacy: seen.privacy, chars: prompt.length };
        try {
          const budget = Math.min(maxMs ?? (name === 'local' ? 150_000 : name === 'gemini' && estTokens > BIG_TOKENS ? BIG_GEMINI_MS : 60_000), left);
          const answer = await provider.ask({ system, prompt, maxMs: budget, estTokens, signal });
          const seconds = Math.round((Date.now() - at) / 100) / 10;
          if (!claim()) throw new Skip('called off: the other answered first');
          // Reading jobs save what Claude did not have to read; drafting jobs save what it did not have to write. An estimate.
          // The idle filler's own calls (the code map) save nothing until a session reads them.
          const saved = caller === 'filler' ? 0 : kind === 'code' ? answer.tokensOut : Math.max(0, (answer.tokensIn || estTokens) - answer.tokensOut);
          state.record({ ...entry, model: answer.model, ok: true, seconds, tokensIn: answer.tokensIn, tokensOut: answer.tokensOut, savedClaudeTokens: saved });
          return { ok: true, text: answer.text, provider: name, model: answer.model, seconds, privacy: seen.privacy };
        } catch (error) {
          const why = error instanceof Skip ? error.message : `failed (${error?.name ?? 'error'})`;
          if (error instanceof Skip && error.forSeconds > 0) state.block(name, error.forSeconds, why);
          state.record({ ...entry, ok: false, seconds: Math.round((Date.now() - at) / 100) / 10, why });
          tried.push({ provider: name, why });
          return null;
        }
      };

      let rest = order;
      // R1130-75 step 4: the interactive explain races the first two that may be asked; the first good answer wins and
      // the other is called off. Small asks only: a long read would spend twice as much of two free days.
      if (race && estTokens <= LONG_TOKENS) {
        const pair = [];
        let next = 0;
        for (; next < order.length && pair.length < 2; next += 1) {
          const provider = usable(order[next]);
          if (provider) pair.push([order[next], provider]);
        }
        rest = pair.length === 2 ? order.slice(next) : [...pair.map(([name]) => name), ...order.slice(next)];
        if (pair.length === 2) {
          const calls = pair.map(() => new AbortController());
          let won = false;
          const claim = () => (won ? false : (won = true));
          const results = pair.map(([name, provider], index) =>
            attempt(name, provider, calls[index].signal, claim).then((result) => {
              if (result) calls.forEach((call, other) => other !== index && call.abort());
              return result;
            }),
          );
          const first = await Promise.any(results.map((run) => run.then((result) => result ?? Promise.reject(new Error('none')))))
            .catch(() => null);
          // The loser's ledger line, if it settles within 2 s; otherwise it is written when it does, the answer going back now.
          await Promise.race([Promise.allSettled(results), new Promise((done) => setTimeout(done, 2000).unref?.())]);
          if (first) return first;
        }
      }
      for (const name of rest) {
        const provider = usable(name);
        if (!provider) continue;
        const answer = await attempt(name, provider);
        if (answer) return answer;
      }
      state.record({ kind, caller, ok: false, privacy: seen.privacy, chars: prompt.length, why: 'no free model available', tried });
      return { ok: false, why: 'no free model available', tried, privacy: seen.privacy, privacyReasons: seen.reasons };
    },
  };
}
