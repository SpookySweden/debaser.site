/**
 * SERVER ONLY: Luke's marks on the MEDIA feed (marks.ts), kept in one small file on SERVER, `I:\DEBASER\media-curation\marks.json`, so
 * there is no database table and a session can read what he marked. No browser file may import this one.
 */
import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { readMarked, type MarkAsked, type MarkedRow } from './marks';

/** SERVER's folder, unless `MEDIA_CURATION_DIR` names another; a dev server keeps its own, away from the live one. */
export function curationDir(env: Record<string, string | undefined> = process.env): string {
  return env.MEDIA_CURATION_DIR || (env.NODE_ENV === 'production' ? 'I:\\DEBASER\\media-curation' : path.join(/* turbopackIgnore: true */ tmpdir(), 'debaser-media-curation'));
}

const fileIn = (dir: string) => path.join(/* turbopackIgnore: true */ dir, 'marks.json');

/** Every mark, newest first; none when nothing has been marked yet. Throws when the file is there but can't be read, so it is never written over, and when the drive itself is missing, which is not the same as no marks. */
export async function readMarks(dir: string): Promise<MarkedRow[]> {
  let text: string;
  try {
    text = await readFile(/* turbopackIgnore: true */ fileIn(dir), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    await access(/* turbopackIgnore: true */ path.parse(path.resolve(/* turbopackIgnore: true */ dir)).root);
    return [];
  }
  const kept: unknown = JSON.parse(text);
  if (!Array.isArray(kept)) throw new Error('marks.json is not a list');
  return kept.map(readMarked).filter((row): row is MarkedRow => row !== null);
}

/** Puts the new file in place. Windows refuses while another request has the old one open (every feed visit reads it), so it is asked again for about a second. */
async function putInPlace(from: string, to: string): Promise<void> {
  for (let tries = 0; ; tries += 1) {
    try {
      return await rename(/* turbopackIgnore: true */ from, to);
    } catch (error) {
      if (tries >= 40 || !['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      await pause(5 + Math.min(tries, 20));
    }
  }
}

/** One write at a time: two quick presses each read the file the other has finished. */
let last: Promise<unknown> = Promise.resolve();

/** Keeps a mark in place of that result's last one, or takes it back (`mark` null). Answers every mark as it now stands. */
export function saveMark(dir: string, asked: MarkAsked, now: () => Date = () => new Date()): Promise<MarkedRow[]> {
  const next = last.then(async () => {
    const others = (await readMarks(dir)).filter((row) => row.key !== asked.key);
    const rows = asked.mark === null ? others : [{ ...asked, mark: asked.mark, at: now().toISOString() }, ...others];
    await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
    const file = fileIn(dir);
    await writeFile(/* turbopackIgnore: true */ `${file}.new`, `${JSON.stringify(rows, null, 1)}\n`);
    await putInPlace(`${file}.new`, file);
    return rows;
  });
  last = next.catch(() => undefined);
  return next;
}
