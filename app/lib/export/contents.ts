/**
 * DOWNLOAD MY THINGS, the gather list (SPEC-download-my-things.md, push 1): every part of a member's file, the rows each
 * part reads, and the rules that keep anyone else's words out. Pure: no database, no browser. The SERVER job (push 2)
 * runs `gatherMyThings` with a reader that asks as the member themself (supabase-export.ts) or over the mock tables
 * (mock-export.ts); the page in the zip (push 3) is written from what it gives back.
 *
 * Two kinds of part:
 *   - OWNED: rows whose owner column is the member. The read asks only for those (`owner = me`), so the row rules and the
 *     query both decide, and `ownRows` drops any row that still names someone else: if a row rule ever loosened, nobody
 *     else's post, line or setting reaches the file.
 *   - LINKED: rows that belong to rows already gathered (a letter's things, a doc's versions, the thread a reply sits
 *     in, the conversation a COMMS line went to and who was in it), read by the ids gathered before.
 *
 * COMMS (Luke, 2026-12-05: "Only your own lines (Recommended)": "Your messages, with when and to whom. Other people's words
 * are left out."): only the lines the member wrote are read; the conversation and its people are read only for "to whom".
 */

export type ExportSide = 'made' | 'kept';

/** Rows whose `column` is one of the values of `column` in rows gathered for an earlier part. */
export type ExportLink = { column: string; from: ReadonlyArray<{ part: string; column: string }> };

export type ExportPart = {
  key: string;
  /** The heading the page in the zip uses. */
  title: string;
  side: ExportSide;
  table: string;
  /** Exactly the columns read: nothing that is about moderation, a secret code or someone else. */
  columns: string;
  /** OWNED: this column must be the member. */
  owner?: string;
  /** LINKED: read by ids gathered for earlier parts. */
  linked?: ExportLink;
  /** Rows with this column set are left out (things the member deleted). */
  liveOnly?: string;
  /** A stable order, so a part read in pages neither skips nor repeats a row. */
  order: readonly string[];
};

export const EXPORT_PARTS: readonly ExportPart[] = [
  // Made by you.
  {
    key: 'profile', title: 'YOUR PROFILE', side: 'made', table: 'profiles', owner: 'id', order: ['id'],
    columns: 'id,display_name,name_colour,bio,status,location,country_code,avatar_crop,show_tags,show_profile_comments,show_avatar_comments,show_song_comments,hide_listening,show_online,show_name_to_visitors,credit_me_in_art,room_chat_on_discuss,profile_layout,profile_look,song_autoplay,created_at,updated_at',
  },
  { key: 'pictures', title: 'YOUR PROFILE PICTURES', side: 'made', table: 'profile_avatar_versions', owner: 'user_id', order: ['version'], columns: 'id,version,src,alt,note,restored_from_version,created_at' },
  { key: 'profile-songs', title: 'YOUR PROFILE SONGS', side: 'made', table: 'profile_song_versions', owner: 'user_id', order: ['version'], columns: 'id,version,src,title,credit,note,restored_from_version,created_at' },
  { key: 'posts', title: 'YOUR POSTS', side: 'made', table: 'forum_threads', owner: 'author_id', order: ['created_at', 'id'], columns: 'id,title,body,anchor_kind,anchor_id,anchor_label,tags,media_src,media_alt,track,created_at' },
  { key: 'replies', title: 'YOUR REPLIES', side: 'made', table: 'forum_comments', owner: 'author_id', order: ['created_at', 'id'], columns: 'id,thread_id,parent_id,body,tags,media_src,media_alt,track,created_at' },
  {
    key: 'reply-threads', title: 'THREADS YOU REPLIED IN', side: 'made', table: 'forum_threads', order: ['id'], columns: 'id,title',
    linked: { column: 'id', from: [{ part: 'replies', column: 'thread_id' }] },
  },
  { key: 'letters', title: 'YOUR LETTERS', side: 'made', table: 'letters', owner: 'owner', order: ['created_at', 'id'], columns: 'id,name,description,text_colour,stamp_url,stamp_opacity,stamp_density,is_public,created_at,updated_at' },
  {
    key: 'letter-things', title: 'WHAT IS IN YOUR LETTERS', side: 'made', table: 'letter_items', order: ['added_at', 'id'], columns: 'id,letter_id,kind,ref,title,picture,x,y,turn,added_at',
    linked: { column: 'letter_id', from: [{ part: 'letters', column: 'id' }] },
  },
  { key: 'comms-lines', title: 'YOUR COMMS LINES', side: 'made', table: 'comms_messages', owner: 'author_id', order: ['created_at', 'id'], columns: 'id,thread_id,body,event_kind,created_at' },
  {
    key: 'comms-conversations', title: 'WHO YOUR LINES WENT TO', side: 'made', table: 'comms_threads', order: ['id'], columns: 'id,kind,name,participant_a,participant_b',
    linked: { column: 'id', from: [{ part: 'comms-lines', column: 'thread_id' }] },
  },
  {
    key: 'comms-members', title: 'WHO WAS IN YOUR GROUPS', side: 'made', table: 'comms_members', order: ['thread_id', 'user_id'], columns: 'thread_id,user_id',
    linked: { column: 'thread_id', from: [{ part: 'comms-lines', column: 'thread_id' }] },
  },
  {
    key: 'comms-people', title: 'THEIR NAMES', side: 'made', table: 'profiles', order: ['id'], columns: 'id,display_name',
    linked: {
      column: 'id',
      from: [
        { part: 'comms-conversations', column: 'participant_a' },
        { part: 'comms-conversations', column: 'participant_b' },
        { part: 'comms-members', column: 'user_id' },
      ],
    },
  },
  { key: 'characters', title: 'YOUR CHARACTERS', side: 'made', table: 'user_characters', owner: 'person', liveOnly: 'deleted_at', order: ['id'], columns: 'id,name,preset_id,figure,saved_at' },
  { key: 'character-pictures', title: 'YOUR CHARACTERS\' PICTURES', side: 'made', table: 'profile_characters', owner: 'person', order: ['character_id', 'mood'], columns: 'character_id,mood,strip,sheet,baked_at' },
  { key: 'songs', title: 'SONGS YOU UPLOADED', side: 'made', table: 'music_tracks', owner: 'uploaded_by', order: ['created_at', 'id'], columns: 'id,title,credit,kind,src,length,tags,folder_path,created_at' },
  { key: 'uploads', title: 'FILES YOU UPLOADED', side: 'made', table: 'media_items', owner: 'uploaded_by', order: ['created_at', 'id'], columns: 'id,kind,bucket,path,src,bytes,mime,width,height,length,title,credit,tags,folder_path,source,created_at' },
  { key: 'playlists', title: 'YOUR PLAYLISTS', side: 'made', table: 'music_playlists', owner: 'owner_id', order: ['created_at', 'id'], columns: 'id,name,items,is_public,created_at' },
  { key: 'docs', title: 'YOUR DOCS', side: 'made', table: 'docs', owner: 'owner_id', order: ['created_at', 'id'], columns: 'id,slug,title,summary,access,body_text,folder_id,created_at,updated_at' },
  {
    key: 'doc-versions', title: 'YOUR DOCS\' SAVED VERSIONS', side: 'made', table: 'doc_versions', order: ['created_at', 'id'], columns: 'id,doc_id,name,snippet,created_at',
    linked: { column: 'doc_id', from: [{ part: 'docs', column: 'id' }] },
  },
  { key: 'beatbox', title: 'YOUR BEAT BOX SONGS', side: 'made', table: 'beatbox_songs', owner: 'owner', order: ['created_at', 'id'], columns: 'id,title,song,created_at,updated_at' },
  { key: 'settings', title: 'YOUR SETTINGS', side: 'made', table: 'user_settings', owner: 'person', order: ['person'], columns: 'settings,updated_at' },
  { key: 'modules', title: 'YOUR TOP BAR', side: 'made', table: 'user_modules', owner: 'person', order: ['person'], columns: 'choices' },
  { key: 'windows', title: 'WHERE YOUR WINDOWS SIT', side: 'made', table: 'window_layouts', owner: 'user_id', order: ['user_id'], columns: 'layouts,updated_at' },
  { key: 'notifications', title: 'WHAT THE BELL TELLS YOU', side: 'made', table: 'notification_prefs', owner: 'person', order: ['person'], columns: 'replies,letters,live,comic,invites,balloons,weekly_email,updated_at' },
  // What the site keeps about you (Luke, 2026-12-05: "Made + what's about you").
  { key: 'history', title: 'WHAT YOU OPENED, PLAYED AND READ', side: 'kept', table: 'user_history', owner: 'person', order: ['kind', 'ref'], columns: 'kind,ref,title,maker,words,action,first_at,last_at' },
  { key: 'history-settings', title: 'YOUR HISTORY SETTINGS', side: 'kept', table: 'user_history_settings', owner: 'person', order: ['person'], columns: 'paused,browser_media_suggests,learn_from_visits,changed_at' },
  { key: 'plays', title: 'EVERY PLAY', side: 'kept', table: 'user_plays', owner: 'person', order: ['id'], columns: 'id,kind,ref,title,maker,picture,how,where_label,where_href,added_by_name,played_at,stopped_at,left_at_seconds,length_seconds' },
  { key: 'browsed', title: 'PAGES YOU VISITED IN BROWSER', side: 'kept', table: 'browse_history', owner: 'person', order: ['id'], columns: 'id,address,title,came_from,at' },
  // Brought in from elsewhere (SPEC-bring-your-history.md): your YouTube and browser lines, the sites you set aside, and what you saved for later.
  { key: 'visits', title: 'WHAT YOU BROUGHT IN FROM YOUTUBE AND YOUR BROWSER', side: 'kept', table: 'user_visits', owner: 'person', order: ['id'], columns: 'id,source,browser,address,site,title,maker,visited_at,day_only' },
  { key: 'site-rules', title: 'SITES YOU FORGOT OR STOPPED LEARNING FROM', side: 'kept', table: 'user_site_rules', owner: 'person', order: ['site'], columns: 'site,rule,made_at' },
  { key: 'watch-later', title: 'YOUR WATCH LATER', side: 'kept', table: 'watch_later', owner: 'person', liveOnly: 'removed_at', order: ['address'], columns: 'address,source,kind,title,maker,picture,length_seconds,added_at,place,done_at,gone_at' },
  { key: 'likes', title: 'SONGS YOU LIKED', side: 'kept', table: 'music_likes', owner: 'user_id', order: ['track_id'], columns: 'track_id,liked_at' },
  { key: 'up-next', title: 'YOUR UP NEXT THUMBS', side: 'kept', table: 'up_next_ratings', owner: 'person', order: ['ref', 'format'], columns: 'ref,format,title,maker,up,rated_at' },
  { key: 'reading-places', title: 'WHERE YOU ARE IN EACH BOOK', side: 'kept', table: 'book_places', owner: 'person', order: ['book_ref'], columns: 'book_ref,work_ref,title,place,cfi,progress,finished_at,updated_at' },
  { key: 'highlights', title: 'YOUR HIGHLIGHTS', side: 'kept', table: 'book_highlights', owner: 'person', order: ['created_at', 'id'], columns: 'id,book_ref,work_ref,book_title,place,start_at,end_at,cfi,quote,comment,colour,is_locked,created_at' },
  { key: 'bookmarks', title: 'YOUR BOOKMARKS', side: 'kept', table: 'book_bookmarks', owner: 'person', order: ['created_at', 'id'], columns: 'id,book_ref,cfi,label,created_at' },
];

/** Named in README.txt as left out, and why (SPEC-download-my-things.md, "Left out"). */
export const LEFT_OUT: readonly string[] = [
  'OTHER PEOPLE\'S REPLIES UNDER YOUR POSTS: THEIR WORDS ARE THEIRS.',
  'OTHER PEOPLE\'S COMMS LINES: ONLY YOUR OWN LINES ARE IN THE FILE, WITH WHEN AND TO WHOM.',
  'LORE PAGES WRITTEN TOGETHER: SEVERAL PEOPLE WROTE THEM.',
  'REPORTS YOU SENT AND ANYTHING ABOUT MODERATION.',
  'WHAT YOU WATCHED IN OTHER PEOPLE\'S ROOMS, BEYOND YOUR OWN PLAYS.',
  'SAVED SCREEN COPIES, READ MARKS AND THE SITE\'S BACK AND FORWARD PLACES: COPIES OF SCREENS, NOT THINGS YOU MADE.',
];

/**
 * Kept only in the browser that was used, never on SERVER (Luke, 2026-12-05: "Yes, from that browser (Recommended)"): the
 * browser that presses sends its own copy with the request (push 2); README.txt says other browsers' copies are not in it.
 */
export const BROWSER_ONLY: ReadonlyArray<{ key: string; title: string; where: string }> = [
  { key: 'reading-pace', title: 'YOUR READING PACE', where: 'this browser\'s storage, debaser-reader-pace:<book> (app/lib/books/reading-places.ts)' },
  { key: 'downloads', title: 'YOUR DOWNLOADS LIST', where: 'this browser\'s DOWNLOADS list (app/lib/downloads/download-log-store.ts)' },
];

/** Rows read in one request, and the most ids asked for at once (an address has a length limit). */
export const PAGE_ROWS = 1000;
export const IDS_PER_ASK = 100;
/** A part stops here and says so, rather than filling SERVER's memory. */
export const MAX_ROWS_PER_PART = 200_000;

export type ExportRow = Record<string, unknown>;

export type ExportResult = { data: unknown[] | null; error: { message: string } | null };

/** The few query words the gather uses: supabase-js's own builder fits it, and so does the mock reader. */
export interface ExportFilter extends PromiseLike<ExportResult> {
  eq(column: string, value: string): ExportFilter;
  in(column: string, values: readonly string[]): ExportFilter;
  is(column: string, value: null): ExportFilter;
  order(column: string, options?: { ascending?: boolean }): ExportFilter;
  range(from: number, to: number): ExportFilter;
}

export interface ExportReader {
  from(table: string): { select(columns: string): ExportFilter };
}

/** Who is asking. A stream-room guest is an anonymous sign-in: guests stay out ("guests stay out", the SPEC). */
export type ExportMember = { id: string; anonymous: boolean } | null;

export type ExportGathered = {
  member: string;
  parts: Record<string, ExportRow[]>;
  /** Parts that reached MAX_ROWS_PER_PART: the page says the rest is not in this file. */
  capped: string[];
  /** Parts that could not be read: the page says so instead of showing them as empty. */
  failed: Array<{ part: string; message: string }>;
};

export class ExportRefused extends Error {}

/** The parts in order, checked: every LINKED part reads only from parts before it, and every part is OWNED or LINKED. */
export function gatherPlan(): readonly ExportPart[] {
  const seen = new Set<string>();
  for (const part of EXPORT_PARTS) {
    if (seen.has(part.key)) throw new Error(`export part twice: ${part.key}`);
    if ((part.owner === undefined) === (part.linked === undefined)) throw new Error(`export part ${part.key} must be owned or linked`);
    for (const source of part.linked?.from ?? []) if (!seen.has(source.part)) throw new Error(`export part ${part.key} reads ${source.part} before it is gathered`);
    seen.add(part.key);
  }
  return EXPORT_PARTS;
}

/**
 * OWNED rows that do not name the member are dropped, whatever the database sent back; a row without its owner column is
 * dropped too (the owner column is always read alongside, see `readPages`).
 */
export function ownRows(part: ExportPart, rows: readonly ExportRow[], me: string): ExportRow[] {
  const owner = part.owner;
  if (owner === undefined) return [...rows];
  return rows.filter((row) => row[owner] === me);
}

function idsFrom(part: ExportPart, gathered: Record<string, ExportRow[]>): string[] {
  const ids = new Set<string>();
  for (const source of part.linked!.from) {
    for (const row of gathered[source.part] ?? []) {
      const value = row[source.column];
      if (typeof value === 'string' && value.length > 0) ids.add(value);
    }
  }
  return [...ids].sort();
}

async function readPages(reader: ExportReader, part: ExportPart, filter: (query: ExportFilter) => ExportFilter, room: number): Promise<{ rows: ExportRow[]; capped: boolean }> {
  const rows: ExportRow[] = [];
  // The owner column is read alongside, so `ownRows` can check it, and dropped from what the file keeps unless asked for.
  const ownerExtra = part.owner !== undefined && !part.columns.split(',').includes(part.owner) ? `,${part.owner}` : '';
  // Until a page comes back empty, moving on by what actually came: a server that sends fewer rows per request than asked
  // (its own row cap) still gives the whole part, at the cost of one last empty read.
  for (let from = 0; ; ) {
    let query = filter(reader.from(part.table).select(part.columns + ownerExtra));
    if (part.liveOnly !== undefined) query = query.is(part.liveOnly, null);
    for (const column of part.order) query = query.order(column, { ascending: true });
    const { data, error } = await query.range(from, from + PAGE_ROWS - 1);
    if (error !== null) throw new Error(error.message);
    const page = (data ?? []) as ExportRow[];
    if (page.length === 0) return { rows, capped: false };
    rows.push(...page);
    if (rows.length >= room) return { rows: rows.slice(0, room), capped: true };
    from += page.length;
  }
}

function withoutOwner(part: ExportPart, rows: ExportRow[]): ExportRow[] {
  if (part.owner === undefined || part.columns.split(',').includes(part.owner)) return rows;
  const owner = part.owner;
  return rows.map((row) => {
    const { [owner]: _, ...rest } = row;
    return rest;
  });
}

/**
 * Reads every part for the member. Refused before any read for a visitor or a guest. A part that cannot be read is named
 * in `failed` and the rest carry on.
 */
export async function gatherMyThings(reader: ExportReader, member: ExportMember): Promise<ExportGathered> {
  if (member === null) throw new ExportRefused('LOG IN TO DOWNLOAD YOUR THINGS.');
  if (member.anonymous) throw new ExportRefused('GUESTS HAVE NO THINGS TO DOWNLOAD: LOG IN WITH AN ACCOUNT.');
  const me = member.id;
  const result: ExportGathered = { member: me, parts: {}, capped: [], failed: [] };
  for (const part of gatherPlan()) {
    try {
      let rows: ExportRow[] = [];
      let capped = false;
      if (part.owner !== undefined) {
        const owner = part.owner;
        ({ rows, capped } = await readPages(reader, part, (query) => query.eq(owner, me), MAX_ROWS_PER_PART));
        rows = withoutOwner(part, ownRows(part, rows, me));
      } else {
        // A part this one reads from could not be read: this one is not known either, rather than shown as empty.
        if (part.linked!.from.some((source) => result.failed.some((failed) => failed.part === source.part))) throw new Error('a part it reads from failed');
        const ids = idsFrom(part, result.parts);
        const column = part.linked!.column;
        for (let at = 0; at < ids.length && !capped; at += IDS_PER_ASK) {
          const chunk = ids.slice(at, at + IDS_PER_ASK);
          const read = await readPages(reader, part, (query) => query.in(column, chunk), MAX_ROWS_PER_PART - rows.length);
          rows.push(...read.rows);
          capped = read.capped;
        }
      }
      result.parts[part.key] = rows;
      if (capped) result.capped.push(part.key);
    } catch {
      // Plain words only: the database's own message never travels into the file or back to the browser.
      result.parts[part.key] = [];
      result.failed.push({ part: part.key, message: `${part.title} COULD NOT BE READ THIS TIME.` });
    }
  }
  return result;
}
