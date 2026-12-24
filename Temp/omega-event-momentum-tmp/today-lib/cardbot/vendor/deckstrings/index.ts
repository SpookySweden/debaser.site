/*
 * Vendored from `deckstrings` 3.1.2 (HearthSim/npm-deckstrings, tag v3.1.2, src/index.ts), ISC License,
 * Copyright (c) 2017-2018, Benedict Etzel. The full notice is in ./LICENSE; what changed is in ./README-DEBASER.md.
 * Hearthstone deck codes (deckstrings) in and out, sideboards included.
 */
import { BufferReader, BufferWriter } from './buffer';
import { DECKSTRING_VERSION, FormatType } from './constants';
import type { DeckCard, DeckDefinition, SideboardCard } from './types';

type BaseCard = [number, number, ...number[]];

function verifyDbfId(id: unknown, name?: string): void {
  const label = name ? name : 'dbf id';
  if (!isPositiveNaturalNumber(id)) {
    throw new Error(`Invalid ${label} ${id} (expected valid dbf id)`);
  }
}

function isPositiveNaturalNumber(n: unknown): boolean {
  if (typeof n !== 'number' || !isFinite(n)) {
    return false;
  }
  if (Math.floor(n) !== n) {
    return false;
  }
  return n > 0;
}

function sort_cards<T extends BaseCard>(cards: T[], sideboard: boolean = false): T[] {
  if (sideboard) {
    return cards.sort((a, b) => (a[2] as number) - (b[2] as number) || a[0] - b[0]);
  }
  return cards.sort((a, b) => a[0] - b[0] || 0);
}

function trisort_cards<T extends BaseCard>(cards: T[]): [T[], T[], T[]] {
  const single: T[] = [];
  const double: T[] = [];
  const n: T[] = [];
  for (const tuple of cards) {
    const count = tuple[1];
    if (count === 0) {
      continue;
    }
    if (count === 1) {
      single.push(tuple);
    } else if (count === 2) {
      double.push(tuple);
    } else if (isPositiveNaturalNumber(count)) {
      n.push(tuple);
    } else {
      throw new Error(`Invalid count ${count} (expected positive natural number)`);
    }
  }
  return [single, double, n];
}

export function encode(deck: DeckDefinition): string {
  if (
    typeof deck !== 'object' ||
    (deck.format !== FormatType.FT_WILD &&
      deck.format !== FormatType.FT_STANDARD &&
      deck.format !== FormatType.FT_CLASSIC &&
      deck.format !== FormatType.FT_TWIST) ||
    !Array.isArray(deck.heroes) ||
    !Array.isArray(deck.cards) ||
    (typeof deck.sideboardCards !== 'undefined' && !Array.isArray(deck.sideboardCards))
  ) {
    throw new Error('Invalid deck definition');
  }

  const writer = new BufferWriter();

  const format = deck.format;
  // As upstream: the default (text) sort, so codes come out byte for byte as every other deckstrings tool makes them.
  const heroes = deck.heroes.slice().sort();
  const cards = sort_cards(deck.cards.slice());
  const sideboard = sort_cards((deck.sideboardCards || []).slice(), true);

  writer.null();
  writer.varint(DECKSTRING_VERSION);
  writer.varint(format);
  writer.varint(heroes.length);
  for (const hero of heroes) {
    verifyDbfId(hero, 'hero');
    writer.varint(hero);
  }

  for (const list of trisort_cards(cards)) {
    writer.varint(list.length);
    for (const tuple of list) {
      const [card, count] = tuple;
      verifyDbfId(card, 'card');
      writer.varint(card);
      if (count !== 1 && count !== 2) {
        writer.varint(count);
      }
    }
  }

  if (sideboard.length) {
    writer.varint(1);
    for (const list of trisort_cards(sideboard)) {
      writer.varint(list.length);
      for (const tuple of list) {
        const [card, count, owner] = tuple;
        verifyDbfId(card, 'sideboard card');
        verifyDbfId(owner, 'sideboard card owner');
        writer.varint(card);
        if (count !== 1 && count !== 2) {
          writer.varint(count);
        }
        writer.varint(owner);
      }
    }
  } else {
    writer.varint(0);
  }

  return writer.toString();
}

export function decode(deckstring: string): Required<DeckDefinition> {
  const reader = new BufferReader(deckstring);

  if (reader.nextByte() !== 0) {
    throw new Error('Invalid deckstring');
  }

  const version = reader.nextByte();
  if (version !== DECKSTRING_VERSION) {
    throw new Error(`Unsupported deckstring version ${version}`);
  }

  const format = reader.nextVarint();
  if (
    format !== FormatType.FT_WILD &&
    format !== FormatType.FT_STANDARD &&
    format !== FormatType.FT_CLASSIC &&
    format !== FormatType.FT_TWIST
  ) {
    throw new Error(`Unsupported format ${format} in deckstring`);
  }

  const heroes: number[] = new Array(reader.nextVarint());
  for (let i = 0; i < heroes.length; i++) {
    heroes[i] = reader.nextVarint();
  }
  heroes.sort();

  const cards: DeckCard[] = [];
  for (let i = 1; i <= 3; i++) {
    for (let j = 0, c = reader.nextVarint(); j < c; j++) {
      cards.push([
        reader.nextVarint(), // dbf id
        i === 1 || i === 2 ? i : reader.nextVarint(),
      ]);
    }
  }
  sort_cards(cards);

  const sideboardCards: SideboardCard[] = [];
  // A code made before sideboards existed simply ends here (upstream's reader answers undefined past the end; this one
  // throws there, so the one optional byte is asked for only when it is present).
  const hasSideboard = reader.hasMore() ? reader.nextByte() : 0;
  if (hasSideboard === 1) {
    for (let i = 1; i <= 3; i++) {
      for (let j = 0, c = reader.nextVarint(); j < c; j++) {
        sideboardCards.push([
          reader.nextVarint(), // dbf id
          i === 1 || i === 2 ? i : reader.nextVarint(),
          reader.nextVarint(), // sideboard card owner dbf id
        ]);
      }
    }
    sort_cards(sideboardCards, true);
  }

  return {
    cards,
    sideboardCards,
    heroes,
    format: format as DeckDefinition['format'],
  };
}

export { FormatType };
export type { DeckCard, DeckDefinition, SideboardCard, FormatTypeNumber } from './types';
