/*
 * FREE MODELS, the Claude rung's night route (R1202-09): bulk reading through the Message Batches API at half price, with
 * the shared words cached (a one-hour cache: a batch can take a while to start). A batch is asked for now and collected
 * later, so a night job never waits: it submits, goes away, and a later turn collects.
 *   submit({ jobs: [{ id, kind, prompt }], system, label })  ->  { id, count, refused: [{ id, why }] }
 *   collect(id)  ->  { done: false } | { done: true, results: Map(job id -> { ok, text, usd, model, why }) }
 * What is kept: ids and counts in `claude-batches.json`, the answers in `claude-batches/<id>.json`, one `kind: 'batch'`
 * ledger line per answer with its dollars. Never the key, never a prompt. Every job goes through the guard first, so
 * what may not leave the house is never put in a batch. Results come back in any order and are matched by custom id.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { envFiles, inspect, knownSecrets, Refused } from './guard.mjs';
import { claudeClient, claudeCost, claudeParamsFor, claudeText, readClaudeKey, Skip } from './providers.mjs';
import { mainRoot, ROOT } from './switchboard.mjs';

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 1));
  renameSync(`${file}.tmp`, file);
}

/** The one-hour cache costs twice the input price to write, a tenth or less to read. */
const CACHE = { type: 'ephemeral', ttl: '1h' };

export function claudeBatches({ state, file, client, secrets, root = ROOT, caller = process.env.FM_CALLER ?? '' } = {}) {
  const kept = join(state.dir, 'claude-batches.json');
  const answers = (id) => join(state.dir, 'claude-batches', `${String(id).replace(/[^\w-]/g, '_')}.json`);
  const known = () => secrets ?? knownSecrets(envFiles(root, mainRoot(root)));
  const api = async () => client ?? claudeClient(readClaudeKey(file));

  return {
    available: () => (readClaudeKey(file) ? null : 'no ANTHROPIC_API_KEY in site.env'),

    /** Sends the jobs the guard clears as outside-ok; the others are listed in `refused` and go nowhere. */
    async submit({ jobs, system = '', label = '' }) {
      if (this.available()) throw new Skip(this.available());
      const secret = readClaudeKey(file);
      const safe = [];
      const refused = [];
      const check = (text) => {
        const seen = inspect({ text, wanted: 'outside-ok', root, secrets: known() });
        if (seen.privacy !== 'outside-ok') throw new Refused(`this may not leave the house: ${seen.reasons.join('; ')}`);
      };
      // The shared words go in every request: if they may not leave, nothing does.
      if (system) check(system);
      for (const job of jobs) {
        try {
          if (!job.prompt?.trim()) throw new Refused('nothing to ask');
          if (secret && (job.prompt.includes(secret) || system.includes(secret))) throw new Refused('it holds the key itself');
          check(job.prompt);
          safe.push(job);
        } catch (error) {
          if (!(error instanceof Refused)) throw error;
          refused.push({ id: job.id, why: error.message });
        }
      }
      if (safe.length === 0) return { id: null, count: 0, refused };
      const requests = safe.map((job) => ({
        custom_id: job.id,
        params: { ...claudeParamsFor(job.kind), ...(system ? { system: [{ type: 'text', text: system, cache_control: CACHE }] } : {}), messages: [{ role: 'user', content: job.prompt }] },
      }));
      const batch = await (await api()).messages.batches.create({ requests });
      const all = readJson(kept, {});
      all[batch.id] = { at: new Date().toISOString(), label, caller, jobs: safe.map((job, i) => ({ id: job.id, model: requests[i].params.model })) };
      writeJson(kept, all);
      return { id: batch.id, count: safe.length, refused };
    },

    /** Once it has ended: every answer, charged to the ledger once. A second look gives the kept answers again. */
    async collect(id) {
      const had = readJson(answers(id), null);
      if (had) return { done: true, results: new Map(Object.entries(had)) };
      const info = readJson(kept, {})[id];
      if (!info) throw new Error(`no batch ${id} is kept here`);
      const client = await api();
      const status = await client.messages.batches.retrieve(id);
      if (status.processing_status !== 'ended') return { done: false, counts: status.request_counts };
      const models = new Map(info.jobs.map((job) => [job.id, job.model]));
      const results = new Map();
      for await (const entry of await client.messages.batches.results(id)) {
        const model = models.get(entry.custom_id) ?? entry.result?.message?.model;
        if (!models.has(entry.custom_id)) continue;
        if (entry.result?.type !== 'succeeded') {
          results.set(entry.custom_id, { ok: false, why: entry.result?.type ?? 'no result' });
          state.record({ kind: 'batch', caller: info.caller, provider: 'claude', model, ok: false, why: entry.result?.type ?? 'no result' });
          continue;
        }
        const message = entry.result.message;
        const usage = message.usage ?? {};
        const usd = claudeCost(model, usage, { batch: true, cacheWrite: 2 });
        let text;
        try {
          text = claudeText(message);
        } catch (error) {
          if (!(error instanceof Skip)) throw error;
          // Charged all the same: the tokens were used.
          results.set(entry.custom_id, { ok: false, why: error.message, usd });
          state.record({ kind: 'batch', caller: info.caller, provider: 'claude', model, ok: false, why: error.message, usd });
          continue;
        }
        results.set(entry.custom_id, { ok: true, text, usd, model });
        state.record({
          kind: 'batch',
          caller: info.caller,
          provider: 'claude',
          model,
          ok: true,
          usd,
          tokensIn: (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
          tokensOut: usage.output_tokens ?? 0,
          cacheRead: usage.cache_read_input_tokens ?? 0,
          cacheWrite: usage.cache_creation_input_tokens ?? 0,
        });
      }
      // Jobs the batch never answered.
      for (const job of info.jobs) if (!results.has(job.id)) results.set(job.id, { ok: false, why: 'no result came back' });
      writeJson(answers(id), Object.fromEntries(results));
      return { done: true, results };
    },

    /** The batches kept, newest last: `[{ id, at, label, count, collected }]`. */
    list() {
      return Object.entries(readJson(kept, {})).map(([id, info]) => ({ id, at: info.at, label: info.label, count: info.jobs.length, collected: existsSync(answers(id)) }));
    },
  };
}
