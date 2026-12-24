import { ExportRefused, gatherMyThings, type ExportGathered, type ExportMember } from './contents';
import { createMockExportReader, MOCK_STORAGE, mockExportTables, mockStorageFetch } from './mock-export';
import { supabaseExportReader } from './supabase-export';

/**
 * Where DOWNLOAD MY THINGS reads from (SPEC-download-my-things.md, push 1): the database when profiles are on Supabase
 * (`NEXT_PUBLIC_PROFILE_DATA_SOURCE=supabase`), else the mock tables. Server only: the SERVER job (push 2) calls it after it
 * has found out who is asking from the session token, never from an id the browser sent.
 */
const REQUESTED = (process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE ?? '').trim();
const CONFIGURED = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').length > 0 && (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').length > 0;

export const EXPORT_DATA_SOURCE: 'mock' | 'supabase' = REQUESTED === 'supabase' && CONFIGURED ? 'supabase' : 'mock';

/** Fetches one storage file: a stream of its bytes, or why not. Never follows a redirect. */
export type ExportFetch = (url: string, signal: AbortSignal) => Promise<Response>;

/**
 * Where the zip's files come from (push 2). On the database: the site's own storage (`NEXT_PUBLIC_SUPABASE_URL`), by its
 * PUBLIC object addresses only. Every bucket on `EXPORT_BUCKETS` is public, so no key is sent at all: not the service
 * key, not even the member's own token (which stays with the row reads). `redirect: 'error'`: a storage answer that
 * points elsewhere is a failure, never followed. On the mock: the made-up storage of `mock-export.ts`.
 */
export function exportStorage(): { base: string; fetch: ExportFetch } {
  if (EXPORT_DATA_SOURCE === 'mock') return { base: MOCK_STORAGE, fetch: mockStorageFetch };
  return {
    base: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    fetch: (url, signal) => fetch(url, { redirect: 'error', signal, cache: 'no-store' }),
  };
}

/** Gathers the member's things; `token` is their own sign-in (needed on the database, unused on the mock). */
export function gatherFor(member: ExportMember, token: string | null): Promise<ExportGathered> {
  if (EXPORT_DATA_SOURCE === 'mock') return gatherMyThings(createMockExportReader(mockExportTables(member?.id ?? '')), member);
  // On the database the member's own sign-in is the only way in: no token, no read.
  if (token === null) return Promise.reject(new ExportRefused('LOG IN TO DOWNLOAD YOUR THINGS.'));
  return gatherMyThings(supabaseExportReader(token), member);
}
