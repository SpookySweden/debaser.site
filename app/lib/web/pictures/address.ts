import { PODCAST_FEEDS } from '../hosts';

/**
 * The addresses of the pictures SERVER found and kept itself (helper.ts; Luke, 2026-12-17: "scrape a thumbnail one way or another
 * for most things"). Always this site's own path with the copy's name in it, so the page can check one without asking. A picture
 * that is the site's and not the story's own says so in its address (`site-`), and the card says it on the picture. Pure.
 */
export const PICTURE_PATH = '/api/web/picture/';
const OWN = /^\/api\/web\/picture\/(?:site-)?[0-9a-f]{32}$/;

/** The address when it is one of SERVER's own copies, else null. */
export const ownPicture = (value: unknown): string | null => (typeof value === 'string' && OWN.test(value) ? value : null);

export const ownPictureAddress = (key: string, siteOnly: boolean): string => `${PICTURE_PATH}${siteOnly ? 'site-' : ''}${key}`;

const SHOW_PICTURES: ReadonlySet<string> = new Set(PODCAST_FEEDS.flatMap((feed) => (feed.artworkUrl ? [feed.artworkUrl] : [])));

/** What a picture that isn't the item's own is called on the card (Luke, 2026-12-17: "Yes, with a label"); null for the item's own. */
export function pictureLabel(src: string | null | undefined): string | null {
  if (!src) return null;
  if (src.startsWith(`${PICTURE_PATH}site-`)) return "SITE'S PICTURE";
  return SHOW_PICTURES.has(src) ? "SHOW'S PICTURE" : null;
}
