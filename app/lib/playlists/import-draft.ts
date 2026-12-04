import { MAX_PLAYLIST_NAME, type Playlist, type PlaylistItem } from '../audio/library';
import { youtubeIdOf, youtubeWatchUrl } from '../watch/links';
import type { ImportRead } from './import-parse';
import { MAX_IMPORT_SONGS } from './import-parse';
import { MAX_MATCHES, type ScoredMatch, type SourceSong } from './match';

/**
 * An import in progress (SPEC-downloads-playlists.md part 3, step 3: "customizable from the whole process"): one section
 * per song, in the list's order, each with its matches, its pick and INCLUDE / SKIP; the list's name. Pure: the window
 * keeps it in this browser through KEPT (`import-draft-store.ts`) until SAVE or START OVER.
 */

export const IMPORT_DRAFT_VERSION = 1;

export type SectionState = 'waiting' | 'matched' | 'none' | 'failed';

export type DraftSection = {
  /** Stable through moves: the window's key for the section. */
  key: string;
  song: SourceSong;
  state: SectionState;
  /** Best first, at most `MAX_MATCHES`. */
  matches: ScoredMatch[];
  /** The id of the picked match, or null. */
  picked: string | null;
  included: boolean;
};

export type ImportDraft = {
  version: typeof IMPORT_DRAFT_VERSION;
  ownerId: string;
  name: string;
  sections: DraftSection[];
  /** The saved playlist this draft re-opens, when it was opened from one. */
  playlistId?: string;
  /** That playlist's items that are not YouTube videos (the site's songs, other links): kept as they are, after the rest. */
  others?: PlaylistItem[];
};

let counter = 0;
const newKey = (): string => {
  counter += 1;
  return `s${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
};

const tidyName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYLIST_NAME).trim();

function section(song: SourceSong, matches: ScoredMatch[] = []): DraftSection {
  return { key: newKey(), song, state: matches.length > 0 ? 'matched' : 'waiting', matches, picked: matches[0]?.id ?? null, included: true };
}

/** A fresh draft from what was pasted or uploaded: every section waiting for its matches. */
export function draftFromRead(read: ImportRead, ownerId: string): ImportDraft {
  return { version: IMPORT_DRAFT_VERSION, ownerId, name: tidyName(read.name) || 'IMPORTED PLAYLIST', sections: read.songs.map((song) => section(song)) };
}

/**
 * A YouTube playlist's videos: each already plays here, so each section starts matched with its own video picked
 * (`FROM THE PLAYLIST`); MATCH AGAIN or a search by hand finds others.
 */
export function draftFromVideos(name: string, videos: { song: SourceSong; id: string; title: string; seconds: number | null }[], ownerId: string): ImportDraft {
  const sections = videos.slice(0, MAX_IMPORT_SONGS).map(({ song, id, title, seconds }) =>
    section(song, [{ id, title, channel: '', ...(seconds !== null ? { durationSeconds: seconds } : {}), score: 100, official: false, reasons: ['FROM THE PLAYLIST'] }]),
  );
  return { version: IMPORT_DRAFT_VERSION, ownerId, name: tidyName(name) || 'YOUTUBE PLAYLIST', sections };
}

/** A saved playlist opened in the IMPORT window again to re-pick: its songs, each with its current video picked. */
export function draftFromPlaylist(playlist: Playlist): ImportDraft {
  const sections: DraftSection[] = [];
  const others: PlaylistItem[] = [];
  for (const item of playlist.items) {
    const id = item.link ? youtubeIdOf(item.link) : null;
    if (!item.link || id === null) {
      others.push(item);
      continue;
    }
    const song: SourceSong = item.from ? { title: item.from.title, artists: item.from.artist ? [item.from.artist] : [] } : { title: item.link.title, artists: [] };
    sections.push(section(song, [{ id, title: item.link.title, channel: '', score: 100, official: false, reasons: ['IN THE PLAYLIST NOW'] }]));
  }
  return { version: IMPORT_DRAFT_VERSION, ownerId: playlist.ownerId, name: playlist.name, sections, playlistId: playlist.id, ...(others.length > 0 ? { others } : {}) };
}

function change(draft: ImportDraft, key: string, edit: (section: DraftSection) => DraftSection): ImportDraft {
  return { ...draft, sections: draft.sections.map((one) => (one.key === key ? edit(one) : one)) };
}

/**
 * A song's matches arrived. The pick stays where the person put it if that match is still among them; otherwise the
 * best is picked. Matches kept from before (the playlist's own video) stay on top.
 */
export function withMatches(draft: ImportDraft, key: string, matches: ScoredMatch[]): ImportDraft {
  return change(draft, key, (one) => {
    const kept = one.matches.filter((m) => m.reasons.includes('FROM THE PLAYLIST') || m.reasons.includes('IN THE PLAYLIST NOW'));
    const seen = new Set(kept.map((m) => m.id));
    const merged = [...kept, ...matches.filter((m) => !seen.has(m.id))].slice(0, MAX_MATCHES);
    const picked = merged.some((m) => m.id === one.picked) ? one.picked : (merged[0]?.id ?? null);
    return { ...one, matches: merged, picked, state: merged.length > 0 ? 'matched' : 'none' };
  });
}

/** The match route could not answer for this song (a refusal or the network): MATCH AGAIN asks again. */
export function withFailed(draft: ImportDraft, key: string): ImportDraft {
  return change(draft, key, (one) => (one.matches.length > 0 ? one : { ...one, state: 'failed' }));
}

/** A section put back to waiting, for MATCH AGAIN or a search by hand. */
export function withWaiting(draft: ImportDraft, key: string): ImportDraft {
  return change(draft, key, (one) => ({ ...one, state: 'waiting' }));
}

export function pick(draft: ImportDraft, key: string, matchId: string): ImportDraft {
  return change(draft, key, (one) => (one.matches.some((m) => m.id === matchId) ? { ...one, picked: matchId } : one));
}

export function setIncluded(draft: ImportDraft, key: string, included: boolean): ImportDraft {
  return change(draft, key, (one) => ({ ...one, included }));
}

/** Moves a section by `by` places (negative is up), stopping at either end. */
export function move(draft: ImportDraft, key: string, by: number): ImportDraft {
  const from = draft.sections.findIndex((one) => one.key === key);
  if (from < 0) return draft;
  return moveTo(draft, key, from + by);
}

/** Moves a section to a place (a drag's drop), stopping at either end. */
export function moveTo(draft: ImportDraft, key: string, to: number): ImportDraft {
  const from = draft.sections.findIndex((one) => one.key === key);
  if (from < 0) return draft;
  const place = Math.max(0, Math.min(draft.sections.length - 1, to));
  if (place === from) return draft;
  const sections = [...draft.sections];
  const [moved] = sections.splice(from, 1);
  sections.splice(place, 0, moved);
  return { ...draft, sections };
}

export function rename(draft: ImportDraft, name: string): ImportDraft {
  return { ...draft, name: tidyName(name) };
}

/** A song added by hand, at the end, waiting for its matches. */
export function addSong(draft: ImportDraft, song: SourceSong): ImportDraft {
  if (draft.sections.length >= MAX_IMPORT_SONGS) return draft;
  return { ...draft, sections: [...draft.sections, section(song)] };
}

/** `MATCHED 34 OF 120`: sections with a match, sections answered either way, and all of them. */
export function progress(draft: ImportDraft): { matched: number; asked: number; total: number } {
  let matched = 0;
  let asked = 0;
  for (const one of draft.sections) {
    if (one.state === 'matched') matched += 1;
    if (one.state !== 'waiting') asked += 1;
  }
  return { matched, asked, total: draft.sections.length };
}

/** The picked match of a section, or null. */
export function pickedMatch(one: DraftSection): ScoredMatch | null {
  return one.matches.find((m) => m.id === one.picked) ?? null;
}

/** What SAVE stores: the included sections with a pick, in order, each the picked video with the original beside it. */
export function playlistItems(draft: ImportDraft, now: string): PlaylistItem[] {
  const items: PlaylistItem[] = [];
  const seen = new Set<string>();
  for (const one of draft.sections) {
    const chosen = one.included ? pickedMatch(one) : null;
    if (!chosen || seen.has(chosen.id)) continue;
    seen.add(chosen.id);
    items.push({
      trackId: `youtube:${chosen.id}`,
      addedAt: now,
      link: { url: youtubeWatchUrl(chosen.id), kind: 'youtube', title: chosen.title.slice(0, 200) },
      from: { title: one.song.title, artist: one.song.artists.join(', ') },
    });
  }
  for (const other of draft.others ?? []) {
    if (!seen.has(other.trackId)) items.push(other);
  }
  return items;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const isText = (value: unknown): value is string => typeof value === 'string';

function readMatch(value: unknown): ScoredMatch | null {
  if (!value || typeof value !== 'object') return null;
  const m = value as Record<string, unknown>;
  if (!isText(m.id) || !VIDEO_ID.test(m.id) || !isText(m.title) || typeof m.score !== 'number') return null;
  return {
    id: m.id,
    title: m.title.slice(0, 300),
    channel: isText(m.channel) ? m.channel.slice(0, 200) : '',
    ...(typeof m.durationSeconds === 'number' && Number.isFinite(m.durationSeconds) ? { durationSeconds: m.durationSeconds } : {}),
    score: Math.max(0, Math.min(100, Math.round(m.score))),
    official: m.official === true,
    reasons: Array.isArray(m.reasons) ? m.reasons.filter(isText).slice(0, 4) : [],
  };
}

function readSong(value: unknown): SourceSong | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as Record<string, unknown>;
  if (!isText(s.title) || s.title.trim() === '') return null;
  const song: SourceSong = { title: s.title.slice(0, 200), artists: Array.isArray(s.artists) ? s.artists.filter(isText).slice(0, 8) : [] };
  if (isText(s.album)) song.album = s.album.slice(0, 200);
  if (typeof s.durationSeconds === 'number' && Number.isFinite(s.durationSeconds)) song.durationSeconds = s.durationSeconds;
  if (typeof s.explicit === 'boolean') song.explicit = s.explicit;
  return song;
}

/** A stored draft read back, checked; null for another account's, an old version or anything malformed. */
export function readDraft(value: unknown, ownerId: string): ImportDraft | null {
  if (!value || typeof value !== 'object') return null;
  const d = value as Record<string, unknown>;
  if (d.version !== IMPORT_DRAFT_VERSION || d.ownerId !== ownerId || !isText(d.name) || !Array.isArray(d.sections)) return null;
  const sections: DraftSection[] = [];
  for (const raw of d.sections.slice(0, MAX_IMPORT_SONGS)) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const song = readSong(r.song);
    if (!song || !isText(r.key)) continue;
    const matches = (Array.isArray(r.matches) ? r.matches : []).map(readMatch).filter((m): m is ScoredMatch => m !== null).slice(0, MAX_MATCHES);
    const picked = isText(r.picked) && matches.some((m) => m.id === r.picked) ? r.picked : null;
    // A song still being asked about when the window closed is asked again when it opens.
    const state: SectionState = matches.length > 0 ? 'matched' : r.state === 'none' ? 'none' : 'waiting';
    sections.push({ key: r.key, song, state, matches, picked, included: r.included !== false });
  }
  const others = (Array.isArray(d.others) ? d.others : []).filter((item): item is PlaylistItem => !!item && typeof item === 'object' && isText((item as PlaylistItem).trackId) && isText((item as PlaylistItem).addedAt));
  return { version: IMPORT_DRAFT_VERSION, ownerId, name: tidyName(d.name), sections, ...(isText(d.playlistId) ? { playlistId: d.playlistId } : {}), ...(others.length > 0 ? { others } : {}) };
}
