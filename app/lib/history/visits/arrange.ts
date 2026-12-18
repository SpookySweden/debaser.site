import { dayKey, foldLog, logStamp, type LogDay, type LogEntry } from '../sessions';
import type { Play } from '../types';
import { SOURCE_WORDS, type BroughtSource, type Visit } from './types';

/**
 * HISTORY's one log, arranged and shown (SPEC-bring-your-history.md, "HISTORY, organised"). Pure.
 *
 * Plays on the site and lines brought in become one kind of line (`LogLine`), so ARRANGE BY and SHOW treat them the same.
 * ARRANGE BY puts them in groups one way at a time (DAY, SOURCE, SITE, KIND, CHANNEL OR MAKER); SHOW narrows what is
 * there (source, kind, finished or not, a date span, and words). Counts are the person's own lines: no number about anyone else.
 */

export type LineSource = BroughtSource | 'site';
export type LineKind = 'music' | 'video' | 'book' | 'page';

export type LogLine = {
  key: string;
  /** ISO time. */
  at: string;
  title: string;
  maker: string;
  site: string;
  source: LineSource;
  kind: LineKind;
  /** Finished, not finished, or null when nothing says. Only a play on the site knows. */
  finished: boolean | null;
  address: string | null;
  play: Play | null;
  visit: Visit | null;
};

export const ARRANGE_BY = ['day', 'source', 'site', 'kind', 'maker'] as const;
export type ArrangeBy = (typeof ARRANGE_BY)[number];
export const ARRANGE_WORDS: Record<ArrangeBy, string> = { day: 'DAY', source: 'SOURCE', site: 'SITE', kind: 'KIND', maker: 'CHANNEL OR MAKER' };
export const KIND_WORDS: Record<LineKind, string> = { music: 'MUSIC', video: 'VIDEO', book: 'BOOK', page: 'PAGE' };

/** Where a play on the site was: its own host when its ref is a web address, else the site itself. */
const SITE_NAME = 'debaser.site';

function hostOf(ref: string): string | null {
  const host = /^https?:\/\/([^/:?]+)/.exec(ref)?.[1];
  return host === undefined ? null : host.toLowerCase().replace(/^www\./, '');
}

/** At nine tenths of a known length, a play counts as finished. */
function finishedPlay(play: Play): boolean | null {
  if (play.lengthSeconds === null || play.lengthSeconds <= 0 || play.leftAtSeconds === null) return null;
  return play.leftAtSeconds >= play.lengthSeconds * 0.9;
}

export function lineOfPlay(play: Play): LogLine {
  return {
    key: `p:${play.id}`,
    at: play.playedAt,
    title: play.title,
    maker: play.maker,
    site: hostOf(play.ref) ?? SITE_NAME,
    source: 'site',
    kind: play.kind === 'song' ? 'music' : play.kind === 'book' ? 'book' : 'video',
    finished: finishedPlay(play),
    address: /^https?:\/\//.test(play.ref) ? play.ref : null,
    play,
    visit: null,
  };
}

export function lineOfVisit(visit: Visit): LogLine {
  return {
    key: `v:${visit.id}`,
    at: visit.visitedAt,
    title: visit.title,
    maker: visit.maker,
    site: visit.site,
    source: visit.source,
    kind: visit.source === 'youtube-music' ? 'music' : visit.source === 'youtube' ? 'video' : 'page',
    finished: null,
    address: visit.address,
    play: null,
    visit,
  };
}

/* --- SHOW ----------------------------------------------------------------------------------------- */

export type Show = {
  sources: readonly LineSource[];
  kinds: readonly LineKind[];
  finished: 'any' | 'yes' | 'no';
  /** `YYYY-MM-DD`, the reader's own days, either end open. */
  from: string;
  to: string;
  text: string;
};

export const SHOW_ALL: Show = { sources: [], kinds: [], finished: 'any', from: '', to: '', text: '' };

const localDay = (at: string): string => dayKey(new Date(at));

export function passesShow(line: LogLine, show: Show): boolean {
  if (show.sources.length > 0 && !show.sources.includes(line.source)) return false;
  if (show.kinds.length > 0 && !show.kinds.includes(line.kind)) return false;
  if (show.finished === 'yes' && line.finished !== true) return false;
  if (show.finished === 'no' && line.finished !== false) return false;
  if (show.from !== '' || show.to !== '') {
    const day = localDay(line.at);
    if (show.from !== '' && day < show.from) return false;
    if (show.to !== '' && day > show.to) return false;
  }
  const words = show.text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    const haystack = `${line.title} ${line.maker} ${line.site}`.toLowerCase();
    if (!words.every((word) => haystack.includes(word))) return false;
  }
  return true;
}

/** True when nothing is narrowed. */
export const showIsAll = (show: Show): boolean => show.sources.length === 0 && show.kinds.length === 0 && show.finished === 'any' && show.from === '' && show.to === '' && show.text.trim() === '';

/** Each thing narrowing the view, as a chip the reader can take off: its words and the show without it. */
export function showChips(show: Show): Array<{ id: string; label: string; without: Show }> {
  const chips: Array<{ id: string; label: string; without: Show }> = [];
  for (const source of show.sources) chips.push({ id: `source:${source}`, label: `SOURCE: ${SOURCE_WORDS[source]}`, without: { ...show, sources: show.sources.filter((each) => each !== source) } });
  for (const kind of show.kinds) chips.push({ id: `kind:${kind}`, label: `KIND: ${KIND_WORDS[kind]}`, without: { ...show, kinds: show.kinds.filter((each) => each !== kind) } });
  if (show.finished !== 'any') chips.push({ id: 'finished', label: show.finished === 'yes' ? 'FINISHED' : 'NOT FINISHED', without: { ...show, finished: 'any' } });
  if (show.from !== '' || show.to !== '') chips.push({ id: 'span', label: `DATES: ${show.from || 'ANY'} TO ${show.to || 'ANY'}`, without: { ...show, from: '', to: '' } });
  if (show.text.trim() !== '') chips.push({ id: 'text', label: `WORDS: ${show.text.trim().toUpperCase()}`, without: { ...show, text: '' } });
  return chips;
}

export function toggled<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((each) => each !== item) : [...list, item];
}

/* --- ARRANGE BY ----------------------------------------------------------------------------------- */

export type Group = { key: string; label: string; lines: LogLine[] };

const newestFirst = (a: LogLine, b: LogLine) => Date.parse(b.at) - Date.parse(a.at) || (a.key < b.key ? 1 : -1);

/** Lines in groups, one way at a time, each group's lines newest first. DAY uses `arrangeDays`, which folds rooms. */
export function arrange(lines: readonly LogLine[], by: Exclude<ArrangeBy, 'day'>, now: Date): Group[] {
  const groups = new Map<string, Group>();
  for (const line of [...lines].sort(newestFirst)) {
    const [key, label] =
      by === 'source' ? [line.source, SOURCE_WORDS[line.source]]
      : by === 'kind' ? [line.kind, KIND_WORDS[line.kind]]
      : by === 'site' ? [line.site, line.site.toUpperCase()]
      : [line.maker.trim().toLowerCase(), line.maker.trim() === '' ? 'NO NAME GIVEN' : line.maker.trim().toUpperCase()];
    const group = groups.get(key) ?? { key, label, lines: [] };
    group.lines.push(line);
    groups.set(key, group);
  }
  void now;
  // The biggest group first; a tie reads alphabetically.
  return [...groups.values()].sort((a, b) => b.lines.length - a.lines.length || a.label.localeCompare(b.label));
}

export type DayEntry = LogEntry | { kind: 'visit'; key: string; visit: Visit; at: string };
export type Day = { key: string; stamp: string; entries: DayEntry[] };

const entryAt = (entry: DayEntry): number => (entry.kind === 'visit' ? Date.parse(entry.at) : entry.kind === 'play' ? Date.parse(entry.play.playedAt) : Date.parse(entry.plays[0].playedAt));

/** DAY: plays on the site (folded into room sessions as before) and lines brought in, under one heading per day, newest first. */
export function arrangeDays(lines: readonly LogLine[], now: Date): Day[] {
  const days = new Map<string, Day>();
  const dayOf = (key: string, at: Date): Day => {
    const found = days.get(key) ?? { key, stamp: logStamp(at, now), entries: [] };
    days.set(key, found);
    return found;
  };
  const plays = lines.flatMap((line) => (line.play === null ? [] : [line.play]));
  for (const day of foldLog(plays, now) as LogDay[]) dayOf(day.key, new Date(day.entries[0].kind === 'play' ? day.entries[0].play.playedAt : day.entries[0].plays[0].playedAt)).entries.push(...day.entries);
  for (const line of lines) {
    if (line.visit === null) continue;
    const at = new Date(line.at);
    dayOf(dayKey(at), at).entries.push({ kind: 'visit', key: line.key, visit: line.visit, at: line.at });
  }
  return [...days.values()]
    .map((day) => ({ ...day, entries: [...day.entries].sort((a, b) => entryAt(b) - entryAt(a)) }))
    .sort((a, b) => (a.key < b.key ? 1 : -1));
}
