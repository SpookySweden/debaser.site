/**
 * Finding a song from another platform's playlist among YouTube's results (SPEC-downloads-playlists.md part 3; Luke,
 * 2026-12-01: "if its something like spotify use a pristine alogrithm to find the alternatives").
 *
 * The scoring is spotDL's (`spotdl/utils/matching.py`, `order_results`, v4.6.0 at 58ced9a; MIT licence, Copyright (c)
 * 2021 spotDL), carried over to TypeScript with its constants kept: a result shares a word with the song or is dropped;
 * the artist score and the name score are each out of 100; every "remix / live / cover / remaster..." word in the result
 * but not in the song takes 15 off the name; a name at 60 or under, or an artist under 70, is dropped; the length match
 * is `exp(-0.1 x seconds apart) x 100`, under 25 dropped, under 50 dropped unless the rest is strong.
 *
 * What differs here, and why:
 * - No views bonus (spotDL's last step): counts and popularity never reach the browser (`.claude/rules/media.md`).
 * - No album (YouTube search gives none) and no ISRC search. spotDL's `artists_match_fixup2` (for its YouTube Music
 *   results) is kept for the "Artist - Topic" channels, which are YouTube's own official-audio uploads: those count as
 *   spotDL's "verified" songs.
 * - A plain video (not a Topic upload) has no artist list, as in spotDL's YouTube source, but its channel name is what
 *   the first fallback compares (spotDL compares an empty name there and leans on the title alone).
 * - A Topic channel names only a release's main artist: when a song has several artists and the channel is one of them
 *   (spelling 85 or more), that is the artist score, rather than an average that counts the others as missing.
 * - A length missing on either side (pasted lines rarely have one) skips the length rules instead of failing them.
 * - Ties lean to official audio: two points for a Topic upload when sorting, never in the score shown.
 * - IMPORT 2 adds sources (`match-sources.ts`). A YouTube Music song row comes with its artists and album, as spotDL's own
 *   YouTube Music results do, and counts as "verified" (spotDL's word for a song row there); so does one of the site's
 *   own songs, with its credit as the artist. An Internet Archive file has its item's creator as the artist, not
 *   verified. The album is a reason line (SAME ALBUM), never part of the score.
 * - Each kept result carries a short reason line for the review window ("SAME LENGTH · OFFICIAL AUDIO").
 */

/** The song as the other platform listed it. */
export type SourceSong = {
  title: string;
  /** The main artist first, as the platform lists them. May be empty for a pasted line with no artist. */
  artists: string[];
  album?: string;
  durationSeconds?: number;
  explicit?: boolean;
};

/** Where a version was found. Left out on what IMPORT 1 kept: that was YouTube. */
export type MatchSource = 'youtube' | 'youtube-music' | 'archive' | 'debaser';

/** One result, as the match source read it. */
export type MatchCandidate = {
  /**
   * YouTube and YouTube Music: the video id. The Internet Archive: `ia:<item>:<file number>`. The site's own songs:
   * `site:<track id>`.
   */
  id: string;
  title: string;
  /** The channel's name (YouTube), the artists (YouTube Music), the item's creator (Archive), the credit (the site). */
  channel: string;
  durationSeconds?: number;
  source?: MatchSource;
  /** The artists as the source lists them (YouTube Music, the Archive's creator, the site's credit). */
  artists?: string[];
  album?: string;
  /** What a playlist stores for a file source: `web:internet_archive:<item>:<n>`, or the site's own track id. */
  trackId?: string;
  /** Where the browser plays a file source: the site's own address for it. */
  url?: string;
};

export type ScoredMatch = MatchCandidate & {
  /** 0-100, rounded. */
  score: number;
  /** An "Artist - Topic" channel: YouTube's official audio upload of a release. */
  official: boolean;
  /** Short reasons, shown joined by " · ". */
  reasons: string[];
};

/** The best this many are shown under each song; `[ MORE ]` shows up to `MAX_MATCHES`. */
export const SHOWN_MATCHES = 3;
export const MAX_MATCHES = 8;

export const FORBIDDEN_WORDS: readonly string[] = [
  'bassboosted', 'remix', 'remastered', 'remaster', 'reverb', 'bassboost', 'live', 'acoustic', '8daudio', 'concert',
  'acapella', 'slowed', 'instrumental', 'cover', 'karaoke',
];

/** Words that join artist names in a channel name or title ("velmar-und-misdemeanor", "wasted-feat-alice-gray"). */
export const ARTIST_JOIN_WORDS: readonly string[] = ['feat', 'ft', 'featuring', 'with', 'mit', 'x', 'and', 'und', 'vs'];

const TOPIC_SUFFIX = /\s+-\s+topic$/i;

/**
 * spotDL's `slugify`: lower case, accents dropped, every run of other characters one dash. Letters of every script are
 * kept (spotDL transliterates them; dropping them would leave a Japanese title empty).
 */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}$!@]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

const squash = (slug: string): string => slug.replace(/-/g, '');

/**
 * rapidfuzz's `fuzz.ratio`, the normalised Indel similarity: 2 x the longest common subsequence over both lengths, out
 * of 100. Takes strings, or lists of words (compared word by word, as spotDL compares tuples).
 */
export function ratio(a: string | readonly string[], b: string | readonly string[]): number {
  const left = typeof a === 'string' ? Array.from(a) : a;
  const right = typeof b === 'string' ? Array.from(b) : b;
  const total = left.length + right.length;
  if (total === 0) return 100;
  if (left.length === 0 || right.length === 0) return 0;
  let previous = new Array<number>(right.length + 1).fill(0);
  for (let i = 1; i <= left.length; i += 1) {
    const current = new Array<number>(right.length + 1).fill(0);
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = left[i - 1] === right[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }
  return (2 * previous[right.length] * 100) / total;
}

/** spotDL's `contains_words`: the slug appears in the other as a run of whole words. */
export function containsWords(words: string, inside: string): boolean {
  if (!words) return false;
  return `-${inside}-`.includes(`-${words}-`);
}

/**
 * spotDL's `based_sort`: both lists sorted, then the first reordered so the words the second also has come first, in
 * the second's order (reversed, as spotDL does it). Returns new lists.
 */
export function basedSort(strings: readonly string[], basedOn: readonly string[]): [string[], string[]] {
  const first = [...strings].sort();
  const second = [...basedOn].sort();
  const place = new Map<string, number>();
  second.forEach((value, index) => place.set(value, index));
  // Python's sort is stable, as Array.prototype.sort is: equal keys keep their sorted order.
  const reordered = [...first].sort((x, y) => (place.get(y) ?? -1) - (place.get(x) ?? -1));
  return [reordered, [...second].reverse()];
}

/** spotDL's `fill_string`: artists missing from `main` but present in `check` are added to `main`. */
function fillString(artists: readonly string[], main: string, check: string): string {
  let result = main;
  let test = squash(main);
  const simple = squash(check);
  for (const artist of artists) {
    const slug = squash(slugify(artist));
    if (slug && simple.includes(slug) && !test.includes(slug)) {
      result += `-${slug}`;
      test += slug;
    }
  }
  return result;
}

/** spotDL's `create_clean_string`, sorted: the artists not already in the name, joined. */
function cleanString(words: readonly string[], text: string): string {
  const inside = squash(slugify(text));
  return words
    .map((word) => squash(slugify(word)))
    .filter((word) => !inside.includes(word))
    .sort()
    .join('-');
}

/** spotDL's `create_song_title`: "Artist, Artist - Title". */
function songTitle(title: string, artists: readonly string[]): string {
  return artists.length > 0 ? `${artists.join(', ')} - ${title}` : title;
}

/**
 * What spotDL calls a Result, read from a YouTube result. A Topic upload is a release: its channel is the artist. Any
 * other video has no artist list, as in spotDL's YouTube source; its channel is only the `author` the fallback compares.
 */
type Result = { name: string; artists: string[]; author: string; verified: boolean; official: boolean; duration?: number };

function resultOf(candidate: MatchCandidate): Result {
  const topic = TOPIC_SUFFIX.test(candidate.channel);
  const channel = candidate.channel.replace(TOPIC_SUFFIX, '').replace(/vevo$/i, '').trim();
  const listed = (candidate.artists ?? []).map((artist) => artist.trim()).filter(Boolean);
  if (listed.length > 0) {
    const songRow = candidate.source === 'youtube-music' || candidate.source === 'debaser';
    return { name: candidate.title, artists: listed, author: listed.join(', '), verified: songRow, official: candidate.source === 'youtube-music', duration: candidate.durationSeconds };
  }
  return { name: candidate.title, artists: topic && channel ? [channel] : [], author: channel, verified: topic, official: topic, duration: candidate.durationSeconds };
}

function checkCommonWord(song: SourceSong, result: Result): boolean {
  const toCheck = squash(slugify(result.name));
  return slugify(song.title).split('-').some((word) => word !== '' && toCheck.includes(word));
}

/** The forbidden words in the result that the song's own name does not have. */
export function forbiddenWordsIn(songName: string, resultName: string): string[] {
  const song = squash(slugify(songName));
  const toCheck = squash(slugify(resultName));
  return FORBIDDEN_WORDS.filter((word) => toCheck.includes(word) && !song.includes(word));
}

function createMatchStrings(song: SourceSong, result: Result): [string, string] {
  const slugName = slugify(song.title);
  const slugTitle = slugify(songTitle(song.title, song.artists));
  let first = slugify(result.name);
  let second = result.verified ? slugName : slugTitle;
  first = fillString(song.artists, first, second);
  second = fillString(song.artists, second, first);
  const [a, b] = basedSort(first.split('-'), second.split('-'));
  return [a.join('-'), b.join('-')];
}

function calcMainArtistMatch(song: SourceSong, result: Result): number {
  if (result.artists.length === 0 || song.artists.length === 0) return 0;
  const songArtists = song.artists.map(slugify);
  const [, sortedResultArtists] = basedSort(songArtists, result.artists.map(slugify));
  const songMain = slugify(song.artists[0]);
  const resultMain = sortedResultArtists[0];

  if (song.artists.length > 1 && result.artists.length === 1) {
    let leftover = `-${resultMain}-`;
    for (const artist of [...songArtists].sort((x, y) => y.length - x.length)) {
      if (artist) leftover = leftover.replace(`-${artist}-`, '-');
    }
    const leftoverWords = leftover.split('-').filter((word) => word && !ARTIST_JOIN_WORDS.includes(word));
    if (containsWords(songMain, resultMain) && leftoverWords.length === 0) return 100;
    const spelling = ratio(squash(songMain), squash(resultMain));
    return spelling >= 85 ? spelling : 0;
  }

  let match = ratio(songMain, resultMain);
  if (match < 50 && songArtists.length > 1) {
    for (const songArtist of songArtists.slice(0, 2)) {
      for (const resultArtist of sortedResultArtists.slice(0, 2)) match = Math.max(match, ratio(songArtist, resultArtist));
    }
  }
  return match;
}

const FEATURE_SPLIT = /\s(?:[([]\s*(?:feat|ft|featuring|with)\b|(?:feat|ft|featuring)\b)/i;

function calcArtistsMatch(song: SourceSong, result: Result): number {
  if (song.artists.length <= 1 || result.artists.length === 0) return 0;

  if (result.artists.length === 1) {
    const slugResultArtist = slugify(result.artists[0]);
    const slugResultName = slugify(result.name);
    const slugSongName = slugify(song.title.split(FEATURE_SPLIT)[0]);
    let titleArtists: string;
    if (containsWords(slugSongName, slugResultName)) {
      titleArtists = `-${slugResultName}-`.replace(`-${slugSongName}-`, '-');
    } else {
      const words = slugResultName.split('-');
      const join = words.findIndex((word) => ARTIST_JOIN_WORDS.includes(word));
      titleArtists = words.slice((join < 0 ? words.length : join) + 1).join('-');
    }
    const main = slugify(song.artists[0]);
    const otherArtists = `-${slugResultArtist}-`.replace(`-${main}-`, '-');
    const otherTitleArtists = `-${titleArtists}-`.replace(`-${main}-`, '-');
    let found = 0;
    for (const artist of song.artists.slice(1).map(slugify)) {
      const hit = containsWords(main, artist)
        ? containsWords(artist, slugResultArtist) || containsWords(artist, titleArtists)
        : containsWords(artist, otherArtists) || containsWords(artist, otherTitleArtists);
      if (hit) found += 1;
    }
    return (found / (song.artists.length - 1)) * 100;
  }

  const [songList, resultList] = basedSort(song.artists.map(slugify), result.artists.map(slugify));
  const others = songList.slice(1);
  const theirs = resultList.slice(1);
  let sum = 0;
  for (let i = 0; i < Math.max(others.length, theirs.length); i += 1) sum += ratio(others[i] ?? '', theirs[i] ?? '');
  return others.length > 0 ? sum / others.length : 0;
}

function artistsFixup1(song: SourceSong, result: Result, score: number): number {
  if (result.verified || score > 50 || song.artists.length === 0) return score;
  let best = Math.max(score, ratio(slugify(song.artists[0]), result.artists.length > 0 ? slugify(result.artists.join(', ')) : slugify(result.author)));
  if (best <= 70) {
    const name = squash(slugify(result.name));
    const inTitle = song.artists.filter((artist) => name.includes(squash(slugify(artist)))).length;
    best = Math.max(best, (inTitle / song.artists.length) * 100);
  }
  if (best <= 70) {
    const left = song.artists.flatMap((artist) => slugify(artist).split('-'));
    const right = result.artists.flatMap((artist) => slugify(artist).split('-'));
    best = Math.max(best, ratio(left, right));
  }
  return best;
}

function artistsFixup2(song: SourceSong, result: Result, score: number): number {
  if (score > 70 || !result.verified || song.artists.length === 0) return score;
  const hasMain = score / (song.artists.length > 1 ? 2 : 1) > 50;
  const [, second] = createMatchStrings(song, result);
  let best = score;
  for (const artist of song.artists.slice(hasMain ? 1 : 0)) {
    if (squash(second).includes(squash(slugify(artist)))) best += 5;
  }
  if (best <= 70) {
    const left = cleanString(song.artists, slugify(song.title));
    const right = cleanString(result.artists, slugify(result.name));
    best = Math.max(best, ratio(left, right));
  }
  return best;
}

function artistsFixup3(song: SourceSong, result: Result, score: number): number {
  if (score > 70 || result.artists.length !== 1 || song.artists.length <= 1) return score;
  const fix = ratio(slugify(result.name), slugify(songTitle(song.title, [song.artists[0]])));
  return Math.min(fix >= 80 ? (score + fix) / 2 : score, 100);
}

function calcNameMatch(song: SourceSong, result: Result): number {
  const [first, second] = createMatchStrings(song, result);
  const [res, mine] = basedSort(slugify(result.name).split('-'), slugify(song.title).split('-'));
  let match = ratio(res.join('-'), mine.join('-'));
  if (match <= 75) match = Math.max(match, ratio(first, second));
  return match;
}

/** The length score, or null when either side has no length. */
export function timeMatch(song: SourceSong, candidate: MatchCandidate): number | null {
  if (song.durationSeconds === undefined || candidate.durationSeconds === undefined) return null;
  return Math.exp(-0.1 * Math.abs(song.durationSeconds - candidate.durationSeconds)) * 100;
}

/**
 * A "(feat. X)", "[with X]" or bare "ft. X" credit in a title. A bare one ends at " - " or a bracket, so what follows it
 * ("- Remastered", "(Live)") stays in the name and its trap still counts.
 */
const FEATURE_CREDIT = /\s*(?:[([]\s*(?:feat|ft|featuring|with)\b[^)\]]*[)\]]|\s(?:feat|ft|featuring)\b(?:(?!\s[-–—]\s)[^()[\]])*)/gi;

/**
 * A DEBASER adaptation (IMPORT 2): a row that lists its artists (YouTube Music, the site's songs) and puts the featured
 * ones in its title as well ("Get Lucky (feat. Pharrell Williams and Nile Rodgers)") is named without that credit when
 * the song's own title has none (a pasted "Daft Punk - Get Lucky"). spotDL never meets it: Spotify's title carries the
 * same credit. The artists are still compared from the row's list. Found by the real answers of 2026-12-04.
 */
function nameForMatch(song: SourceSong, result: Result): Result {
  if (!result.verified || result.artists.length === 0 || FEATURE_SPLIT.test(song.title)) return result;
  const name = result.name.replace(FEATURE_CREDIT, '').trim();
  return name && name !== result.name ? { ...result, name } : result;
}

/** One result scored, or null when spotDL's rules drop it. */
export function scoreCandidate(song: SourceSong, candidate: MatchCandidate): ScoredMatch | null {
  const result = nameForMatch(song, resultOf(candidate));
  if (!checkCommonWord(song, result)) return null;

  let artists: number;
  if (song.artists.length === 0) {
    // A pasted line with no artist: the name alone decides.
    artists = 100;
  } else {
    artists = calcMainArtistMatch(song, result) + calcArtistsMatch(song, result);
    artists /= song.artists.length > 1 ? 2 : 1;
    artists = artistsFixup1(song, result, artists);
    artists = artistsFixup2(song, result, artists);
    artists = artistsFixup3(song, result, artists);
    if (result.verified && result.artists.length === 1 && song.artists.length > 1) {
      const channel = squash(slugify(result.artists[0]));
      const best = Math.max(...song.artists.map((artist) => ratio(squash(slugify(artist)), channel)));
      if (best >= 85) artists = Math.max(artists, best);
    }
  }

  const forbidden = forbiddenWordsIn(song.title, result.name);
  const name = calcNameMatch(song, result) - 15 * forbidden.length;
  if (name <= 60) return null;
  if (artists < 70) return null;

  let average = (artists + name) / 2;
  const time = timeMatch(song, candidate);
  if (time !== null) {
    if (time < 25) return null;
    if (time < 50 && average < 75) return null;
    if (average <= 85) average = (average + time) / 2;
  }
  const score = Math.max(0, Math.min(average, 100));
  return { ...candidate, score: Math.round(score), official: result.official, reasons: reasonsFor(song, candidate, result, artists, forbidden) };
}

function reasonsFor(song: SourceSong, candidate: MatchCandidate, result: Result, artists: number, forbidden: string[]): string[] {
  const reasons: string[] = [];
  if (song.durationSeconds !== undefined && candidate.durationSeconds !== undefined) {
    const apart = Math.abs(song.durationSeconds - candidate.durationSeconds);
    if (apart <= 2) reasons.push('SAME LENGTH');
    else if (apart <= 10) reasons.push(`${apart}S APART`);
    else reasons.push(`${apart}S ${candidate.durationSeconds > song.durationSeconds ? 'LONGER' : 'SHORTER'}`);
  }
  const title = slugify(candidate.title);
  // A file from the Archive or the site is no video: none of YouTube's video kinds is said of it.
  const video = candidate.source === undefined || candidate.source === 'youtube' || candidate.source === 'youtube-music';
  if (result.official || (video && containsWords('official-audio', title))) reasons.push('OFFICIAL AUDIO');
  else if (video && (/vevo$/i.test(candidate.channel.trim()) || containsWords('official-video', title) || containsWords('official-music-video', title))) reasons.push('OFFICIAL VIDEO');
  else if (video && (containsWords('lyrics', title) || containsWords('lyric-video', title))) reasons.push('LYRIC VIDEO');
  if (song.artists.length > 0 && artists >= 90) reasons.push('SAME ARTIST');
  if (song.album && candidate.album && ratio(slugify(song.album), slugify(candidate.album)) >= 90) reasons.push('SAME ALBUM');
  for (const word of forbidden.slice(0, 2)) reasons.push(word.toUpperCase());
  return reasons.slice(0, 4);
}

/** The reasons the import itself gives: a YouTube playlist's own video, and a version found by the person's own search. */
const IMPORT_REASONS: readonly string[] = ['FROM THE PLAYLIST', 'YOUR SEARCH'];
const FIXED_REASONS: readonly string[] = ['SAME LENGTH', 'OFFICIAL AUDIO', 'OFFICIAL VIDEO', 'LYRIC VIDEO', 'SAME ARTIST', 'SAME ALBUM'];

/**
 * Whether a reason is one the matcher (`reasonsFor`) or the import gives (KEEP THE VERSIONS, R1206-06): what a saved
 * playlist's versions may show, so nothing else stored in an item reaches the page.
 */
export function isMatchReason(reason: unknown): reason is string {
  if (typeof reason !== 'string') return false;
  if (FIXED_REASONS.includes(reason) || IMPORT_REASONS.includes(reason)) return true;
  if (/^\d{1,5}S (APART|LONGER|SHORTER)$/.test(reason)) return true;
  return FORBIDDEN_WORDS.some((word) => word.toUpperCase() === reason);
}

/** Every result that passes, best first; at most `MAX_MATCHES`. */
export function rankCandidates(song: SourceSong, candidates: readonly MatchCandidate[]): ScoredMatch[] {
  const seen = new Set<string>();
  const kept: ScoredMatch[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    const scored = scoreCandidate(song, candidate);
    if (scored) kept.push(scored);
  }
  const lean = (match: ScoredMatch) => match.score + (match.official ? 2 : 0);
  return kept.sort((a, b) => lean(b) - lean(a)).slice(0, MAX_MATCHES);
}

/** The words a song is searched for by: "Artist - Title". */
export function searchWordsFor(song: SourceSong): string {
  return songTitle(song.title, song.artists.slice(0, 2)).slice(0, 200);
}
