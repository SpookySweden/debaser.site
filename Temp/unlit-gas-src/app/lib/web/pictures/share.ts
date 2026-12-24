import { decodeEntities, tokensOf, valueOf } from '../../seeing/server/html';

/**
 * A page's share picture: the one it names in its head for a chat or a social site to show beside its link (`og:image`, then
 * `twitter:image`). Read from the page's words and nothing else; no picture inside the page is guessed at. SERVER ONLY in use. Pure.
 */

/** Pages put it near the front: past this many tags there is none. */
const TAGS_MOST = 6000;
const PICTURES_MOST = 3;

const FIRST = new Set(['og:image', 'og:image:url', 'og:image:secure_url']);
const SECOND = new Set(['twitter:image', 'twitter:image:src']);

/**
 * GitHub's drawn cards carry a project's star and fork counts, and MEDIA never shows a count (media.md): that host gives no picture.
 * A picture a project chose for itself comes from another host and is kept.
 */
const NEVER = new Set(['opengraph.githubassets.com']);

/** The words an adult page labels itself with (the RTA label, and Google's own). */
const ADULT = /^(?:adult|mature|restricted|rta-5042-1996-1400-1577-rta)$/i;

export type ShareRead = { pictures: string[]; adult: boolean };

export function readShare(html: string, address: string): ShareRead {
  const first: string[] = [];
  const second: string[] = [];
  let adult = false;
  let tags = 0;
  for (const token of tokensOf(html)) {
    tags += 1;
    if (tags > TAGS_MOST) break;
    if (token.kind !== 'start' || token.name !== 'meta') continue;
    const name = (valueOf(token.attributes, 'property') ?? valueOf(token.attributes, 'name') ?? '').trim().toLowerCase();
    const content = decodeEntities(valueOf(token.attributes, 'content') ?? '').trim();
    if (name === 'rating' && ADULT.test(content)) adult = true;
    const into = FIRST.has(name) ? first : SECOND.has(name) ? second : null;
    if (into === null || content === '') continue;
    let url: URL;
    try {
      url = new URL(content, address);
    } catch {
      continue;
    }
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.href.length > 3000 || NEVER.has(url.hostname)) continue;
    url.hash = '';
    if (!into.includes(url.href)) into.push(url.href);
  }
  return { pictures: [...new Set([...first, ...second])].slice(0, PICTURES_MOST), adult };
}

/** A YouTube link's own still, by its id: the page itself is never opened. */
export function youtubeStill(address: string): string | null {
  const url = new URL(address);
  const host = url.hostname.replace(/^(?:www|m)\./, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1) : host === 'youtube.com' ? (url.searchParams.get('v') ?? /^\/(?:live|shorts|embed)\/([^/]+)/.exec(url.pathname)?.[1] ?? '') : '';
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

/**
 * Openverse's answer for one sound, as the address of its picture: the cover when it lists one, else Freesound's own drawing of the
 * sound's wave, whose address is made from the numbers in the sound file's (Luke, 2026-12-17: "Yes, show the wave"). Null for neither.
 */
export function soundPicture(body: unknown, id: string): { address: string; wave: boolean } | null {
  if (!body || typeof body !== 'object') return null;
  const sound = body as Record<string, unknown>;
  if (sound.mature !== false) return null;
  if (typeof sound.thumbnail === 'string') return { address: `https://api.openverse.org/v1/audio/${id}/thumb/`, wave: false };
  const file = typeof sound.url === 'string' ? /^https:\/\/cdn\.freesound\.org\/previews\/([0-9]{1,6})\/([0-9]{1,9}_[0-9]{1,10})-[hl]q\.(?:mp3|ogg)$/.exec(sound.url) : null;
  return file === null ? null : { address: `https://cdn.freesound.org/displays/${file[1]}/${file[2]}_wave_L.png`, wave: true };
}
