import type { ImageResult } from '../watch/chat-images';
import { webSessionHeaders } from '../web/web-session';
import type { Picture, Song } from './try-store';
import { SONGS } from './try-people';
import { MOVING, STILL, type FreePicture } from './try-pictures';

/**
 * Looking up a face or a song by a word, for the door's sketches. Each asks its sources in turn and takes the first that answers;
 * every source is told to leave out what is for adults. The answers are shown from where they lie.
 */
export type Look = 'picture' | 'moving';
export type Found<Thing> = { things: Thing[]; /** Where they are from, as it must be said beside them. */ from: string };

/** Words that are not looked up at all, whatever a source would answer. (For the site itself: one list, kept on the server.) */
const NOT_ASKED = /\b(sex\w*|porn\w*|nud(e|es|ity)|naked|xxx|hentai|nsfw|gore)\b/i;
export const mayAsk = (words: string) => !NOT_ASKED.test(words);

const WAIT_MS = 7000;
const ask = async (address: string, init?: RequestInit) => {
  const answer = await fetch(address, { ...init, signal: AbortSignal.timeout(WAIT_MS) });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as unknown;
};

/** The site's own picture search: GIPHY for what moves, Wikimedia Commons for what does not. For people with an account. */
async function ours(words: string, look: Look): Promise<Found<Picture>> {
  const headers = await webSessionHeaders();
  if (headers === null) throw new Error('no account');
  const answer = (await ask(`/api/watch/images?kind=${look === 'moving' ? 'gif' : 'image'}&q=${encodeURIComponent(words)}`, { headers })) as { results?: ImageResult[] };
  const things = (answer.results ?? []).map((each) => ({ src: each.url, small: each.thumb, moves: look === 'moving', title: each.title, by: '' }));
  return { things, from: look === 'moving' ? 'Powered by GIPHY' : 'Wikimedia Commons' };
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
  return { things, from: 'Free pictures from Wikimedia Commons' };
}

export async function lookUpPictures(words: string, look: Look): Promise<Found<Picture>> {
  // (Openverse first for what stands still: it can leave out what is for adults, and Commons can't.)
  for (const source of [...(look === 'picture' ? [() => openverse(words)] : []), () => ours(words, look)]) {
    const found = await source().catch(() => null);
    if (found !== null && found.things.length > 3) return found;
  }
  return free(words, look);
}

type AppleAnswer = { results?: { trackName?: string; artistName?: string; artworkUrl100?: string; previewUrl?: string; trackId?: number }[] };

/** Songs by name or maker, each with half a minute to hear. */
export async function lookUpSongs(words: string): Promise<Found<Song>> {
  const answer = (await ask(`https://itunes.apple.com/search?media=music&entity=song&explicit=No&limit=24&country=GB&term=${encodeURIComponent(words)}`).catch(() => null)) as AppleAnswer | null;
  if (answer === null) return { things: [...SONGS], from: 'The search does not answer now: songs from here' };
  const seen = new Set<string>();
  const things = (answer?.results ?? []).flatMap((each) => {
    const key = `${each.trackName?.replace(/\s*[([].*$/, '')} ${each.artistName}`.toLowerCase();
    if (each.trackName === undefined || each.previewUrl === undefined || each.artworkUrl100 === undefined || seen.has(key)) return [];
    seen.add(key);
    return [{ title: each.trackName, credit: each.artistName ?? '', cover: each.artworkUrl100.replace('100x100', '400x400'), hear: each.previewUrl }];
  });
  return { things, from: 'Heard by courtesy of iTunes' };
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
