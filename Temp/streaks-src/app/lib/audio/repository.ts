import { isSupabaseConfigured } from '../supabase/client';
import type { FolderPath } from './archive-tree';
import type { BroadcastQueue } from './broadcast';
import type { CloseRow } from './for-you';
import type { MirrorRow } from './mirror';
import type { LikedTrack, Playlist, PlaylistItem } from './library';
import type { WatchLink } from '../watch/types';
import type { SaveSongNoteInput, SongNote } from './song-notes';
import { getMockMusicRepository } from './mock-music-repository';
import { getSupabaseMusicRepository } from './supabase-music-repository';
import type { AudioTrack } from './tracks';

/**
 * The switch that decides where the music shelf keeps its uploads.
 *
 * Supabase means the `mp3` bucket (files survive a deploy and work on a read-only
 * host); the mock means the project's own assets folder, through
 * `app/api/music/upload`. Default is the mock, exactly like the other stores, so the
 * site runs with no backend at all. To move it over, set this in `.env.local`:
 *
 *   NEXT_PUBLIC_MUSIC_DATA_SOURCE=supabase
 *
 * The bucket is read either way: a track dropped in by hand is found by listing it,
 * which is what makes the player play what the shelf actually holds rather than what
 * a list in the code says it should.
 */
export type MusicDataSource = 'mock' | 'supabase';

export const MUSIC_DATA_SOURCE: MusicDataSource =
  process.env.NEXT_PUBLIC_MUSIC_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : 'mock';

export type UploadTrackInput = {
  uploaderId: string;
  /** The uploader's name at the time of filing, kept for the shelf's row. */
  uploaderName: string;
  /** The file's name, as the archive spells it (`TITLE - ALBUM - ARTIST`). */
  title: string;
  /** Who the track is credited to; empty means the uploader. */
  credit: string;
  /** Audio tags for the file: how it sounds, as filed. */
  tags?: string[];
  /** Running time as it reads in a list, when the caller has measured the file. */
  length?: string;
  /** The folder it is filed in; `null` files it at the root of the archive. */
  folderPath?: FolderPath | null;
  file: File;
};

/** A folder somebody made in the archive. A path is the whole of it: `HEXHAM`, `HEXHAM/GRIDLOCK`. */
export type MusicFolder = {
  path: FolderPath;
  /** The account that made it, when one is known. */
  createdBy: string | null;
  createdByLabel: string;
  createdAt: string;
};

export type CreateFolderInput = {
  path: FolderPath;
  creatorId: string;
  creatorName: string;
};

/**
 * A read of the reader's own music, which says whether it actually answered.
 *
 * `listTracks` and `listFolders` return a bare array, and for the *archive* that is right: an unreadable
 * shelf is a short queue, not a broken page, so the store swallows the reason and the page works. That is
 * wrong for a personal screen, and this is the difference made explicit.
 *
 * The distinction is not academic. "You have liked nothing" and "the database did not answer" draw the
 * same empty panel, and the second one is a bug the reader cannot report because they cannot see it. So
 * the read hands back both: the rows it has, and whether that is all of them.
 */
export type LibraryRead<T> = {
  items: T[];
  /**
   * True when the read answered in full. False when it could not be read at all - a table that is not
   * there yet, a policy that refused, a network that gave up - in which case `items` is empty and the
   * screen says so rather than pretending the reader has nothing.
   */
  answered: boolean;
};

/** Thrown by writes, which *do* throw: a press that failed must be told, not shown as done. */
export class LibraryWriteError extends Error {}

export type MusicRepository = {
  readonly source: MusicDataSource;
  /**
   * Everything the shelf holds. Never throws: the player falls back to the archive's
   * own hand-filed tracks, so a shelf that cannot be read is a short queue rather
   * than a broken page.
   */
  listTracks(): Promise<AudioTrack[]>;
  /** Files one track and hands back the row the player queues. */
  uploadTrack(input: UploadTrackInput): Promise<AudioTrack>;
  /**
   * The folders anybody has made. Never throws, and an unreadable folder table is an empty
   * one: the archive still lists the folders its own catalogue implies, so the page works
   * before the schema is there.
   */
  listFolders(): Promise<MusicFolder[]>;
  /**
   * Makes a folder. A path that already exists is not an error - two people filing into
   * `HEXHAM` are asking for the same folder - so this hands back what is there.
   */
  createFolder(input: CreateFolderInput): Promise<MusicFolder>;
  /** Mock-only helper so local uploads can be forgotten. */
  clearLocalTracks?(): Promise<void>;

  /* ---------------------------------------------------------------------------------------------
   * The reader's own music.
   *
   * Everything above is the *shelf*, which belongs to nobody. These four are per-account, and the
   * account is passed in rather than read from a session inside the store - the same way the forum
   * repository takes an author rather than asking who is signed in. That keeps the store testable
   * and keeps the "who may write this" question in the database's hands, where the row-level
   * security policy answers it rather than this interface pretending to.
   * ------------------------------------------------------------------------------------------- */

  /**
   * What this account liked, newest first.
   *
   * Never throws, and the *empty* answer is meaningful: a like table that has not been migrated yet
   * reads as "nothing liked", which is what the screen draws before the schema is pasted in. The second
   * return value says whether the read actually answered - see `LibraryRead`.
   */
  listLikes(userId: string): Promise<LibraryRead<LikedTrack>>;
  /**
   * Hearts or un-hearts, and hands back the state it settled on.
   *
   * One call rather than `like`/`unlike` because the caller is a switch: it does not know which of
   * the two it is doing, and asking it to know is how a heart ends up out of step with the row.
   */
  toggleLike(userId: string, trackId: string): Promise<{ liked: boolean }>;
  /**
   * This account's lists, oldest first. Never throws, for the same reason `listLikes` does not.
   */
  listPlaylists(userId: string): Promise<LibraryRead<Playlist>>;
  /**
   * Creates a list, or replaces the one with the same derived id.
   *
   * Upsetting a name is an edit rather than an error, because the id is derived from the name: a
   * second `LATE NIGHT` is the same list, not a duplicate of it.
   */
  savePlaylist(input: { ownerId: string; name: string; items?: PlaylistItem[] }): Promise<Playlist>;
  /** Adds a track to a list, or removes it if it is already there. Hands back the list as it stands. */
  /** `link`: kept with an item that is no site song (a video, a song no shelf holds), so it comes back whole. */
  togglePlaylistTrack(input: { ownerId: string; playlistId: string; trackId: string; link?: WatchLink }): Promise<Playlist>;
  /** Takes a list away. Only its owner may, which the policy enforces rather than this code. */
  removePlaylist(ownerId: string, playlistId: string): Promise<void>;
  /**
   * Someone's PUBLIC lists, oldest first, for their profile (SPEC-downloads-playlists.md part 1). Anyone may read
   * these, signed out included; a private list never comes back, which the database's read rule enforces. Never throws.
   */
  listPublicPlaylists(ownerId: string): Promise<LibraryRead<Playlist>>;
  /** Turns a list PUBLIC or PRIVATE. Only its owner may (the owner's update rule). Hands back the list as it stands. */
  setPlaylistPublic(input: { ownerId: string; playlistId: string; isPublic: boolean }): Promise<Playlist>;
  /**
   * The songs this account barred (SPEC-vanity.md: BARR), as file addresses. Personal: nobody else can
   * read them, which the policy on `music_barrs` enforces. Never throws, like `listLikes`.
   */
  listBarrs(userId: string): Promise<LibraryRead<string>>;
  /** Bars a song by its file address, or unbars it if it is barred already. */
  toggleBarr(userId: string, src: string): Promise<{ barred: boolean }>;
  /** A site song's cover card notes (SPEC-music-queues.md), or null for none. Never throws: an unread note is no note. */
  readSongNote(trackId: string): Promise<SongNote | null>;
  /** The song's uploader writes its picture and words (song-notes.ts). Throws with a sentence fit to show. */
  saveSongNote(input: SaveSongNoteInput): Promise<SongNote>;
  /**
   * Logs one play of a file by this account (SPEC-vanity.md step 3), once it has been listened to long
   * enough (`lib/audio/listens.ts`). Never throws: a play that could not be logged costs a count, not
   * the music.
   */
  logListen(userId: string, src: string): Promise<void>;
  /**
   * Public play counts by file address: numbers only, capped at 3 per person per song per day, without
   * hidden accounts or anyone who switched their listening off. `srcs` narrows it; omitted, every file.
   * Never throws; an unreadable count is an empty map.
   */
  playCounts(srcs?: string[]): Promise<Map<string, number>>;
  /**
   * This account's own plays per file, every one counted (ON REPEAT; SPEC-vanity.md step 5). Only its
   * owner can read them, which the policy on `music_listens` enforces. Never throws.
   */
  myPlays(userId: string): Promise<Map<string, number>>;
  /**
   * FOR YOU's raw material (`music_for_you`): the asker's closest visible people, why, and what each
   * played (capped). The database answers only for the signed-in account; `userId` is for the mock.
   * Never throws; no answer is no rows.
   */
  forYou(userId: string): Promise<CloseRow[]>;
  /** Counts a visit to someone's profile (once per pair per half hour; your own is ignored). Never throws. */
  recordProfileVisit(visitorId: string, profileId: string): Promise<void>;
  /** Notes that this account began listening along with `hostId`. Hands back the entry, or null. Never throws. */
  startFollowLog(listenerId: string, hostId: string): Promise<string | null>;
  /** Moves the entry's end to now: called each minute while following, and once when it stops. Never throws. */
  stampFollowLog(listenerId: string, entryId: string): Promise<void>;
  /**
   * MIRROR's rows (`music_mirror`; SPEC-vanity.md step 6): plays of the asker's own files by listener,
   * capped, with no id for anyone who shows no face. The database answers only about the signed-in
   * account's files; the mock hands back every file and the view keeps the reader's own. Never throws.
   */
  mirror(userId: string): Promise<MirrorRow[]>;

  /* ---------------------------------------------------------------------------------------------
   * Broadcast queues.
   *
   * The queue somebody is listening to, published so others can follow it. Two reads and two writes,
   * and the account is passed in for the reason the library methods give: "who may write this" is the
   * database's question, answered by the policy on `music_queues`, not this interface's.
   * ------------------------------------------------------------------------------------------- */

  /**
   * The queues anybody may see - the public ones, most recently moved first.
   *
   * Never throws, and an empty answer is meaningful: a table that has not been migrated reads as
   * "nobody is broadcasting", which is what the tab draws before the schema is there. A *failure* is
   * different and is reported by the caller, which is why the Supabase implementation distinguishes
   * the two rather than swallowing both into an empty array.
   */
  listQueues(): Promise<BroadcastQueue[]>;
  /**
   * This account's own queue, public or not, or null when it has never published one.
   *
   * The account is passed in for the reason every other per-account read here passes one: "whose row is
   * this" is not a question a store can answer on its own. The mock got it wrong first - it returned
   * whichever account had last written in *this browser*, so on a shared machine the second person to
   * sign in was shown the first person's queue, private or not. The real table refuses that through its
   * policy; the mock has to be told.
   */
  readOwnQueue(userId: string): Promise<OwnQueue | null>;
  /**
   * Publishes, retracts or moves this account's queue along.
   *
   * One method rather than three, because every one of them is the same upsert: a person is listening
   * to one thing at a time, so the row is keyed by the account and "go public", "change track" and
   * "stop broadcasting" differ only in the values written. That also means the row cannot be duplicated
   * by two presses racing, which three methods could.
   */
  publishQueue(input: PublishQueueInput): Promise<void>;
  /** Forgets this account's queue entirely, which is more than going private - the row is gone. */
  clearQueue(userId: string): Promise<void>;
  /**
   * Tells the caller when a queue moves, until the returned function is called.
   *
   * A subscription rather than a poll, so somebody going public or changing track appears on the list
   * without a reload. The mock store cannot reach another browser and subscribes to its own writes, so
   * on the mock the list only moves when *this* browser changes something - the honest limit every mock
   * store in this project has.
   */
  subscribeToQueues(onChange: () => void): () => void;
};

/**
 * A queue's row, plus the one field only its owner may see.
 *
 * `isPublic` is deliberately *not* on `BroadcastQueue`: a list of public queues has no use for the flag,
 * because everything on it is public by definition - and putting it there would invite a screen to draw
 * a broadcast that is not one. It is its own type because only `readOwnQueue` may return it, and the
 * switch that shows it is the only thing that reads it.
 */
export type OwnQueue = BroadcastQueue & { isPublic: boolean };

/** What a queue write needs: the whole state, because every write is an upsert of it. */
export type PublishQueueInput = {
  /** The account publishing. Passed in rather than read from a session, like every other write here. */
  userId: string;
  trackId: string;
  trackIndex: number;
  trackTotal: number;
  positionSeconds: number;
  isPublic: boolean;
  /** Whether the host is playing right now. Omitted means playing, which is what the column defaults to. */
  isPlaying?: boolean;
};

let mockRepository: MusicRepository | null = null;
let supabaseRepository: MusicRepository | null = null;

export function getMusicRepository(): MusicRepository {
  if (MUSIC_DATA_SOURCE === 'supabase') {
    if (supabaseRepository === null) supabaseRepository = getSupabaseMusicRepository();
    return supabaseRepository;
  }

  if (mockRepository === null) mockRepository = getMockMusicRepository();
  return mockRepository;
}
