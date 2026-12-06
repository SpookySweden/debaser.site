/**
 * CARDBOT's data switch (SPEC-cardbot.md, "Data stored"): `NEXT_PUBLIC_CARDBOT_DATA_SOURCE=supabase|mock`; unset, it
 * follows the profiles switch, as LEAGUEBOT does. Mock: saved decks live in this browser for the mock accounts and the
 * card facts come from the committed sample; nothing is asked of the network.
 */
import { isSupabaseConfigured } from '../supabase/client';

function readSource(value: string | undefined): string | undefined {
  return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}

const REQUESTED = readSource(process.env.NEXT_PUBLIC_CARDBOT_DATA_SOURCE) ?? readSource(process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE);
export const CARDBOT_DATA_SOURCE: 'mock' | 'supabase' = REQUESTED === 'supabase' && isSupabaseConfigured ? 'supabase' : 'mock';
