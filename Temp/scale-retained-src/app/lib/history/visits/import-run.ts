import type { VisitsRepository } from './repository';
import { readTakeoutFile } from './takeout-visits';
import { CHUNK, HistoryPaused, type VisitIn } from './types';

/**
 * Bringing a Takeout file in (SPEC-bring-your-history.md: "A big file shows its progress, can be stopped, and says at the end how
 * many lines came in, were already there, or could not be read"). Pure apart from the repository handed in, so a check runs it
 * on made-up files. Importing twice, or files that overlap, never makes a second line: the repository keeps one line per address
 * and moment, and one Watch Later line per address.
 */

/** Largest file read: the same as the summary import's (`takeout.ts`). */
export const MOST_BYTES = 250 * 1024 * 1024;

export type ImportFile = { name: string; size: number; text: () => Promise<string> };
export type ImportProgress = { file: string; done: number; total: number };
export type ImportSummary = {
  /** Lines that came in (watches and Watch Later lines together). */
  added: number;
  /** Lines already there. */
  had: number;
  /** Lines the file held that could not be read or are never kept. */
  unreadable: number;
  stopped: boolean;
  paused: boolean;
  /** Plain-words trouble per file that was not read at all. */
  problems: string[];
};

export async function runImport(repo: VisitsRepository, files: readonly ImportFile[], onProgress: (progress: ImportProgress) => void, stopped: () => boolean): Promise<ImportSummary> {
  const summary: ImportSummary = { added: 0, had: 0, unreadable: 0, stopped: false, paused: false, problems: [] };
  for (const file of files) {
    if (stopped()) break;
    if (file.size > MOST_BYTES) {
      summary.problems.push(`${file.name.toUpperCase()} IS TOO BIG TO READ HERE (OVER ${MOST_BYTES / 1024 / 1024} MB).`);
      continue;
    }
    let read;
    try {
      read = readTakeoutFile(file.name, await file.text());
    } catch {
      summary.problems.push(`${file.name.toUpperCase()} COULD NOT BE OPENED.`);
      continue;
    }
    if (!read.ok) {
      summary.problems.push(read.problem);
      continue;
    }
    summary.unreadable += read.unreadable;
    if (read.kind === 'history' && read.hint !== undefined) summary.problems.push(read.hint);
    const total = read.lines.length;
    onProgress({ file: file.name, done: 0, total });
    try {
      for (let at = 0; at < total; at += CHUNK) {
        if (stopped()) break;
        let result;
        if (read.kind === 'history') {
          const chunk: VisitIn[] = read.lines.slice(at, at + CHUNK).map((line) => ({ source: line.source, address: line.address, title: line.title, maker: line.maker, at: line.at }));
          result = await repo.add(chunk);
        } else {
          result = await repo.addSaved(read.lines.slice(at, at + CHUNK));
        }
        summary.added += result.added;
        summary.had += result.had;
        summary.unreadable += result.refused;
        onProgress({ file: file.name, done: Math.min(total, at + CHUNK), total });
      }
    } catch (error) {
      if (error instanceof HistoryPaused) {
        summary.paused = true;
        break;
      }
      summary.problems.push(`${file.name.toUpperCase()} STOPPED PART WAY: IT COULD NOT BE KEPT. TRY AGAIN: WHAT CAME IN STAYS, AND NOTHING COMES IN TWICE.`);
    }
  }
  summary.stopped = stopped();
  return summary;
}

/** The end summary, in the window's words. */
export function summaryWords(summary: ImportSummary): string {
  const parts = [`${summary.added} CAME IN`, `${summary.had} WERE ALREADY THERE`, `${summary.unreadable} COULD NOT BE READ`];
  const lead = summary.paused ? 'HISTORY IS PAUSED, SO NOTHING MORE WAS TAKEN. PRESS RESUME AND DROP THE FILE AGAIN. ' : summary.stopped ? 'STOPPED. ' : '';
  return `${lead}${parts.join(', ')}.`;
}
