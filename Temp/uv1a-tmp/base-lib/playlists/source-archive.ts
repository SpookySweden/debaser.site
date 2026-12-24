import { resolveWebAudio, type ResolveDeps } from '../web/audio-files';
import { safeFetchJson, type FetchLike } from '../web/safe-fetch';
import { IA_SEARCH_HOSTS, IA_SEARCH_TIMEOUT_MS, iaSearchUrl, parseIaSearch } from '../web/search/providers/internet-archive';
import { webAudioFilePath, webTrackId } from '../web/web-audio';
import { slugify, type MatchCandidate, type SourceSong } from './match';

/**
 * The Internet Archive as a place a song may be found, for IMPORT 2 (SPEC-downloads-playlists.md part 3). Keyless, the
 * same two official APIs MEDIA already reads: the Advanced Search (`internet-archive.ts`) for audio items whose title or
 * description has the song's name and whose creator is its artist, then each of the best few items' metadata
 * (`audio-files.ts`, the bar's own reader) for its files, each file a candidate. A file plays in the browser through the
 * site's own address for it (`/api/web/audio/internet_archive/<item>/<n>`), and a playlist stores it the way a like
 * does (`web:internet_archive:<item>:<n>`), so the music bar plays it later like any MEDIA track.
 *
 * Mostly live recordings, netlabel releases and old 78s: a big label's studio track is rarely there, and the matcher's
 * LIVE / COVER / REMASTER rules rank what is.
 */

/** Items whose files are read for one song: each is one more request to the Archive. */
const ITEMS_READ = 3;
/** Files taken from one item (a concert can have thirty). */
const FILES_PER_ITEM = 40;
const MAX_WORDS = 6;
const AUDIO = 'mediatype:(audio OR etree) AND NOT access-restricted-item:true';
const FEATURE_PART = /\s(?:[([]\s*(?:feat|ft|featuring|with)\b|(?:feat|ft|featuring)\b).*$/i;

/** Letters and digits only, a space between: nothing in them is Lucene syntax (as `searchText` makes MEDIA's words). */
function plainWords(text: string): string {
  return slugify(text)
    .split('-')
    .filter((word) => /^[\p{L}\p{N}]+$/u.test(word))
    .slice(0, MAX_WORDS)
    .join(' ');
}

/** The song's own name, without "(Remastered 2011)", "- Live", "feat. X": the Archive's titles rarely carry them. */
function bareTitle(title: string): string {
  return title.replace(FEATURE_PART, '').replace(/\s*[([][^)\]]*[)\]]/g, '').split(/\s+-\s+/)[0].trim() || title;
}

/** The words a song is searched for by here, `title|artist`: also the answer memory's key. Empty when nothing is left. */
export function archiveWords(song: SourceSong): string {
  const title = plainWords(bareTitle(song.title));
  if (!title) return '';
  return `${title}|${song.artists.length > 0 ? plainWords(song.artists[0]) : ''}`;
}

/** The Advanced Search query for `archiveWords`: the name in the title or the description, by the artist, audio only. */
export function archiveQuery(words: string): string {
  const [title, artist = ''] = words.split('|');
  const all = (field: string, text: string) => `${field}:(${text.split(' ').join(' AND ')})`;
  return [`(${all('title', title)} OR ${all('description', title)})`, ...(artist ? [all('creator', artist)] : []), AUDIO].join(' AND ');
}

export type ArchiveDeps = { fetch?: FetchLike; resolve?: (id: string, deps: ResolveDeps) => ReturnType<typeof resolveWebAudio> };

/** The files of the best few items for these words, as candidates. Throws when the search itself fails. */
export async function archiveSearch(words: string, deps: ArchiveDeps = {}): Promise<MatchCandidate[]> {
  if (!words || words.startsWith('|')) return [];
  const body = await safeFetchJson(iaSearchUrl(archiveQuery(words), 1), { allowedHosts: IA_SEARCH_HOSTS, fetchImpl: deps.fetch, timeoutMs: IA_SEARCH_TIMEOUT_MS });
  const items = parseIaSearch(body, 1, new Date().toISOString()).items.slice(0, ITEMS_READ);
  const resolve = deps.resolve ?? ((id: string, resolveDeps: ResolveDeps) => resolveWebAudio('internet_archive', id, resolveDeps));
  // An item that can't be read is left out; the others still count.
  const read = await Promise.allSettled(items.map((item) => resolve(item.externalId, { fetch: deps.fetch })));
  const out: MatchCandidate[] = [];
  read.forEach((settled, place) => {
    if (settled.status !== 'fulfilled' || settled.value === null) return;
    const id = items[place].externalId;
    const { title: itemTitle, creator, files } = settled.value;
    const single = files.length === 1;
    files.slice(0, FILES_PER_ITEM).forEach((file, index) => {
      const title = (single ? file.title || itemTitle : file.title).trim();
      // A file with no title in an album says nothing about which song it is.
      if (!title) return;
      out.push({
        id: `ia:${id}:${index}`,
        title: title.slice(0, 300),
        channel: creator,
        ...(file.seconds !== null ? { durationSeconds: Math.round(file.seconds) } : {}),
        source: 'archive',
        ...(creator ? { artists: [creator] } : {}),
        ...(!single && itemTitle ? { album: itemTitle } : {}),
        trackId: webTrackId('internet_archive', id, index),
        url: webAudioFilePath('internet_archive', id, index),
      });
    });
  });
  return out;
}
