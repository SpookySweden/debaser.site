import type { ForumAuthor } from '../forum/types';
import type { LivePresence, LiveState, PresenceRecord } from './presence';
import type { AvatarCrop } from './avatar-crop';
import type { ProfileLayout } from './layout';

/**
 * Domain types for public profiles.
 *
 * A profile is the public face of an account: a picture with a documented
 * history, a bio, the tags other users have given you, and the comments people
 * left on the profile and on the picture itself.
 *
 * Like the forum types, these are storage agnostic so the mock store
 * (app/lib/profile/mock-profile-repository.ts) can be swapped for Supabase
 * without touching a component.
 */

export type ProfileDataSource = 'mock' | 'supabase';

/** Field limits, shared by the forms, the customiser and the repository. */
export const MAX_BIO_LENGTH = 400;
export const MAX_COMMENT_LENGTH = 400;
export const MAX_TAG_LABEL_LENGTH = 24;
export const MAX_STATUS_LENGTH = 60;
export const MAX_SONG_TITLE_LENGTH = 60;
export const MAX_SONG_CREDIT_LENGTH = 40;

/** What the owner lets visitors see. Everything private is off by default. */
export type ProfileVisibility = {
  /** Tags other users gave you: hidden by default. */
  showTags: boolean;
  /** Comments left directly on the profile: hidden by default. */
  showProfileComments: boolean;
  /** Comments left on the picture itself. */
  showAvatarComments: boolean;
  /** Comments left on the song beside the picture. */
  showSongComments: boolean;
  /**
   * Your listening (SPEC-vanity.md): on, your plays count towards public play counts and your face can
   * show beside songs in other people's picks; off, you are left out of both. Stored inverted, as
   * `profiles.hide_listening`. On for a new account since 2026-11-16 (SPEC-privacy-decisions.md); it was off, like every switch here (SPEC-privacy-phase-1.md).
   */
  showListening: boolean;
  /** Your lamp, your last-seen time and your `[ TV ]` key, to other accounts. */
  showOnline: boolean;
  /**
   * MY ROOM CHAT ON DISCUSSION PAGES (SPEC-room-chat-discuss.md, Luke 2026-11-16): what you say in a room while something
   * plays shows on that thing's DISCUSS page. On by default; off takes your past lines away too.
   */
  roomChatOnDiscuss: boolean;
  /** MY NAME TO VISITORS (`visitor-name.ts`): somebody signed out sees your name in the places that file lists; off, ANON. Off unless you turn it on. */
  showNameToVisitors: boolean;
};

/**
 * One picture in the profile's history.
 *
 * The history is append-only: replacing the picture, and even restoring an
 * older one, adds a version instead of overwriting, so comments always keep
 * pointing at the drawing they were written against.
 */
export type AvatarVersion = {
  id: string;
  /** 1-based and never reused: the number comments are stamped with. */
  version: number;
  /** Path under `assets/` (or a storage URL once Supabase Storage is wired). */
  src: string;
  alt: string;
  /** Why the picture changed, written by the owner. */
  note: string;
  createdAt: string;
  /** Set when the owner restored an older drawing instead of drawing a new one. */
  restoredFromVersion?: number;
};

export type ProfileAvatar = {
  /** Oldest first. */
  versions: AvatarVersion[];
  /** The version on display: always the newest entry. */
  currentVersionId: string | null;
};

/**
 * One track in the profile's song history.
 *
 * The same shape as a picture version, and the same rule: the history is append-only,
 * so a comment about a track keeps pointing at the track it was written about.
 */
export type SongVersion = {
  id: string;
  /** 1-based and never reused. */
  version: number;
  /** The audio file (a storage URL, or the archive's own `/assets/audio/...`). */
  src: string;
  title: string;
  /** Who the track is credited to. */
  credit: string;
  /** Why it is there, written by the owner. */
  note: string;
  createdAt: string;
  /** Set when the owner put an older track back. */
  restoredFromVersion?: number;
};

/** The one track an account wears, and the history behind it. */
export type ProfileSong = {
  /** Oldest first. */
  versions: SongVersion[];
  /** The version on display: always the newest entry. */
  currentVersionId: string | null;
};

/** A tag another user gave you. Hidden until you choose to show it. */
export type GivenTag = {
  id: string;
  label: string;
  colour?: string;
  givenBy: ForumAuthor;
  givenAt: string;
  /** Hidden by default; only shows when the owner reveals it. */
  hidden: boolean;
};

/** A comment left on the profile, on the picture, or on the song. */
export type ProfileComment = {
  id: string;
  kind: 'profile' | 'avatar' | 'song';
  /** A moderator hid it (SPEC-moderation.md): only its author and the moderators are ever sent it. */
  hidden?: { reason: string };
  author: ForumAuthor;
  body: string;
  createdAt: string;
  /** Picture comments record the version they were written against. */
  avatarVersionId?: string;
  avatarVersionNumber?: number;
  /** The same, for the song beside the picture. */
  songVersionId?: string;
  songVersionNumber?: number;
  /**
   * Set when the profile's owner has pinned the comment.
   *
   * A pin does not change a word of what was written: it decides that this is one of the
   * remarks the page wants read, so the feed that runs under the columns leads a run of three
   * with it (see ./feed). Any comment the page carries can be pinned - one on the profile
   * itself, on the picture, or on the track - because the feed carries all of them; the pin
   * beside a row is where the owner takes one.
   */
  pinned?: boolean;
  /** When the pin was taken, so the newest pin takes the first of the three-row turns. */
  pinnedAt?: string;
};

export type PublicProfile = {
  userId: string;
  /** Public label; the account name signs posts, this signs the profile page. */
  displayName: string;
  /**
   * One of the 16 hexes in name-colours.ts, drawn on this account's username
   * wherever it appears. Missing means the default: the page's own black.
   */
  nameColour?: string;
  bio: string;
  /**
   * The country this account wears as a flag, as an ISO 3166-1 alpha-2 code - or `''`.
   *
   * **This replaced a free-text place line.** A flag is a code off a closed list
   * (`./countries`), which is the whole point: the site can draw it beside a name, count
   * it, and refuse a value it does not know, and two accounts cannot disagree about how
   * the same country is spelled. `''` is a real choice and the only way to say nothing.
   */
  country: string;
  /**
   * What the account is doing, in its own words: one line, the owner's own.
   *
   * Deliberately *not* the presence lamp. The lamp is a fact the store keeps - a tab is open, or it
   * closed an hour ago - and this is a sentence somebody chose, so the two sit beside each other
   * rather than one standing in for the other. Empty means they have not written one, which is a
   * different thing from a status that reads as nothing.
   */
  status: string;
  avatar: ProfileAvatar;
  /** How the picture is cut to its square on screen (./avatar-crop.ts); the file itself is never cut. */
  avatarCrop: AvatarCrop;
  /** The one track beside the picture, with the history behind it. */
  song: ProfileSong;
  visibility: ProfileVisibility;
  tags: GivenTag[];
  comments: ProfileComment[];
  updatedAt: string;
  /** Whether the account has been shown the PRIVACY window (SPEC-privacy-phase-1.md). */
  privacySeen: boolean;
  /**
   * Set while the house account has the account banned (supabase/schema.sql,
   * section 12). A banned account can read and write nothing, and its posts and
   * replies stop being shown to anybody but the admin - so this flag is how the
   * board and the directory say *why* a name has gone quiet.
   */
  banned?: boolean;
  /** The admin's own words, written when the ban was set. */
  bannedReason?: string;
  /**
   * The owner's arrangement of blocks (SPEC-profile-pages.md; `profiles.profile_layout`). Missing or `null` means
   * never arranged: the page draws the default layout. Drawn through `layoutOrDefault` (./layout.ts), so a stored
   * value the rules refuse falls back to the default rather than breaking the page.
   */
  layout?: ProfileLayout | null;
  /** The owner's own look (push 3; `profiles.profile_look`). Missing or `null` means no look of its own. */
  look?: ProfileLook | null;
  /** PLAY MY SONG TO VISITORS (push 4; `profiles.song_autoplay`). Missing means off, the default for every owner. */
  songAutoplay?: boolean;
};

/** A profile's own look, as stored: an object of named choices under 4 KB. Its names are settled in push 3. */
export type ProfileLook = Record<string, unknown>;

export type ProfilePatch = {
  displayName?: string;
  bio?: string;
  /** A code from ./countries; an empty string takes the flag off. */
  country?: string;
  /** The owner's own one-liner. An empty string is a real choice: it means "not written". */
  status?: string;
  /** A swatch hex from name-colours.ts; an empty string clears it to the default. */
  nameColour?: string;
  visibility?: Partial<ProfileVisibility>;
  privacySeen?: boolean;
  /** Crop on or off, and where the square sits; positions are 0-100. */
  avatarCrop?: Partial<AvatarCrop>;
  /** A new arrangement, checked by `checkLayout` before it is stored; `null` goes back to the default layout. */
  layout?: ProfileLayout | null;
  /** A new look; `null` takes it off. */
  look?: ProfileLook | null;
  songAutoplay?: boolean;
};

export type AddAvatarVersionInput = {
  src: string;
  alt?: string;
  note?: string;
  /**
   * `false` files the picture into the history only: the main picture stays as it is. A PICTURE FRAME's own
   * [ FILE A PICTURE ] does that (Luke, 2026-12-06, SPEC-profile-pages.md: "1a 2b"). Left out, the new picture is the main one.
   */
  makeMain?: boolean;
};

export type AddSongVersionInput = {
  src: string;
  title: string;
  credit?: string;
  note?: string;
};

export type AddProfileCommentInput = {
  kind: ProfileComment['kind'];
  author: ForumAuthor;
  body: string;
  /** Picture comments only: the version to attach (defaults to the current one). */
  avatarVersionId?: string;
  /** Song comments only: the version to attach (defaults to the current one). */
  songVersionId?: string;
};

export type GiveTagInput = {
  label: string;
  colour?: string;
  givenBy: ForumAuthor;
};

export type ProfileCommentKind = ProfileComment['kind'];

/**
 * One comment as the board reads it: the comment, and whose page carries it.
 *
 * The board shows profile comments as threads of their own (see app/lib/forum/profile-threads.ts),
 * so it needs them as a list rather than one page at a time - with the name to label the thread by,
 * and only from pages whose owner has left comments on.
 */
export type ProfileCommentEntry = {
  comment: ProfileComment;
  /** The account whose page carries it. */
  userId: string;
  /** That account's name, for the thread's label. */
  displayName: string;
};

/**
 * Storage contract for profiles.
 *
 * Supabase swap-in plan (build order step 3, alongside the forum tables):
 *   `getProfile`          -> `select *, profile_avatar_versions(*), profile_tags(*), profile_comments(*)`
 *   `saveProfile`         -> `update profiles set display_name, name_colour, bio, show_* where id = auth.uid()`
 *   `addAvatarVersion`    -> insert into profile_avatar_versions + set profiles.current_version_id (not with makeMain: false)
 *   `restoreAvatarVersion`-> insert a new version row that copies the old `src`
 *   `giveTag`             -> insert into profile_tags (given_by = auth.uid())
 *   `setTagVisibility`    -> update profile_tags set hidden where the owner matches
 *   `addComment`          -> insert into profile_comments (kind, avatar_version_id)
 *   `setCommentPin`       -> update profile_comments set pinned, pinned_at where the owner matches
 *                            (`user_id = auth.uid()`, and the guard trigger in supabase/schema.sql
 *                            section 19 refuses any change to the words themselves)
 *   `subscribe`           -> `supabase.channel('profiles').on('postgres_changes', ...)`
 *   `markSeen`            -> `upsert into profile_presence (user_id, last_seen_at, is_online)`
 *   `markOffline`         -> the same, with `is_online = false`
 *   `getPresence`         -> `select user_id, last_seen_at, is_online from profile_presence where user_id = $1`
 *   `listPresence`        -> the same, `where id in (...)` (or every row for `[]`)
 *   `subscribePresence`   -> `supabase.channel('presence')`, ideally Realtime Presence itself:
 *                            connect/disconnect events there are exact, and `is_online` then only
 *                            has to cover the "gone" write from a closing tab
 *
 * DDL for presence (additive):
 *   alter table public.profiles add column last_seen_at timestamptz;
 *   alter table public.profiles add column is_online boolean not null default false;
 * Read access has to widen for these two columns, or presence has to live on a
 * view/function: they are the one part of a profile that is always public, while
 * the rest of the row is gated by the owner's `show_*` flags.
 *
 * RLS: rows are readable when the owner's `show_*` flag allows it, and writable
 * only by the owner (`auth.uid() = user_id`) except `giveTag` / `addComment`,
 * which any signed-in user may insert - the owner included, since tagging and
 * commenting on your own page is the same action as doing it on somebody else's -
 * and only their author may delete. A pinned comment is the one place the two
 * meet: the profile's owner may take a pin on and off a comment somebody else
 * wrote, and nothing else about it (section 19's trigger refuses the rest).
 *
 * Seeding: the house account (see app/lib/auth/builtin-account.ts) needs its
 * profile row up front, because its dark blue name is drawn on every post an item
 * owns. The mock store fills a missing row in `ensureState`; on Supabase the same
 * row is inserted once, with `insert into public.profiles (id, display_name,
 * name_colour) values ('<the house auth user id>', 'debaser.site', '#000080')`.
 */
export type ProfileRepository = {
  readonly source: ProfileDataSource;
  /** Null when nobody has set that profile up yet. */
  getProfile(userId: string): Promise<PublicProfile | null>;
  /**
   * Several accounts in one read (R1130-53: a board page used to make one request per author). Every id asked comes
   * back in the map: the row `getProfile` would give for it, or null where `getProfile` would give null (no row, or one
   * this visitor may not read). Optional so a hand-made stand-in store still works: `readProfile` then asks one by one.
   */
  getProfiles?(userIds: readonly string[]): Promise<Map<string, PublicProfile | null>>;
  saveProfile(userId: string, patch: ProfilePatch): Promise<PublicProfile>;
  addAvatarVersion(userId: string, input: AddAvatarVersionInput): Promise<PublicProfile>;
  /** Append-only restore: keeps the old drawings and their comments intact. */
  restoreAvatarVersion(userId: string, versionId: string): Promise<PublicProfile>;
  /**
   * Files the account's song, or the next one.
   *
   * Same rule as a picture: the file becomes the newest version and the earlier tracks
   * stay in the history with the comments written against them.
   */
  addSongVersion(userId: string, input: AddSongVersionInput): Promise<PublicProfile>;
  /** Puts an older track back by filing a version that copies it. */
  restoreSongVersion(userId: string, versionId: string): Promise<PublicProfile>;
  setTagVisibility(userId: string, tagId: string, hidden: boolean): Promise<PublicProfile>;
  giveTag(userId: string, input: GiveTagInput): Promise<PublicProfile>;
  removeTag(userId: string, tagId: string): Promise<PublicProfile>;
  addComment(userId: string, input: AddProfileCommentInput): Promise<PublicProfile>;
  /**
   * Every comment the store holds, newest first, with the page it was left on.
   *
   * The board reads this and shows each page's comments as its own threads; a page whose owner has
   * switched comments off is left out, so the switch still means what it says. One read rather than
   * one per profile: the board is one page and cannot ask a thousand pages for their comments.
   */
  listCommentFeed(limit?: number): Promise<ProfileCommentEntry[]>;
  /**
   * Pin, or unpin, a comment left on the profile.
   *
   * The owner's mark, and the board's pinned post in miniature: it changes nothing about what
   * was written, it decides which remark the page wants read - so the feed under the columns
   * leads its next run of three with it (see ./feed), and the list it was pinned from says
   * `PINNED` beside it. Any of the three kinds can carry one, because the feed carries all
   * three: a remark on the drawing can lead the same line a remark on the profile does.
   */
  setCommentPin(userId: string, commentId: string, pinned: boolean): Promise<PublicProfile>;
  /** Realtime hook: fires with a fresh snapshot whenever a profile changes. */
  subscribe(listener: (profile: PublicProfile) => void): () => void;

  /**
   * Presence: the account's own browser says it is still there.
   *
   * `markSeen` is the heartbeat while the site is open (the provider beats once a
   * minute, on tab focus, and as soon as somebody signs in); `markOffline` is the
   * goodbye when the tab closes or the visitor signs out. The dot the board draws
   * is worked out from the record alone, so a browser that dies mid-session
   * simply ages out of "online" instead of lying.
   */
  markSeen(userId: string): Promise<PresenceRecord>;
  markOffline(userId: string): Promise<PresenceRecord>;
  getPresence(userId: string): Promise<PresenceRecord | null>;
  /** One read for a whole page of names. No ids means everyone the store knows. */
  listPresence(userIds?: string[]): Promise<PresenceRecord[]>;
  /** Realtime hook: fires with a fresh snapshot whenever presence moves. */
  subscribePresence(listener: (records: PresenceRecord[]) => void): () => void;
  /**
   * The live room (see ../profile/presence.ts): fires with everybody who has a tab open whenever
   * somebody joins, leaves or changes state, and with null while the room is not connected.
   */
  subscribeLive(listener: (live: LivePresence | null) => void): () => void;
  /** This tab joins the room as the account, or changes its state there. */
  trackLive(userId: string, state: LiveState): void;
  /** This tab leaves the room (signing out); closing the tab leaves it by itself. */
  untrackLive(): void;

  /** Mock-only helper so local test profiles can be purged. */
  clearLocalProfiles?(): Promise<void>;
};
