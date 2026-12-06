import { createClient } from '@supabase/supabase-js';
import type { GuestFile, GuestPerson, GuestPost, GuestSong, ShowcaseGuestReader } from './showcase';

/*
 * The SHOWCASE look-up's reader on SERVER (SPEC-profile-pages.md, push 5b): it asks the database AS A SIGNED-OUT GUEST.
 * The public key only (the one every visitor's browser holds), no session, never the service key, never the viewer's
 * token: the route hands it nothing of the request (coordinator-1206: "never with the service key or the viewer's
 * token"). So a SHOWCASE can never show more than a guest may read, whoever is looking, and the row rules (RLS) leave
 * out a moderator's hide, a banned author's posts and posts written in a private stream room before `./showcase.ts`
 * tests them again.
 *
 * Reads only the named columns of: forum_threads, media_items, music_tracks, profiles (`banned_at`, `is_hidden`, both
 * readable by anyone), and the `mp3` bucket's listing of one folder per song.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** How long one read may take before the pick says GONE (a slow database must not hold the page). */
const WAIT_MS = 4000;
const MUSIC_BUCKET = 'mp3';

type LocalTrack = { id: string; title: string; credit: string; src: string; length: string };

export type GuestReaderOptions = {
  url: string;
  /** The public (anon) key. */
  key: string;
  /** For the check: a stand-in that records what is asked. */
  fetch?: typeof fetch;
  /** The hand-filed shelf (`LOCAL_TRACKS`): songs that ship with the site, public, with no uploader. */
  localTracks?: readonly LocalTrack[];
};

type PostRow = {
  id: string;
  title: string | null;
  body: string | null;
  author_id: string | null;
  author_label: string | null;
  created_at: string;
  media_src: string | null;
  media_alt: string | null;
  media_width: number | null;
  media_height: number | null;
  hidden_at: string | null;
};
type FileRow = { id: string; kind: string; src: string; title: string | null; credit: string | null; width: number | null; height: number | null; uploaded_by: string | null };
type PersonRow = { id: string; banned_at: string | null; is_hidden: boolean | null };
type TrackRow = { src: string; title: string | null; credit: string | null; length: string | null };

const text = (value: string | null | undefined, fallback = ''): string => (typeof value === 'string' && value.trim().length > 0 ? value : fallback);

export function makeGuestReader({ url, key, fetch: given, localTracks = [] }: GuestReaderOptions): ShowcaseGuestReader {
  const send = given ?? fetch;
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => send(input, { ...init, signal: AbortSignal.timeout(WAIT_MS) }) },
  });
  const uuids = (ids: string[]) => ids.filter((id) => UUID.test(id));

  return {
    async posts(ids) {
      const asked = uuids(ids);
      if (asked.length === 0) return [];
      const { data, error } = await db
        .from('forum_threads')
        .select('id,title,body,author_id,author_label,created_at,media_src,media_alt,media_width,media_height,hidden_at')
        .in('id', asked);
      if (error !== null) throw new Error(error.message);
      return ((data ?? []) as PostRow[]).map(
        (row): GuestPost => ({
          id: row.id,
          title: text(row.title, 'A POST'),
          body: text(row.body),
          authorId: row.author_id,
          authorLabel: text(row.author_label, 'Anonymous'),
          createdAt: row.created_at,
          hidden: row.hidden_at !== null && row.hidden_at !== undefined,
          // A guest is never sent a private room's post (the row rules); a row that came is not private.
          private: false,
          media:
            row.media_src !== null && row.media_src.length > 0
              ? { src: row.media_src, alt: text(row.media_alt), width: row.media_width ?? 480, height: row.media_height ?? 480 }
              : null,
        }),
      );
    },

    async files(ids) {
      const asked = uuids(ids);
      if (asked.length === 0) return [];
      const { data, error } = await db.from('media_items').select('id,kind,src,title,credit,width,height,uploaded_by').in('id', asked);
      if (error !== null) throw new Error(error.message);
      return ((data ?? []) as FileRow[])
        .filter((row) => row.kind === 'image' || row.kind === 'audio' || row.kind === 'video')
        .map(
          (row): GuestFile => ({
            id: row.id,
            title: text(row.title, 'A FILE'),
            credit: text(row.credit),
            kind: row.kind as GuestFile['kind'],
            src: row.src,
            width: row.width ?? 480,
            height: row.height ?? 480,
            uploadedBy: row.uploaded_by,
          }),
        );
    },

    async songs(ids) {
      const found: GuestSong[] = [];
      const storage = db.storage.from(MUSIC_BUCKET);
      const inBucket: { id: string; src: string; owner: string | null }[] = [];
      for (const id of ids) {
        const local = localTracks.find((track) => track.id === id);
        if (local !== undefined) {
          found.push({ id, title: local.title, credit: local.credit, src: local.src, length: local.length, owner: null });
          continue;
        }
        // Still in the bucket: its folder's listing names it.
        const slash = id.lastIndexOf('/');
        const folder = slash < 0 ? '' : id.slice(0, slash);
        const name = slash < 0 ? id : id.slice(slash + 1);
        const listed = await storage.list(folder, { limit: 100, search: name });
        if (listed.error !== null) continue;
        const there = (listed.data ?? []).some((entry) => entry.name === name && entry.id !== null);
        if (!there) continue;
        const owner = folder.length > 0 && UUID.test(folder) ? folder.toLowerCase() : null;
        inBucket.push({ id, src: storage.getPublicUrl(id).data.publicUrl, owner });
      }
      if (inBucket.length > 0) {
        const { data } = await db
          .from('music_tracks')
          .select('src,title,credit,length')
          .in(
            'src',
            inBucket.map((song) => song.src),
          );
        const rows = (data ?? []) as TrackRow[];
        for (const song of inBucket) {
          const row = rows.find((each) => each.src === song.src);
          const fileName = song.id.slice(song.id.lastIndexOf('/') + 1).replace(/\.[a-z0-9]+$/i, '');
          found.push({ id: song.id, title: text(row?.title, fileName), credit: text(row?.credit, 'DEBASER.SITE'), src: song.src, length: text(row?.length, '--:--'), owner: song.owner });
        }
      }
      return found;
    },

    async people(ids) {
      const asked = uuids(ids);
      if (asked.length === 0) return [];
      const { data, error } = await db.from('profiles').select('id,banned_at,is_hidden').in('id', asked);
      if (error !== null) throw new Error(error.message);
      return ((data ?? []) as PersonRow[]).map((row): GuestPerson => ({ id: row.id, banned: row.banned_at !== null && row.banned_at !== undefined, hidden: row.is_hidden === true }));
    },
  };
}
