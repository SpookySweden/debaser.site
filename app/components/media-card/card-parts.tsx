'use client';

import Link from 'next/link';
import { createContext, type ReactNode } from 'react';
import { PLATE_LINK } from '../../lib/ui/controls';
import { cardKind, type CardKind } from '../../lib/web/card-kind';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import ProfileAvatarLink from '../ProfileAvatarLink';
import type { WebStreamItem } from '../../lib/web/dedupe';
import type { Person } from '../../lib/web/feed-rank';
import { openLinkSite } from '../../lib/web/brief/feeds';
import { rowAddresses } from '../../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../../lib/web/types';
import type { layoutView } from '../../lib/web/media-view';
import { DEFAULT_DENSITY, type MediaDensity } from '../../lib/web/media-density';
import { formatMediaTime } from '../../lib/watch/rules';
import { explain, explainFrom, NOTE, type Explanation } from '../../lib/ui/explain';
import type { useBarDrag } from '../BarDrop';

/* The parts every card shares (MEDIA redesign phase 1): the class maps that lay a row out per view, the labels, and the small
   pieces both the row and the folded BROWSER cards use. Moved out of WebStream.tsx unchanged. */

export const KIND_LABELS: Record<WebItem['kind'], string> = {
  audio: 'AUDIO',
  video: 'VIDEO',
  image: 'IMAGE',
  text: 'TEXT',
  other: 'OTHER',
};

/**
 * VIEW (Luke, 2026-11-14; media-view.ts): how a row is laid out. LIST is today's row. GRID is a YouTube-style card, a big
 * 16:9 picture over its title (two lines, then cut). LARGE is one big card, a wide picture beside its words. COMPACT is a
 * small picture and the title with the main keys. A video still never plays in its row (PlayerBox, playFloating).
 */
/**
 * GRID's lines (MEDIADETAILS, Luke 2026-11-20: "make all the "play queue" interactable buttons align across each row on grid
 * view"): a card shares its row's lines (`.media-card`, a subgrid in app/globals.css), each part of it on its own line, so
 * across a row every title starts at one height, every creator, every facts line and every PLAY / QUEUE key too, and an
 * opened card's area lies over its own card, above its keys, so no card changes height (MEDIA-DESIGN 5a). The other views have
 * no lines: empty classes, and the wrappers keep their own layout.
 */
/**
 * Whether a card takes its KIND's own shape (a book tall, a recording square, a picture whole) or the one uniform frame
 * (16:9, the same on every card). Luke, 2026-12-16: the mixed default GRID is uniform, for ease of clicking and mouse movement;
 * kind shapes are the default only when ONE kind is searched (a kind chip or `type:`), and in EDITORIAL. WebStream provides it.
 */
export const KindShapes = createContext(false);

/** The DENSITY stop the page is drawn at (media-density.ts). WebStream provides it; a card anywhere else is STANDARD, today's card. */
export const DensityDrawn = createContext<MediaDensity>(DEFAULT_DENSITY);

export const GRID_SLOTS = {
  grid: { thumb: 'row-start-1 mb-2', title: 'row-start-2', creator: 'row-start-3', facts: 'row-start-4 mt-1', rich: 'row-start-5 mt-1', keys: 'row-start-6 mt-1', more: 'media-card-over', player: 'row-start-7' },
  other: { thumb: '', title: '', creator: '', facts: '', rich: '', keys: '', more: '', player: '' },
} as const;

/**
 * The date on a row (MEDIADETAILS, Luke 2026-11-20: "make the date text a little smaller too"): the facts line is already
 * the house's smallest size (13px, `text-label`), so the date reads quieter instead: the caption ink at 75%, which keeps it
 * 4.5:1 or better on the window in every theme (scripts/drive-media-details.cjs measures it).
 */
export const DATE_INK = 'text-ink-quiet/75';

/** The four layouts a row draws itself in (EDITORIAL's rows are LIST rows, DENSE's COMPACT ones: layoutView). */
export type LayoutView = ReturnType<typeof layoutView>;

export const ROW_LAYOUT: Record<LayoutView, string> = {
  list: 'flex items-start gap-2',
  // GRID's card lays itself out on its row's lines (GRID_SLOTS), so this wrapper steps aside.
  grid: 'contents',
  large: 'flex items-start gap-3 max-sm:flex-col',
  compact: 'flex items-center gap-2',
};
const THUMB_BOX: Record<LayoutView, string> = {
  list: 'h-18 w-24',
  grid: 'aspect-video w-full',
  large: 'aspect-video w-80 max-sm:w-full',
  compact: 'h-9 w-12',
};
export const TITLE_CLASS: Record<LayoutView, string> = {
  list: 'text-sm',
  grid: 'text-sm line-clamp-2',
  large: 'text-title',
  compact: 'text-sm line-clamp-1',
};

/**
 * A GRID card's creator on one line, cut with "…" when long (MEDIACARD, 2026-11-17), so a card's facts, why-line and keys
 * stand at the same height as its neighbours'. The whole name is the key's tip and its name for a screen reader.
 */
export const CREATOR_ONE_LINE = 'block max-w-full truncate';


/** Why a row of the default feed is here (feed-rank.ts), and the people who are the reason. */
export type FeedWhy = { why: string; people: readonly Person[]; block: number };

/**
 * The keys a place other than MEDIA gives the card (Luke, 2026-12-16 to 18: "Same card (Recommended)"; "In the ... menu
 * (Recommended)"): what a press on the picture and the title does, what stands on the picture's corner where MEDIA has + QUEUE,
 * and what waits behind the dots after those two, in place of MEDIA's own keys. The card looks the same; without this it is MEDIA's.
 */
export type CardHost = {
  /** `label` is its name for a screen reader. Null: nothing to press (a find that can't be sent), so the title is plain words. */
  main: HostKey | null;
  second: HostKey | null;
  /** A key beside `second` on the picture, for a place with two that must both be one press away (BROWSER's tray: ▶ PLAY and + QUEUE). The dots
   * then list these two and not `main`, which is always one of them. */
  first?: HostKey;
  /** The look of the two keys above where they are drawn as words behind the dots: the place's own key. */
  look: string;
  /** Null, with no key above either: the card has no dots, for they would open on nothing. */
  menu: ReactNode;
  /** One quiet line under the words: why it is here. */
  note?: string;
  /** The note is a why-line (`data-why`) kept three lines tall and cut with "…", so every card of a lane is one height. */
  noteIsWhy?: boolean;
  /** No age on the words line, so the channel and the source have its room (FOR YOU's rows never said one). */
  noAge?: boolean;
  /** Said on the foot of the picture, over it, so nothing moves when it comes: what came of a press, or why this can't be sent (`standing`). */
  said?: { words: string; fault: boolean; standing?: boolean; data?: DataNames } | null;
  /** The place's own picture and words, for a thing that is no MEDIA item (a page's find): shown as given, nothing looked up. */
  own?: { picture: string | null; words: readonly string[] };
  /** Names this place's cards apart, where the same item can stand twice on one page. */
  place?: string;
  /** What a drag to the player bars and the B key do; null: neither. Without it, what MEDIA's own card does. */
  bar?: ReturnType<typeof useBarDrag> | null;
  /** The place's own `data-` names, for the drives: on the card, and on the picture's press. */
  data?: { card?: DataNames; press?: DataNames };
};

type DataNames = Readonly<Record<`data-${string}`, string | number | undefined>>;

/** A host's key: a press, or an address (`out`: another site, in a new tab). */
export type HostKey = { words: string; label: string; explain: Explanation; disabled?: boolean; busy?: boolean; data?: DataNames } & (
  | { press: () => void; href?: undefined; out?: undefined }
  | { href: string; out?: boolean; press?: undefined }
);

/** Draws a host's key as what it is, a button or a link, in whatever look its place on the card has. */
export function HostPress({ to, children, ...rest }: { to: HostKey; children?: ReactNode; className: string; title?: string; tabIndex?: number; 'aria-label'?: string; 'aria-hidden'?: 'true' } & DataNames) {
  if (to.href === undefined) {
    return (
      <button type="button" onClick={to.press} disabled={to.disabled} aria-busy={to.busy} {...rest} {...explainFrom(to.explain)}>
        {children}
      </button>
    );
  }
  return to.out === true ? (
    <a href={to.href} target="_blank" rel="noopener noreferrer nofollow" {...rest} {...explainFrom(to.explain)}>
      {children}
    </a>
  ) : (
    <Link href={to.href} {...rest} {...explainFrom(to.explain)}>
      {children}
    </Link>
  );
}

/** One face beside a why-line: the person's picture, named by their profile when the pick didn't say (a room's queue). */
export function FeedFace({ person }: { person: Person }) {
  const { profile } = usePublicProfile(person.id);
  const name = person.name || profile?.displayName || '';
  return <ProfileAvatarLink author={{ id: person.id, displayName: name }} size={20} showName={false} variant="plain" className="shrink-0" />;
}

/**
 * YouTube's player refuses to start without knowing which site embeds it ("Error 153: video player configuration
 * error", live-checked 2026-10-31 with no-referrer), so it alone is told our origin - strict-origin: the site's address
 * only, never the page path, and nothing over plain http.
 */
export function embedReferrer(platform: WebItem['platform']): 'strict-origin' | 'no-referrer' {
  return platform === 'youtube' ? 'strict-origin' : 'no-referrer';
}

/**
 * Live-checked 2026-10-31: the Archive's player needs its scripts, and its own origin to fetch the files it plays; it
 * drew and played with exactly these two. allow-same-origin keeps it on archive.org's origin, never ours (it is
 * cross-origin). No popups, forms or top navigation. Autoplay: the player starts on the reader's own press of PLAY.
 */
export const EMBED_SANDBOX = 'allow-scripts allow-same-origin';

/**
 * A reading row's key out (SPEC-media-feed.md): the site the link goes to. A paper names arXiv or Europe PMC, where it
 * opens (decision 3A); a Hacker News or Lobsters story names the story's own site (decision 2A); anything else its outlet.
 */
export function readingKeyLabel(item: WebItem, link: string): string {
  const host = new URL(link).hostname;
  if (item.platform === 'paper') return host === 'arxiv.org' ? 'ARXIV' : 'EUROPE PMC';
  if (item.platform === 'tech' && (item.outlet === 'HACKER NEWS' || item.outlet === 'LOBSTERS')) return openLinkSite(link);
  return item.outlet ?? openLinkSite(link);
}

/** The id of a row's title, which takes focus after LOAD MORE. Item ids are `platform:identifier`. */
export function rowTitleId(itemId: string): string {
  return `web-row-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}

/**
 * The other copies of this work (dedupe.ts): each one's own source name and its own link, so every
 * source a row stands for is still one press away. A copy whose address fails its checks shows its name only.
 */
// Folded under its ALSO ON key (M7): drawn while shut too (`hidden`), so opening it moves nothing above it.
export function AlsoOn({ item, id, open }: { item: WebStreamItem; id: string; open: boolean }) {
  return (
    <div id={id} hidden={!open} className="mt-1">
      <ul aria-label={`Other copies of "${item.title}"`} className="flex flex-wrap items-center gap-1">
        {item.alsoOn.map((copy) => {
          const source = PLATFORM_LABELS[copy.platform];
          const { link } = rowAddresses(copy);
          return (
            <li key={copy.id} className="contents">
              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={`Open "${copy.title}" on ${source} (new tab)`}
                  className={PLATE_LINK}
                  {...explain(`Opens this copy on ${source}.`, 'Another place the same work is found.', NOTE.leaves)}
                >
                  [ {source} ↗ ]
                </a>
              ) : (
                <span className="bg-ice-pale px-1 text-label font-bold text-ink">{source}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
/** GRID's dot between the facts: the face's own middle dot, which sits centred in its letter's width, with no more room round it. */
export function TightDot() {
  return <span aria-hidden="true">·</span>;
}

// What a card is, for its shape (cardKind) is read from lib/web/card-kind.ts, the one rule MEDIA's card and the QUEUE window's rows share.
export { cardKind, type CardKind };

/** The picture's box, by view and by kind: a cover is tall, a recording's art square, a preview 16:9, a picture its own 4:3 shown whole. */
export function thumbBox(view: LayoutView, kind: CardKind): string {
  if (view === 'compact') return THUMB_BOX.compact;
  const wide = view === 'large' ? 'aspect-video w-80 max-sm:w-full' : THUMB_BOX[view];
  if (kind === 'book') return view === 'grid' ? 'aspect-2/3 w-1/2' : view === 'large' ? 'aspect-2/3 w-48' : 'h-24 w-16';
  if (kind === 'audio') return view === 'grid' ? 'aspect-square w-3/5' : view === 'large' ? 'aspect-square w-56' : 'h-18 w-18';
  if (kind === 'image') return view === 'grid' ? 'aspect-4/3 w-full' : view === 'large' ? 'aspect-4/3 w-80 max-sm:w-full' : THUMB_BOX[view];
  return wide;
}

/** A length in words the facts line can carry: absent for a live, a picture or a row with none. */
export function lengthOf(item: WebItem): string | null {
  return item.live || item.durationSeconds === undefined || !(item.durationSeconds > 0) ? null : formatMediaTime(item.durationSeconds);
}
