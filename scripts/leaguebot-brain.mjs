#!/usr/bin/env node
/**
 * THE PATCH BRAIN's total, made once a day on SERVER (the last step of `leaguebot-builds.mjs daily`):
 *
 *   node --no-warnings scripts/leaguebot-brain.mjs
 *        --out <folder>      another folder than LEAGUEBOT_BUILDS_DIR or I:\DEBASER\leaguebot-builds
 *        --data <folder>     another folder than I:\DEBASER\game-data
 *
 * It reads the newest lane counts of each patch (`<data>\counts\lol\ugg\<patch>\<day>.matchups.ranked-solo.sqlite`, see
 * CONTRACT.md there), oldest patch first, with what Riot changed (`<data>\changes\lol\<patch>.jsonl`), and writes
 * `<out>\brain\total.bin.gz` and `total.json`, each written aside and renamed. A live patch whose changes are known but
 * whose games aren't counted yet still turns the brain. It asks no site for anything. No counts: yesterday's file stays.
 * When the count is more than three days old (THE HARVEST has stopped), LIVE's line says so and one line goes to
 * `<data>\..\sessions\FOR-COORDINATOR.md`, once for each day the count stopped at.
 * Each patch's rows are kept in `<out>\brain\rows\` so that a count file is read out of the database only once.
 *
 * U.GG's counts may only be counted, averaged and weighed (their `use` line): nothing here fits or trains.
 */

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

// The site's TypeScript imports its neighbours without ".ts" (Next's way); Node needs the ending, so it is tried here.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (/^\.\.?\//.test(specifier) && !path.extname(specifier) && context.parentURL?.endsWith('.ts')) return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = /^(\d{4}-\d{2}-\d{2})\.matchups\.ranked-solo\.sqlite$/;

const order = (a, b) => {
  const [x, y] = [a, b].map((p) => p.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1];
};

function writeAside(file, bytes) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.part`, bytes);
  renameSync(`${file}.part`, file);
}

/** Each patch's newest lane counts, oldest patch first. */
function counted(data) {
  const dir = path.join(data, 'counts', 'lol', 'ugg');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((p) => /^\d{1,2}\.\d{1,2}$/.test(p))
    .sort(order)
    .flatMap((patch) => {
      const newest = readdirSync(path.join(dir, patch)).filter((f) => FILE.test(f)).sort().at(-1);
      return newest ? [{ patch, day: FILE.exec(newest)[1], file: path.join(dir, patch, newest) }] : [];
    });
}

/** One count file -> rows of six: lane, rank, champion a < champion b, games, a's wins. Both sides stand in the file: one is taken. */
function fromDatabase(file, lanes, ranks) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const query = db.prepare("select rank, role, versus_role, subject, versus, games, wins from rows where mode = 'ranked_solo' and region = 'world' and subject_kind = 'champion' and versus_kind = 'champion' and with_id = ''");
    const out = [];
    for (const row of query.iterate()) {
      const lane = lanes.indexOf(row.role);
      const rank = ranks.indexOf(row.rank);
      const a = Number(row.subject);
      const b = Number(row.versus);
      if (lane < 0 || rank < 0 || row.versus_role !== row.role || !(a > 0 && a < b) || !(row.games > 0) || !(row.wins >= 0 && row.wins <= row.games)) continue;
      out.push(lane, rank, a, b, row.games, row.wins);
    }
    return Int32Array.from(out);
  } finally {
    db.close();
  }
}

function asMeetings(x) {
  const len = x.length / 6;
  const m = { len, place: new Uint8Array(len), grade: new Uint8Array(len), a: new Int32Array(len), b: new Int32Array(len), n: new Int32Array(len), w: new Int32Array(len) };
  for (let k = 0; k < len; k += 1) {
    m.place[k] = x[6 * k];
    m.grade[k] = x[6 * k + 1];
    m.a[k] = x[6 * k + 2];
    m.b[k] = x[6 * k + 3];
    m.n[k] = x[6 * k + 4];
    m.w[k] = x[6 * k + 5];
  }
  return m;
}

function changesOf(data, patch) {
  const file = path.join(data, 'changes', 'lol', `${patch}.jsonl`);
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
    .filter((c) => c.subject_kind === 'champion' && (c.mode ?? '') === '')
    .map((c) => ({ id: Number(c.subject), way: c.way, said: c.said }));
}

function calendar(data) {
  try {
    return JSON.parse(readFileSync(path.join(data, 'patches', 'lol.json'), 'utf8'));
  } catch {
    return [];
  }
}

/** The one line for the coordinator when the count has stopped; written once for the day it stopped at. */
function tellIfStale(data, countedTo, now, isStale) {
  const dir = path.join(data, '..', 'sessions');
  if (!countedTo || !isStale(countedTo, now) || !existsSync(dir)) return;
  const file = path.join(dir, 'FOR-COORDINATOR.md');
  const mark = `LEAGUEBOT's count stands at ${countedTo}`;
  if (existsSync(file) && readFileSync(file, 'utf8').includes(mark)) return;
  appendFileSync(file, `${now.toISOString().slice(0, 16)}Z ${mark}, more than three days old: LIVE's line says so. Look at the task "DEBASER game data" and ${path.join(data, 'tools', 'logs')}.\n`);
}

export async function runBrain({ out, data, now = new Date(), say = console.log } = {}) {
  out = out || process.env.LEAGUEBOT_BUILDS_DIR || 'I:\\DEBASER\\leaguebot-builds';
  data = data || 'I:\\DEBASER\\game-data';
  const { LANE_NAMES, RANK_NAMES, reckon, toBytes } = await import(pathToFileURL(path.join(ROOT, 'app/lib/leaguebot/brain/reckon.ts')).href);
  const { isStale } = await import(pathToFileURL(path.join(ROOT, 'app/lib/leaguebot/brain/line.ts')).href);

  const files = counted(data);
  if (files.length === 0) {
    say(`brain: no lane counts under ${data}: yesterday's total stays`);
    const sheet = path.join(out, 'brain', 'total.json');
    if (existsSync(sheet)) tellIfStale(data, JSON.parse(readFileSync(sheet, 'utf8')).countedTo, now, isStale);
    return null;
  }

  // Rows kept from earlier days are named after the count file they came from, which is never rewritten.
  const rowsDir = path.join(out, 'brain', 'rows');
  mkdirSync(rowsDir, { recursive: true });
  const ids = new Set();
  const kept = [];
  for (const { patch, day, file } of files) {
    const cache = path.join(rowsDir, `${patch}.${day}.bin.gz`);
    if (!existsSync(cache)) {
      const rows = fromDatabase(file, LANE_NAMES, RANK_NAMES);
      writeAside(cache, gzipSync(new Uint8Array(rows.buffer), { level: 1 }));
    }
    const load = () => {
      const bytes = gunzipSync(readFileSync(cache));
      return new Int32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    };
    const x = load();
    for (let k = 0; k < x.length; k += 6) {
      ids.add(x[k + 2]);
      ids.add(x[k + 3]);
    }
    kept.push({ patch, day, load });
  }
  for (const name of readdirSync(rowsDir)) if (!kept.some((p) => name === `${p.patch}.${p.day}.bin.gz`)) unlinkSync(path.join(rowsDir, name));

  const dates = calendar(data);
  const riot = (patch) => dates.find((p) => p.patch === patch)?.also?.riot ?? `${Number(patch.split('.')[0]) + 10}.${patch.split('.')[1]}`;
  const patches = kept.map((p) => ({ patch: riot(p.patch), changes: changesOf(data, p.patch), load: () => asMeetings(p.load()) }));
  const newest = kept.at(-1).patch;
  const today = now.toISOString().slice(0, 10);
  for (const p of dates) {
    const changes = order(p.patch, newest) > 0 && p.from <= today ? changesOf(data, p.patch) : [];
    if (changes.length > 0) patches.push({ patch: riot(p.patch), changes, load: () => null });
  }

  const total = reckon([...ids], patches);
  const packed = gzipSync(toBytes(total));
  const meta = {
    version: 1,
    made: now.toISOString(),
    countedTo: kept.at(-1).day,
    patches: patches.map((p) => p.patch),
    champions: total.champions,
    changes: total.changes,
    sha256: createHash('sha256').update(packed).digest('hex'),
  };
  writeAside(path.join(out, 'brain', 'total.bin.gz'), packed);
  writeAside(path.join(out, 'brain', 'total.json'), JSON.stringify(meta) + '\n');
  say(`brain: ${patches.length} patches (${meta.patches[0]} to ${meta.patches.at(-1)}), ${total.champions.length} champions, counted to ${meta.countedTo}, file ${Math.round(packed.length / 1024)} KB`);
  tellIfStale(data, meta.countedTo, now, isStale);
  return meta;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const value = (name) => {
    const at = process.argv.indexOf(name);
    return at >= 0 ? process.argv[at + 1] : undefined;
  };
  try {
    os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {
    // Not allowed here: it runs at the usual priority.
  }
  try {
    await runBrain({ out: value('--out'), data: value('--data') });
  } catch (error) {
    console.error(`leaguebot-brain: ${error instanceof Error ? error.message : error} (yesterday's total stays)`);
    process.exitCode = 1;
  }
}
