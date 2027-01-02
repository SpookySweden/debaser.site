import { isSupabaseConfigured } from '../supabase/client';
import { getMockWatchRepository } from './mock-watch-repository';
import { getSupabaseWatchRepository } from './supabase-watch-repository';
import type { OwnRoomHost } from './own-room';
import type { DeviceMode } from './own-device-modes';
import type { GuestNameAnswer, JoinAnswer, LiveRoom, PrivateLine, PrivateFold, PrivateRoomLine, QueueMove, RoomAddMode, RoomDoor, RoomGuest, RoomMemberRow, RoomOutline, RoomPrivacy, StreamFold, DiscussLine, DiscussQuery, WatchCrown, WatchLink, WatchMember, WatchMessage, WatchQueueEntry, WatchRoom, WatchRoomRead, WatchingEntry, WatchingMap } from './types';

/**
 * Where stream rooms live (SPEC-watch-together.md).
 *
 * Supabase means the `watch_rooms`, `watch_queue` and `watch_messages` tables
 * (supabase/migrations/20261027120000_watch_rooms.sql), `watch_crowns` and the queue's `in_queue` mark
 * (20261102192043_watch_queue_additions.sql), and two kinds of Realtime Presence channel: one per
 * room (`watch:<id>`, who is in it) and one for the site (`site-watching`, what the `[ TV ]` key reads).
 * The mock keeps it all in this browser (localStorage, and a BroadcastChannel between its tabs), like the
 * other mocks. Default is the mock:
 *
 *   NEXT_PUBLIC_WATCH_DATA_SOURCE=supabase
 */
export type WatchDataSource = 'mock' | 'supabase';

export const WATCH_DATA_SOURCE: WatchDataSource =
  process.env.NEXT_PUBLIC_WATCH_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : 'mock';

export type OpenRoomInput = {
  /** Made by the caller, so the forum thread can name the room before either is written. */
  id: string;
  host: { id: string; label: string };
  /** WHO CAN JOIN. Left out, the database makes it private. */
  privacy?: RoomPrivacy;
  /** With `privacy: 'password'`. */
  password?: string;
  /** The first file, as play 0; null opens the room empty, its screen black (GO LIVE on CYTUBE, SPEC-cytube.md). */
  mediaItemId: string | null;
};

/** Your own room (SPEC-rooms-queues.md): `id` is made by the caller and used only when the person has no room yet. */
export type OpenOwnRoomInput = { id: string; host: OwnRoomHost };

/** The host plays something from outside the queue (SPEC-music-queues.md, off-queue plays): its row, as it is filed. */
export type PlayNowInput = { roomId: string; by: string; link: WatchLink; position: number; playIndex: number };

export type RoomSettingsInput = {
  roomId: string;
  by: string;
  name: string;
  topic: string;
  addMode: RoomAddMode;
};

export type PlaybackPatch = {
  currentEntryId: string | null;
  positionSeconds: number;
  isPlaying: boolean;
};

export type SendMessageInput = {
  roomId: string;
  queueEntryId: string | null;
  mediaItemId: string | null;
  author: { id: string; label: string };
  body: string;
  mediaSeconds: number;
};

/**
 * One addition: a catalogue file or a link, never both. `inQueue` puts it straight into the queue, which
 * only a crown may do (`addsTo` in rules.ts); otherwise it waits on the adder's own list.
 */
export type AddToQueueInput = { roomId: string; addedBy: string; position: number; inQueue: boolean } & (
  | { mediaItemId: string; link?: undefined }
  | { link: WatchLink; mediaItemId?: undefined; webRef?: string }
);

/**
 * A series' episodes added in one go (SPEC-stream-series.md): one row per episode, all at one place and one
 * moment, sharing a new series id, numbered in the order given. The same rules as `AddToQueueInput`.
 */
export type AddSeriesInput = { roomId: string; addedBy: string; position: number; inQueue: boolean; seriesTitle: string; links: WatchLink[] };

/** One write to a room, as `subscribeRoom` hands it over. `refresh` means "read it again". */
export type RoomChange =
  | { kind: 'room'; room: WatchRoom }
  | { kind: 'entry'; entry: WatchQueueEntry }
  | { kind: 'message'; message: WatchMessage }
  | { kind: 'removed'; table: 'queue' | 'messages'; id: string }
  | { kind: 'crown'; crown: WatchCrown }
  | { kind: 'uncrowned'; userId: string }
  | { kind: 'refresh' };

/**
 * What one of your devices tells your others (Luke, 2026-11-27: "when two of the same account are watching media in a room, make
 * sure the pause play and volume controls are all synced"): the room's speaker key, for the room it was turned in (`volume`), and the
 * music bar's volume while it plays your room (`bar`; Luke's answer, "Yes, it follows"). A device that comes in asks the ones there
 * before it for what they have (`ask-room`, `ask-bar`, with when it came in; Luke's answer, "Take current volume on join").
 *
 * [ DEVICES ] (Luke, 2026-11-27; own-device-modes.ts): each message carries the device that said it (`from`, its id), so a device
 * takes the sound only from one it follows. A device in the room says who it is (`hello`: its presence key, name, the ways it
 * holds with the others, and whether it is muted from DEVICES; `answer` when it replies to one), a way chosen for a pair is told
 * to the other end (`pair`, as the sender sees it), and MUTE silences one device from another (`mute-device`).
 *
 * While something plays, a following device asks the one that keeps the room where its player is (`ask-place`, with when it
 * asked) and is told (`place`), so the two line up closer than the room's record allows (Luke, 2026-11-28).
 */
export type OwnDeviceMessage =
  | { kind: 'volume'; roomId: string; volume: number; muted: boolean; from?: string }
  | { kind: 'bar'; roomId: string; volume: number; from?: string }
  | { kind: 'ask-room' | 'ask-bar'; roomId: string; since: number; from?: string }
  | { kind: 'hello'; roomId: string; from: string; key: string; name: string; modes: Record<string, OwnDeviceWay>; held: boolean; answer: boolean }
  | ({ kind: 'pair'; roomId: string; from: string; to: string } & OwnDeviceWay)
  | { kind: 'mute-device'; roomId: string; from: string; to: string; on: boolean }
  | { kind: 'ask-place'; roomId: string; from: string; asked: number }
  | { kind: 'place'; roomId: string; from: string; to: string; asked: number; entryId: string; seconds: number };

/** How one device holds with another, as that device sees it, stamped so two ends that disagree settle on the later choice. */
export type OwnDeviceWay = { mode: DeviceMode | null; keeper: string | null; at: number };

/** This tab on its account's own line: only that account's devices hear it or send on it. */
export type OwnDeviceLine = { send: (message: OwnDeviceMessage) => void; leave: () => void };

/** One tab's place in a room, while it is there. */
export type RoomMembership = {
  /** Leaves the room's presence channel. */
  leave: () => void;
};

export type WatchRepository = {
  readonly source: WatchDataSource;
  /** The room with its queue and chat, or null if there is no such room or this person may not read it. Throws on a failed read. */
  readRoom(roomId: string): Promise<WatchRoomRead | null>;
  /** What the room's link may be told before anybody is in. Never throws for a room that is not there: `found` says so. */
  readDoor(roomId: string): Promise<RoomDoor>;
  /** Joining: a member from here on, or why not. The password only counts for a room that has one. */
  enterRoom(roomId: string, password: string | null): Promise<JoinAnswer>;
  /** The guest in this browser, or null (SPEC-guests.md). Never makes one. */
  readGuest(): Promise<RoomGuest | null>;
  /** Makes this browser's guest. Throws with a sentence fit to show. */
  becomeGuest(): Promise<RoomGuest>;
  /** Picks the guest's name, once. */
  nameGuest(name: string): Promise<GuestNameAnswer>;
  /** GUESTS CAN TALK: the host's and a crown's. Throws with a sentence fit to show. */
  setGuestsCanTalk(roomId: string, allowed: boolean): Promise<void>;
  /** WHO CAN JOIN and CHANGE PASSWORD: the host's. A null password keeps the one already set. Throws with a sentence fit to show. */
  setRoomPrivacy(roomId: string, privacy: RoomPrivacy, password: string | null): Promise<void>;
  /** REMOVE: the host's and a crown's. Throws with a sentence fit to show. */
  removeFromRoom(roomId: string, userId: string): Promise<void>;
  /** What an outsider gets of a private room, built by the database; null for a room that has no need of one. */
  readRoomOutline(roomId: string): Promise<RoomOutline | null>;
  /** The ROOM tab's lines for private rooms this person isn't in. */
  listPrivateRooms(): Promise<PrivateRoomLine[]>;
  /** A private record on the board, in bars. */
  readRecordOutline(threadId: string): Promise<PrivateLine[]>;
  /** STREAM CHAT under a file, for private streams this person isn't in. */
  listPrivateFolds(mediaItemIds: string[]): Promise<PrivateFold[]>;
  /** Everybody who joined, for the cog. */
  listRoomMembers(roomId: string): Promise<RoomMemberRow[]>;
  /** Fires when somebody joins or is removed. */
  subscribeRoomMembers(roomId: string, listener: (row: RoomMemberRow) => void): () => void;
  /** GO LIVE: the room, with its first file as play 0 on screen and playing, or empty. Throws with a sentence fit to show. */
  openRoom(input: OpenRoomInput): Promise<WatchRoomRead>;
  /** A person's own room (the kind the database calls `music`), one each, kept for good; null when they have none yet. */
  findMusicRoom(hostId: string): Promise<WatchRoom | null>;
  /**
   * Your own room (SPEC-rooms-queues.md): found, or made private. It is never public: the database refuses the switch.
   * GO PUBLIC, which used to open one, is gone; going live always makes a new stream room.
   */
  openOwnRoom(input: OpenOwnRoomInput): Promise<WatchRoomRead>;
  /**
   * Rows written into your own room in one go, each under the id its browser made, so it could be drawn before the
   * write landed (a row already there is left as it is). A row with `playedAt` is a play already begun. GO LIVE uses
   * the same write to carry your queue into the room it has just started (its host holds a crown there).
   * Throws `OwnRoomRefusal` when the store refuses for good, anything else when it could not be reached.
   */
  addOwnEntries(roomId: string, by: string, rows: WatchQueueEntry[]): Promise<void>;
  /**
   * Takes rows out in one go. Your own room gives up any row, played or not: finished things are cleared, so rows
   * never pile up. In a live room a crown takes out rows that have not played (CLEAR); played ones stay, as its record.
   */
  removeOwnEntries(roomId: string, by: string, ids: string[]): Promise<void>;
  /**
   * COPY LINK and REFRESH LINK (Luke, 2026-11-14: "if you have someones link you can still join, with the ability to
   * refresh the link"): your own room's link secret, made the first time it is asked for; `refresh` makes a new one, so
   * the old link lets nobody new in (whoever already joined stays until REMOVE). Null when you have no room yet.
   * Throws with a sentence fit to show.
   */
  ownRoomLink(refresh: boolean): Promise<string | null>;
  /** Joining somebody's own room by its link: the room's id, or null for a secret that is not current, or for anybody not signed in. Throws when nobody answered: that says nothing about the link. */
  joinByLink(secret: string): Promise<string | null>;
  /** The settings cog: the host's or a crown's. Throws with a sentence fit to show. */
  saveRoomSettings(input: RoomSettingsInput): Promise<void>;
  /** CHAT ON DISCUSSION: the host's switch, live room or ended (SPEC-room-chat-discuss.md). Throws with a sentence fit to show. */
  setChatOnDiscuss(roomId: string, on: boolean): Promise<void>;
  /** The chat lines said over one thing, from rooms and people whose switches are on, oldest first (at most 500). */
  discussChat(query: DiscussQuery): Promise<DiscussLine[]>;
  /**
   * An off-queue play: the host played a song from a post, a profile or PLAY FOR YOU, and it slots into the queue at
   * the current spot as playing (a played row, on screen from the start), so the queue never lies.
   */
  playNow(input: PlayNowInput): Promise<WatchQueueEntry>;
  /**
   * STORE AND START BLANK, once the queue is saved: what is still queued is taken out (a crown's to take), people's
   * additions stay on their lists, and the window shows only what plays from now (`clearedAt`, the host's to set).
   */
  clearRoomQueue(roomId: string, by: string): Promise<void>;
  /** Every room not ended (music rooms public or not), with what is on in each: the QUEUES list sorts them out. */
  listLiveRooms(): Promise<LiveRoom[]>;
  /** Fires when any room changes, for the QUEUES list. */
  subscribeLiveRooms(listener: () => void): () => void;
  attachThread(roomId: string, threadId: string): Promise<void>;
  /** The host's write: what is on, where, playing or not. Also the heartbeat. */
  writePlayback(roomId: string, patch: PlaybackPatch): Promise<void>;
  /**
   * NEXT off a picture, for the host or a crown of a live room (the database's `watch_picture_next`): the room's
   * pointer is cleared, and the host's tab starts whatever is queued behind. False when nothing was done (not a
   * picture on, not a live room, or the caller is neither).
   */
  pictureNext(roomId: string, by: string): Promise<boolean>;
  /** The host moves on to an entry: marks it played (`playIndex`) and puts it on screen from the start. */
  startEntry(roomId: string, entryId: string, playIndex: number): Promise<void>;
  /** The host hands the transport to another account in the room. */
  handOver(roomId: string, toUserId: string): Promise<void>;
  /**
   * GO LIVE (`on`) and GO PRIVATE on your own main room (SPEC-rooms-perpetual.md): the same room is announced with WHO CAN
   * JOIN, or taken off every list. A null password keeps the one already set. Throws with a sentence fit to show.
   */
  announceRoom(roomId: string, on: boolean, privacy: RoomPrivacy, password: string | null): Promise<void>;
  /**
   * The host leaves a live room with people in it: it becomes the heir's, and a main room becomes nobody's main room (a
   * stream room). True when it was handed on (`watch_room_pass_on`).
   */
  passOn(roomId: string, heirId: string): Promise<boolean>;
  /** A watcher takes over from a host who vanished. True when this call won (`watch_take_over`). */
  takeOver(roomId: string, goneHostId: string, callerId: string): Promise<boolean>;
  endRoom(roomId: string): Promise<void>;
  /** Closes a room nobody has written for minutes. True when it was closed by this call. */
  closeStale(roomId: string): Promise<boolean>;
  addToQueue(input: AddToQueueInput): Promise<WatchQueueEntry>;
  /** A series as one block of rows, in one write however many episodes it has. */
  addSeriesToQueue(input: AddSeriesInput): Promise<WatchQueueEntry[]>;
  /**
   * Takes out what has not played: a crown, from the queue or anybody's list; or `by`'s own addition.
   * `by` (and below) is who asks: the database knows from the session, the mock keeps the rule by hand.
   */
  removeFromQueue(entryId: string, by: string): Promise<void>;
  /** Every episode of a series' add that has not played, under the same rules as `removeFromQueue`. */
  removeSeries(seriesId: string, by: string): Promise<void>;
  /** A crown's reorder, or an addition pulled in (`pull`) with the places around it; a `series` move places a whole block. */
  reorderQueue(moves: QueueMove[], by: string): Promise<void>;
  /** The host gives (`crowned`) or takes a crown, their own included: the crown given, or null once taken. */
  setCrown(roomId: string, userId: string, crowned: boolean, by: string): Promise<WatchCrown | null>;
  sendMessage(input: SendMessageInput): Promise<WatchMessage>;
  deleteMessage(messageId: string): Promise<void>;
  /** Every stream that played one of these files, newest first, each with what was said over that file. */
  listStreamFolds(mediaItemIds: string[]): Promise<Record<string, StreamFold[]>>;
  /**
   * Hears every write to the room, its queue and its chat. A change carries the written row where the
   * store has it, so the host's heartbeat (a room write every few seconds) is applied without a read.
   */
  subscribeRoom(roomId: string, onChange: (change: RoomChange) => void): () => void;
  /** Fires when any stream plays a file or anybody says something: what the archive's folds redraw on. */
  subscribeStreamActivity(listener: () => void): () => void;
  /** Joins the room's presence as this tab; `onMembers` hears everybody in it, this tab included. */
  joinRoom(roomId: string, me: Omit<WatchMember, 'joinedAt'>, onMembers: (members: WatchMember[]) => void): RoomMembership;
  /** The site-wide watching room. Null while it cannot be reached. */
  subscribeWatching(listener: (watching: WatchingMap | null) => void): () => void;
  /** This tab's line in it: joins on the first, says it again on a change, leaves on null. */
  setWatching(entry: WatchingEntry | null): void;
  /**
   * The account's own line between its devices (the speaker key followed on your other devices). Supabase: a private broadcast
   * channel `account:<your id>` that only that account may hear or send on (its realtime.messages rules); the mock: a
   * BroadcastChannel between this browser's tabs. Your own tab never hears itself.
   */
  joinOwnDevices(userId: string, onMessage: (message: OwnDeviceMessage) => void): OwnDeviceLine;
};

let repository: WatchRepository | null = null;

export function getWatchRepository(): WatchRepository {
  if (repository === null) {
    repository = WATCH_DATA_SOURCE === 'supabase' ? getSupabaseWatchRepository() : getMockWatchRepository();
  }

  return repository;
}

/** Rooms kept in this browser only: a signed-out visitor's own room (SPEC-rooms-queues.md), by its id. */
const browserRooms = new Map<string, WatchRepository>();

/** A visitor's room says where it lives, so every window that reads or writes it asks this browser and nothing else. */
export function registerBrowserRoom(roomId: string, store: WatchRepository): void {
  browserRooms.set(roomId, store);
}

/** The store that holds this room: the browser's for a visitor's own room, the site's for every other. */
export function repositoryFor(roomId: string): WatchRepository {
  return browserRooms.get(roomId) ?? getWatchRepository();
}

export type { WatchRoom };
