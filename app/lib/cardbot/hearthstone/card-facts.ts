/**
 * Card facts from HearthstoneJSON (SPEC-cardbot.md, "Sources"): the full `cards.json` (every card, tokens and created
 * cards included, about 10 MB) trimmed to the fields CARDBOT uses. Pure: no fetch, no storage (that is `cards.ts`), so
 * the checks run it in Node. The data is "Copyright (c) Blizzard Entertainment"; it is fetched at run time, never
 * committed, except the small sample the mock site and the checks read (`fixtures/cards-sample.json`).
 */
import { rarityOf, type Rarity } from './enums';

export type CardFact = {
  /** The card's id, as the log and the picture addresses name it (`CS2_084`). */
  id: string;
  /** The number deck codes and the log's `CREATOR_DBID` use. */
  dbfId: number;
  name: string;
  cost: number | null;
  cardClass: string | null;
  /** A card of more than one class (the "dual class" cards) lists them all here. */
  classes: string[] | null;
  rarity: Rarity | null;
  set: string | null;
  type: string | null;
  /** HearthstoneJSON's text, which carries markup: shown as plain text only (`plainCardText`). */
  text: string | null;
  collectible: boolean;
};

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** One raw card from cards.json, through one door: anything without an id, a dbfId and a name is nothing. */
export function trimCard(raw: unknown): CardFact | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id);
  const name = str(r.name);
  const dbfId = typeof r.dbfId === 'number' && Number.isSafeInteger(r.dbfId) && r.dbfId > 0 ? r.dbfId : null;
  if (!id || !name || dbfId === null) return null;
  const classes = Array.isArray(r.classes) ? r.classes.filter((c): c is string => typeof c === 'string') : null;
  return {
    id,
    dbfId,
    name,
    cost: typeof r.cost === 'number' && Number.isFinite(r.cost) ? r.cost : null,
    cardClass: str(r.cardClass),
    classes: classes && classes.length ? classes : null,
    rarity: rarityOf(r.rarity),
    set: str(r.set),
    type: str(r.type),
    text: str(r.text),
    collectible: r.collectible === true,
  };
}

export function trimCards(raw: unknown): CardFact[] {
  if (!Array.isArray(raw)) return [];
  const out: CardFact[] = [];
  for (const each of raw) {
    const card = trimCard(each);
    if (card) out.push(card);
  }
  return out;
}

export type CardIndex = {
  byDbf: Map<number, CardFact>;
  byId: Map<string, CardFact>;
  size: number;
};

export function indexCards(cards: readonly CardFact[]): CardIndex {
  const byDbf = new Map<number, CardFact>();
  const byId = new Map<string, CardFact>();
  for (const card of cards) {
    byDbf.set(card.dbfId, card);
    byId.set(card.id, card);
  }
  return { byDbf, byId, size: cards.length };
}

/**
 * Card text as plain words: HearthstoneJSON's `<b>`, `<i>`, `[x]`, `$5`/`#3` number marks, `{0}` slots and `\n` become
 * text (React then escapes what is left, so nothing in it is ever HTML).
 */
export function plainCardText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/^\[x\]/, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/[$#](\d+)/g, '$1')
    .replace(/\{\d+\}/g, '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** The card pictures (4a, the sixth art exception): HearthstoneJSON's art server, as plain `<img>` addresses only. */
export function cardStripUrl(cardId: string): string {
  return `https://art.hearthstonejson.com/v1/tiles/${encodeURIComponent(cardId)}.png`;
}

export function cardRenderUrl(cardId: string): string {
  return `https://art.hearthstonejson.com/v1/render/latest/enUS/256x/${encodeURIComponent(cardId)}.png`;
}
