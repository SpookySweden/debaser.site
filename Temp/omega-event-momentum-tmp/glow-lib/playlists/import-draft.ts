import { MAX_PLAYLIST_NAME, type ItemAlt, type ItemFit, type Playlist, type PlaylistItem } from '../audio/library';
import { youtubeIdOf, youtubeWatchUrl } from '../watch/links';
import { songLink } from '../watch/songs';
import type { WatchLink } from '../watch/types';
import { parseWebTrackId, webAudioFilePath } from '../web/web-audio';
import type { ImportRead } from './import-parse';
import { MAX_IMPORT_SONGS } from './import-parse';
import { isMatchReason, MAX_MATCHES, type MatchSource, type ScoredMatch, type SourceSong } from './match';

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
  /**
   * HEAL A PLAYLIST (R1205-22): the YouTube videos this song had that CHECK SONGS found gone (removed, private, or no
   * longer allowed to play outside YouTube). Present and not empty: the section is marked GONE, and none of these is
   * offered again.
   */
  gone?: string[];
  /**
   * KEEP THE VERSIONS (R1206-06): the id of a saved playlist's version whose score was never kept (imported before this
   * push). It is saved with no fit and is never kept as another version, so no made-up 100 is stored.
   */
  unscored?: string;
};

/** At most this many other versions are kept with an imported song (the matcher finds more; one is the pick). */
export const MAX_ALTS = 4;
const ALT_TEXT = 120;
/** What the window says of the version a saved playlist holds now: never stored as a reason. */
const NOW_REASON = 'IN THE PLAYLIST NOW';

const storedReasons = (reasons: readonly unknown[]): string[] => reasons.filter((r): r is string => r !== NOW_REASON && isMatchReason(r)).slice(0, 4);

/** A version as a saved playlist keeps it beside the pick. */
function altOf(match: ScoredMatch): ItemAlt {
  return {
    id: match.id,
    title: match.title.slice(0, ALT_TEXT),
    channel: match.channel.slice(0, ALT_TEXT),
    ...(match.durationSeconds !== undefined ? { seconds: Math.round(match.durationSeconds) } : {}),
    ...(match.source !== undefined ? { source: match.source } : {}),
    score: match.score,
    reasons: storedReasons(match.reasons),
    ...(match.trackId !== undefined ? { trackId: match.trackId } : {}),
    ...(match.url !== undefined ? { url: match.url } : {}),
  };
}

/** A kept version back as one of the IMPORT window's matches (RE-PICK). */
function matchOfAlt(alt: ItemAlt): ScoredMatch {
  return {
    id: alt.id,
    title: alt.title,
    channel: alt.channel,
    ...(alt.seconds !== undefined ? { durationSeconds: alt.seconds } : {}),
    ...(alt.source !== undefined ? { source: alt.source } : {}),
    ...(alt.trackId !== undefined ? { trackId: alt.trackId } : {}),
    ...(alt.url !== undefined ? { url: alt.url } : {}),
    score: alt.score,
    official: false,
    reasons: alt.reasons,
  };
}

export type ImportDraft = {
  version: typeof IMPORT_DRAFT_VERSION;
  ownerId: string;
  name: string;
  sections: DraftSection[];
  /** The saved playlist this draft re-opens, when it was opened from one. */
  playlistId?: string;
  /** That playlist's items that were not imported (songs added by hand, other links): kept as they are, after the rest. */
  others?: PlaylistItem[];
  /** What the window says above the songs about how the list was read (a page that held only part of it, say). */
  note?: string;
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

/** How a Spotify or Apple Music page was read, as the server's `/api/playlists/read` says it. */
export type PageReadInfo = { platform: 'spotify' | 'apple'; partial?: boolean; total?: number; thin?: boolean };

const PLATFORM_NAME = { spotify: 'SPOTIFY', apple: 'APPLE MUSIC' } as const;

/** The note a page's read leaves above the songs; null when it read the whole list with artists. */
export function pageNote(read: ImportRead, info: PageReadInfo): string | null {
  const name = PLATFORM_NAME[info.platform];
  const notes: string[] = [];
  if (info.partial) {
    const held = read.songs.length + read.dropped;
    // Spotify's embed says no total: a list of exactly 100 looks the same as a longer one, so it says "AT MOST".
    notes.push(
      info.total !== undefined
        ? `${name}'S PAGE SHOWED ONLY THE FIRST ${held} OF ITS ${info.total} SONGS: THESE ARE THEM. ADD THE REST BELOW, OR UPLOAD A CSV (EXPORTIFY MAKES ONE).`
        : `${name}'S PAGE SHOWS AT MOST ${held} SONGS, SO A LONGER LIST STOPS HERE. IF YOURS HAS MORE, ADD THE REST BELOW, OR UPLOAD A CSV (EXPORTIFY MAKES ONE).`,
    );
  }
  if (info.thin) notes.push(`${name}'S PAGE GAVE THE TITLES BUT NOT THE ARTISTS THIS TIME: THE MATCHES MAY BE LOOSER, SO CHECK EACH PICK.`);
  return notes.length > 0 ? notes.join(' ') : null;
}

/** A fresh draft from a Spotify or Apple Music page: as `draftFromRead`, with the page's note when it has one. */
export function draftFromPage(read: ImportRead, info: PageReadInfo, ownerId: string): ImportDraft {
  const draft = draftFromRead(read, ownerId);
  const note = pageNote(read, info);
  return note === null ? draft : { ...draft, note };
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

/**
 * A file source's match as a playlist keeps it: an Archive file by its MEDIA id, one of the site's own songs by its
 * track id. Null for any other id.
 */
function fileMatch(trackId: string, url: string | undefined, title: string): ScoredMatch | null {
  const web = parseWebTrackId(trackId);
  if (web !== null && web.platform !== 'internet_archive') return null;
  const source: MatchSource = web !== null ? 'archive' : 'debaser';
  if (web === null && (trackId.length > 500 || /^(youtube|link|file|web):/.test(trackId))) return null;
  return {
    id: web !== null ? `ia:${web.externalId}:${web.index}` : `site:${trackId}`,
    title: title.slice(0, 300),
    channel: '',
    source,
    trackId,
    ...(web !== null ? { url: webAudioFilePath('internet_archive', web.externalId, web.index) } : url ? { url } : {}),
    score: 100,
    official: false,
    reasons: ['IN THE PLAYLIST NOW'],
  };
}

/**
 * A saved playlist opened in the IMPORT window again to re-pick: its songs, each with its current version picked. With
 * `gone` (FIND ANOTHER, R1205-22), the songs whose video is gone are marked and looked for again (`markGone`).
 */
export function draftFromPlaylist(playlist: Playlist, gone: readonly string[] = []): ImportDraft {
  const draft = draftFromSaved(playlist);
  return gone.length > 0 ? markGone(draft, gone) : draft;
}

/** The YouTube videos of a saved playlist, each once, in order: what CHECK SONGS asks about. */
export function playlistVideoIds(playlist: Playlist): string[] {
  const ids: string[] = [];
  for (const item of playlist.items) {
    const id = item.link ? youtubeIdOf(item.link) : null;
    if (id !== null && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** Whether any section still offers one of these videos (so FIND ANOTHER has something left to do). */
export function offersAny(draft: ImportDraft, gone: readonly string[]): boolean {
  return draft.sections.some((one) => one.matches.some((m) => gone.includes(m.id)));
}

const goneNote = (n: number): string =>
  `${n} ${n === 1 ? 'SONG WAS' : 'SONGS WERE'} GONE FROM YOUTUBE (REMOVED, PRIVATE OR NOT PLAYABLE OUTSIDE IT): EACH IS MARKED GONE BELOW, WITH NEW CHOICES. SAVE PLAYLIST KEEPS THE FIX.`;

/**
 * FIND ANOTHER (R1205-22): every section offering a gone video loses it, is marked GONE and is looked for again by the
 * import's own matcher (waiting), so its best 3 come back and the best is picked. The list keeps its order: saving moves
 * nothing. Sections with nothing gone are left as they are.
 */
export function markGone(draft: ImportDraft, gone: readonly string[]): ImportDraft {
  const set = new Set(gone);
  let marked = 0;
  const sections = draft.sections.map((one) => {
    const lost = one.matches.filter((m) => set.has(m.id)).map((m) => m.id);
    if (lost.length === 0) return one;
    marked += 1;
    const matches = one.matches.filter((m) => !set.has(m.id));
    const picked = matches.some((m) => m.id === one.picked) ? one.picked : null;
    return { ...one, matches, picked, state: 'waiting' as const, gone: [...new Set([...(one.gone ?? []), ...lost])].slice(0, MAX_MATCHES) };
  });
  return marked === 0 ? draft : { ...draft, sections, note: goneNote(marked) };
}

function draftFromSaved(playlist: Playlist): ImportDraft {
  const sections: DraftSection[] = [];
  const others: PlaylistItem[] = [];
  for (const item of playlist.items) {
    const id = item.link ? youtubeIdOf(item.link) : null;
    // An imported song that was picked from the Archive or the site's own songs (it has its original beside it).
    const file = id === null && item.from && item.link?.kind === 'audio' ? fileMatch(item.trackId, item.link.url, item.link.title) : null;
    if (!item.link || (id === null && file === null)) {
      others.push(item);
      continue;
    }
    const song: SourceSong = item.from ? { title: item.from.title, artists: item.from.artist ? [item.from.artist] : [] } : { title: item.link.title, artists: [] };
    const own: ScoredMatch = file ?? { id: id as string, title: item.link.title, channel: '', score: 100, official: false, reasons: [NOW_REASON] };
    // Its kept score and other versions come back with it (KEEP THE VERSIONS), so RE-PICK + SAVE loses neither.
    const { fit, alts } = readItemVersions(item);
    const picked: ScoredMatch = fit ? { ...own, score: fit.score, reasons: [NOW_REASON, ...fit.reasons] } : own;
    const versions = (alts ?? []).map(matchOfAlt).filter((m) => m.id !== picked.id);
    sections.push({ ...section(song, [picked, ...versions]), ...(fit ? {} : { unscored: picked.id }) });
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
    const gone = new Set(one.gone ?? []);
    const merged = [...kept, ...matches.filter((m) => !seen.has(m.id) && !gone.has(m.id))].slice(0, MAX_MATCHES);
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

const isFileSource = (match: ScoredMatch): boolean => match.source === 'archive' || match.source === 'debaser';

/**
 * KEEP THE VERSIONS (R1206-06): the pick's score and reasons, and up to `MAX_ALTS` other versions found, best first.
 * Never kept: the pick itself, a video found gone, and an old pick whose score was never known.
 */
function keptVersions(one: DraftSection, chosen: ScoredMatch): { fit?: ItemFit; alts?: ItemAlt[] } {
  const gone = new Set(one.gone ?? []);
  const alts = one.matches
    .filter((m) => m.id !== chosen.id && m.id !== one.unscored && !gone.has(m.id))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ALTS)
    .map(altOf);
  return {
    ...(chosen.id !== one.unscored ? { fit: { score: chosen.score, reasons: storedReasons(chosen.reasons) } } : {}),
    ...(alts.length > 0 ? { alts } : {}),
  };
}

/**
 * What SAVE stores: the included sections with a pick, in order, each with the original beside it. A video (YouTube,
 * YouTube Music) is kept as its link; an Archive file or one of the site's own songs by its track id, with a song link
 * (`songLink`, the way a stored queue keeps a song) for its title, so the music library plays it like any other.
 */
export function playlistItems(draft: ImportDraft, now: string): PlaylistItem[] {
  const items: PlaylistItem[] = [];
  const seen = new Set<string>();
  for (const one of draft.sections) {
    const chosen = one.included ? pickedMatch(one) : null;
    if (!chosen) continue;
    const file = isFileSource(chosen) && chosen.trackId !== undefined;
    const trackId = file ? (chosen.trackId as string) : `youtube:${chosen.id}`;
    if (seen.has(trackId)) continue;
    seen.add(trackId);
    const from = { title: one.song.title, artist: one.song.artists.join(', ') };
    const versions = keptVersions(one, chosen);
    if (file) {
      items.push({ trackId, addedAt: now, ...(chosen.url ? { link: songLink({ src: chosen.url, title: chosen.title }) } : {}), from, ...versions });
      continue;
    }
    items.push({ trackId, addedAt: now, link: { url: youtubeWatchUrl(chosen.id), kind: 'youtube', title: chosen.title.slice(0, 200) }, from, ...versions });
  }
  for (const other of draft.others ?? []) {
    if (!seen.has(other.trackId)) items.push(other);
  }
  return items;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const isText = (value: unknown): value is string => typeof value === 'string';

const SOURCES: readonly MatchSource[] = ['youtube', 'youtube-music', 'archive', 'debaser'];
/**
 * A site address (`/audio/...`) or a plain http(s) one: what a site song's PLAY may be given. http too, so a shelf served
 * from a local address (a dev server, the drive's mock shelf) keeps PLAY after a reload (the review's point 2).
 */
const playable = (url: unknown): url is string => isText(url) && url.length <= 2048 && (/^\/(?!\/)/.test(url) || /^https?:\/\//.test(url));

function readMatch(value: unknown): ScoredMatch | null {
  if (!value || typeof value !== 'object') return null;
  const m = value as Record<string, unknown>;
  if (!isText(m.id) || !isText(m.title) || typeof m.score !== 'number') return null;
  const source = SOURCES.find((one) => one === m.source);
  if (m.source !== undefined && source === undefined) return null;
  let file: ScoredMatch | null = null;
  if (source === 'archive' || source === 'debaser') {
    // A file source's id, track id and address must agree, as `fileMatch` makes them.
    file = isText(m.trackId) ? fileMatch(m.trackId, playable(m.url) ? m.url : undefined, m.title) : null;
    if (file === null || file.id !== m.id || file.source !== source) return null;
  } else if (!VIDEO_ID.test(m.id)) return null;
  const artists = Array.isArray(m.artists) ? m.artists.filter(isText).map((a) => a.slice(0, 200)).slice(0, 8) : [];
  return {
    id: m.id,
    title: m.title.slice(0, 300),
    channel: isText(m.channel) ? m.channel.slice(0, 200) : '',
    ...(typeof m.durationSeconds === 'number' && Number.isFinite(m.durationSeconds) ? { durationSeconds: m.durationSeconds } : {}),
    ...(source !== undefined ? { source } : {}),
    ...(artists.length > 0 ? { artists } : {}),
    ...(isText(m.album) ? { album: m.album.slice(0, 200) } : {}),
    ...(file?.trackId !== undefined ? { trackId: file.trackId } : {}),
    ...(file?.url !== undefined ? { url: file.url } : {}),
    score: Math.max(0, Math.min(100, Math.round(m.score))),
    official: m.official === true,
    // Five: the matcher's four, and IN THE PLAYLIST NOW on a saved playlist's pick.
    reasons: Array.isArray(m.reasons) ? m.reasons.filter(isText).slice(0, 5) : [],
  };
}

const score100 = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;

function readFit(value: unknown): ItemFit | null {
  if (!value || typeof value !== 'object') return null;
  const f = value as Record<string, unknown>;
  if (!score100(f.score) || !Array.isArray(f.reasons)) return null;
  return { score: Math.round(f.score), reasons: storedReasons(f.reasons) };
}

/** A kept version read back: a video id, or a file source whose id, track id and address agree (`readMatch`). */
function readAlt(value: unknown): ItemAlt | null {
  if (!value || typeof value !== 'object') return null;
  const a = value as Record<string, unknown>;
  if (!score100(a.score)) return null;
  const match = readMatch({ ...a, durationSeconds: a.seconds });
  if (match === null || (a.url !== undefined && a.url !== match.url)) return null;
  return altOf(match);
}

/**
 * The one read guard for a playlist item's versions (KEEP THE VERSIONS, R1206-06), used by both music repositories and
 * the kept draft: a visitor reads another person's public playlist, so nothing unchecked reaches the page. At most
 * `MAX_ALTS` alts, valid ids only, titles cut to 120, scores 0-100, reasons from the matcher's own list; the song's own
 * version and a repeat dropped. Every other field of the item is left as it was.
 */
export function readItemVersions(item: PlaylistItem): PlaylistItem {
  const { fit, alts, ...rest } = item as PlaylistItem & { fit?: unknown; alts?: unknown };
  const goodFit = readFit(fit);
  const ownVideo = isText(item.trackId) && item.trackId.startsWith('youtube:') ? item.trackId.slice('youtube:'.length) : null;
  const goodAlts: ItemAlt[] = [];
  for (const raw of Array.isArray(alts) ? alts.slice(0, 4 * MAX_ALTS) : []) {
    const alt = readAlt(raw);
    if (alt === null || alt.id === ownVideo || (alt.trackId !== undefined && alt.trackId === item.trackId) || goodAlts.some((a) => a.id === alt.id)) continue;
    goodAlts.push(alt);
    if (goodAlts.length === MAX_ALTS) break;
  }
  return { ...rest, ...(goodFit ? { fit: goodFit } : {}), ...(goodAlts.length > 0 ? { alts: goodAlts } : {}) };
}

/**
 * What a kept version plays as (R1206-06 push 2: TRY and the FALLBACK): a video as its YouTube link, a file as the song
 * link SAVE gives a file pick. Null for a file version with no address.
 */
export function versionLink(alt: ItemAlt): WatchLink | null {
  if (alt.source === 'archive' || alt.source === 'debaser') return alt.url ? songLink({ src: alt.url, title: alt.title }) : null;
  return VIDEO_ID.test(alt.id) ? { url: youtubeWatchUrl(alt.id), kind: 'youtube', title: alt.title.slice(0, 200) } : null;
}

/**
 * USE THIS (R1206-06 push 2, the owner only): the kept version `altId` becomes the item's pick, as SAVE would have kept
 * it, and the pick it replaces joins the other versions by its score (still `MAX_ALTS` at most). Null when the item
 * has no fit (a pick whose score was never kept can't be placed among the versions) or no such version.
 */
export function pickVersion(item: PlaylistItem, altId: string): PlaylistItem | null {
  const read = readItemVersions(item);
  const alt = read.alts?.find((one) => one.id === altId);
  if (read.fit === undefined || alt === undefined) return null;
  const link = versionLink(alt);
  if (link === null) return null;
  const video = read.trackId.startsWith('youtube:') ? read.trackId.slice('youtube:'.length) : null;
  // The old pick's name among the versions: its link's title, else the original song's, so it never just goes.
  const oldTitle = read.link?.title || read.from?.title || '';
  const old: ScoredMatch | null = video !== null
    ? { id: video, title: oldTitle, channel: '', source: 'youtube', score: read.fit.score, official: false, reasons: read.fit.reasons }
    : (() => {
        const file = fileMatch(read.trackId, read.link?.url, oldTitle);
        return file === null ? null : { ...file, score: read.fit.score, reasons: read.fit.reasons };
      })();
  const file = alt.source === 'archive' || alt.source === 'debaser';
  const others = read.alts?.filter((one) => one.id !== altId) ?? [];
  const alts = [...others, ...(old !== null && old.title !== '' ? [altOf(old)] : [])].sort((a, b) => b.score - a.score).slice(0, MAX_ALTS);
  const rest: PlaylistItem = { ...read };
  delete rest.alts;
  return readItemVersions({
    ...rest,
    trackId: file ? (alt.trackId as string) : `youtube:${alt.id}`,
    link,
    fit: { score: alt.score, reasons: alt.reasons },
    ...(alts.length > 0 ? { alts } : {}),
  });
}

/** A playlist's stored items as the repositories hand them over: each through `readItemVersions`. */
export function readPlaylistItems(value: unknown): PlaylistItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (item && typeof item === 'object' && isText((item as PlaylistItem).trackId) ? readItemVersions(item as PlaylistItem) : item) as PlaylistItem);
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
    const gone = Array.isArray(r.gone) ? r.gone.filter((id): id is string => isText(id) && VIDEO_ID.test(id)).slice(0, MAX_MATCHES) : [];
    const unscored = isText(r.unscored) && matches.some((m) => m.id === r.unscored) ? r.unscored : null;
    sections.push({ key: r.key, song, state, matches, picked, included: r.included !== false, ...(gone.length > 0 ? { gone } : {}), ...(unscored !== null ? { unscored } : {}) });
  }
  const others = (Array.isArray(d.others) ? d.others : [])
    .filter((item): item is PlaylistItem => !!item && typeof item === 'object' && isText((item as PlaylistItem).trackId) && isText((item as PlaylistItem).addedAt))
    .map(readItemVersions);
  return { version: IMPORT_DRAFT_VERSION, ownerId, name: tidyName(d.name), sections, ...(isText(d.playlistId) ? { playlistId: d.playlistId } : {}), ...(others.length > 0 ? { others } : {}), ...(isText(d.note) ? { note: d.note.slice(0, 400) } : {}) };
}
