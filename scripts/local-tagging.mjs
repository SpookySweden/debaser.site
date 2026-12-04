/*
 * LOCAL-TAGGING (Luke, 2026-11-30: "Local model tags the old backlog"): the gaming PC's local model (Ollama, the one the free
 * models keep: gemma4:12b, which worded 16 of 20 items beside qwen2.5-coder's 1 on 2026-11-30) puts words on the OLD untagged search results and saved items, free, when the PC is idle. Haiku keeps tagging new ones.
 *
 *   npm run local-tagging -- --dry --limit 20     show the words next to the titles, save nothing
 *   npm run local-tagging -- --limit 500          tag up to 500 and save them
 *
 * Runs on SERVER; the model is on the PC, reached through an SSH tunnel on a free port. It refuses quietly (exit 0, "PC not
 * free") when the PC is unreachable, a League match runs, Ollama is already running there, or the graphics card already
 * holds more than ~3 GB. In a `finally`, always: the tunnel is closed and ollama.exe is stopped on the PC.
 *
 * Items come and go through the SAME lock-checking store functions the Haiku job uses (makeTaggingStore), so waiting items
 * in a Haiku batch are never taken. Words are saved with the store's `save` (web_tag_save / web_seen_save), nothing else is
 * written. Every id it tagged goes to a local log outside the repo (I:\DEBASER\local-tagging\log.jsonl, or
 * G:\DEBASER-HOST\logs\local-tagging.jsonl), so Haiku can redo those later: the tag table has no "model" column.
 * The lock (a Vault secret) is read once through `npm run db`'s read-only door, held in memory, never printed or written.
 */
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';
import { createClient } from '@supabase/supabase-js';
import { judge, readLockWith } from './local-tagging-rules.mjs';
import { localModel } from './free-models/providers.mjs';
import { makeState } from './free-models/state.mjs';
import { cardTooHot } from './free-models/pc.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const HOST = process.env.LOCAL_TAGGING_HOST ?? 'gaming-pc';
// The model the free models keep (`local-model.json`). LOCAL_TAGGING_MODEL puts another installed one beside it on a --dry run.
const MODEL = process.env.LOCAL_TAGGING_MODEL ?? localModel(makeState().dir);
const THINKS = /^(qwen3|gemma4|deepseek|nemotron)/.test(MODEL);
const MAX_VRAM_MB = 3000;
const PER_ITEM_MS = 60_000;

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const flag = (name, fallback) => {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] !== undefined ? Number(args[at + 1]) : fallback;
};
const LIMIT = flag('--limit', 100);
const MINUTES = flag('--minutes', 150);

const say = (text) => console.log(text);
/** What it is doing, for the failure line. */
let stage = 'starting';
const ssh = (command, input) => spawnSync('ssh', [HOST, command], { encoding: 'utf8', timeout: 30_000, windowsHide: true, input });

function notFree(why) {
  say(`PC not free: ${why}. Nothing was started or changed.`);
  process.exit(0);
}

function env() {
  const text = readFileSync(join(ROOT, '.env.local'), 'utf8');
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

function logFile() {
  const dir = existsSync('I:\\') ? 'I:\\DEBASER\\local-tagging' : 'G:\\DEBASER-HOST\\logs';
  mkdirSync(dir, { recursive: true });
  return join(dir, existsSync('I:\\') ? 'log.jsonl' : 'local-tagging.jsonl');
}

/** The lock, read once, kept in memory. --json because the tool prints a table outside a Claude session (2026-12-01); asked again if it fails or comes back half-written. */
function readLock() {
  return readLockWith(() => execFileSync(process.execPath, [join(HERE, 'db.cjs'), '--read-only', '--json', "select decrypted_secret from vault.decrypted_secrets where name = 'web_ingest_secret';"], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: ROOT }));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ask(port, item, requestFor) {
  const request = requestFor(item).params;
  const response = await fetch(`http://127.0.0.1:${port}/api/chat`, {
    method: 'POST',
    signal: AbortSignal.timeout(PER_ITEM_MS),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      keep_alive: '5m',
      // A model that thinks out loud first takes minutes an item on this card.
      ...(THINKS ? { think: false } : {}),
      format: { type: 'object', properties: { words: { type: 'array', items: { type: 'string' } } }, required: ['words'] },
      options: { temperature: 0.2, num_ctx: 4096 },
      messages: [{ role: 'system', content: request.system }, ...request.messages],
    }),
  });
  if (!response.ok) throw new Error(`ollama ${response.status}`);
  const body = await response.json();
  return String(body.message?.content ?? '');
}

async function main() {
  // 1. Is the PC free?
  const probe = ssh('echo up');
  if (probe.status !== 0 || !/up/.test(probe.stdout ?? '')) notFree('it is off, asleep or unreachable');
  const tasks = ssh('tasklist /NH');
  if (tasks.status !== 0) notFree('its task list could not be read');
  if (/League of Legends\.exe/i.test(tasks.stdout)) notFree('a League match is on');
  if (/ollama\.exe/i.test(tasks.stdout)) notFree('Ollama is already running there');
  const gpu = ssh('nvidia-smi --query-gpu=memory.used,temperature.gpu,fan.speed --format=csv,noheader,nounits');
  const [used, temp, fan] = (gpu.stdout ?? '').trim().split(/\r?\n/)[0].split(',').map((s) => (/^\s*\d+(\.\d+)?\s*$/.test(s) ? Number(s) : NaN));
  if (gpu.status !== 0 || !Number.isFinite(used)) notFree('the graphics card could not be read');
  if (used > MAX_VRAM_MB) notFree(`the graphics card already holds ${used} MiB (over ${MAX_VRAM_MB})`);
  // The card's heat (2026-12-04; the same rule as the PC's guard and the heavy-step lane).
  const hot = cardTooHot({ gpuTemp: Number.isFinite(temp) ? temp : null, gpuFan: Number.isFinite(fan) ? fan : null });
  if (hot) notFree(hot);
  say(`PC free (graphics card ${used} MiB). Limit ${LIMIT}${DRY ? ', dry run' : ''}.`);

  stage = 'loading the site code';
  const jiti = createJiti(import.meta.url, { interopDefault: true });
  const { cleanWords, makeTaggingStore, requestFor } = await jiti.import(join(ROOT, 'app/lib/web/tagging.ts'));
  const { readSeenItems } = await jiti.import(join(ROOT, 'app/lib/web/seen-items.ts'));

  stage = 'reading the settings and the lock';
  const e = env();
  const db = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const lock = await readLock();
  // A dry run drops "unreadable": that mark is the one write the seen-reading makes.
  const reader = async (names) => {
    const read = await readSeenItems(names, { fetch });
    return DRY ? { items: read.items, unreadable: [] } : read;
  };
  const store = makeTaggingStore(db, lock, reader);
  const log = logFile();

  let port = 0;
  let tunnel = null;
  const deadline = Date.now() + MINUTES * 60_000;
  const tagged = [];
  const rejected = new Map();
  let asked = 0;
  const started = Date.now();
  try {
    stage = 'starting the model';
    // 2. Start Ollama (5-minute unload), then the tunnel.
    const startScript = readFileSync(join(HERE, 'host', 'start-ollama.ps1'), 'utf8');
    const start = ssh('powershell -NoProfile -Command -', startScript);
    if (start.status !== 0) throw new Error('Ollama did not start on the PC');
    port = await freePort();
    tunnel = spawn('ssh', ['-N', '-o', 'ExitOnForwardFailure=yes', '-L', `${port}:127.0.0.1:11434`, HOST], { stdio: 'ignore', windowsHide: true });
    let up = false;
    for (let i = 0; i < 30 && !up; i += 1) {
      await sleep(1000);
      up = await fetch(`http://127.0.0.1:${port}/api/tags`, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok, () => false);
    }
    if (!up) throw new Error('the tunnel never answered');

    // 3. Take waiting items, ask, judge, save.
    while (tagged.length < LIMIT && Date.now() < deadline) {
      const want = Math.min(500, Math.max(10, LIMIT - tagged.length) + rejected.size);
      let fromSaved = true;
      stage = 'taking the waiting items';
      let round = (await store.untagged(want)).filter((item) => !rejected.has(item.id) && !tagged.some((t) => t.id === item.id));
      if (round.length === 0) {
        fromSaved = false;
        round = (await store.seen(Math.min(want, 100 + rejected.size)))      .filter((item) => !rejected.has(item.id) && !tagged.some((t) => t.id === item.id));
      }
      // A dry run is for comparing: fill it up from the seen items, so there is enough to look at.
      if (DRY && fromSaved && round.length > 0 && round.length < LIMIT) round = round.concat((await store.seen(LIMIT)).filter((item) => !round.some((r) => r.id === item.id)));
      round = round.slice(0, LIMIT - tagged.length);
      if (round.length === 0) {
        say('No new waiting items in reach (the rest were rejected or none are left).');
        break;
      }
      const rows = [];
      stage = 'asking the model';
      for (const item of round) {
        if (Date.now() > deadline) break;
        asked += 1;
        let verdict;
        try {
          // One retry: the model is a little random, and a second go often fixes a thin answer.
          verdict = judge(await ask(port, item, requestFor), item, cleanWords);
          if (verdict.reject !== undefined) verdict = judge(await ask(port, item, requestFor), item, cleanWords);
        } catch (error) {
          verdict = { reject: `no answer (${error instanceof Error ? error.name : 'error'})` };
        }
        if (verdict.words !== undefined) {
          rows.push({ id: item.id, words: verdict.words });
          say(`  OK   ${item.title.slice(0, 60)}  ->  ${verdict.words.join(', ')}`);
        } else {
          rejected.set(item.id, verdict.reject);
          say(`  skip ${item.title.slice(0, 60)}  (${verdict.reject})`);
        }
      }
      stage = 'saving';
      if (rows.length > 0 && !DRY) {
        if (fromSaved) {
          // A saved item has no tag row until something sends it: web_tag_save only updates existing rows. Sent and saved at once, so
          // no 'local-' batch is ever left out for the Haiku job to look for; release frees them again if the save fails.
          const batch = `local-${Date.now()}`;
          await store.sent(batch, rows.map((r) => r.id));
          try {
            await store.save(rows);
          } finally {
            await store.release(batch);
          }
        } else {
          await store.save(rows);
        }
        appendFileSync(log, rows.map((r) => JSON.stringify({ at: new Date().toISOString(), model: MODEL, id: r.id, words: r.words })).join('\n') + '\n');
      }
      tagged.push(...rows);
      if (DRY) break; // nothing leaves the queue in a dry run, so asking again would repeat the same items
    }
  } finally {
    // Always: close the tunnel, stop Ollama on the PC.
    if (tunnel !== null) tunnel.kill();
    const stop = ssh('taskkill /f /im ollama.exe');
    say(`Tunnel closed. ollama.exe stop: ${/SUCCESS|not found/i.test(`${stop.stdout}${stop.stderr}`) ? 'done' : `exit ${stop.status}`}.`);
  }
  const secs = Math.round((Date.now() - started) / 1000);
  say(`${DRY ? 'DRY RUN, nothing saved: ' : 'Saved '}${tagged.length} tagged, ${rejected.size} rejected, ${asked} asked in ${secs}s.${DRY ? '' : ` Log: ${log}`}`);
}

main().catch((error) => {
  // Never print an error's text: it could carry the lock. Where it happened is safe to say.
  say(`FAILED: ${error instanceof Error ? error.name + (/^(LOCK_UNAVAILABLE|TAGGING_DATABASE)$/.test(error.message) ? ` ${error.message}` : '') : 'unknown'} while ${stage}`);
  process.exitCode = 1;
});
