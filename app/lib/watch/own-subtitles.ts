/**
 * A viewer's own subtitle file (.srt or .vtt) over a KINO player (SPEC-language-picker.md, "A viewer's own file"). It is read
 * and kept in this browser only: nothing is sent anywhere. The players take no orders, so the words are drawn by us, by the
 * time they say (`embed-time.ts`).
 *
 * Pure: no React, no DOM but what is handed in.
 */

export type Cue = { start: number; end: number; text: string };

/** What is kept for one film or episode. `offset`: seconds the words come later than the file says (negative: earlier). */
export type KeptSubtitles = { id: string; name: string; offset: number; cues: Cue[] };

export const OWN_SUBTITLES_KEY = 'debaser.kino.own-subtitles.v1';
/** A long film's subtitles are about 150 KB: anything far past that is not a subtitle file. */
export const OWN_SUBTITLES_MAX_BYTES = 1_000_000;
/** How many films and episodes keep their file; the one used longest ago is let go. */
export const OWN_SUBTITLES_KEPT = 5;
export const OFFSET_STEP = 0.5;

const STAMP = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->\s*(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

function seconds(h: string | undefined, m: string, s: string, ms: string): number {
  return Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s) + Number(ms.padEnd(3, '0')) / 1000;
}

/** A line as plain words: the file's own tags (`<i>`, `<c.red>`, `{\an8}`) come off; it is never read as markup. */
function plain(line: string): string {
  return line
    .replace(/<[^>]*>/g, '')
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

/** The cues of an SRT or VTT file, in time order. Anything that is neither gives none. */
export function parseCues(file: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of file.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/)) {
    const lines = block.split('\n');
    const at = lines.findIndex((line) => STAMP.test(line));
    if (at === -1) continue;
    const found = STAMP.exec(lines[at]) as RegExpExecArray;
    const start = seconds(found[1], found[2], found[3], found[4]);
    const end = seconds(found[5], found[6], found[7], found[8]);
    const text = lines.slice(at + 1).map(plain).filter((line) => line !== '').join('\n');
    if (text !== '' && end > start) cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

/** A file's words: UTF-8 or UTF-16 as it says, else the old Western code page many .srt files are in. */
export function decodeSubtitles(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function isSubtitleName(name: string): boolean {
  return /\.(srt|vtt)$/i.test(name);
}

/** What is said at `at` seconds (cues that overlap are said together); '' for silence. */
export function wordsAt(cues: readonly Cue[], at: number): string {
  let said = '';
  for (const cue of cues) {
    if (cue.start > at) break;
    if (at < cue.end) said = said === '' ? cue.text : `${said}\n${cue.text}`;
  }
  return said;
}

/** The film or episode an embed address plays, the same on VidSrc and VidLink: `movie/603`, `tv/1399/1/2`. */
export function filmOfAddress(url: string): string | null {
  try {
    return /\/((?:movie|tv)\/[\w/-]+?)\/?$/.exec(new URL(url).pathname)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** What the player last said of its time, and whether it was moving then. */
export type Heard = { seconds: number; at: number; moving: boolean };

/** Past this long without a word from the player, the words hold still: a paused player may say nothing at all. */
const RUNS_ON_SECONDS = 1.5;

export function hear(before: Heard | null, said: number, now: number): Heard {
  // The same time said again is a pause. A first word, or a jump, is taken as it is.
  return { seconds: said, at: now, moving: before !== null && said !== before.seconds };
}

/** Where the player is now (milliseconds in, seconds out): between its words, a moving one runs on a little. */
export function placeNow(heard: Heard, now: number): number {
  return heard.seconds + (heard.moving ? Math.min(RUNS_ON_SECONDS, Math.max(0, (now - heard.at) / 1000)) : 0);
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function readAll(store: () => Store): KeptSubtitles[] {
  try {
    const read: unknown = JSON.parse(store().getItem(OWN_SUBTITLES_KEY) ?? '[]');
    return Array.isArray(read) ? (read as KeptSubtitles[]).filter((one) => typeof one?.id === 'string' && Array.isArray(one.cues) && Number.isFinite(one.offset)) : [];
  } catch {
    return [];
  }
}

export function keptFor(store: () => Store, id: string): KeptSubtitles | null {
  return readAll(store).find((one) => one.id === id) ?? null;
}

/** Keeps (or, with `null`, forgets) a film's file. A full or blocked store costs only the keeping. */
export function keep(store: () => Store, id: string, value: KeptSubtitles | null): void {
  const rest = readAll(store).filter((one) => one.id !== id);
  const all = (value === null ? rest : [value, ...rest]).slice(0, OWN_SUBTITLES_KEPT);
  while (true) {
    try {
      store().setItem(OWN_SUBTITLES_KEY, JSON.stringify(all));
      return;
    } catch {
      if (all.length <= 1) return;
      all.pop();
    }
  }
}
