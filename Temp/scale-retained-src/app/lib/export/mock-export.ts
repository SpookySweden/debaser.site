import type { ExportFilter, ExportReader, ExportResult, ExportRow } from './contents';

/**
 * DOWNLOAD MY THINGS on the mock data source (SPEC-download-my-things.md, push 1). The mock repositories keep their rows in
 * the browser's own storage, which the SERVER job cannot reach, so the mock file is gathered from a small set of tables made
 * for the signed-in mock account, with one other person in them: their post, their reply under yours and their line in your
 * conversation must never reach your file. The reader honours the same few query words the real one is asked
 * (eq, in, is null, order, range), so the gather runs exactly as it does on the database.
 */

type Tables = Record<string, ExportRow[]>;

export const MOCK_EXPORT_OTHER = 'mock-other-person';

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  return String(a) < String(b) ? -1 : 1;
}

function pick(row: ExportRow, columns: string): ExportRow {
  const out: ExportRow = {};
  for (const column of columns.split(',').map((name) => name.trim()).filter(Boolean)) if (column in row) out[column] = row[column];
  return out;
}

export function createMockExportReader(tables: Tables): ExportReader {
  return {
    from(table) {
      return {
        select(columns) {
          const tests: Array<(row: ExportRow) => boolean> = [];
          const orders: string[] = [];
          let window: [number, number] | null = null;
          const filter: ExportFilter = {
            eq(column, value) { tests.push((row) => row[column] === value); return filter; },
            in(column, values) { const set = new Set(values); tests.push((row) => typeof row[column] === 'string' && set.has(row[column] as string)); return filter; },
            is(column) { tests.push((row) => row[column] === null || row[column] === undefined); return filter; },
            order(column) { orders.push(column); return filter; },
            range(from, to) { window = [from, to]; return filter; },
            then<A = ExportResult, B = never>(done?: ((value: ExportResult) => A | PromiseLike<A>) | null, failed?: ((reason: unknown) => B | PromiseLike<B>) | null) {
              const rows = (tables[table] ?? []).filter((row) => tests.every((test) => test(row)));
              rows.sort((a, b) => { for (const column of orders) { const c = compare(a[column], b[column]); if (c !== 0) return c; } return 0; });
              const shown = (window === null ? rows : rows.slice(window[0], window[1] + 1)).map((row) => pick(row, columns));
              return Promise.resolve<ExportResult>({ data: shown, error: null }).then(done, failed);
            },
          };
          return filter;
        },
      };
    },
  };
}

/**
 * The mock's storage (push 2): a made-up host, so a local run never fetches anything real. Its files are a few lines of
 * text naming their own path, so a check can tell whose file came into a zip by its bytes.
 */
export const MOCK_STORAGE = 'https://mock-storage.invalid';
const MOCK_PUBLIC = `${MOCK_STORAGE}/storage/v1/object/public/`;

export function mockFileBytes(path: string): string {
  return `MOCK FILE ${path}\n`.repeat(8);
}

export async function mockStorageFetch(url: string, signal: AbortSignal): Promise<Response> {
  signal.throwIfAborted();
  if (!url.startsWith(MOCK_PUBLIC)) return new Response('not here', { status: 404 });
  const path = decodeURIComponent(url.slice(MOCK_PUBLIC.length));
  return new Response(mockFileBytes(path), { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
}

const folder = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'local';

/** The mock account's things, with one other person's beside them. Dates are fixed so the file reads the same each time. */
export function mockExportTables(me: string): Tables {
  const other = MOCK_EXPORT_OTHER;
  const at = (day: number) => `2026-12-0${day}T12:00:00.000Z`;
  const stored = (bucket: string, path: string) => `${MOCK_PUBLIC}${bucket}/${path}`;
  return {
    // Files (push 2): yours, theirs, one of yours that points into their folder (left out), one not in storage (left out).
    profile_avatar_versions: [
      { id: 'mock-picture-mine', user_id: me, version: 1, src: stored('avatars', `${folder(me)}/avatar-v1-20261201120000.png`), alt: 'YOUR PICTURE', note: null, created_at: at(1) },
      { id: 'mock-picture-theirs', user_id: other, version: 1, src: stored('avatars', `${folder(other)}/avatar-v1-20261201120000.png`), alt: 'THEIR PICTURE', note: null, created_at: at(1) },
    ],
    music_tracks: [
      { id: 'mock-song', uploaded_by: me, title: 'YOUR SONG', credit: 'YOU', kind: 'track', src: stored('mp3', `${folder(me)}/your-song-20261202120000.mp3`), tags: [], created_at: at(2) },
      { id: 'mock-song-theirs', uploaded_by: other, title: 'THEIR SONG', credit: 'SOMEONE ELSE', kind: 'track', src: stored('mp3', `${folder(other)}/their-song-20261202120000.mp3`), tags: [], created_at: at(2) },
    ],
    media_items: [
      { id: 'mock-upload-mine', uploaded_by: me, kind: 'image', bucket: 'images', path: `${folder(me)}/image-your-drawing-20261203120000.png`, src: stored('images', `${folder(me)}/image-your-drawing-20261203120000.png`), title: 'YOUR DRAWING', created_at: at(3) },
      { id: 'mock-upload-in-their-folder', uploaded_by: me, kind: 'image', bucket: 'images', path: `${folder(other)}/image-their-drawing-20261203120000.png`, src: stored('images', `${folder(other)}/image-their-drawing-20261203120000.png`), title: 'A DRAWING ALREADY ON THE SITE', created_at: at(3) },
      { id: 'mock-upload-not-stored', uploaded_by: me, kind: 'image', bucket: '', path: '/assets/profiles/a.png', src: '/assets/profiles/a.png', title: 'A SITE FILE', created_at: at(3) },
      { id: 'mock-upload-theirs', uploaded_by: other, kind: 'image', bucket: 'images', path: `${folder(other)}/image-theirs-20261203120000.png`, src: stored('images', `${folder(other)}/image-theirs-20261203120000.png`), title: 'THEIR DRAWING', created_at: at(3) },
    ],
    profile_characters: [{ person: me, character_id: 'mock-character', mood: 'calm', strip: `${folder(me)}/mock-strip.png`, sheet: {}, baked_at: at(2) }],
    profiles: [
      { id: me, display_name: 'YOU', bio: 'A PAGE THAT\'S YOURS.', status: 'ON THE BOARD', profile_layout: null, profile_look: null, song_autoplay: true, created_at: at(1), updated_at: at(2) },
      { id: other, display_name: 'SOMEONE ELSE', bio: 'NOT IN YOUR FILE.', created_at: at(1), updated_at: at(1) },
    ],
    forum_threads: [
      { id: 'mock-thread-mine', author_id: me, title: 'YOUR THREAD', body: 'YOUR WORDS.', tags: [], created_at: at(2) },
      { id: 'mock-thread-theirs', author_id: other, title: 'THEIR THREAD', body: 'THEIR WORDS.', tags: [], created_at: at(1) },
    ],
    forum_comments: [
      { id: 'mock-reply-mine', thread_id: 'mock-thread-theirs', parent_id: null, author_id: me, body: 'YOUR REPLY.', tags: [], created_at: at(3) },
      { id: 'mock-reply-theirs', thread_id: 'mock-thread-mine', parent_id: null, author_id: other, body: 'THEIR REPLY UNDER YOURS.', tags: [], created_at: at(3) },
    ],
    letters: [{ id: 'mock-letter', owner: me, name: 'YOUR LETTER', is_public: true, created_at: at(2), updated_at: at(2) }],
    letter_items: [{ id: 'mock-letter-thing', letter_id: 'mock-letter', kind: 'song', ref: 'mock-song', title: 'A SONG', x: 0.2, y: 0.3, turn: 0, added_at: at(2) }],
    comms_threads: [{ id: 'mock-conversation', kind: 'dm', name: null, participant_a: me, participant_b: other }],
    comms_messages: [
      { id: 'mock-line-mine', thread_id: 'mock-conversation', author_id: me, body: 'YOUR LINE.', event_kind: null, created_at: at(3) },
      { id: 'mock-line-theirs', thread_id: 'mock-conversation', author_id: other, body: 'THEIR LINE.', event_kind: null, created_at: at(4) },
    ],
    comms_members: [],
    user_characters: [
      { person: me, id: 'mock-character', name: 'YOUR CHARACTER', preset_id: null, figure: {}, saved_at: at(2), deleted_at: null },
      { person: me, id: 'mock-character-gone', name: 'ONE YOU DELETED', preset_id: null, figure: {}, saved_at: at(1), deleted_at: at(2) },
    ],
    music_playlists: [{ id: 'mock-playlist', owner_id: me, name: 'YOUR PLAYLIST', items: [], is_public: false, created_at: at(2) }],
    beatbox_songs: [{ id: 'mock-beat', owner: me, title: 'YOUR BEAT', song: '{}', created_at: at(2), updated_at: at(2) }],
    user_history: [{ person: me, kind: 'song', ref: 'mock-song', title: 'A SONG', maker: 'SOMEBODY', action: 'played', first_at: at(3), last_at: at(4) }],
    user_visits: [
      { id: 1, person: me, source: 'youtube', browser: '', address: 'https://www.youtube.com/watch?v=mockvideo01', site: 'youtube.com', title: 'A VIDEO YOU WATCHED', maker: 'A CHANNEL', visited_at: at(3), day_only: false },
      { id: 2, person: other, source: 'youtube', browser: '', address: 'https://www.youtube.com/watch?v=theirs0001', site: 'youtube.com', title: 'THEIR VIDEO', maker: 'THEIR CHANNEL', visited_at: at(3), day_only: false },
    ],
    user_site_rules: [{ person: me, site: 'example.com', rule: 'dont-learn', made_at: at(3) }],
    watch_later: [
      { person: me, address: 'https://www.youtube.com/watch?v=mocklater01', source: 'youtube', kind: 'video', title: '', maker: '', added_at: at(2), removed_at: null },
      { person: me, address: 'https://www.youtube.com/watch?v=mockgone001', source: 'youtube', kind: 'video', title: '', maker: '', added_at: at(2), removed_at: at(3) },
    ],
    music_likes: [
      { user_id: me, track_id: 'mock-song', liked_at: at(3) },
      { user_id: other, track_id: 'mock-song', liked_at: at(3) },
    ],
  };
}
