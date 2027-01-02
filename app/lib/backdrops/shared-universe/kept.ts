/**
 * ONE SHARED UNIVERSE: the keeper's list kept over a restart of the site, as one small file of its own in the temp folder (as the baked fields have theirs, `../shared/bake-cache.ts`; `OMEGA_SHARED_DIR` names
 * another). What stands and how the pace went; never who. Older than two hours it is of no use: nobody was there. Server only.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { H, W } from '../cyclical/rails';
import { isId } from './deeds';
import { newKeeper, type Keeper } from './keeper';
import type { Turn } from '../starfieldplus/shared-pace';

const USE = 2 * 3600;
const dir = (): string => process.env.OMEGA_SHARED_DIR || path.join(/* turbopackIgnore: true */ os.tmpdir(), 'debaser-omega-shared');
const file = (): string => path.join(/* turbopackIgnore: true */ dir(), 'list.json');
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** What is written. */
export const textOf = (k: Keeper): string => JSON.stringify({ at: k.ticked, turns: k.turns, holes: k.holes.map(({ id, at, x, y }) => ({ id, at, x, y })) });
/** A keeper from what was written; anything odd in it, and it is a fresh one. `real`: seconds since the epoch. */
export function keeperFrom(text: string | null, boot: string, real: number): Keeper {
  const fresh = newKeeper(boot);
  try {
    const read = JSON.parse(text ?? 'null') as { at?: unknown; turns?: unknown; holes?: unknown } | null;
    if (read === null || !number(read.at) || read.at > real + 5 || real - read.at > USE || !Array.isArray(read.turns) || !Array.isArray(read.holes)) return fresh;
    const turns = read.turns as Turn[], holes = read.holes as { id: string; at: number; x: number; y: number }[];
    if (!turns.every((t) => [t.at, t.moment, t.rails, t.from, t.to, t.over].every(number) && typeof t.why === 'string')) return fresh;
    if (!holes.every((h) => isId(h.id) && number(h.at) && h.x >= 0 && h.x < W && h.y >= 0 && h.y < H)) return fresh;
    return { ...fresh, turns, holes: holes.map((h) => ({ ...h, who: '' })) };
  } catch {
    return fresh;
  }
}
export function readKept(boot: string, real: number): Keeper {
  let text: string | null = null;
  try {
    text = readFileSync(/* turbopackIgnore: true */ file(), 'utf8');
  } catch {
    // (None yet.)
  }
  return keeperFrom(text, boot, real);
}
/** Written beside and put in its place, so that a restart never finds half a file. A disk that refuses costs only the memory of it. */
export function keep(k: Keeper): void {
  try {
    mkdirSync(/* turbopackIgnore: true */ dir(), { recursive: true });
    const side = `${file()}.new`;
    writeFileSync(/* turbopackIgnore: true */ side, textOf(k));
    renameSync(/* turbopackIgnore: true */ side, file());
  } catch {
    // (As it was.)
  }
}
