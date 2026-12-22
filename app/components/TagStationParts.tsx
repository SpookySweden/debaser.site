'use client';

import { mediaMarkKind, type MediaMarkKind } from './MediaKindMark';
import { WebRow } from './media-card/MediaCard';
import MediaThumb from './media-card/MediaThumb';
import Link from 'next/link';
import { createContext, useContext, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import type { StationIndex } from '../lib/tag-station/query';
import type { ItemWord, StationItem } from '../lib/tag-station/types';
import { FACET_LETTERS, type Facet } from '../lib/tag-station/word-facts';
import { eraOf } from '../lib/tag-station/words';
import { sourceLabel } from '../lib/tag-station/query';
import { DEFAULT_DENSITY } from '../lib/web/media-density';
import { viewListClass } from '../lib/web/media-view';
import { rowAddresses, type ExtraHosts } from '../lib/web/row-addresses';
import type { WebItem } from '../lib/web/types';
import { useCardPicture } from '../lib/web/use-card-picture';
import SeeKey from './SeeKey';
import { explain, explainFrom, NOTE, type Explanation } from '../lib/ui/explain';

/**
 * The small pieces every TAG STATION panel shares (SPEC-tag-station.md): keys at least 44px tall with a thick focus ring, word
 * chips marked with where a word came from, the page's text size, and items as MEDIA's own card.
 */

/** A thick ring for the keyboard: Flavine on the dark windows, the quiet ink on the bright ones. */
export const STATION_RING = 'focus-visible:outline-4 focus-visible:outline-offset-1 focus-visible:outline-ink-quiet';
const PRESS = 'active:translate-y-press active:bg-bubble active:text-ink-plate';

export const STATION_KEY = `key inline-flex min-h-tap cursor-pointer items-center px-1 py-1 text-label ${STATION_RING} ${PRESS} disabled:cursor-not-allowed`;
/** A switch that is on, or the view you are on: a filled pill in the field ink, so it never relies on colour alone. */
export const STATION_KEY_ON = `key key-fill key-on [--key-fill:var(--color-ink)] inline-flex min-h-tap cursor-pointer items-center px-1 py-1 text-label text-paper ${STATION_RING}`;

export function TitleLine({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="title-line text-accent-ink text-title font-bold">
      {children}
    </h2>
  );
}

/** A row of keys where one is on: strictness, the niche dial, how far out. */
export function KeyGroup<T extends string>({ label, value, options, words, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; words: Record<T, Explanation>; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className="text-label font-bold text-ink-quiet">{label}</span>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)} className={option.value === value ? STATION_KEY_ON : STATION_KEY} {...explainFrom(words[option.value])}>
          {option.value === value ? option.label : `[ ${option.label} ]`}
        </button>
      ))}
    </div>
  );
}

/** Where a word came from, as letters as well as words: colour never works alone here. */
export function sourceLetters(word: Pick<ItemWord, 'claude' | 'platform'>): { letters: string; label: string } {
  if (word.claude && word.platform) return { letters: 'CP', label: "Claude's word and the platform's" };
  return word.claude ? { letters: 'C', label: "Claude's word" } : { letters: 'P', label: "the platform's own word" };
}

/** What type a word is, from wherever the page is drawn, so every chip can wear its letter without being told each time. */
export const WordFacets = createContext<(word: string) => Facet | null>(() => null);

/** A word: press it to go there, `+` to add it to the recipe. `from` is its source when known. */
export function WordChip({
  word,
  from,
  letter,
  letterLabel,
  active,
  onPick,
  onAdd,
}: {
  word: string;
  from?: Pick<ItemWord, 'claude' | 'platform'>;
  /** A source that isn't Claude or the platform: L for a link's own word, T for its title. */
  letter?: string;
  letterLabel?: string;
  active?: boolean;
  onPick: (word: string) => void;
  onAdd: (word: string) => void;
}) {
  const source = from ? sourceLetters(from) : letter && letterLabel ? { letters: letter, label: letterLabel } : null;
  const facet = useContext(WordFacets)(word) ?? (eraOf(word) !== null ? 'era' : null);
  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={() => onPick(word)}
        aria-pressed={active ?? false}
        aria-label={`Go to ${word}${source ? `, ${source.label}` : ''}${facet ? `, ${facet === 'form' ? 'a form' : facet === 'era' ? 'an era' : `a ${facet}`}` : ''}`}
        className={active ? STATION_KEY_ON : STATION_KEY}
        {...explain('Picks this word, and the page shows what is around it.', 'To follow it to related words and items.')}
      >
        {source ? <span className={active ? 'mr-1' : 'mr-1 text-ink-quiet'}>{source.letters}</span> : null}
        {facet ? <span className={active ? 'mr-1' : 'mr-1 text-ink-quiet'}>{FACET_LETTERS[facet]}</span> : null}
        {word}
      </button>
      <button type="button" onClick={() => onAdd(word)} aria-label={`Add ${word} to the recipe`} className={STATION_KEY} {...explain('Adds this word to the recipe.', 'As a word an item must have, unless it is already in one of the lists.')}>
        [ + ]
      </button>
    </span>
  );
}


/** A hotlinked picture from the platform, in a fixed box so nothing moves when it arrives or fails. */
export function Thumb({ src, kind, wide, onFailed }: { src: string | null; kind: MediaMarkKind; wide?: boolean; onFailed?: () => void }) {
  const box = wide ? 'h-36 w-48' : 'h-12 w-16';
  return (
    <span className={`block shrink-0 overflow-hidden border border-ink-plate bg-paper ${box}`}>
      <MediaThumb src={src} kind={kind} size={wide ? 'card' : 'small'} onFailed={onFailed} />
    </span>
  );
}

/** A catalogue item's picture: the address its row came with, else the copy SERVER finds by the item's own id (use-card-picture.ts). */
export function ItemThumb({ item, src, wide }: { item: StationItem; src: string | null; wide?: boolean }) {
  const { src: shown, failed } = useCardPicture(item as WebItem, src);
  return <Thumb src={shown} kind={mediaMarkKind(item)} wide={wide} onFailed={failed} />;
}

const findInMedia = (item: Pick<StationItem, 'title'>) => ({
  href: `/media?q=${encodeURIComponent(item.title.slice(0, 100))}`,
  label: `Find "${item.title}" in MEDIA`,
  explain: { what: 'Searches MEDIA for this title.', why: 'This one was only seen in a search and never saved, so MEDIA has to find it again.' },
});

/** A search result nobody saved has no address here, so this finds it again through MEDIA's own search. */
export function FindInMedia({ item }: { item: Pick<StationItem, 'title'> }) {
  const find = findInMedia(item);
  return (
    <Link href={find.href} aria-label={find.label} className={STATION_KEY} {...explainFrom(find.explain)}>
      [ FIND IN MEDIA ]
    </Link>
  );
}

/**
 * TEXT SIZE (SPEC-tag-station.md): S is the site's own sizes; the rest point the page's small text at a larger token, so every
 * label on this page grows together. Remembered per browser; a browser that won't remember just gets M.
 */
export const TEXT_SIZES = {
  S: {},
  M: { '--text-label': 'var(--text-title)', '--text-key': 'var(--text-title)', '--text-prose': 'var(--text-title)' },
  L: { '--text-label': 'var(--text-display)', '--text-key': 'var(--text-display)', '--text-prose': 'var(--text-display)', '--text-title': 'var(--text-display)' },
  XL: { '--text-label': 'var(--text-headline)', '--text-key': 'var(--text-headline)', '--text-prose': 'var(--text-headline)', '--text-title': 'var(--text-headline)' },
} as const;
export type TextSize = keyof typeof TEXT_SIZES;
const TEXT_SIZE_KEY = 'tag-station-text-size';
const sizeListeners = new Set<() => void>();

function readTextSize(): TextSize {
  try {
    const stored = window.localStorage.getItem(TEXT_SIZE_KEY);
    return stored !== null && stored in TEXT_SIZES ? (stored as TextSize) : 'M';
  } catch {
    return 'M';
  }
}

function writeTextSize(size: TextSize): void {
  try {
    window.localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    // A browser that refuses storage keeps the default.
  }
  sizeListeners.forEach((listener) => listener());
}

function subscribeTextSize(listener: () => void): () => void {
  sizeListeners.add(listener);
  return () => {
    sizeListeners.delete(listener);
  };
}

export function useTextSize(): TextSize {
  return useSyncExternalStore(subscribeTextSize, readTextSize, () => 'M' as TextSize);
}

/** S, M, L, XL: at the top of the page, and behind every item's dots. */
export function TextSizeKeys() {
  const textSize = useTextSize();
  return (
    <div role="group" aria-label="Text size" className="flex flex-wrap items-center gap-1">
      {(Object.keys(TEXT_SIZES) as TextSize[]).map((size) => (
        <button key={size} type="button" aria-pressed={size === textSize} aria-label={`Text size ${size}`} onClick={() => writeTextSize(size)} className={size === textSize ? STATION_KEY_ON : STATION_KEY} {...explain(`Sets the words on this page to size ${size}.`, 'M is the usual size. This browser remembers your pick.')}>
          {size === textSize ? size : `[ ${size} ]`}
        </button>
      ))}
    </div>
  );
}

/** MEDIA's card names its title by `text-sm`: here it follows the page's TEXT SIZE like every other word, and is MEDIA's own size at S. */
const CARD_TEXT = { '--text-sm': 'var(--text-key)' } as CSSProperties;

/**
 * Items as MEDIA's own card (Luke, 2026-12-16 to 18: "Same card (Recommended)"; "In the ... menu (Recommended)"), in the uniform grid
 * whatever view the reader keeps for MEDIA. A press on the picture or the title goes to the item in the station; one only ever seen in a
 * search has FIND IN MEDIA on its picture; the dots hold those two, OPEN, SEE and the text size.
 */
export function ItemCards({ items, extraHosts, onPick }: { items: readonly { item: StationItem; note?: string }[]; extraHosts: ExtraHosts; onPick: (id: string) => void }) {
  return (
    <div data-media-density={DEFAULT_DENSITY} style={CARD_TEXT}>
      <ul className={viewListClass('grid')}>
        {items.map(({ item, note }) => (
          <ItemCard key={item.id} item={item} note={note} extraHosts={extraHosts} onPick={onPick} />
        ))}
      </ul>
    </div>
  );
}

function ItemCard({ item, note, extraHosts, onPick }: { item: StationItem; note?: string; extraHosts: ExtraHosts; onPick: (id: string) => void }) {
  const { link } = rowAddresses(item, extraHosts);
  const source = sourceLabel(item.platform);
  return (
    <WebRow
      item={{ ...item, tags: item.words.map((word) => word.word), alsoOn: [] }}
      extraHosts={extraHosts}
      found={false}
      view="grid"
      host={{
        main: { words: 'GO TO', label: `Go to ${item.title}`, explain: { what: 'Picks this item, and the page shows it and what is around it.', why: 'To see its words and play it.' }, press: () => onPick(item.id) },
        second: item.seenOnly ? { words: 'FIND IN MEDIA', ...findInMedia(item) } : null,
        look: STATION_KEY,
        note,
        menu: (
          <>
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open "${item.title}" on ${source} (new tab)`} className={STATION_KEY} {...explain('Opens this item on the site it comes from.', 'To see it there.', NOTE.leaves)}>
                [ OPEN ↗ ]
              </a>
            ) : null}
            {link ? <SeeKey href={link} look={STATION_KEY} /> : null}
            <TextSizeKeys />
          </>
        ),
      }}
    />
  );
}

/** Every platform and kind actually on the map, for the filter lists. */
export function presentChoices(index: StationIndex) {
  const platforms = [...new Set(index.graph.items.map((item) => item.platform))].sort();
  const kinds = [...new Set(index.graph.items.map((item) => item.kind))].sort();
  return { platforms, kinds };
}
