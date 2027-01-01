/**
 * SERVER ONLY: reads what /admin/ops shows from two folders on the host's disk. No browser file may import this one.
 * There is no database table (the coordinator, 2026-11-30: "build it WITHOUT a database table"): on SERVER the folders
 * are `I:\DEBASER\free-models` and `I:\DEBASER\sessions`; with the mock accounts they are the made-up files in
 * `app/lib/ops/fixtures/`; on any other host neither exists and the page says so.
 */
import { readdir, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cardDaysFrom, cardFrom, DAYS_SHOWN, listFrom, mapFrom, nightFrom, usageFrom, type OpsData, type OpsList, type OpsNight } from './ops-format';

/** `chats` and `clock` are LIVE's (`read-live.ts`): the saved chats, and a made-up time for the made-up files. */
export type OpsFolders = { models: string; sessions: string; chats?: string; clock?: string; steps?: string; githubFile?: string };

export const SERVER_FOLDERS: OpsFolders = { models: 'I:\\DEBASER\\free-models', sessions: 'I:\\DEBASER\\sessions' };

/** The saved chats LIVE reads numbers from: those of the account the site runs as. */
export const savedChats = (folders: OpsFolders): string => folders.chats ?? path.join(/* turbopackIgnore: true */ os.homedir(), '.claude', 'projects');

export function fixtureFolders(root: string): OpsFolders {
  const base = path.join(/* turbopackIgnore: true */ root, 'app', 'lib', 'ops', 'fixtures');
  return {
    models: path.join(/* turbopackIgnore: true */ base, 'free-models'),
    sessions: path.join(/* turbopackIgnore: true */ base, 'sessions'),
    chats: path.join(/* turbopackIgnore: true */ base, 'chats'),
    steps: path.join(/* turbopackIgnore: true */ base, 'steps'),
    githubFile: path.join(/* turbopackIgnore: true */ base, 'github.json'),
    // The made-up chats are all from that morning.
    clock: '2026-01-03T12:00:00Z',
  };
}

const inside = (folder: string, name: string) => path.join(/* turbopackIgnore: true */ folder, name);

/** The names in a folder, or null when there is no such folder. */
async function names(folder: string): Promise<string[] | null> {
  try {
    return await readdir(/* turbopackIgnore: true */ folder);
  } catch {
    return null;
  }
}

/** Whether the folder is there at all. */
export const hasFolder = async (folder: string): Promise<boolean> => (await names(folder)) !== null;

async function words(file: string): Promise<string> {
  try {
    return await readFile(/* turbopackIgnore: true */ file, 'utf8');
  } catch {
    return '';
  }
}

/** A JSON file's contents; null when it is missing or half written. */
async function json(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8'));
  } catch {
    return null;
  }
}

export async function readLists(folder: string): Promise<OpsList[]> {
  const days = ((await names(folder)) ?? []).filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().reverse().slice(0, DAYS_SHOWN);
  const read = await Promise.all(days.map(async (name) => listFrom(name.slice(0, 10), await json(inside(folder, name)))));
  return read.filter((list): list is OpsList => list !== null);
}

/** The newest night's result. */
async function lastNight(folder: string): Promise<OpsNight | null> {
  const newest = ((await names(folder)) ?? []).filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().pop();
  return newest === undefined ? null : nightFrom(newest.slice(0, 10), await json(inside(folder, newest)));
}

const jobs = async (folder: string) => ((await names(folder)) ?? []).filter((name) => !name.endsWith('.tmp')).length;

/** Everything the page shows, or null when this host keeps neither folder. */
export async function readOps(folders: OpsFolders): Promise<OpsData | null> {
  const [models, sessions] = await Promise.all([names(folders.models), names(folders.sessions)]);
  if (models === null && sessions === null) return null;
  const board = inside(folders.sessions, 'board');
  const cardFiles = ((await names(board)) ?? []).filter((name) => /^R\d{4}-\d{2,3}\.json$/.test(name));
  const cards = await Promise.all(cardFiles.map(async (name) => cardFrom(await json(inside(board, name)))));
  const queue = inside(folders.models, 'queue');
  const [ledger, cardDays, map, waiting, ready, failed, changelog, bughunt, lore, night] = await Promise.all([
    words(inside(folders.models, 'ledger.jsonl')),
    json(inside(folders.models, 'card-days.json')),
    json(inside(folders.models, 'map-status.json')),
    jobs(inside(queue, 'waiting')),
    jobs(inside(queue, 'ready')),
    jobs(inside(queue, 'failed')),
    readLists(inside(folders.models, 'changelog')),
    readLists(inside(folders.models, 'bughunt')),
    readLists(inside(folders.models, 'lore')),
    lastNight(inside(folders.sessions, 'night')),
  ]);
  return {
    // The newest 300 by their last change: a card's name carries no year, so names cannot say which are newest.
    board: cards
      .filter((card) => card !== null)
      .sort((a, b) => a.updated.localeCompare(b.updated))
      .slice(-300),
    ...usageFrom(ledger),
    card: cardDaysFrom(cardDays),
    queue: { waiting, ready, failed },
    map: mapFrom(map),
    changelog,
    bughunt,
    lore,
    night,
  };
}
