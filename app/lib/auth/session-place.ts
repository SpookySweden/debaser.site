import type { SessionPlace } from '../ui/guest-room';
import { AUTH_BACKEND } from './auth-repository';
import { STORAGE_KEY } from './mock-auth';
import { supabaseAuthStorageKey } from '../supabase/client';

/** Where this browser keeps who is signed in, for a script that runs before the site's own code (`../ui/guest-room.ts`). */
export function sessionPlace(): SessionPlace {
  const key = AUTH_BACKEND === 'supabase' ? supabaseAuthStorageKey() : null;
  return key === null ? { key: STORAGE_KEY, mock: true } : { key, mock: false };
}
