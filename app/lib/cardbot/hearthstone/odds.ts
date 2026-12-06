/**
 * Cards left in your deck and the chance of each (SPEC-cardbot.md, check A4): counted from what the log moves, not "deck
 * list minus drawn". Pure.
 *
 * - The count is your cards in ZONE DECK now, as the log reports it, always.
 * - Which cards they are: the deck list, minus each starting card the log has named (drawn, tutored, burned, stolen...),
 *   plus each card in the deck the log names (one put in by name, or a starting card that went back in); a starting card
 *   still in the deck unnamed is one of the list's cards not yet named.
 * - A card's chance is its copies left over the real count, so when the two disagree (a card left the deck unseen, or
 *   something unnamed was put in) the odds are still worked over what is really there, and the gap is its own line.
 * - With one draw a turn, "by your next turn" is the same chance as "next draw", so it is never shown apart.
 */
import type { YourDeck } from './events';

export type DeckListCard = { cardId: string; count: number };

export type OddsRow = {
  cardId: string;
  /** Copies in the deck list (0 for a card put in during the match). */
  inList: number;
  left: number;
  /** left / count, 0 to 1; 0 when the deck is empty. */
  chance: number;
};

export type DeckOdds = {
  count: number;
  /** The deck list's cards in its order, then cards put in during the match. */
  rows: OddsRow[];
  /** Cards in the deck with no name to them (put in unnamed): `2 unknown cards in your deck`. */
  unknown: number;
  /** Starting cards that left the deck without the log naming them: the chances shown may be high by this many. */
  unseenLeft: number;
};

const tally = (ids: readonly string[]) => {
  const m = new Map<string, number>();
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
  return m;
};

export function deckOdds(list: readonly DeckListCard[], deck: YourDeck): DeckOdds {
  const inDeck = tally(deck.namedInDeck);
  const startNamed = tally(deck.openingNamed);
  const rows: OddsRow[] = [];
  const listed = new Set<string>();
  let known = 0;
  for (const card of list) {
    if (listed.has(card.cardId)) continue;
    listed.add(card.cardId);
    const pool = Math.max(0, card.count - (startNamed.get(card.cardId) ?? 0));
    const left = (inDeck.get(card.cardId) ?? 0) + pool;
    known += left;
    rows.push({ cardId: card.cardId, inList: card.count, left, chance: 0 });
  }
  for (const [cardId, n] of inDeck) {
    if (listed.has(cardId)) continue;
    known += n;
    rows.push({ cardId, inList: 0, left: n, chance: 0 });
  }
  // Never past certain: when starting cards left the deck unseen, a card's copies left can outnumber the cards in the deck.
  for (const row of rows) row.chance = deck.count > 0 ? Math.min(1, row.left / deck.count) : 0;
  const gap = deck.count - known;
  return { count: deck.count, rows, unknown: Math.max(0, gap), unseenLeft: Math.max(0, -gap) };
}

/** A chance as LIVE writes it: whole percent, "<1%" for a real but tiny one. */
export function chanceWords(chance: number): string {
  if (chance <= 0) return '0%';
  const pct = Math.round(chance * 100);
  return pct === 0 ? '<1%' : `${pct}%`;
}
