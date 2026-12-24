/**
 * Saved decks (SPEC-cardbot.md, "Data stored", 3a and 8a): each signed-in member's own, private. Two doors behind one
 * shape: `mock-cardbot-repository.ts` (this browser, the mock accounts) and `supabase-cardbot-repository.ts` (the
 * `card_decks` table, owner only by Row Level Security). Matches join in push 4.
 */
import { CARDBOT_DATA_SOURCE } from './cardbot-source';
import { createMockCardbotRepository } from './mock-cardbot-repository';
import { createSupabaseCardbotRepository, SUPABASE_SAVING_ON } from './supabase-cardbot-repository';
import type { CardbotRepository } from './deck-shape';

export * from './deck-shape';

let chosen: CardbotRepository | null = null;
export function cardbotRepository(): CardbotRepository {
  if (!chosen) chosen = CARDBOT_DATA_SOURCE === 'supabase' ? createSupabaseCardbotRepository() : createMockCardbotRepository();
  return chosen;
}

export { SUPABASE_SAVING_ON };
