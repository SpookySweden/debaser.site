/**
 * SERVER ONLY: the saved chats, read for numbers alone. Under the chats folder each project folder holds one file per
 * chat (`<chat>.jsonl`) and, in a folder of the chat's name, its helpers' files, which count as that chat. Only the
 * model, the token counts, the time and the answer's id are taken from a line: never a word of what was said.
 *
 * The place reached in each file is kept, so a week is read once and then only what is new. It is kept in memory, so
 * the first look after the site restarts reads the week again (about 2 GB on 1 January 2027, a few seconds, in pieces
 * so the site goes on answering).
 */
import { open, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { spendOf } from './live-prices';
import type { LiveAnswer } from './live-format';

/** What is looked at: anything older can't be in "last 7 days". */
export const KEPT_MS = 7 * 24 * 60 * 60 * 1000;
const CHUNK = 4 * 1024 * 1024;
const USAGE = Buffer.from('"usage"');

const inside = (...parts: string[]) => path.join(/* turbopackIgnore: true */ ...(parts as [string, ...string[]]));

type Found = { file: string; folder: string; chat: string; size: number; mtime: number; born: number };

async function entries(folder: string) {
  try {
    return await readdir(/* turbopackIgnore: true */ folder, { withFileTypes: true });
  } catch {
    return null;
  }
}

/** Every saved file under the chats folder, with the chat it counts as. Null when there is no such folder. */
export async function savedFiles(root: string): Promise<Found[] | null> {
  const projects = await entries(root);
  if (projects === null) return null;
  const names: { file: string; folder: string; chat: string }[] = [];
  const walk = async (folder: string, project: string, chat: string): Promise<void> => {
    for (const entry of (await entries(folder)) ?? []) {
      const file = inside(folder, entry.name);
      const own = chat !== '' ? chat : entry.name.replace(/\.jsonl$/, '').slice(0, 8);
      if (entry.isDirectory()) await walk(file, project, own);
      else if (entry.name.endsWith('.jsonl')) names.push({ file, folder: project, chat: own });
    }
  };
  for (const project of projects) if (project.isDirectory()) await walk(inside(root, project.name), project.name, '');
  const found = await Promise.all(
    names.map(async (name) => {
      try {
        const seen = await stat(/* turbopackIgnore: true */ name.file);
        return { ...name, size: seen.size, mtime: seen.mtimeMs, born: seen.birthtimeMs };
      } catch {
        return null; // gone meanwhile
      }
    }),
  );
  return found.filter((file) => file !== null);
}

/** The last time anything of each chat was written: only the time of the file, never its words. */
export function lastWritten(files: Found[]): Record<string, string> {
  const newest = new Map<string, number>();
  for (const file of files) newest.set(file.chat, Math.max(newest.get(file.chat) ?? 0, file.mtime));
  return Object.fromEntries([...newest].map(([chat, at]) => [chat, new Date(at).toISOString()]));
}

const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);

export type Counter = {
  /** One entry per answer, keyed by its id, so an answer that stands on several lines counts once. */
  answers: Map<string, LiveAnswer>;
  /** How far each file has been read. */
  places: Map<string, number>;
  leftOut: Set<string>;
};

export const newCounter = (): Counter => ({ answers: new Map(), places: new Map(), leftOut: new Set() });

/** One line of a saved chat: an answer's numbers, if it is one. */
function take(line: Buffer, file: Found, since: number, counter: Counter): void {
  let entry: { type?: unknown; timestamp?: unknown; uuid?: unknown; message?: { id?: unknown; model?: unknown; usage?: Record<string, unknown> } };
  try {
    entry = JSON.parse(line.toString('utf8'));
  } catch {
    return;
  }
  const usage = entry?.message?.usage;
  if (entry.type !== 'assistant' || typeof usage !== 'object' || usage === null) return;
  const t = Date.parse(String(entry.timestamp));
  if (!(t >= since)) return;
  const id = String(entry.message?.id ?? entry.uuid ?? '');
  if (id === '') return;
  // A chat carried on from another one repeats its answers: the chat that had an answer first keeps it.
  const had = counter.answers.get(id);
  if (had !== undefined && had.chat !== file.chat) return;
  const cache = (usage.cache_creation ?? {}) as Record<string, unknown>;
  const write1h = number(cache.ephemeral_1h_input_tokens);
  const tokens = { input: number(usage.input_tokens), write5: Math.max(0, number(usage.cache_creation_input_tokens) - write1h), write1h, read: number(usage.cache_read_input_tokens), output: number(usage.output_tokens) };
  const model = String(entry.message?.model ?? '');
  const spend = spendOf(model, tokens);
  if (spend === null) {
    if (tokens.input + tokens.output + tokens.read > 0) counter.leftOut.add(model.slice(0, 60));
    return;
  }
  // The later lines of one answer carry its final numbers, so the last one stands.
  counter.answers.set(id, { t, chat: file.chat, folder: file.folder, model, ...spend });
}

/** The new part of one file, in pieces, whole lines only: a line half written is left for next time. */
async function readNew(file: Found, since: number, counter: Counter): Promise<void> {
  let from = counter.places.get(file.file) ?? 0;
  if (file.size < from) from = 0; // rewritten: read it again (an answer already counted is only set again)
  if (file.size <= from) return;
  let handle;
  try {
    handle = await open(/* turbopackIgnore: true */ file.file, 'r');
  } catch {
    return;
  }
  try {
    const buffer = Buffer.allocUnsafe(CHUNK);
    let held: Buffer[] = [];
    let at = from;
    let done = from;
    while (at < file.size) {
      const { bytesRead } = await handle.read(buffer, 0, Math.min(CHUNK, file.size - at), at);
      if (bytesRead === 0) break;
      const chunk = buffer.subarray(0, bytesRead);
      let start = 0;
      for (let end = chunk.indexOf(10, start); end !== -1; end = chunk.indexOf(10, start)) {
        const piece = chunk.subarray(start, end);
        const line = held.length === 0 ? piece : Buffer.concat([...held, piece]);
        held = [];
        if (line.indexOf(USAGE) !== -1) take(line, file, since, counter);
        start = end + 1;
        done = at + start;
      }
      if (start < chunk.length) held.push(Buffer.from(chunk.subarray(start)));
      at += bytesRead;
    }
    counter.places.set(file.file, done);
  } finally {
    await handle.close();
  }
}

/** Brings the counter up to now: only files written in the last week, and of each only what is new. */
export async function count(counter: Counter, files: Found[], now: number): Promise<void> {
  const since = now - KEPT_MS;
  // Oldest chat first, so a carried-on chat never takes the answers of the one it came from.
  for (const file of files.filter((one) => one.mtime >= since).sort((a, b) => a.born - b.born)) await readNew(file, since, counter);
  for (const [id, answer] of counter.answers) if (answer.t < since) counter.answers.delete(id);
}
