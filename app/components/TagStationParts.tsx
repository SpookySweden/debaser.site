'use client';

import { mediaMarkKind, type MediaMarkKind } from './MediaKindMark';
import MediaThumb from './media-card/MediaThumb';
import Link from 'next/link';
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { StationIndex } from '../lib/tag-station/query';
import type { ItemWord, StationItem } from '../lib/tag-station/types';
import { FACET_LETTERS, type Facet } from '../lib/tag-station/word-facts';
import { eraOf } from '../lib/tag-station/words';
import { sourceLabel } from '../lib/tag-station/query';
import { rowAddresses, type ExtraHosts } from '../lib/web/row-addresses';
import type { WebItem } from '../lib/web/types';
import { useCardPicture } from '../lib/web/use-card-picture';
import SeeKey from './SeeKey';
import { explain, explainFrom, NOTE, type Explanation } from '../lib/ui/explain';

/**
 * The small pieces every TAG STATION panel shares (SPEC-tag-station.md): keys at least 44px tall with a thick focus ring, word
 * chips marked with where a word came from, and item rows with their source named.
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

/** A search result nobody saved has no address here, so this finds it again through MEDIA's own search. */
export function FindInMedia({ item }: { item: Pick<StationItem, 'title'> }) {
  return (
    <Link href={`/media?q=${encodeURIComponent(item.title.slice(0, 100))}`} aria-label={`Find "${item.title}" in MEDIA`} className={STATION_KEY} {...explain('Searches MEDIA for this title.', 'This one was only seen in a search and never saved, so MEDIA has to find it again.')}>
      [ FIND IN MEDIA ]
    </Link>
  );
}

/** One item in a list: its name goes there, and its source is always named beside it. */
export function ItemRow({ item, note, extraHosts, onPick }: { item: StationItem; note?: string; extraHosts: ExtraHosts; onPick: (id: string) => void }) {
  const { link, thumb } = rowAddresses(item, extraHosts);
  const source = sourceLabel(item.platform);
  const year = Number.isFinite(Date.parse(item.publishedAt)) ? ` · ${item.publishedAt.slice(0, 4)}` : '';
  return (
    <li className="rule-pixel flex items-start gap-2 py-2">
      <ItemThumb item={item} src={thumb} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onPick(item.id)} aria-label={`Go to ${item.title}`} className={`key block min-h-tap w-full cursor-pointer break-words px-1 py-1 text-left text-label ${STATION_RING} ${PRESS}`} {...explain('Picks this item, and the page shows it and what is around it.', 'To see its words and play it.')}>
          {item.title}
        </button>
        <p className="break-words px-1 text-label text-ink">
          {source} · {item.kind.toUpperCase()}
          {year}
          {item.creator ? ` · ${item.creator}` : ''}
        </p>
        {note ? <p className="break-words px-1 text-label text-ink-quiet">{note}</p> : null}
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open "${item.title}" on ${source} (new tab)`} className={STATION_KEY} {...explain('Opens this item on the site it comes from.', 'To see it there.', NOTE.leaves)}>
            [ OPEN ↗ ]
          </a>
        ) : null}
        {link ? <SeeKey href={link} look={STATION_KEY} /> : null}
        {item.seenOnly ? <FindInMedia item={item} /> : null}
      </div>
    </li>
  );
}

/** Every platform and kind actually on the map, for the filter lists. */
export function presentChoices(index: StationIndex) {
  const platforms = [...new Set(index.graph.items.map((item) => item.platform))].sort();
  const kinds = [...new Set(index.graph.items.map((item) => item.kind))].sort();
  return { platforms, kinds };
}
