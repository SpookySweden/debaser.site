import { ExportRefused, gatherMyThings, type ExportGathered, type ExportMember } from './contents';
import { createMockExportReader, mockExportTables } from './mock-export';
import { supabaseExportReader } from './supabase-export';

/**
 * Where DOWNLOAD MY THINGS reads from (SPEC-download-my-things.md, push 1): the database when profiles are on Supabase
 * (`NEXT_PUBLIC_PROFILE_DATA_SOURCE=supabase`), else the mock tables. Server only: the SERVER job (push 2) calls it after it
 * has found out who is asking from the session token, never from an id the browser sent.
 */
const REQUESTED = (process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE ?? '').trim();
const CONFIGURED = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').length > 0 && (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').length > 0;

export const EXPORT_DATA_SOURCE: 'mock' | 'supabase' = REQUESTED === 'supabase' && CONFIGURED ? 'supabase' : 'mock';

/** Gathers the member's things; `token` is their own sign-in (needed on the database, unused on the mock). */
export function gatherFor(member: ExportMember, token: string | null): Promise<ExportGathered> {
  if (EXPORT_DATA_SOURCE === 'mock') return gatherMyThings(createMockExportReader(mockExportTables(member?.id ?? '')), member);
  // On the database the member's own sign-in is the only way in: no token, no read.
  if (token === null) return Promise.reject(new ExportRefused('LOG IN TO DOWNLOAD YOUR THINGS.'));
  return gatherMyThings(supabaseExportReader(token), member);
}
