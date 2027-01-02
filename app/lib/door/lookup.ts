import { appleSongNumber, withAppleSong } from '../audio/apple-song';
import type { ImageResult } from '../watch/chat-images';
import type { Picture, Song } from './try-store';
import { SHELF } from './shelf';
import { MOVING, STILL, type FreePicture } from './try-pictures';
import { mayAsk } from './words';

export { mayAsk };

/**
 * Looking up a face or a song by a word, for the door's sketches. Each asks its sources in turn and takes the first that answers;
 * every source is told to leave out what is for adults. The answers are shown from where they lie.
 */
export type Look = 'picture' | 'moving';
export type Found<Thing> = { things: Thing[]; /** Where they are from, as it must be said beside them. */ from: string; /** Said over them, when they are not what was asked for. */ note?: string };
/** No words at all: for songs, the shelf itself. */
export const READY = '';

const WAIT_MS = 7000;
const ask = async (address: string, init?: RequestInit) => {
  const answer = await fetch(address, { ...init, signal: AbortSignal.timeout(WAIT_MS) });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as unknown;
};

/** What moves: GIPHY at its strictest, through the site (`app/api/door/gifs`), for somebody who has no account yet. */
async function gifs(words: string): Promise<Found<Picture>> {
  const answer = (await ask(`/api/door/gifs?q=${encodeURIComponent(words)}`)) as { results?: ImageResult[] };
  return { things: (answer.results ?? []).map((each) => ({ src: each.url, small: each.thumb, moves: true, title: each.title, by: '' })), from: 'Powered by GIPHY' };
}

type ClevelandAnswer = { data?: { title?: string; creators?: { description?: string }[]; images?: { web?: { url?: string } } }[] };
/** A museum's own open pictures (CC0), asked with no key: paintings, prints and things, when Openverse has had its ten questions of the day. */
async function museum(words: string): Promise<Found<Picture>> {
  const answer = (await ask(`https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(words)}&cc0=1&has_image=1&limit=12&fields=title,creators,images`)) as ClevelandAnswer;
  // (The museum has one size, about 300 KB: the site's own picture maker makes them as small as they are shown, and keeps them.)
  const made = (url: string, width: 384 | 828) => `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
  const things = (answer.data ?? []).flatMap((each) => {
    const url = each.images?.web?.url;
    return url === undefined || !url.startsWith('https://openaccess-cdn.clevelandart.org/') ? [] : [{ src: made(url, 828), small: made(url, 384), moves: false, title: each.title ?? '', by: each.creators?.[0]?.description ?? '' }];
  });
  return { things, from: 'Free pictures, by the Cleveland Museum of Art' };
}

type OpenverseAnswer = { results?: { title?: string; creator?: string; thumbnail?: string }[] };
async function openverse(words: string): Promise<Found<Picture>> {
  const answer = (await ask(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(words)}&license=cc0,pdm&mature=false&page_size=20`)) as OpenverseAnswer;
  const things = (answer.results ?? []).flatMap((each) => (each.thumbnail === undefined ? [] : [{ src: each.thumbnail, small: each.thumbnail, moves: false, title: each.title ?? '', by: each.creator ?? '' }]));
  return { things, from: 'Free pictures, by Openverse' };
}

function free(words: string, look: Look): Found<Picture> {
  const all = look === 'moving' ? MOVING : STILL;
  const asked = words.toLowerCase().split(/\s+/);
  const near = (each: FreePicture) => asked.filter((word) => `${each.tags} ${each.title} ${each.by}`.toLowerCase().includes(word)).length;
  const things = [...all].sort((one, two) => near(two) - near(one)).map((each) => ({ src: each.url, small: each.url, moves: look === 'moving', title: each.title, by: each.by }));
  return { things, from: 'Free, by Wikimedia Commons' };
}

export async function lookUpPictures(words: string, look: Look): Promise<Found<Picture>> {
  // (Never Wikimedia Commons' own search here: it can't leave out what is for adults.)
  for (const source of look === 'moving' ? [gifs] : [openverse, museum]) {
    const found = await source(words).catch(() => null);
    if (found !== null && found.things.length > 3) return found;
  }
  return free(words, look);
}

type AppleAnswer = { results?: { trackName?: string; artistName?: string; artworkUrl100?: string; previewUrl?: string; trackId?: number }[] };

/** What our own shelf holds: in the code itself, so it is there whatever else is not. */
const shelf = (note?: string): Found<Song> => ({ things: [...SHELF], from: 'Free, by Wikimedia Commons', note });

/** Songs by name or maker, each with half a minute to hear. Nobody is ever left with nothing to take: without an answer, or without a find, it is the shelf. */
export async function lookUpSongs(words: string): Promise<Found<Song>> {
  if (words === READY) return shelf();
  const answer = (await ask(`https://itunes.apple.com/search?media=music&entity=song&explicit=No&limit=24&country=GB&term=${encodeURIComponent(words)}`).catch(() => null)) as AppleAnswer | null;
  if (answer === null) return shelf('The song search does not answer now. These are ours, take one: you can change it later.');
  const seen = new Set<string>();
  const things = (answer?.results ?? []).flatMap((each) => {
    const key = `${each.trackName?.replace(/\s*[([].*$/, '')} ${each.artistName}`.toLowerCase();
    if (each.trackName === undefined || each.previewUrl === undefined || each.artworkUrl100 === undefined || seen.has(key)) return [];
    seen.add(key);
    return [{ title: each.trackName, credit: each.artistName ?? '', cover: large(each.artworkUrl100), hear: withAppleSong(each.previewUrl, each.trackId) }];
  });
  if (things.length === 0) return shelf(`Nothing found for “${words}”. Another word, or one of ours:`);
  return { things, from: 'Heard by courtesy of iTunes' };
}

const large = (artwork: string) => artwork.replace('100x100', '400x400');
const COVER = /^https:\/\/[a-z0-9-]+\.mzstatic\.com\//;
const covers = new Map<string, Promise<string | null>>();
/**
 * The cover of a song from Apple that somebody wears: a profile keeps the song and its number, not its cover, so Apple is asked for that
 * by the number, once for as long as the page is open. Null for any other song, and when no answer comes.
 */
export function coverOf(hear: string | null): Promise<string | null> {
  const id = appleSongNumber(hear);
  if (id === null) return Promise.resolve(null);
  const had = covers.get(id);
  if (had !== undefined) return had;
  const asked = ask(`https://itunes.apple.com/lookup?id=${id}&country=GB`).then(
    (answer) => {
      const artwork = (answer as AppleAnswer).results?.[0]?.artworkUrl100;
      return artwork !== undefined && COVER.test(artwork) ? large(artwork) : null;
    },
    () => {
      // (Not kept: the next page may have better luck.)
      covers.delete(id);
      return null;
    },
  );
  covers.set(id, asked);
  return asked;
}

/** The first picture of a moving one, small: what is shown of a face among many. Null where its home does not let us. */
export async function stillOf(src: string, side = 160): Promise<string | null> {
  try {
    const shot = await createImageBitmap(await (await fetch(src, { signal: AbortSignal.timeout(WAIT_MS) })).blob());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const cut = Math.min(shot.width, shot.height);
    canvas.getContext('2d')?.drawImage(shot, (shot.width - cut) / 2, (shot.height - cut) / 2, cut, cut, 0, 0, side, side);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}
