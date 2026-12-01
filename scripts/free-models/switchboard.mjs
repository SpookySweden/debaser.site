/*
 * FREE MODELS: the switchboard (SPEC-free-models.md "The shape"). One `ask()`: the guard settles the privacy, the job's
 * chain is tried in order, every try is written in the ledger, and when nobody answers it says so and the caller goes on.
 * Free models only ever answer in words here: nothing is edited, committed or run.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AGY_MS, AGY_ROUTE, agyProvider } from './agy.mjs';
import { envFiles, inspect, knownSecrets, Refused, secretIn } from './guard.mjs';
import { geminiProvider, groqProvider, openRouterProvider, REVIEW_MODELS } from './hosted.mjs';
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
/** R1201-17: Luke's Gemini as a second opinion, apart from the jobs above: Gemini or nobody. */
export const REVIEW_CHAIN = ['gemini'];
/**
 * Reviews sent to Gemini in a UTC day. Gemini's free day is shared (GEMINI_DAY, 60 requests) and the idle filler's code
 * map takes at most half of it, counting everybody's: held to this many, reviews cost the map at most as many.
 */
export const REVIEW_DAY = 10;
/** A reasoning model on a long diff is slow: it gets this long in all, shared between the models tried. */
const REVIEW_MS = 240_000;
const REVIEW_MOST_CHARS = 200_000;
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
  review: 'You are a second reviewer of a code change in a Next.js and Node project. You see only the diff. Report only problems that would make it behave wrongly, lose or expose data, or break for a user. For each: the file and line, what goes wrong, and how to make it fail. Say when you are guessing about code you cannot see. If you find nothing, say "nothing found". No style remarks, no rewritten code.',
  plan: 'You are a second reader of an engineering plan. Name the missing cases, what probably exists already and could be reused, and the risks, most serious first, two lines each at most. Say when you are guessing. If you find nothing, say "nothing found".',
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

const git = (dir, args) => spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', windowsHide: true, timeout: 30_000, maxBuffer: 32 * 1024 * 1024 });
const gitFolder = (dir, which) => {
  const out = git(dir, ['rev-parse', '--path-format=absolute', which]);
  return out.status === 0 ? realpathSync.native(out.stdout.trim()) : null;
};
const isEnvName = (path) => /(^|[\\/])(\.env($|\.)|[^\\/]*\.env$)/i.test(path) && !/\.env\.example$/i.test(path);
/** What of a diff a review may see: filler.mjs's mayGoOut (program code; no SQL, fixtures or mocks), and no drive scripts, which name accounts. */
const reviewable = (path) => /^(app|scripts|extension|engine)\/.*\.(ts|tsx|js|mjs|cjs)$/.test(path) && !/(^|\/)(fixtures?\/|mock[-.])/.test(path) && !/^scripts\/drive-/.test(path);

/**
 * What a review would send (R1201-17): `target` is a plan file Claude wrote (.md or .txt), or a commit or range of this
 * repository, of which only the program code goes. Throws `Refused`, with nothing sent, for an env file, a key or an env
 * file's value anywhere in the range, an address, or (in a plan) quoted words of Luke or a test account. It cannot know
 * people's names or lore: a plan must be written without them.
 */
export function reviewInput({ target, root = ROOT, cwd = process.cwd(), secrets = knownSecrets(envFiles(root, mainRoot(root))) }) {
  const outsideOk = (text) => {
    const seen = inspect({ text, wanted: 'outside-ok', root, secrets });
    if (seen.privacy !== 'outside-ok') throw new Refused(`this may not leave the house: ${seen.reasons.join('; ')}`);
    if (text.length > REVIEW_MOST_CHARS) throw new Refused(`too big to review (${text.length} characters, ${REVIEW_MOST_CHARS} at most): give a smaller part`);
    return text;
  };
  const wanted = String(target ?? '');
  if (isEnvName(wanted)) throw new Refused(`${wanted} is an env file: it is never given to a model`);
  const file = resolve(cwd, wanted);
  if (existsSync(file) && statSync(file).isFile()) {
    if (!/\.(md|txt)$/i.test(file)) throw new Refused(`a plan is a .md or .txt file; for code, give a commit or a range`);
    const text = outsideOk(readFileSync(file, 'utf8'));
    // No names (the coordinator's condition), so any mention of him stops it: that catches every way he is quoted.
    if (/\bluke\b/i.test(text)) throw new Refused('the plan names Luke or holds quoted words of theirs: take them out');
    if (/\bTEST ACCOUNT\b/i.test(text)) throw new Refused('the plan names a test account: take it out');
    return { what: 'plan', text, files: [], left: [] };
  }

  const mine = gitFolder(root, '--git-common-dir');
  const top = gitFolder(cwd, '--show-toplevel');
  if (!mine || !top || gitFolder(cwd, '--git-common-dir') !== mine) throw new Refused(`${cwd} is not this repository: nothing of another one is sent`);
  const parts = /^(.+?)(\.{2,3})(.+)$/.exec(wanted);
  const ends = parts ? [parts[1], parts[3]] : [`${wanted}~1`, wanted];
  if (!wanted || ends.some((end) => end.startsWith('-') || git(top, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${end}^{commit}`]).status !== 0)) {
    throw new Refused(`${wanted || 'nothing'} is not a plan file, a commit or a range here`);
  }
  const range = `${ends[0]}${parts ? parts[2] : '..'}${ends[1]}`;
  const diff = (more) => {
    const out = git(top, ['diff', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color', ...more]);
    if (out.status !== 0) throw new Refused(`git could not give the diff of ${range}`);
    return out.stdout;
  };
  const names = diff(['--name-only', '-z', range, '--']).split('\0').filter(Boolean);
  const env = names.find(isEnvName);
  if (env) throw new Refused(`the range touches ${env}, an env file: nothing is sent`);
  // The whole range first, files that would be left out and removed lines included.
  const found = secretIn(diff([range, '--']), secrets);
  if (found) throw new Refused(`the range holds ${found}: nothing is sent`);
  const files = names.filter(reviewable);
  if (files.length === 0) throw new Refused('there is no program code in this range: nothing to review');
  const text = outsideOk(diff(['--unified=8', range, '--', ...files.map((name) => `:(literal)${name}`)]));
  return { what: 'diff', text, files, left: names.filter((name) => !reviewable(name)) };
}

const estimateTokens = (text) => Math.ceil(text.length / 3.5);
const numbered = (content) => content.split('\n').map((line, i) => `${i + 1}\t${line}`).join('\n');

export function makeSwitchboard({ root = ROOT, state = makeState(), providers, secrets, agyRoute = AGY_ROUTE } = {}) {
  const all = providers ?? [
    localProvider({ stateDir: state.dir }),
    ollamaCloudProvider({ key: envValue('OLLAMA_API_KEY', root), stateDir: state.dir }),
    geminiProvider({ key: envValue('GEMINI_API_KEY', root), stateDir: state.dir }),
    groqProvider({ key: envValue('GROQ_API_KEY', root), stateDir: state.dir }),
    openRouterProvider({ key: envValue('OPENROUTER_API_KEY', root), stateDir: state.dir }),
  ];
  const byName = new Map(all.map((provider) => [provider.name, provider]));
  // `review` asks its own list of Gemini models; the same key, day's ceiling, billing hold and benches.
  const reviewer = providers ? byName.get('gemini') : geminiProvider({ key: envValue('GEMINI_API_KEY', root), stateDir: state.dir, models: REVIEW_MODELS });
  /** Counted per route: the free key's share protects the code map; Google's tool spends Luke's AI Pro allowance. */
  const reviewsToday = (name) => {
    const day = new Date().toISOString().slice(0, 10);
    return state.ledger().filter((line) => line.kind === 'review' && line.provider === name && String(line.at).startsWith(day)).length;
  };
  const known = secrets ?? knownSecrets(envFiles(root, mainRoot(root)));
  // Step B: Google's own tool first, the free key (step A) behind it. Switched on in agy.mjs once its canary has held.
  const agy = !agyRoute ? null : providers ? byName.get('agy') : agyProvider({ stateDir: state.dir, secrets: known });
  const reviewChain = agy ? ['agy', ...REVIEW_CHAIN] : REVIEW_CHAIN;
  const caller = process.env.FM_CALLER ?? '';

  return {
    state,
    providers: all,
    /**
     * `{ ok: true, text, provider, model, seconds, privacy }` or `{ ok: false, why: 'no free model available', tried }`.
     * Throws `Refused` when the guard will not have it given to any model.
     */
    async ask(kind, { question = '', text = '', files = [], privacy, cwd, maxMs, totalMs = kind === 'review' && agy ? AGY_MS + REVIEW_MS : 240_000, race = false, plan = false } = {}) {
      const chain = kind === 'review' ? reviewChain : CHAINS[kind];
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
      const system = SYSTEMS[kind === 'review' && plan ? 'plan' : kind];
      const estTokens = estimateTokens(system + prompt);
      const started = Date.now();
      const tried = [];

      const order = estTokens > LONG_TOKENS && kind !== 'review' ? ['gemini', ...chain.filter((name) => name !== 'gemini')] : chain;
      /** The provider if it may be asked now; else null, with the reason put in `tried`. */
      const usable = (name) => {
        const provider = kind === 'review' && name === 'gemini' ? reviewer : name === 'agy' ? agy : byName.get(name);
        if (!provider) return null;
        if (kind === 'review' && reviewsToday(name) >= REVIEW_DAY) {
          tried.push({ provider: name, why: `reviews have used their share of the day (${REVIEW_DAY}); the rest of Gemini's day is the code map's and other sessions'` });
          return null;
        }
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
          const budget = Math.min(maxMs ?? (name === 'agy' ? AGY_MS : kind === 'review' ? REVIEW_MS : name === 'local' ? 150_000 : name === 'gemini' && estTokens > BIG_TOKENS ? BIG_GEMINI_MS : 60_000), left);
          const answer = await provider.ask({ system, prompt, maxMs: budget, estTokens, signal });
          const seconds = Math.round((Date.now() - at) / 100) / 10;
          if (!claim()) throw new Skip('called off: the other answered first');
          // Reading jobs save what Claude did not have to read; drafting jobs save what it did not have to write. An estimate.
          // The idle filler's own calls (the code map) save nothing until a session reads them.
          // A review is extra work, not work Claude was spared.
          const saved = caller === 'filler' || kind === 'review' ? 0 : kind === 'code' ? answer.tokensOut : Math.max(0, (answer.tokensIn || estTokens) - answer.tokensOut);
          state.record({ ...entry, model: answer.model, ok: true, seconds, tokensIn: answer.tokensIn, tokensOut: answer.tokensOut, savedClaudeTokens: saved });
          // A review also says who was passed over before this answer, and why.
          return { ok: true, text: answer.text, provider: name, model: answer.model, seconds, privacy: seen.privacy, ...(kind === 'review' ? { tried } : {}) };
        } catch (error) {
          const why = error instanceof Skip ? error.message : `failed (${error?.name ?? 'error'})`;
          // Not for a review: its models are its own, and their limit must not take Gemini from the code map.
          // Google's own tool is a name of its own: signed out, it is left alone for a while.
          if (error instanceof Skip && error.forSeconds > 0 && (kind !== 'review' || name === 'agy')) state.block(name, error.forSeconds, why);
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
