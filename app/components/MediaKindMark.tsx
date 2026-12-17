import type { CSSProperties } from 'react';
import type { WebItem } from '../lib/web/types';
import { MEDIA_MARK_H, MEDIA_MARK_W, mediaMarkBlocks, type MediaMarkId, type MediaMarkRun } from '../lib/ui/art/media-marks';
import { artSlot } from '../lib/ui/art/slots';
import { artOnDisk } from '../lib/ui/art/on-disk';

/** What a MEDIA result is, for the mark that stands where its picture would be. */
export type MediaMarkKind = MediaMarkId;

/**
 * A kind's name for a screen reader, and the word the placeholder frame prints. `book` and `signin` joined on 2026-12-16 (his
 * answer to Q12 of the MEDIA redesign).
 */
export const MARKS: Record<MediaMarkKind, { name: string; word: string }> = {
  video: { name: 'Video', word: 'VIDEO' },
  audio: { name: 'Audio', word: 'AUDIO' },
  image: { name: 'Picture', word: 'IMAGE' },
  text: { name: 'Text', word: 'TEXT' },
  book: { name: 'Book', word: 'BOOK' },
  film: { name: 'Film or show', word: 'FILM' },
  live: { name: 'Live', word: 'LIVE' },
  signin: { name: 'Live, sign in to watch', word: 'SIGN IN' },
  other: { name: 'Other', word: 'OTHER' },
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

/** Screen pixels to one block of the 24x18 grid, at the size the box has room for: always a whole number. */
const SIZES = {
  /** A compact row's box, 48x36, and HISTORY's, 64x36. */
  tiny: { zoom: 1 },
  /** 64x48, the Tag Station's lists. */
  small: { zoom: 2 },
  /** 96x72, a row's box, and a poster's 96x144: the mark over its label. */
  row: { zoom: 2 },
  /** A card's picture, 150 wide or more: the mark over its label. */
  card: { zoom: 3 },
} as const;
export type MediaMarkSize = keyof typeof SIZES;

const rects = (runs: readonly MediaMarkRun[]) => runs.map(({ x, y, width }) => <rect key={`${x},${y}`} x={x} y={y} width={width} height={1} />);

/**
 * The mark of what a MEDIA result is, in the middle of the placeholder frame (media-card/MediaThumb.tsx; Luke, 2026-11-23: "For
 * results in the media tab that have no image, we need an icon which represents the type of media it is, in glowy pixel art
 * style similar to the letters"). As with his envelope, the drawing is a mask: its pixels take the theme's accent ink and glow
 * in it, at rest too. Until a kind's drawing is in `assets/media-kinds/` its symbol built from blocks stands there the same
 * way (lib/ui/art/media-marks.ts; Luke, 2026-12-17); the build says which are drawn (`artOnDisk`), so a missing one is never
 * asked for.
 *
 * `says` is what a screen reader hears ("Video, no picture"). Null while a picture is on its way: the frame is busy, not a thing.
 */
export default function MediaKindMark({ kind, size = 'row', says }: { kind: MediaMarkKind; size?: MediaMarkSize; says: string | null }) {
  const { zoom } = SIZES[size];
  const width = MEDIA_MARK_W * zoom;
  const height = MEDIA_MARK_H * zoom;
  const src = `/${(artSlot('media-kind')?.path ?? 'assets/media-kinds/{code}.png').replace('{code}', kind)}`;
  const drawn = artOnDisk(src);
  const drawing: CSSProperties = { width, height, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` };
  const built = drawn ? null : mediaMarkBlocks(kind);
  const spoken = says === null ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': says, title: says, 'data-media-mark': kind };

  return (
    <span {...spoken} className="media-kind-mark flex w-full items-center justify-center text-accent-ink" data-media-mark-drawn={drawn ? 'yes' : 'no'}>
      {built === null ? (
        <span aria-hidden="true" className="media-kind-drawing block" style={drawing} />
      ) : (
        <svg aria-hidden="true" className="block shrink-0 overflow-visible" width={width} height={height} viewBox={`0 0 ${MEDIA_MARK_W} ${MEDIA_MARK_H}`} shapeRendering="crispEdges">
          {built.inside.length === 0 ? null : <g className="fill-paper">{rects(built.inside)}</g>}
          <g fill="currentColor">{rects(built.ink)}</g>
        </svg>
      )}
    </span>
  );
}
