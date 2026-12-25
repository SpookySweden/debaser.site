/**
 * Whether projects have a CHAT, and where it is kept.
 *
 *   NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE=supabase      (the live site, once change C is in the database)
 *   NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE=mock          (the drive)
 *
 * With nothing set there is no CHAT shelf anywhere: not in the NEW PROJECT form, not on a project's page. The live site
 * must never fall back to the browser-only store, which would tell people they were talking to each other.
 */
import { isSupabaseConfigured } from '../supabase/client';

const asked = process.env.NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE;
export const CHAT_SOURCE: 'off' | 'mock' | 'supabase' = asked === 'mock' ? 'mock' : asked === 'supabase' && isSupabaseConfigured ? 'supabase' : 'off';
export const CHAT_ON = CHAT_SOURCE !== 'off';
