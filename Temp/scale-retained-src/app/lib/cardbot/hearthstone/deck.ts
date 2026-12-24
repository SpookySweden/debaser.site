/**
 * Decks (SPEC-cardbot.md, DECKS): a pasted deck code read into a list, and the list written back to a code. The codec
 * is the vendored `deckstrings` 3.1.2 (ISC, `../vendor/deckstrings`); this file only finds the code in what was pasted
 * (the game's "copy deck" gives a few `#` lines round it), names the cards from HearthstoneJSON's facts and sorts them
 * the way the game does (cost, then name). Pure: the checks run it in Node.
 */
import { decode, encode, type DeckDefinition } from '../vendor/deckstrings';
import type { CardFact, CardIndex } from './card-facts';
import { classWord, formatName, type FormatName, type Rarity } from './enums';

export type DeckCardCount = { dbfId: number; count: number };
export type SideboardCount = { dbfId: number; count: number; owner: number };

export type Deck = {
  format: FormatName;
  formatNumber: 1 | 2 | 3 | 4;
  heroDbfId: number;
  cards: DeckCardCount[];
  sideboard: SideboardCount[];
};

export type DeckRead = { ok: true; deck: Deck; code: string; suggestedName: string | null } | { ok: false; why: string };

/** The longest run of deck-code characters on a line: what the game puts on its own line, or after "Deck code:". */
const CODE_RUN = /[A-Za-z0-9+/]{12,}={0,2}/g;

/**
 * What was pasted -> a deck, or why not, in words. Takes a bare code, or the game's whole copied text (`### Name`,
 * `# Class: Mage`, the code on its own line, `# To use this deck...`): the first line whose code decodes wins.
 */
export function readDeckCode(pasted: string): DeckRead {
  const text = (pasted ?? '').trim();
  if (!text) return { ok: false, why: 'PASTE A DECK CODE FIRST.' };
  const lines = text.split(/\r?\n/);
  let suggestedName: string | null = null;
  for (const line of lines) {
    const named = /^\s*###\s*(.+?)\s*$/.exec(line);
    if (named && !suggestedName) suggestedName = named[1].slice(0, 60);
  }
  let sawCandidate = false;
  for (const line of lines) {
    if (/^\s*#/.test(line)) continue;
    const runs = line.match(CODE_RUN) ?? [];
    for (const run of runs.sort((a, b) => b.length - a.length)) {
      sawCandidate = true;
      const deck = decodeDeck(run);
      if (deck) return { ok: true, deck, code: run, suggestedName };
    }
  }
  return { ok: false, why: sawCandidate ? "THAT ISN'T A DECK CODE CARDBOT CAN READ. COPY IT FROM THE GAME'S DECK LIST AGAIN." : 'NO DECK CODE IN WHAT WAS PASTED.' };
}

export function decodeDeck(code: string): Deck | null {
  let def: Required<DeckDefinition>;
  try {
    def = decode(code);
  } catch {
    return null;
  }
  const format = formatName(def.format);
  if (!format || def.heroes.length < 1 || def.cards.length < 1) return null;
  return {
    format,
    formatNumber: def.format,
    heroDbfId: def.heroes[0],
    cards: def.cards.map(([dbfId, count]) => ({ dbfId, count })),
    sideboard: def.sideboardCards.map(([dbfId, count, owner]) => ({ dbfId, count, owner })),
  };
}

/** The deck back to a code, byte for byte as the game and every other deckstrings tool writes it. */
export function writeDeckCode(deck: Deck): string {
  return encode({
    format: deck.formatNumber,
    heroes: [deck.heroDbfId],
    cards: deck.cards.map((c) => [c.dbfId, c.count] as [number, number]),
    sideboardCards: deck.sideboard.map((s) => [s.dbfId, s.count, s.owner] as [number, number, number]),
  });
}

export function deckSize(deck: Deck): number {
  return deck.cards.reduce((sum, c) => sum + c.count, 0);
}

export type DeckRow = {
  dbfId: number;
  /** The card's id for its picture; null when the card data doesn't know the card yet. */
  cardId: string | null;
  name: string;
  cost: number | null;
  count: number;
  rarity: Rarity | null;
  text: string | null;
  /** Under which card it sits, for a sideboard card (E.T.C.'s band, Zilliax's modules). */
  owner: number | null;
};

function rowFor(dbfId: number, count: number, owner: number | null, index: CardIndex | null): DeckRow {
  const card: CardFact | undefined = index?.byDbf.get(dbfId);
  return {
    dbfId,
    cardId: card?.id ?? null,
    name: card?.name ?? `UNKNOWN CARD ${dbfId}`,
    cost: card?.cost ?? null,
    count,
    rarity: card?.rarity ?? null,
    text: card?.text ?? null,
    owner,
  };
}

/** Sorted as the game sorts a deck: by cost, then by name; an unknown card last. */
function byCostThenName(a: DeckRow, b: DeckRow): number {
  const ca = a.cost ?? Number.POSITIVE_INFINITY;
  const cb = b.cost ?? Number.POSITIVE_INFINITY;
  if (ca !== cb) return ca - cb;
  return a.name.localeCompare(b.name, 'en');
}

export function deckRows(deck: Deck, index: CardIndex | null): { main: DeckRow[]; sideboard: DeckRow[]; unknown: number[] } {
  const main = deck.cards.map((c) => rowFor(c.dbfId, c.count, null, index)).sort(byCostThenName);
  const sideboard = deck.sideboard.map((s) => rowFor(s.dbfId, s.count, s.owner, index)).sort(byCostThenName);
  const unknown = [...main, ...sideboard].filter((r) => r.cardId === null).map((r) => r.dbfId);
  if (index && !index.byDbf.has(deck.heroDbfId)) unknown.push(deck.heroDbfId);
  return { main, sideboard, unknown };
}

/** The deck's class, from its hero card (in words); null while the card data hasn't loaded. */
export function deckClass(deck: Deck, index: CardIndex | null): string | null {
  const hero = index?.byDbf.get(deck.heroDbfId);
  return hero ? hero.cardClass : null;
}

export function deckClassWord(deck: Deck, index: CardIndex | null): string {
  const cls = deckClass(deck, index);
  return cls ? classWord(cls) : 'UNKNOWN CLASS';
}

/** A name for a deck nobody named: "MAGE DECK" or, before the card data loads, "DECK". */
export function defaultDeckName(deck: Deck, index: CardIndex | null, suggested: string | null): string {
  if (suggested && suggested.trim()) return suggested.trim().slice(0, 60);
  const cls = deckClass(deck, index);
  return cls ? `${classWord(cls)} DECK` : 'DECK';
}
