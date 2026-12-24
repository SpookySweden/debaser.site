/**
 * A SHARE LINK's visitor on the live database (push 5): the public key and no session, whoever is looking, so a link shows everyone exactly
 * the same thing. It opens through `animate_share_open` (which needs the whole secret) and reads only files a link that is on lists (the
 * folder's "shared animate files readable" rule). Nothing it reads is kept in the browser's cache, so a link turned off leaves nothing.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SERVER_WORDS, SHARE_TOKEN, type AnimateShareVisitor, type ShareOpen } from './server-repository';
import { readAnimateFile } from './supabase-server-repository';

/** A client that never holds or picks up a sign-in. `fetch`: a stand-in, for the check. */
export function signedOutClient(url: string, key: string, given?: typeof fetch): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'debaser.animate.visitor' },
    ...(given === undefined ? {} : { global: { fetch: given } }),
  });
}

type Opened = { busy?: boolean; name: string; width: number; height: number; fps: number; frames: number; pixel: boolean; manifest: string; allow_download: boolean };

export function createSupabaseShareVisitor(client: SupabaseClient): AnimateShareVisitor {
  return {
    async open(token: string): Promise<ShareOpen | 'busy' | null> {
      if (!SHARE_TOKEN.test(token)) return null;
      const { data, error } = await client.rpc('animate_share_open', { token });
      // Not the same as a link that is off: the page says it could not be opened.
      if (error !== null) throw new Error('the link could not be opened');
      if (data === null) return null;
      const open = data as Opened;
      if (open.busy === true) return 'busy';
      return { name: open.name, width: open.width, height: open.height, fps: open.fps, frames: open.frames, pixel: open.pixel, manifest: open.manifest, allowDownload: open.allow_download };
    },
    async readFile(path: string) {
      try {
        return await readAnimateFile(client, path, true);
      } catch {
        return { ok: false, why: SERVER_WORDS.failed };
      }
    },
  };
}
