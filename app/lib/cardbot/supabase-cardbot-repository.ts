/**
 * CARDBOT's database door (SPEC-cardbot.md, "Data stored"): the `card_decks` table, owner only by Row Level Security
 * (migration 20261206113618_cardbot.sql, Luke's typed OK 2026-12-06: "you have the okay for the cardbot database").
 * The browser never sends an owner: the insert takes `auth.uid()` as its default, and the policies refuse any row that
 * isn't the caller's. `SUPABASE_SAVING_ON` is the one switch that turns saving off again in words if it is ever needed.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../supabase/client';
import {
  cleanDeckName,
  DECKS_MAX,
  MATCH_CARDS_READ,
  MATCHES_LISTED,
  type CardbotRepository,
  type CardLogEntry,
  type MatchResult,
  type Saved,
  type SavedDeck,
  type SavedMatch,
} from './deck-shape';

/** On since the migration that makes `card_decks` went live (2026-12-06). */
export const SUPABASE_SAVING_ON = true;

/**
 * Finished matches into `card_matches` (push 4). On since 2026-12-11: Luke's OK for the push 4 plan (2026-12-06, "A: OK
 * all of it"), after the live checks passed. Off, the live site keeps no match and HISTORY says so in words.
 */
export const SUPABASE_MATCHES_ON = true;

const MATCH_COLUMNS = 'id, match_key, started_at, length_seconds, my_class, opponent_class, play_order, result, game_type, format_type, turns, deck_id, card_decks(name)';

type MatchRow = {
  id: string;
  match_key: string;
  started_at: string;
  length_seconds: number;
  my_class: string | null;
  opponent_class: string | null;
  play_order: 'first' | 'coin' | null;
  result: MatchResult;
  game_type: string | null;
  format_type: string | null;
  turns: number;
  deck_id: string | null;
  card_decks: { name: string } | { name: string }[] | null;
  card_log?: CardLogEntry[];
};

const toMatch = (r: MatchRow): SavedMatch => {
  const deck = Array.isArray(r.card_decks) ? r.card_decks[0] : r.card_decks;
  return {
    id: r.id,
    matchKey: r.match_key,
    startedAt: r.started_at,
    lengthSeconds: r.length_seconds,
    myClass: r.my_class,
    opponentClass: r.opponent_class,
    playOrder: r.play_order,
    result: r.result,
    gameType: r.game_type,
    formatType: r.format_type,
    turns: r.turns,
    deckId: r.deck_id,
    deckName: deck?.name ?? null,
  };
};

/** The database's answer when a row with the same unique key is already there. */
const ALREADY_THERE = '23505';
const MATCHES_OFF: Saved<never> = { ok: false, why: 'MATCH HISTORY IS SWITCHED ON SOON.' };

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

export function createSupabaseCardbotRepository(
  client: SupabaseClient | null = null,
  savingOn: boolean = SUPABASE_SAVING_ON,
  matchesOn: boolean = SUPABASE_MATCHES_ON,
): CardbotRepository {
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
    matchesOn,
    async saveMatch(userId, match) {
      if (!matchesOn) return MATCHES_OFF;
      const c = db();
      if (!c) return NO_DATABASE;
      // A guest (let into a room without an account) keeps nothing: the table's rule stops a guest reading, not adding.
      const { data: session } = await c.auth.getSession();
      if (session.session?.user.is_anonymous) return { ok: false, why: 'SIGN IN WITH AN ACCOUNT TO KEEP YOUR MATCHES.' };
      // No owner sent: the database fills it in from who is signed in, so that must still be who this match was read for.
      if (session.session?.user.id !== userId) return { ok: false, why: 'THE SIGN-IN CHANGED WHILE THIS MATCH WAS BEING KEPT.' };
      const { error } = await c.from('card_matches').insert({
        game: 'hearthstone',
        match_key: match.matchKey,
        deck_id: match.deckId,
        started_at: match.startedAt,
        length_seconds: match.lengthSeconds,
        my_class: match.myClass,
        opponent_class: match.opponentClass,
        play_order: match.playOrder,
        result: match.result,
        game_type: match.gameType,
        format_type: match.formatType,
        turns: match.turns,
        card_log: match.cardLog,
      });
      if (!error) return { ok: true, value: 'saved' };
      if (error.code === ALREADY_THERE) return { ok: true, value: 'already' };
      return { ok: false, why: "THE MATCH COULDN'T BE SAVED. IT WILL BE TRIED AGAIN." };
    },
    async listMatches(_userId, limit = MATCHES_LISTED) {
      if (!matchesOn) return { ok: true, value: [] };
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c
        .from('card_matches')
        .select(MATCH_COLUMNS)
        .eq('game', 'hearthstone')
        .order('started_at', { ascending: false })
        .limit(limit);
      if (error || !data) return { ok: false, why: "YOUR MATCHES DIDN'T LOAD. TRY AGAIN IN A MINUTE." };
      return { ok: true, value: (data as unknown as MatchRow[]).map(toMatch) };
    },
    async openMatch(_userId, id) {
      if (!matchesOn) return MATCHES_OFF;
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c.from('card_matches').select(`${MATCH_COLUMNS}, card_log`).eq('id', id).single();
      if (error || !data) return { ok: false, why: "THAT MATCH DIDN'T LOAD. TRY AGAIN IN A MINUTE." };
      const row = data as unknown as MatchRow;
      return { ok: true, value: { ...toMatch(row), cardLog: Array.isArray(row.card_log) ? row.card_log : [] } };
    },
    async listMatchCards(_userId, deckId) {
      if (!matchesOn) return { ok: true, value: [] };
      const c = db();
      if (!c) return NO_DATABASE;
      const { data, error } = await c
        .from('card_matches')
        .select('id, card_log')
        .eq('game', 'hearthstone')
        .eq('deck_id', deckId)
        .order('started_at', { ascending: false })
        .limit(MATCH_CARDS_READ);
      if (error || !data) return { ok: false, why: "THE CARDS OF YOUR MATCHES DIDN'T LOAD. TRY AGAIN IN A MINUTE." };
      return { ok: true, value: (data as Pick<MatchRow, 'id' | 'card_log'>[]).map((r) => ({ id: r.id, cardLog: Array.isArray(r.card_log) ? r.card_log : [] })) };
    },
  };
}
