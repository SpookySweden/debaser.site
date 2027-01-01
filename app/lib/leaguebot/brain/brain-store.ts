/**
 * The patch brain's file on SERVER (`<builds folder>\brain\total.json` and `total.bin.gz`, written once a day by
 * `scripts/leaguebot-brain.mjs`). Server-side only (it reads files).
 */

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildsDir } from '../builds/builds-store';
import { fromBytes, type Change } from './reckon';
import type { Counted } from './line';

export type TotalMeta = {
  version: 1;
  made: string;
  countedTo: string;
  patches: string[];
  champions: number[];
  changes: Record<number, Change>;
  /** Of `total.bin.gz`, so that a half-written pair of files is never read. */
  sha256: string;
};

const isMeta = (got: unknown): got is TotalMeta => {
  const m = got as Partial<TotalMeta> | null;
  return !!m && m.version === 1 && typeof m.countedTo === 'string' && typeof m.sha256 === 'string' && Array.isArray(m.champions) && m.champions.length > 0 && !!m.changes && typeof m.changes === 'object';
};

/** The total, or null when it isn't there or isn't whole. */
export async function readTotal(dir = buildsDir()): Promise<Counted | null> {
  try {
    // The comments keep the build's file tracer from reading these as "every such file in the project" (Temp/check-build-trace.cjs).
    const meta: unknown = JSON.parse(await readFile(path.join(/* turbopackIgnore: true */ dir, 'brain', 'total.json'), 'utf8'));
    if (!isMeta(meta)) return null;
    const packed = await readFile(path.join(/* turbopackIgnore: true */ dir, 'brain', 'total.bin.gz'));
    if (createHash('sha256').update(packed).digest('hex') !== meta.sha256) return null;
    const total = fromBytes(gunzipSync(packed), meta.champions, meta.changes);
    return total ? { total, countedTo: meta.countedTo } : null;
  } catch {
    return null;
  }
}
