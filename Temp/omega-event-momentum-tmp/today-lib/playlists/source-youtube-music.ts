import { safeFetchJson, type FetchLike } from '../web/safe-fetch';
import { buildUrl } from '../web/urls';
import type { MatchCandidate } from './match';

/**
 * YouTube Music's song search, for IMPORT 2 (SPEC-downloads-playlists.md part 3: "YouTube Music first, spotDL's choice").
 * Keyless: the same InnerTube search YouTube's own page uses (`youtube-innertube.ts`), asked as YouTube Music's web
 * player (WEB_REMIX) with its "songs" filter, so every row is a release's track with its artists, album and length.
 * spotDL reads YouTube Music the same way (ytmusicapi). Unofficial: if YouTube changes the shape, this throws and the
 * song is matched by the other sources (Luke: methods that may not last are fine, with a fallback).
 *
 * Read from each row: the title and video id (first column), the artists, album and length (second column). The third
 * column is the play count: never read (`.claude/rules/media.md`: counts never reach the browser).
 * Live-checked 2026-12-04: 200 in 578 ms, 20 rows; the first for "Radiohead Weird Fishes" was "Weird Fishes / Arpeggi",
 * Radiohead · In Rainbows · 5:19.
 */

const HOST = 'music.youtube.com';
export const YT_MUSIC_HOSTS = [HOST] as const;
export const YT_MUSIC_TIMEOUT_MS = 6_000;
export const YT_MUSIC_URL = buildUrl(HOST, ['youtubei', 'v1', 'search'], [['prettyPrint', 'false']]);
/** YouTube Music's "Songs" filter. */
export const YT_MUSIC_SONGS = 'EgWKAQIIAWoMEA4QChADEAQQCRAF';
const CLIENT = { clientName: 'WEB_REMIX', clientVersion: '1.20250101.01.00', hl: 'en', gl: 'US' };
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const MAX_ROWS = 20;

export function ytMusicBody(words: string): Record<string, unknown> {
  return { context: { client: CLIENT }, query: words, params: YT_MUSIC_SONGS };
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

type Run = { text: string; pageType?: string; videoId?: string };

function runsOf(column: unknown): Run[] {
  const runs = list(record(record(record(column)?.musicResponsiveListItemFlexColumnRenderer)?.text)?.runs);
  return runs.flatMap((raw) => {
    const run = record(raw);
    if (!run || typeof run.text !== 'string') return [];
    const endpoint = record(run.navigationEndpoint);
    const browse = record(endpoint?.browseEndpoint);
    const pageType = record(record(browse?.browseEndpointContextSupportedConfigs)?.browseEndpointContextMusicConfig)?.pageType;
    const videoId = record(endpoint?.watchEndpoint)?.videoId;
    return [{ text: run.text, ...(typeof pageType === 'string' ? { pageType } : {}), ...(typeof videoId === 'string' ? { videoId } : {}) }];
  });
}

/** `5:19` or `1:02:03` as seconds; undefined for anything else. */
function clock(text: string): number | undefined {
  if (!/^\d{1,2}(:\d{2}){1,2}$/.test(text.trim())) return undefined;
  return text.trim().split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

/** One song row as a candidate, or null when it is not a playable song. */
export function ytMusicRow(renderer: unknown): MatchCandidate | null {
  const row = record(renderer);
  if (!row) return null;
  const columns = list(row.flexColumns);
  const first = runsOf(columns[0]);
  const title = first.map((run) => run.text).join('').trim();
  const id = first.find((run) => run.videoId)?.videoId ?? record(row.playlistItemData)?.videoId;
  if (!title || typeof id !== 'string' || !VIDEO_ID.test(id)) return null;

  // Second column: "Artist & Artist • Album • 5:19", parted by " • " runs.
  const groups: Run[][] = [[]];
  for (const run of runsOf(columns[1])) {
    if (run.text.trim() === '•') groups.push([]);
    else groups[groups.length - 1].push(run);
  }
  const named = groups.filter((group) => !(group.length === 1 && /^(song|video)$/i.test(group[0].text.trim())));
  const artistRuns = named.flat().filter((run) => run.pageType === 'MUSIC_PAGE_TYPE_ARTIST' || run.pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL');
  const artists = (artistRuns.length > 0 ? artistRuns.map((run) => run.text) : (named[0] ?? []).map((run) => run.text).join('').split(/\s*(?:,|&)\s*/))
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 8);
  const album = named.flat().find((run) => run.pageType === 'MUSIC_PAGE_TYPE_ALBUM')?.text.trim();
  const lastGroup = named[named.length - 1] ?? [];
  const seconds = lastGroup.length === 1 ? clock(lastGroup[0].text) : undefined;
  return {
    id,
    title: title.slice(0, 300),
    channel: artists.join(', ').slice(0, 200),
    ...(seconds !== undefined ? { durationSeconds: seconds } : {}),
    source: 'youtube-music',
    ...(artists.length > 0 ? { artists } : {}),
    ...(album ? { album: album.slice(0, 200) } : {}),
  };
}

/** Every song row in a search answer, in YouTube Music's order. Throws when the answer has none of the known shape. */
export function parseYtMusic(body: unknown): MatchCandidate[] {
  const contents = record(body)?.contents;
  if (!record(contents)) throw new Error('unexpected response shape');
  const rows: unknown[] = [];
  const walk = (node: unknown, depth: number) => {
    if (depth > 20 || rows.length >= MAX_ROWS * 2) return;
    if (Array.isArray(node)) return node.forEach((child) => walk(child, depth + 1));
    const value = record(node);
    if (!value) return;
    if (value.musicResponsiveListItemRenderer) return void rows.push(value.musicResponsiveListItemRenderer);
    for (const child of Object.values(value)) walk(child, depth + 1);
  };
  walk(contents, 0);
  const seen = new Set<string>();
  const out: MatchCandidate[] = [];
  for (const row of rows) {
    const candidate = ytMusicRow(row);
    if (candidate && !seen.has(candidate.id)) {
      seen.add(candidate.id);
      out.push(candidate);
    }
    if (out.length >= MAX_ROWS) break;
  }
  return out;
}

export async function ytMusicSearch(words: string, fetchImpl: FetchLike = fetch): Promise<MatchCandidate[]> {
  const body = await safeFetchJson(YT_MUSIC_URL, {
    allowedHosts: YT_MUSIC_HOSTS,
    fetchImpl,
    timeoutMs: YT_MUSIC_TIMEOUT_MS,
    postJson: ytMusicBody(words),
    headers: { Origin: `https://${HOST}`, Referer: `https://${HOST}/` },
  });
  return parseYtMusic(body);
}
