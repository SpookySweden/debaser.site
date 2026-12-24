/*
 * SHOWCASE (SPEC-profile-pages.md, push 5b; Luke, 2026-12-06: Q1 "Anything public", Q2 "Hidden, owner sees GONE
 * (Recommended)"). A profile's SHOWCASE block holds at most four picks, each a pointer `{ kind, id }` to something public
 * on the site: a FILES file, a book, a song, a board post. Anybody's, the owner's own included.
 *
 * The rules (coordinator-1206, 2026-12-06), kept here and in the look-up below:
 * - Only what is public at the moment of viewing ever shows. Deleted, hidden by a moderator, made private, or from an
 *   account since banned or hidden (TEST ACCOUNT A-D, `profiles.is_hidden`): visitors see no slot, the owner sees GONE.
 * - A pick points, never copies: the layout keeps the kind and the id, nothing else (no title, no picture address).
 * - Picking sends its maker no notice and gives nobody new access: only the owner's own `profile_layout` is written.
 * - GONE is answered in one shape whatever the reason, so nobody can tell which, or probe whether an account is hidden.
 *
 * Pure: no database, no browser. The route on SERVER (`app/api/profile/showcase`) hands `lookUpShowcase` a reader that
 * asks as a signed-out guest (`./showcase-guest.ts`); on the mock data source the page hands it one over the mock stores
 * (`./showcase-mock.ts`), which live in the browser.
 */

export const SHOWCASE_KINDS = ['file', 'book', 'song', 'post'] as const;
export type ShowcaseKind = (typeof SHOWCASE_KINDS)[number];

/** One pick: what kind of thing, and its id where it lives. Nothing else is kept. */
export type ShowcasePick = { kind: ShowcaseKind; id: string };

/** How many picks one SHOWCASE holds (Luke's plan: four slots). */
export const SHOWCASE_MOST = 4;

/** The tab and slot words for each kind. */
export const SHOWCASE_LABELS: Record<ShowcaseKind, string> = { file: 'FILE', book: 'BOOK', song: 'SONG', post: 'POST' };

/** A row id in the database (a uuid) or in the mock stores (`media-<uuid>`, `thread-…`). */
const ROW_ID = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/;
/**
 * A song's id: its path in the `mp3` bucket (`<uploader>/<file>`, or a file at the root) or a hand-filed track's slug.
 * No control characters, quotes, angle brackets, backslash or address marks; no `..`; at most one folder.
 */
const SONG_ID = /^(?!.*\.\.)(?!\/)(?!.*\/$)[^\u0000-\u001F\u007F"'<>\\?#%]{1,300}$/;
/**
 * A book: the MEDIA page's own book addresses, the ones `/media/book/<ref>` opens (BookPage.tsx). A book read from the
 * reader's own computer (`own:`) is never one: it lives in that browser only.
 */
const BOOK_ID = /^(books:OL[1-9][0-9]{0,11}W(?:-pg[1-9][0-9]{0,6})?|audiobooks:[1-9][0-9]{0,8}|edition:OL[1-9][0-9]{0,11}M)$/;

const ID_RULES: Record<ShowcaseKind, RegExp> = { file: ROW_ID, post: ROW_ID, song: SONG_ID, book: BOOK_ID };

const isKind = (value: unknown): value is ShowcaseKind => typeof value === 'string' && (SHOWCASE_KINDS as readonly string[]).includes(value);

/** Whether an id may be a pick of that kind. */
export function pickIdOk(kind: ShowcaseKind, id: unknown): id is string {
  return typeof id === 'string' && ID_RULES[kind].test(id) && (kind !== 'song' || id.split('/').length <= 2);
}

/**
 * A SHOWCASE's picks read from anything (a stored layout can be any shape), as a clean copy holding only kind and id,
 * or the reason they can't be kept: not a list, more than four, an unknown kind, an id that is not one, a pick twice.
 */
export function readPicks(raw: unknown): ShowcasePick[] | string {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) return 'has picks of the wrong shape';
  if (raw.length > SHOWCASE_MOST) return `has more than ${SHOWCASE_MOST} picks`;
  const picks: ShowcasePick[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return 'has picks of the wrong shape';
    const { kind, id } = entry as Record<string, unknown>;
    if (!isKind(kind)) return 'has a pick of an unknown kind';
    if (!pickIdOk(kind, id)) return 'has a pick that is not one';
    if (picks.some((pick) => pick.kind === kind && pick.id === id)) return 'has the same pick twice';
    picks.push({ kind, id });
  }
  return picks;
}

/** Picks as the look-up's address carries them: `p=kind:id`, one per pick. */
export function picksQuery(picks: ShowcasePick[]): string {
  return picks.map((pick) => `p=${encodeURIComponent(`${pick.kind}:${pick.id}`)}`).join('&');
}

/** The picks an address asks for (`p=kind:id`), or the reason it is refused, before anything is read. */
export function picksFromQuery(values: string[]): ShowcasePick[] | string {
  if (values.length === 0) return 'NOTHING ASKED FOR.';
  if (values.length > SHOWCASE_MOST) return `AT MOST ${SHOWCASE_MOST} PICKS.`;
  const raw = values.map((value) => {
    const at = value.indexOf(':');
    return at < 0 ? { kind: null, id: null } : { kind: value.slice(0, at), id: value.slice(at + 1) };
  });
  const picks = readPicks(raw);
  return typeof picks === 'string' ? 'THAT IS NOT A PICK.' : picks;
}

/* What the look-up answers, per pick. */

/** A pick that can't be shown, for whatever reason: always exactly this shape (condition (b), coordinator-1206). */
export type ShowcaseGone = { kind: ShowcaseKind; id: string; gone: true };

export type ShowcaseFile = { kind: 'file'; id: string; gone: false; title: string; credit: string; mediaKind: 'image' | 'audio' | 'video'; src: string; width: number; height: number };
export type ShowcaseBook = { kind: 'book'; id: string; gone: false };
export type ShowcaseSong = { kind: 'song'; id: string; gone: false; title: string; credit: string; src: string; length: string };
export type ShowcasePost = {
  kind: 'post';
  id: string;
  gone: false;
  title: string;
  /** The post's words, cut to `POST_WORDS_MAX`: the card draws a few lines and links to the post. */
  body: string;
  author: { id: string | null; name: string };
  createdAt: string;
  media: { src: string; alt: string; width: number; height: number } | null;
};

export type ShowcaseAnswer = ShowcaseGone | ShowcaseFile | ShowcaseBook | ShowcaseSong | ShowcasePost;

export const gone = (pick: ShowcasePick): ShowcaseGone => ({ kind: pick.kind, id: pick.id, gone: true });

/** The most of a post's words the card is sent. */
export const POST_WORDS_MAX = 600;

/* What a guest may read, as the reader answers it. Rows a guest may not read are simply not returned. */

export type GuestPost = {
  id: string;
  title: string;
  body: string;
  authorId: string | null;
  authorLabel: string;
  createdAt: string;
  /** A moderator's hide (`hidden_at`). */
  hidden: boolean;
  /** Written in a private stream room (`privacy_at_write`), or a private record. */
  private: boolean;
  media: { src: string; alt: string; width: number; height: number } | null;
};
export type GuestFile = { id: string; title: string; credit: string; kind: 'image' | 'audio' | 'video'; src: string; width: number; height: number; uploadedBy: string | null };
export type GuestSong = { id: string; title: string; credit: string; src: string; length: string; owner: string | null };
export type GuestPerson = { id: string; banned: boolean; hidden: boolean };

/** Reads as a signed-out guest. Each answers the rows it found among the ids asked; it may throw (the look-up then says GONE). */
export type ShowcaseGuestReader = {
  posts(ids: string[]): Promise<GuestPost[]>;
  files(ids: string[]): Promise<GuestFile[]>;
  songs(ids: string[]): Promise<GuestSong[]>;
  people(ids: string[]): Promise<GuestPerson[]>;
};

const safely = async <T>(read: () => Promise<T[]>): Promise<T[]> => {
  try {
    return await read();
  } catch {
    return [];
  }
};

/**
 * Each pick's card, or GONE, in the order asked. At most four picks, each checked before anything is read (a bad one
 * throws: the route answers it before calling here). The explicit tests, beyond what a guest's read already leaves out:
 * a post hidden by a moderator or private; anything whose maker is banned or hidden (or whose maker has no profile a
 * guest can read). A read that fails says GONE for what it was asked, never more.
 */
export async function lookUpShowcase(picks: ShowcasePick[], reader: ShowcaseGuestReader): Promise<ShowcaseAnswer[]> {
  const clean = readPicks(picks);
  if (typeof clean === 'string') throw new Error(`THAT IS NOT A SHOWCASE: ${clean.toUpperCase()}.`);
  const idsOf = (kind: ShowcaseKind) => clean.filter((pick) => pick.kind === kind).map((pick) => pick.id);

  const none = <T>(): Promise<T[]> => Promise.resolve([]);
  const [posts, files, songs] = await Promise.all([
    idsOf('post').length === 0 ? none<GuestPost>() : safely(() => reader.posts(idsOf('post'))),
    idsOf('file').length === 0 ? none<GuestFile>() : safely(() => reader.files(idsOf('file'))),
    idsOf('song').length === 0 ? none<GuestSong>() : safely(() => reader.songs(idsOf('song'))),
  ]);
  const makers = [
    ...new Set(
      [...posts.map((post) => post.authorId), ...files.map((file) => file.uploadedBy), ...songs.map((song) => song.owner)].filter(
        (id): id is string => id !== null,
      ),
    ),
  ];
  const people = makers.length === 0 ? [] : await safely(() => reader.people(makers));
  // A maker shows only while a guest can read their profile and it is neither banned nor hidden.
  const makerOk = (id: string | null) => {
    if (id === null) return true;
    const person = people.find((row) => row.id === id);
    return person !== undefined && !person.banned && !person.hidden;
  };

  return clean.map((pick): ShowcaseAnswer => {
    if (pick.kind === 'book') return { kind: 'book', id: pick.id, gone: false };
    if (pick.kind === 'post') {
      const post = posts.find((row) => row.id === pick.id);
      if (post === undefined || post.hidden || post.private || !makerOk(post.authorId)) return gone(pick);
      return {
        kind: 'post',
        id: post.id,
        gone: false,
        title: post.title,
        body: post.body.slice(0, POST_WORDS_MAX),
        author: { id: post.authorId, name: post.authorLabel },
        createdAt: post.createdAt,
        media: post.media,
      };
    }
    if (pick.kind === 'file') {
      const file = files.find((row) => row.id === pick.id);
      if (file === undefined || !makerOk(file.uploadedBy)) return gone(pick);
      return { kind: 'file', id: file.id, gone: false, title: file.title, credit: file.credit, mediaKind: file.kind, src: file.src, width: file.width, height: file.height };
    }
    const song = songs.find((row) => row.id === pick.id);
    if (song === undefined || !makerOk(song.owner)) return gone(pick);
    return { kind: 'song', id: song.id, gone: false, title: song.title, credit: song.credit, src: song.src, length: song.length };
  });
}
