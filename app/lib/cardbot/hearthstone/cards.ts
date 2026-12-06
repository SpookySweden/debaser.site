/**
 * The card facts in the browser (SPEC-cardbot.md, "Sources"): HearthstoneJSON's full cards.json, fetched at most once a
 * week, trimmed to the fields CARDBOT uses and kept in IndexedDB (idb-keyval, its own store, so a sign-out's KEPT
 * clean-up never touches it: public card facts, no personal data). A card the kept copy doesn't know (newer than it)
 * asks HearthstoneJSON again once per page visit. The mock site reads the small committed sample instead (no outside
 * call). Where IndexedDB is refused, the list is fetched for this visit only and nothing throws.
 */
import { createStore, get, set, type UseStore } from 'idb-keyval';
import { CARDBOT_DATA_SOURCE } from '../cardbot-source';
import { indexCards, trimCards, type CardFact, type CardIndex } from './card-facts';

export const CARDS_URL = 'https://api.hearthstonejson.com/v1/latest/enUS/cards.json';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const KEY = 'enUS';
const VERSION = 1;

type Kept = { version: number; etag: string | null; fetchedAt: number; cards: CardFact[] };

let store: UseStore | null = null;
function cardStore(): UseStore | null {
  if (typeof indexedDB === 'undefined') return null;
  if (!store) store = createStore('debaser-cardbot-cards', 'cards');
  return store;
}

async function readKept(): Promise<Kept | null> {
  const s = cardStore();
  if (!s) return null;
  try {
    const kept = (await get(KEY, s)) as Kept | undefined;
    return kept && kept.version === VERSION && Array.isArray(kept.cards) ? kept : null;
  } catch {
    return null;
  }
}

async function writeKept(kept: Kept): Promise<void> {
  const s = cardStore();
  if (!s) return;
  try {
    await set(KEY, kept, s);
  } catch {
    // a full or refused store: this visit still has the list
  }
}

async function fetchCards(etag: string | null): Promise<{ cards: CardFact[]; etag: string | null } | 'same' | null> {
  try {
    const response = await fetch(CARDS_URL, { headers: etag ? { 'If-None-Match': etag } : undefined, cache: 'no-store' });
    if (response.status === 304) return 'same';
    if (!response.ok) return null;
    const cards = trimCards(await response.json());
    return cards.length ? { cards, etag: response.headers.get('etag') } : null;
  } catch {
    return null;
  }
}

let loading: Promise<CardIndex | null> | null = null;
let askedAgain = false;

/** The card facts, from the kept copy when it is under a week old, else from HearthstoneJSON. Null if neither works. */
export function loadCards(): Promise<CardIndex | null> {
  if (CARDBOT_DATA_SOURCE === 'mock') return import('../fixtures/cards-sample.json').then((m) => indexCards(trimCards(m.default)));
  if (!loading) {
    loading = (async () => {
      const kept = await readKept();
      if (kept && Date.now() - kept.fetchedAt < WEEK_MS) return indexCards(kept.cards);
      const fresh = await fetchCards(kept?.etag ?? null);
      if (fresh === 'same' && kept) {
        await writeKept({ ...kept, fetchedAt: Date.now() });
        return indexCards(kept.cards);
      }
      if (fresh && fresh !== 'same') {
        await writeKept({ version: VERSION, etag: fresh.etag, fetchedAt: Date.now(), cards: fresh.cards });
        return indexCards(fresh.cards);
      }
      return kept ? indexCards(kept.cards) : null;
    })();
    loading.then((got) => {
      if (got === null) loading = null; // a failed load may be tried again later
    });
  }
  return loading;
}

/**
 * A card the list doesn't know (a set newer than the kept copy): ask HearthstoneJSON again, once per page visit.
 * Answers the new index, or null when nothing changed.
 */
export async function refreshForUnknown(): Promise<CardIndex | null> {
  if (CARDBOT_DATA_SOURCE === 'mock' || askedAgain) return null;
  askedAgain = true;
  const kept = await readKept();
  const fresh = await fetchCards(kept?.etag ?? null);
  if (!fresh || fresh === 'same') return null;
  await writeKept({ version: VERSION, etag: fresh.etag, fetchedAt: Date.now(), cards: fresh.cards });
  const index = indexCards(fresh.cards);
  loading = Promise.resolve(index);
  return index;
}
