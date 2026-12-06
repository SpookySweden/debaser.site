/**
 * Where FIND A BUILD's files are kept (SPEC-leaguebot-builds.md, "Where it lives": a folder on SERVER, no database) and
 * how the route reads them. `scripts/leaguebot-builds.mjs fetch` writes `latest.json` and `<ugg patch>\builds\<champion
 * number>.json`; `/api/leaguebot/builds` reads them. Server-side only (it reads files).
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { isPatchNotes, type PatchNotes } from './patch-notes';
import { isTagIndex, type TagIndex } from './tags';
import type { BuildSlice, BuildsLatest } from './ugg-overview';

/** SERVER's folder, unless `LEAGUEBOT_BUILDS_DIR` names another (a laptop, a test). */
export const DEFAULT_BUILDS_DIR = 'I:\\DEBASER\\leaguebot-builds';

export function buildsDir(): string {
  return process.env.LEAGUEBOT_BUILDS_DIR || DEFAULT_BUILDS_DIR;
}

const UGG = /^\d{1,2}_\d{1,2}$/;

async function readJson(...parts: string[]): Promise<unknown> {
  try {
    // The comment keeps the build's file tracer from reading this as "every .json in the project" (Temp/check-build-trace.cjs).
    return JSON.parse(await readFile(path.join(/* turbopackIgnore: true */ ...parts), 'utf8'));
  } catch {
    return null;
  }
}

/** Which patches have been read, or null before the first run. */
export async function readLatest(dir = buildsDir()): Promise<BuildsLatest | null> {
  const got = (await readJson(dir, 'latest.json')) as BuildsLatest | null;
  return got && typeof got.current === 'string' && UGG.test(got.current) && (got.previous === null || (typeof got.previous === 'string' && UGG.test(got.previous))) ? got : null;
}

/** A patch's notes (`<ugg patch>\notes.json`, written by the script's `notes` step), or null before it has run. */
export async function readNotes(ugg: string, dir = buildsDir()): Promise<PatchNotes | null> {
  if (!UGG.test(ugg)) return null;
  const got = await readJson(dir, ugg, 'notes.json');
  return isPatchNotes(got) && got.ugg === ugg ? got : null;
}

/** One champion's cut-down file for one patch, or null. Only a patch name and a champion number reach the path. */
export async function readSlice(ugg: string, championId: number, dir = buildsDir()): Promise<BuildSlice | null> {
  if (!UGG.test(ugg) || !Number.isInteger(championId) || championId <= 0 || championId > 9999) return null;
  const got = (await readJson(dir, ugg, 'builds', `${championId}.json`)) as BuildSlice | null;
  return got && typeof got === 'object' && got.championId === championId && got.ugg === ugg && got.entries && typeof got.entries === 'object' ? got : null;
}

/** A patch's tag index (`<ugg patch>index.json`, written by the script's `index` step, push 3), or null before it has run. */
export async function readIndex(ugg: string, dir = buildsDir()): Promise<TagIndex | null> {
  if (!UGG.test(ugg)) return null;
  const got = await readJson(dir, ugg, 'index.json');
  return isTagIndex(got) && got.ugg === ugg ? got : null;
}

/** The "also" phrases for each tag (`also.json` beside the patches, written by the vocabulary pass), or null. */
export async function readAlso(dir = buildsDir()): Promise<unknown> {
  return readJson(dir, 'also.json');
}
