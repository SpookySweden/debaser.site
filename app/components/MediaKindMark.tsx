import type { CSSProperties } from 'react';
import type { WebItem } from '../lib/web/types';
import { artSlot } from '../lib/ui/art/slots';
import { artOnDisk } from '../lib/ui/art/on-disk';

/** What a MEDIA result is, for the mark that stands where its picture would be. */
export type MediaMarkKind = 'video' | 'audio' | 'image' | 'text' | 'book' | 'film' | 'live' | 'signin' | 'other';

/**
 * The characters (Luke, 2026-11-23: "Do a"): letters of the site's own face until his drawing of a kind is filed. `book` and
 * `signin` joined on 2026-12-16 (his answer to Q12 of the MEDIA redesign). `word` is what the placeholder frame prints.
 */
export const MARKS: Record<MediaMarkKind, { glyph: string; name: string; word: string }> = {
  video: { glyph: '▶', name: 'Video', word: 'VIDEO' },
  audio: { glyph: '♪', name: 'Audio', word: 'AUDIO' },
  image: { glyph: '▦', name: 'Picture', word: 'IMAGE' },
  text: { glyph: '¶', name: 'Text', word: 'TEXT' },
  book: { glyph: '¶', name: 'Book', word: 'BOOK' },
  film: { glyph: '▣', name: 'Film or show', word: 'FILM' },
  live: { glyph: '●', name: 'Live', word: 'LIVE' },
  signin: { glyph: '18+', name: 'Live, sign in to watch', word: 'SIGN IN' },
  other: { glyph: '◆', name: 'Other', word: 'OTHER' },
};

const BOOK_PLATFORMS: readonly WebItem['platform'][] = ['books', 'ipfs', 'standard_ebooks', 'anna'];

/** Whether a result is a book, from its platform and kind: nothing guessed. The card's shape asks the same (`cardKind`). */
export function isBookItem(item: Partial<Pick<WebItem, 'kind' | 'platform' | 'book'>>): boolean {
  return item.book !== undefined || (item.platform !== undefined && BOOK_PLATFORMS.includes(item.platform)) || (item.platform === 'internet_archive' && item.kind === 'text');
}

/** A live before anything else (one that needs a sign-in says so), then a film or a show, then a book, then the platform's own kind. */
export function mediaMarkKind(item: Pick<WebItem, 'kind' | 'live' | 'media'> & Partial<Pick<WebItem, 'platform' | 'book' | 'signInToWatch'>>): MediaMarkKind {
  if (item.live === true) return item.signInToWatch === true ? 'signin' : 'live';
  if (item.media?.type === 'movie' || item.media?.type === 'tv') return 'film';
  return isBookItem(item) ? 'book' : item.kind;
}

/** Luke's drawing: 24x18 pixels, one colour on clear, shown in whole pixels at the size the box has room for. */
const DRAWN_W = 24;
const DRAWN_H = 18;
const SIZES = {
  /** A compact row's box, 48x36, and HISTORY's, 64x36. */
  tiny: { zoom: 1, text: 'text-headline' },
  /** 64x48, the Tag Station's lists. */
  small: { zoom: 2, text: 'text-4xl' },
  /** 96x72, a row's box, and a poster's 96x144: the mark over its label. */
  row: { zoom: 2, text: 'text-4xl' },
  /** A card's picture, 150 wide or more: the mark over its label. */
  card: { zoom: 3, text: 'text-5xl' },
} as const;
export type MediaMarkSize = keyof typeof SIZES;

/**
 * The mark of what a MEDIA result is, in the middle of the placeholder frame (media-card/MediaThumb.tsx; Luke, 2026-11-23: "For
 * results in the media tab that have no image, we need an icon which represents the type of media it is, in glowy pixel art
 * style similar to the letters"). As with his envelope, the drawing is a mask: its pixels take the theme's accent ink and glow
 * in it, at rest too. Until a kind's drawing is in `assets/media-kinds/` the kind's character stands there the same way; the
 * build says which are drawn (`artOnDisk`), so a missing one is never asked for.
 *
 * `says` is what a screen reader hears ("Video, no picture"). Null while a picture is on its way: the frame is busy, not a thing.
 */
export default function MediaKindMark({ kind, size = 'row', says }: { kind: MediaMarkKind; size?: MediaMarkSize; says: string | null }) {
  const { glyph } = MARKS[kind];
  const { zoom, text } = SIZES[size];
  const src = `/${(artSlot('media-kind')?.path ?? 'assets/media-kinds/{code}.png').replace('{code}', kind)}`;
  const drawn = artOnDisk(src);
  const drawing: CSSProperties = { width: DRAWN_W * zoom, height: DRAWN_H * zoom, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` };
  const spoken = says === null ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': says, title: says, 'data-media-mark': kind };

  return (
    <span {...spoken} className="media-kind-mark flex w-full items-center justify-center text-accent-ink" data-media-mark-drawn={drawn ? 'yes' : 'no'}>
      {drawn ? (
        <span aria-hidden="true" className="media-kind-drawing block" style={drawing} />
      ) : (
        <span aria-hidden="true" className={`${text} font-bold leading-none`}>
          {glyph}
        </span>
      )}
    </span>
  );
}
