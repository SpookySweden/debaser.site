/**
 * CARDBOT's database door (SPEC-cardbot.md, "Data stored"): the `card_decks` table, owner only by Row Level Security
 * (migration 20261206113618_cardbot.sql, Luke's typed OK 2026-12-06: "you have the okay for the cardbot database").
 * The browser never sends an owner: the insert takes `auth.uid()` as its default, and the policies refuse any row that
 * isn't the caller's. `SUPABASE_SAVING_ON` is the one switch that turns saving off again in words if it is ever needed.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../supabase/client';
import { cleanDeckName, DECKS_MAX, type CardbotRepository, type Saved, type SavedDeck } from './deck-shape';

/** On since the migration that makes `card_decks` went live (2026-12-06). */
export const SUPABASE_SAVING_ON = true;

const COLUMNS = 'id, game, name, code, hero_class, format, created_at, updated_at';

type Row = { id: string; game: string; name: string; code: string; hero_class: string | null; format: string; created_at: string; updated_at: string };

const toDeck = (r: Row): SavedDeck => ({
  id: r.id,
  game: 'hearthstone',
  name: r.name,
  code: r.code,
  heroClass: r.hero_class,
  format: r.format,
  addedAt: r.created_at,
  changedAt: r.updated_at,
});

const OFF: Saved<never> = { ok: false, why: 'SAVING DECKS COMES WITH MATCH HISTORY.' };
const FAILED: Saved<never> = { ok: false, why: "THE DECK COULDN'T BE SAVED. TRY AGAIN IN A MINUTE." };
const NO_DATABASE: Saved<never> = { ok: false, why: "THE SITE CAN'T REACH ITS DATABASE RIGHT NOW. TRY AGAIN IN A MINUTE." };

export function createSupabaseCardbotRepository(client: SupabaseClient | null = null, savingOn: boolean = SUPABASE_SAVING_ON): CardbotRepository {
  const db = () => client ?? getSupabaseBrowserClient();
  return {
    savingOn,
    async listDecks() {
      if (!savingOn) return { ok: true, value: [] };
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c
        .from('card_decks')
        .select(COLUMNS)
        .eq('game', 'hearthstone')
        .is('put_away_at', null)
        .order('updated_at', { ascending: false })
        .limit(DECKS_MAX);
      if (error || !data) return { ok: false, why: "YOUR DECKS DIDN'T LOAD. TRY AGAIN IN A MINUTE." };
      return { ok: true, value: (data as Row[]).map(toDeck) };
    },
    async saveDeck(_userId, deck) {
      if (!savingOn) return OFF;
      const name = cleanDeckName(deck.name);
      if (!name) return { ok: false, why: 'GIVE THE DECK A NAME FIRST.' };
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c
        .from('card_decks')
        .insert({ game: 'hearthstone', name, code: deck.code, hero_class: deck.heroClass, format: deck.format })
        .select(COLUMNS)
        .single();
      return error || !data ? FAILED : { ok: true, value: toDeck(data as Row) };
    },
    async renameDeck(_userId, id, newName) {
      if (!savingOn) return OFF;
      const name = cleanDeckName(newName);
      if (!name) return { ok: false, why: 'GIVE THE DECK A NAME FIRST.' };
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c
        .from('card_decks')
        .update({ name, updated_at: new Date().toISOString() })
        .eq('id', id)
        .is('put_away_at', null)
        .select(COLUMNS)
        .single();
      return error || !data ? FAILED : { ok: true, value: toDeck(data as Row) };
    },
    async putAwayDeck(_userId, id) {
      if (!savingOn) return OFF;
      const c = db();
      if (!c) return NO_DATABASE;
      const { error } = await c.from('card_decks').update({ put_away_at: new Date().toISOString() }).eq('id', id);
      return error ? FAILED : { ok: true, value: true };
    },
  };
}
