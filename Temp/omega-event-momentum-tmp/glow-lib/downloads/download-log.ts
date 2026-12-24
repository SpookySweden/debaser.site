/**
 * The DOWNLOADS window's list as plain data (SPEC-downloads-playlists.md part 4, card R1201-44; Luke, 2026-12-01: "also
 * for downloads give a downloads tab accessable with ctrl j, and on the side bar"). No browser, no storage here: the
 * keeping is `download-log-store.ts`, so a check can run every rule of the list in Node.
 *
 * Newest first, at most 500 lines (the oldest dropped), each line enough to show it (title, where from, as what, when,
 * its state) and to ask for the same file again (`again`, the same body the DOWNLOAD key sent).
 */

import type { ExportSong } from '../playlists/export';
import { CHOICE_WORDS, type DownloadChoice } from '../web/download-plan';
import { PLATFORM_LABELS, type WebItem } from '../web/types';

/**
 * A playlist's DOWNLOAD (build 7): its playlist file (`m3u8`), the same as a plain list (`txt`), or a zip of a part of its
 * songs, with the songs themselves, so FETCH AGAIN makes the same file again.
 */
export type PlaylistAgain = { name: string; form: 'm3u8' | 'txt' | 'zip'; songs: ExportSong[]; part?: { from: number; to: number } };

export const DOWNLOAD_LOG_CAP = 500;
/** The version the kept copy is stored under; a copy of another version reads as nothing. */
export const DOWNLOAD_LOG_VERSION = 1;
/** The name the list is kept under, per account (`<account>:downloads`). */
export const DOWNLOAD_LOG_NAME = 'downloads';

/** What the DOWNLOAD key asked the server for, so FETCH AGAIN can ask for it once more. */
export type DownloadAgain = {
  platform: WebItem['platform'];
  externalId: string;
  kind: WebItem['kind'];
  title: string;
  choice: DownloadChoice;
  live?: boolean;
  /** A playlist's download: then `platform`, `externalId`, `kind` and `choice` only fill the shape. */
  playlist?: PlaylistAgain;
  /** DOWNLOAD MY THINGS (SPEC-download-my-things.md push 4): the account's own zip, made by the export desk, not MEDIA. */
  thing?: 'export';
};

/** An export job's number is kept as `export:<id>`, so the watcher knows which desk to ask. */
export const EXPORT_JOB_MARK = 'export:';
export const isExportJob = (job: string): boolean => job.startsWith(EXPORT_JOB_MARK);
export const exportJobId = (job: string): string => (isExportJob(job) ? job.slice(EXPORT_JOB_MARK.length) : job);
export const EXPORT_TITLE = 'DOWNLOAD MY THINGS';
/** What an export line asks for again. */
export const EXPORT_AGAIN: DownloadAgain = { platform: 'youtube' as WebItem['platform'], externalId: '', kind: 'video' as WebItem['kind'], title: EXPORT_TITLE, choice: 'video' as DownloadChoice, thing: 'export' };

/** `working`: a download the server is making first (YouTube, Vimeo, Twitch: push 3), its job's words in `words`. */
export type DownloadLineState = 'sent' | 'refused' | 'working';

export type PressResult =
  | { state: 'sent'; name: string }
  | { state: 'refused'; words: string }
  | { state: 'working'; job: string; words: string; percent: number | null };

export type DownloadLine = {
  id: string;
  title: string;
  /** Where from, as the reader reads it: YOUTUBE, INTERNET ARCHIVE... */
  from: string;
  /** As what: VIDEO, AUDIO, EPUB, ZIP... */
  as: string;
  /** When (ISO). */
  at: string;
  state: DownloadLineState;
  /** For a refused line, the one plain line why; for a working one, the job's own words. */
  words?: string;
  /** For a working line: the server's job number, and how far it is (null before it knows). */
  job?: string;
  percent?: number | null;
  again: DownloadAgain;
};

/** The words for a file's extension, as the window shows them. */
export function asWords(name: string, choice: DownloadChoice): string {
  const extension = (/\.([A-Za-z0-9]{1,6})$/.exec(name)?.[1] ?? '').toLowerCase();
  if (extension === 'epub') return 'EPUB';
  if (extension === 'pdf') return 'PDF';
  if (extension === 'zip') return 'ZIP';
  if (extension === 'mp3') return 'MP3';
  if (extension === 'txt') return 'TEXT';
  if (/^(mp4|webm|ogv|mkv|mov)$/.test(extension)) return 'VIDEO';
  if (/^(ogg|oga|opus|m4a|flac|wav|aac)$/.test(extension)) return 'AUDIO';
  if (/^(jpg|jpeg|png|gif|webp|svg|tif|tiff)$/.test(extension)) return 'PICTURE';
  return CHOICE_WORDS[choice] ?? 'FILE';
}

export function fromWords(platform: WebItem['platform']): string {
  return PLATFORM_LABELS[platform] ?? String(platform).toUpperCase();
}

/** A new line for a press, sent or refused. `now` and `id` are given so a check can fix them. */
export function lineFor(
  again: DownloadAgain,
  outcome: PressResult,
  now: Date = new Date(),
  id: string = `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
): DownloadLine {
  return {
    id,
    title: again.title.trim() === '' ? 'UNTITLED' : again.title.trim(),
    from: again.thing === 'export' ? 'YOUR THINGS' : again.playlist ? again.playlist.name.toUpperCase() : fromWords(again.platform),
    as: again.thing === 'export' ? 'ZIP' : again.playlist ? (again.playlist.form === 'zip' ? 'ZIP' : 'PLAYLIST FILE') : outcome.state === 'sent' ? asWords(outcome.name, again.choice) : asWords('', again.choice),
    at: now.toISOString(),
    state: outcome.state,
    ...(outcome.state === 'refused' ? { words: outcome.words } : {}),
    ...(outcome.state === 'working' ? { words: outcome.words, job: outcome.job, percent: outcome.percent } : {}),
    again,
  };
}

/** A line's job ending (or moving on): the same line, same id and time, with its new state. */
export function settleLine(line: DownloadLine, outcome: PressResult): DownloadLine {
  const next = lineFor(line.again, outcome, new Date(line.at), line.id);
  return { ...next, as: outcome.state === 'sent' ? next.as : line.as };
}

/** The list with `line` on top, at most `cap` long (the oldest dropped). Never changes the list given. */
export function addLine(list: readonly DownloadLine[], line: DownloadLine, cap: number = DOWNLOAD_LOG_CAP): DownloadLine[] {
  return [line, ...list.filter((kept) => kept.id !== line.id)].slice(0, Math.max(0, cap));
}

/** The list without that line (the file on the computer is never touched). */
export function removeLine(list: readonly DownloadLine[], id: string): DownloadLine[] {
  return list.filter((line) => line.id !== id);
}

/** Only well-formed lines, newest first, at most the cap: what a kept copy is read back as. */
export function cleanList(value: unknown): DownloadLine[] {
  if (!Array.isArray(value)) return [];
  const lines = value.filter(
    (line): line is DownloadLine =>
      line !== null &&
      typeof line === 'object' &&
      typeof (line as DownloadLine).id === 'string' &&
      typeof (line as DownloadLine).title === 'string' &&
      typeof (line as DownloadLine).at === 'string' &&
      ((line as DownloadLine).state === 'sent' || (line as DownloadLine).state === 'refused' || ((line as DownloadLine).state === 'working' && typeof (line as DownloadLine).job === 'string')) &&
      typeof (line as DownloadLine).again === 'object' &&
      (line as DownloadLine).again !== null,
  );
  return [...lines].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, DOWNLOAD_LOG_CAP);
}

/** When, as a line says it, in this browser's own time: `TODAY 14:05`, else `04.12 14:05`. */
export function whenWords(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  const clock = `${two(at.getHours())}:${two(at.getMinutes())}`;
  const sameDay = at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
  return sameDay ? `TODAY ${clock}` : `${two(at.getDate())}.${two(at.getMonth() + 1)} ${clock}`;
}

/** Where a line opens: the item's title searched on MEDIA (a MEDIA item has no address of its own); a playlist's, nowhere. */
export function openHref(line: Pick<DownloadLine, 'title'> & { again?: Pick<DownloadAgain, 'playlist' | 'thing'> }): string | null {
  if (line.again?.thing === 'export') return '/account';
  if (line.again?.playlist) return null;
  return `/media?q=${encodeURIComponent(line.title)}`;
}

/** FETCH AGAIN's choice for a line: an export line presses DOWNLOAD MY THINGS again, never a MEDIA download. */
export function fetchAgain<T>(
  line: Pick<DownloadLine, 'id' | 'again'>,
  userId: string,
  presses: { pressDownload: (again: DownloadAgain, userId: string, replaces?: string) => Promise<T>; pressMyThings: (userId: string, replaces?: string) => Promise<T> },
): Promise<T> {
  return line.again.thing === 'export' ? presses.pressMyThings(userId, line.id) : presses.pressDownload(line.again, userId, line.id);
}
