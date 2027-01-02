import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../supabase/client';
import { guestClient, hasStoredGuest, roomClient } from './room-client';
import type { AddSeriesInput, AddToQueueInput, OpenOwnRoomInput, OpenRoomInput, OwnDeviceLine, OwnDeviceMessage, PlayNowInput, PlaybackPatch, RoomChange, RoomMembership, RoomSettingsInput, SendMessageInput, WatchRepository } from './repository';
import { ownDevicesTopic, readOwnDeviceMessage } from './own-devices';
import { isLinkKind, queueRefusal } from './links';
import { MUSIC_ROOM_GONE_SECONDS } from './music-rooms';
import { OWN_QUEUE_FULL, OwnRoomRefusal } from './own-room';
import { companionOutState, parseCompanionWire, setRoomCompanions, subscribeToCompanionOut, type RoomCompanion } from '../companion/wire';
import { membersSignature } from './members-signature';
import { presencePace, type PresencePace } from './presence-pace';
import { noteOwnPlayback } from './device-lead';
import { againAfter, freshSignIn, isDropped, keepJoined } from './rejoin';
import { NOT_ALLOWED, watchClockSkewMs } from './rules';
import { SIGN_IN_RAN_OUT, signInRanOut, whyRefused } from './refusal-words';
import type { GuestNameAnswer, JoinAnswer, LiveRoom, PrivateLine, PrivateSize, PrivateFold, PrivateRoomLine, QueueMove, RoomDoor, RoomGuest, RoomMemberRow, RoomOutline, RoomPrivacy, StreamFold, WatchCrown, WatchLink, WatchMember, WatchMessage, WatchQueueEntry, WatchRoom, WatchRoomRead, WatchingEntry, WatchingMap, DiscussLine, DiscussQuery } from './types';

/**
 * Stream rooms on Supabase (supabase/migrations/20261027120000_watch_rooms.sql; additions and crowns,
 * 20261102192043_watch_queue_additions.sql; series, 20261102224336_watch_queue_series.sql; music rooms and
 * songs, 20261103140000_music_rooms.sql).
 *
 * The tables hold the record; Realtime Presence holds who is there. Each room has its own presence
 * channel (`watch:<id>`, keyed per tab), and every tab in a live room also says so on one site-wide
 * channel (`site-watching`), which is what the directory's `[ TV ]` key reads. Joining and leaving a
 * channel reaches other tabs in about a second; a change to what a tab already said rides Supabase's
 * slower relay (about six seconds, see HANDOFF), so only the key's tip waits on that.
 *
 * Who may write what is the database's business (RLS, the guard trigger and the two functions);
 * the store only says a refusal in words fit to show.
 */

const ROOMS = 'watch_rooms';
const QUEUE = 'watch_queue';
const MESSAGES = 'watch_messages';
const CROWNS = 'watch_crowns';

const ROOM_COLUMNS =
  'id, original_host_id, original_host_label, host_id, forum_thread_id, current_entry_id, position_seconds, is_playing, started_at, updated_at, ended_at, origin, is_public, cleared_at, name, topic, add_mode, privacy, guests_can_talk, chat_on_discuss';
const QUEUE_COLUMNS =
  'id, room_id, position, in_queue, media_item_id, source_url, source_kind, source_title, series_id, series_title, series_episode, added_by, added_at, played_at, play_index, web_ref';
const MESSAGE_COLUMNS = 'id, room_id, queue_entry_id, media_item_id, author_id, author_label, body, media_seconds, created_at, hidden_at, hidden_reason';
const CROWN_COLUMNS = 'room_id, user_id, given_by, given_at';

/** Enough for a long night; the window draws the newest of them. */
const MESSAGE_LIMIT = 1000;
/**
 * A room's queue is read in pages of this many rows (the API's own most per answer), however long it is: a series
 * adds a row per episode and has no cap (SPEC-stream-series.md). A series is written in batches of the same size.
 */
const QUEUE_PAGE = 1000;
/**
 * A series is written as one statement but heard as one event per episode row, and a long one is a burst Realtime
 * may thin out. So the feed applies each row as it comes and, this long after the last of a burst, reads the room
 * once more: whatever was dropped is drawn then.
 */
const BURST_REREAD_MS = 800;
const FOLD_ROOM_LIMIT = 200;
/** The QUEUES list reads the rooms again at most this often while hosts' heartbeats come in. */
const LIVE_ROOMS_SETTLE_MS = 4000;

type RoomRow = {
  id: string;
  original_host_id: string;
  original_host_label: string;
  host_id: string;
  forum_thread_id: string | null;
  current_entry_id: string | null;
  position_seconds: number | string;
  is_playing: boolean;
  started_at: string;
  updated_at: string;
  ended_at: string | null;
  origin?: string | null;
  is_public?: boolean | null;
  privacy?: RoomPrivacy | null;
  cleared_at?: string | null;
  name?: string | null;
  topic?: string | null;
  add_mode?: string | null;
  guests_can_talk?: boolean | null;
  chat_on_discuss?: boolean | null;
};

type QueueRow = {
  id: string;
  room_id: string;
  position: number;
  in_queue?: boolean;
  media_item_id: string | null;
  source_url: string | null;
  source_kind: string | null;
  source_title: string | null;
  series_id?: string | null;
  series_title?: string | null;
  series_episode?: number | null;
  added_by: string | null;
  added_at: string;
  played_at: string | null;
  play_index: number | null;
  web_ref?: string | null;
};

type CrownRow = {
  room_id: string;
  user_id: string;
  given_by: string | null;
  given_at: string;
};

type MessageRow = {
  id: string;
  room_id: string;
  queue_entry_id: string | null;
  media_item_id: string | null;
  author_id: string;
  author_label: string;
  body: string;
  media_seconds: number | string;
  created_at: string;
  /** A moderator's hide (20261120090000_moderation.sql). */
  hidden_at?: string | null;
  hidden_reason?: string | null;
};

type MemberRow = { room_id: string; user_id: string; label: string; removed_at: string | null };

function toMember(row: MemberRow): RoomMemberRow {
  return { roomId: row.room_id, userId: row.user_id, label: row.label, removedAt: row.removed_at };
}

function toRoom(row: RoomRow): WatchRoom {
  return {
    id: row.id,
    originalHostId: row.original_host_id,
    originalHostLabel: row.original_host_label,
    hostId: row.host_id,
    forumThreadId: row.forum_thread_id,
    currentEntryId: row.current_entry_id,
    positionSeconds: Number(row.position_seconds) || 0,
    isPlaying: row.is_playing,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    endedAt: row.ended_at,
    origin: row.origin === 'music' ? 'music' : 'stream',
    isPublic: row.is_public !== false,
    privacy: row.privacy ?? 'private',
    clearedAt: row.cleared_at ?? null,
    name: row.name ?? null,
    topic: row.topic ?? null,
    addMode: row.add_mode === 'crowns' ? 'crowns' : 'anyone',
    guestsCanTalk: row.guests_can_talk !== false,
    chatOnDiscuss: row.chat_on_discuss !== false,
  };
}

/** A song or video row as an off-queue play writes it. */
function linkRow(roomId: string, link: WatchLink, addedBy: string, over: Record<string, unknown>): Record<string, unknown> {
  return { room_id: roomId, source_url: link.url, source_kind: link.kind, source_title: link.title, added_by: addedBy, ...over };
}

function toEntry(row: QueueRow): WatchQueueEntry {
  return {
    id: row.id,
    roomId: row.room_id,
    position: row.position,
    // Every row from before additions existed was in the queue.
    inQueue: row.in_queue !== false,
    mediaItemId: row.media_item_id,
    link:
      row.source_url !== null && isLinkKind(row.source_kind) ? { url: row.source_url, kind: row.source_kind, title: row.source_title ?? row.source_url } : null,
    series:
      typeof row.series_id === 'string' && typeof row.series_title === 'string' && typeof row.series_episode === 'number'
        ? { id: row.series_id, title: row.series_title, episode: row.series_episode }
        : null,
    addedBy: row.added_by,
    addedAt: row.added_at,
    playedAt: row.played_at,
    playIndex: row.play_index,
    webRef: row.web_ref ?? null,
  };
}

function toCrown(row: CrownRow): WatchCrown {
  return { roomId: row.room_id, userId: row.user_id, givenBy: row.given_by, givenAt: row.given_at };
}

function toMessage(row: MessageRow): WatchMessage {
  return {
    id: row.id,
    roomId: row.room_id,
    queueEntryId: row.queue_entry_id,
    mediaItemId: row.media_item_id,
    authorId: row.author_id,
    authorLabel: row.author_label,
    body: row.body,
    mediaSeconds: Number(row.media_seconds) || 0,
    createdAt: row.created_at,
    ...(row.hidden_at === null || row.hidden_at === undefined ? {} : { hidden: { reason: row.hidden_reason ?? '' } }),
  };
}

/**
 * A refusal in plain words: no database message reaches the screen. One the database itself gave (it has a code) is
 * a refusal for good, which your own room's queued writes let go of (`OwnRoomRefusal`, own-room.ts); a request that
 * never arrived has none, and is tried again.
 */
function refused(error: { code?: string; message?: string } | null, fallback: string): Error {
  // Not a no of the room's: with a sign-in again the same write goes through, so it is not let go of.
  if (signInRanOut(error)) return new Error(SIGN_IN_RAN_OUT);
  if (error?.code === '42501' || /row-level security/i.test(error?.message ?? '')) return new OwnRoomRefusal(NOT_ALLOWED);
  return typeof error?.code === 'string' && error.code.length > 0 ? new OwnRoomRefusal(fallback) : new Error(fallback);
}

/** The same for what only some may do: the rule's own words only when the rule said no (refusal-words.ts). */
async function refusedBy(error: { code?: string; message?: string }, rule: string): Promise<Error> {
  const session = await roomClient()?.auth.getSession().catch(() => null);
  return new Error(whyRefused(error, rule, (session?.data.session ?? null) !== null));
}

function requireClient(): SupabaseClient {
  const client = roomClient();
  if (client === null) throw new Error('STREAMS ARE OFFLINE.');
  return client;
}

/* --- the site-wide watching channel ------------------------------------------------------------- */

const WATCHING_TOPIC = 'site-watching';
const WATCHING_CLOSE_DELAY_MS = 1000;

const watchingListeners = new Set<(watching: WatchingMap | null) => void>();
let watchingChannel: RealtimeChannel | null = null;
let watchingJoined = false;
let watchingSnapshot: WatchingMap | null = null;
let watchingTracked: WatchingEntry | null = null;
let watchingCloseTimer: ReturnType<typeof setTimeout> | null = null;
/** The auth listener that follows the session while anybody wants this channel; null when nobody does. */
let stopWatchingSession: (() => void) | null = null;
/** A leave still in flight: the client hands back a channel it still holds, and re-using one on its way out throws. */
let watchingLeaving: Promise<unknown> = Promise.resolve();
/** The joined channel's presence calls, under Realtime's limit (`./presence-pace.ts`): a run of skips changes the title fast. */
let watchingPace: PresencePace | null = null;
/** Whether the channel holds this tab's line now, so an untrack is only sent when there is something to take back. */
let watchingSaid = false;
/** How many joins in a row the database dropped, and the wait before the next (R1201-29). */
let watchingTries = 0;
let watchingRetry: ReturnType<typeof setTimeout> | null = null;
/** The line that wait is for: a newer line's drop is not held up by an older one's wait. */
let watchingRetryFor: RealtimeChannel | null = null;

/** Tells the joined channel this tab's line as it stands when the pace sends it: the newest entry, or nothing. */
function sayWatching(): void {
  const channel = watchingChannel;
  if (!watchingJoined || channel === null || watchingPace === null) return;
  watchingPace.say(() => {
    if (channel !== watchingChannel) return;
    const entry = watchingTracked;
    if (entry !== null && entry.unlisted !== true) {
      watchingSaid = true;
      void channel.track(trackPayload(entry)).catch(() => undefined);
    } else if (watchingSaid) {
      watchingSaid = false;
      void channel.untrack().catch(() => undefined);
    }
  });
}

function forgetWatchingPace(): void {
  watchingPace?.stop();
  watchingPace = null;
  watchingSaid = false;
}

/** What the wire says, plus this tab's own line while its lamp is off: it told nobody, but it still knows where it is. */
function watchingView(): WatchingMap | null {
  if (watchingTracked?.unlisted !== true) return watchingSnapshot;
  return { ...watchingSnapshot, [watchingTracked.userId]: watchingTracked };
}

function emitWatching(next: WatchingMap | null): void {
  watchingSnapshot = next;
  for (const listener of watchingListeners) listener(watchingView());
}

function readWatchingEntry(meta: unknown): WatchingEntry | null {
  const row = meta as { user_id?: unknown; room_id?: unknown; host_name?: unknown; title?: unknown; hosting?: unknown };
  if (typeof row.user_id !== 'string' || typeof row.room_id !== 'string') return null;

  return {
    userId: row.user_id,
    roomId: row.room_id,
    hostName: typeof row.host_name === 'string' ? row.host_name : '',
    title: typeof row.title === 'string' ? row.title : '',
    hosting: row.hosting === true,
  };
}

function trackPayload(entry: WatchingEntry) {
  return { user_id: entry.userId, room_id: entry.roomId, host_name: entry.hostName, title: entry.title, hosting: entry.hosting };
}

/**
 * Asks for the channel. It is private, for accounts only (20261105124800_presence_table_and_private_wires.sql), so it follows the
 * session: a visitor's tab never knocks, and signing in or out joins or leaves it without a reload.
 */
function openWatchingChannel(): void {
  if (watchingCloseTimer !== null) {
    clearTimeout(watchingCloseTimer);
    watchingCloseTimer = null;
  }
  if (stopWatchingSession !== null) return;

  const client = getSupabaseBrowserClient();
  if (client === null) return;

  const { data } = client.auth.onAuthStateChange((_event, session) => {
    // Out of the auth callback: Supabase holds its lock while these run, and leaving a channel can wait on it.
    setTimeout(() => {
      if (stopWatchingSession === null) return;
      if (session !== null) {
        void watchingLeaving.then(() => {
          if (stopWatchingSession !== null) joinWatchingChannel(client);
        });
      } else if (watchingChannel !== null) {
        const leaving = watchingChannel;
        watchingChannel = null;
        watchingJoined = false;
        forgetWatchingPace();
        watchingLeaving = client.removeChannel(leaving).catch(() => undefined);
        emitWatching(null);
      }
    }, 0);
  });
  stopWatchingSession = () => data.subscription.unsubscribe();
}

function joinWatchingChannel(client: NonNullable<ReturnType<typeof getSupabaseBrowserClient>>): void {
  if (watchingChannel !== null) return;

  const channel = client.channel(WATCHING_TOPIC, { config: { private: true } });
  channel.on('presence', { event: 'sync' }, () => {
    if (channel !== watchingChannel) return;
    const map: WatchingMap = {};
    for (const meta of Object.values(channel.presenceState()).flat()) {
      const entry = readWatchingEntry(meta);
      // A host's line wins over the same account's watching line in another tab.
      if (entry !== null && (map[entry.userId] === undefined || entry.hosting)) map[entry.userId] = entry;
    }
    emitWatching(map);
  });
  channel.subscribe((status) => {
    if (channel !== watchingChannel) return;
    if (status === 'SUBSCRIBED') {
      watchingJoined = true;
      // A fresh join holds nothing of this tab's yet.
      watchingSaid = false;
      if (watchingTracked !== null && watchingTracked.unlisted !== true) sayWatching();
      watchingTries = 0;
      return;
    }
    watchingJoined = false;
    emitWatching(null);
    // Dropped by the database (R1201-29, ./rejoin.ts): joined again, a fresh sign-in first, while it is still the line wanted. A leave
    // on purpose (signing out, nobody watching) lets the line go first, so it is not the one wanted any more.
    if (!isDropped(status) || watchingRetryFor === channel) return;
    if (watchingRetry !== null) clearTimeout(watchingRetry);
    watchingRetryFor = channel;
    const wait = againAfter(watchingTries);
    watchingTries += 1;
    watchingRetry = setTimeout(() => {
      watchingRetry = null;
      watchingRetryFor = null;
      if (channel !== watchingChannel) return;
      void freshSignIn(client).then(() => {
        if (channel !== watchingChannel) return;
        watchingChannel = null;
        forgetWatchingPace();
        watchingLeaving = Promise.resolve(client.removeChannel(channel)).catch(() => undefined);
        void watchingLeaving.then(() => {
          if (stopWatchingSession !== null) joinWatchingChannel(client);
        });
      });
    }, wait);
  });
  watchingChannel = channel;
  forgetWatchingPace();
  watchingPace = presencePace();
}

function scheduleWatchingClose(): void {
  if (watchingCloseTimer !== null) clearTimeout(watchingCloseTimer);

  watchingCloseTimer = setTimeout(() => {
    watchingCloseTimer = null;
    const client = getSupabaseBrowserClient();
    if (client === null || watchingListeners.size > 0 || watchingTracked !== null) return;

    stopWatchingSession?.();
    stopWatchingSession = null;
    if (watchingChannel === null) return;

    watchingLeaving = client.removeChannel(watchingChannel).catch(() => undefined);
    watchingChannel = null;
    watchingJoined = false;
    watchingSnapshot = null;
    forgetWatchingPace();
  }, WATCHING_CLOSE_DELAY_MS);
}

/* --- channel names ------------------------------------------------------------------------------- */

/**
 * The client hands back the channel already in its list for a topic, even one still being removed, so a
 * table feed takes a fresh name each time (a feed's name means nothing to the server) and a room's presence
 * - whose name is the room - waits for its own leave to finish (`leavingTopics`).
 */
let channelSerial = 0;
const leavingTopics = new Map<string, Promise<unknown>>();

/* --- the store ----------------------------------------------------------------------------------- */

class SupabaseWatchRepository implements WatchRepository {
  readonly source = 'supabase' as const;

  async readDoor(roomId: string): Promise<RoomDoor> {
    const { data, error } = await requireClient().rpc('watch_room_door', { room: roomId });
    if (error) throw new Error('THE STREAM COULD NOT BE READ.');
    const row = ((data ?? []) as { found: boolean; live: boolean; privacy: RoomPrivacy | null; title: string | null; member: boolean; removed: boolean; locked_until: string | null }[])[0];
    if (row === undefined) return { found: false, live: false, privacy: null, title: null, member: false, removed: false, lockedUntil: null };
    return { found: row.found, live: row.live, privacy: row.privacy, title: row.title, member: row.member, removed: row.removed, lockedUntil: row.locked_until };
  }

  async enterRoom(roomId: string, password: string | null): Promise<JoinAnswer> {
    const { data, error } = await requireClient().rpc('watch_join', { room: roomId, password });
    if (error) return 'refused';
    return data as JoinAnswer;
  }

  async readGuest(): Promise<RoomGuest | null> {
    if (!hasStoredGuest()) return null;
    const client = guestClient();
    if (client === null) return null;
    const { data, error } = await client.rpc('guest_self');
    if (error || data === null) return null;
    return data as RoomGuest;
  }

  async becomeGuest(): Promise<RoomGuest> {
    const client = guestClient();
    if (client === null) throw new Error('STREAMS ARE OFFLINE.');
    const { error } = await client.auth.signInAnonymously();
    if (error) throw new Error(error.status === 429 ? 'TOO MANY NEW GUESTS FROM HERE. TRY AGAIN LATER.' : 'GUESTS CANNOT JOIN RIGHT NOW. TRY AGAIN LATER.');
    const guest = await this.readGuest();
    if (guest === null) throw new Error('GUESTS CANNOT JOIN RIGHT NOW. TRY AGAIN LATER.');
    return guest;
  }

  async nameGuest(name: string): Promise<GuestNameAnswer> {
    const client = guestClient();
    if (client === null) return 'refused';
    const { data, error } = await client.rpc('guest_set_name', { wanted: name });
    if (error) return 'refused';
    return data as GuestNameAnswer;
  }

  async setGuestsCanTalk(roomId: string, allowed: boolean): Promise<void> {
    const { error } = await requireClient().rpc('watch_room_guests_talk', { room: roomId, allowed });
    if (error) throw await refusedBy(error, 'ONLY THE HOST OR A CROWN CAN CHANGE THAT.');
  }

  async setRoomPrivacy(roomId: string, privacy: RoomPrivacy, password: string | null): Promise<void> {
    const { error } = await requireClient().rpc('watch_room_set_privacy', { room: roomId, new_privacy: privacy, new_password: password });
    if (error) throw error.code === '22023' ? new Error('THAT NEEDS A PASSWORD.') : await refusedBy(error, 'ONLY THE HOST CAN CHANGE THAT.');
  }

  async removeFromRoom(roomId: string, userId: string): Promise<void> {
    const { error } = await requireClient().rpc('watch_remove_member', { room: roomId, person: userId });
    if (error) throw await refusedBy(error, 'ONLY THE HOST OR A CROWN CAN REMOVE SOMEBODY.');
  }

  async readRoomOutline(roomId: string): Promise<RoomOutline | null> {
    const { data, error } = await requireClient().rpc('watch_room_outline', { room: roomId });
    if (error) throw new Error('THE STREAM COULD NOT BE READ.');
    return (data ?? null) as RoomOutline | null;
  }

  async listPrivateRooms(): Promise<PrivateRoomLine[]> {
    const { data, error } = await requireClient().rpc('watch_private_rooms');
    if (error) throw new Error('THE ROOMS COULD NOT BE READ.');
    return ((data ?? []) as { joined: number | string; messages: number | string; strokes: number | string }[]).map((row) => ({
      joined: Number(row.joined),
      messages: Number(row.messages),
      strokes: Number(row.strokes),
    }));
  }

  async readRecordOutline(threadId: string): Promise<PrivateLine[]> {
    const { data, error } = await requireClient().rpc('stream_record_outline', { thread: threadId });
    if (error) throw new Error('THE RECORD COULD NOT BE READ.');
    return (data ?? []) as PrivateLine[];
  }

  async listPrivateFolds(mediaItemIds: string[]): Promise<PrivateFold[]> {
    if (mediaItemIds.length === 0) return [];
    const { data, error } = await requireClient().rpc('private_stream_folds', { media_ids: mediaItemIds });
    if (error) throw new Error('THE STREAM CHAT COULD NOT BE READ.');
    return ((data ?? []) as { media_item_id: string; rooms: number | string; sizes: PrivateSize[] }[]).map((row) => ({
      mediaItemId: row.media_item_id,
      rooms: Number(row.rooms),
      sizes: row.sizes,
    }));
  }

  async listRoomMembers(roomId: string): Promise<RoomMemberRow[]> {
    const { data, error } = await requireClient().from('watch_members').select('room_id, user_id, label, removed_at').eq('room_id', roomId).order('joined_at').limit(500);
    if (error) throw new Error('THE LIST COULD NOT BE READ.');
    return ((data ?? []) as MemberRow[]).map(toMember);
  }

  subscribeRoomMembers(roomId: string, listener: (row: RoomMemberRow) => void): () => void {
    const client = roomClient();
    if (client === null) return () => undefined;
    const heard = (payload: { new: unknown }) => listener(toMember(payload.new as MemberRow));
    const channel = client
      .channel(`watch-members:${roomId}:${(channelSerial += 1)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'watch_members', filter: `room_id=eq.${roomId}` }, heard)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'watch_members', filter: `room_id=eq.${roomId}` }, heard)
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }

  async readRoom(roomId: string): Promise<WatchRoomRead | null> {
    const client = requireClient();
    const [room, queue, messages, crowns] = await Promise.all([
      client.from(ROOMS).select(ROOM_COLUMNS).eq('id', roomId).maybeSingle<RoomRow>(),
      this.readQueue(client, roomId),
      client.from(MESSAGES).select(MESSAGE_COLUMNS).eq('room_id', roomId).order('created_at', { ascending: false }).limit(MESSAGE_LIMIT),
      client.from(CROWNS).select(CROWN_COLUMNS).eq('room_id', roomId).limit(200),
    ]);

    if (room.error || queue === null || messages.error || crowns.error) throw new Error('THE STREAM COULD NOT BE READ.');
    if (room.data === null) return null;

    return {
      room: toRoom(room.data),
      queue: queue.map(toEntry),
      messages: ((messages.data ?? []) as MessageRow[]).map(toMessage).reverse(),
      crowns: ((crowns.data ?? []) as CrownRow[]).map(toCrown),
    };
  }

  /** Every queue row of a room, page by page (`QUEUE_PAGE`); null when a page failed. Ordered by id so pages never overlap. */
  private async readQueue(client: SupabaseClient, roomId: string): Promise<QueueRow[] | null> {
    // Pages are separate reads: a row added or taken out between two may show twice or be missed. Each is kept
    // once; a missed one arrives by the feed.
    const rows = new Map<string, QueueRow>();
    for (let from = 0; ; from += QUEUE_PAGE) {
      const page = await client.from(QUEUE).select(QUEUE_COLUMNS).eq('room_id', roomId).order('id').range(from, from + QUEUE_PAGE - 1);
      if (page.error) return null;
      const got = (page.data ?? []) as QueueRow[];
      for (const row of got) rows.set(row.id, row);
      if (got.length < QUEUE_PAGE) return [...rows.values()];
    }
  }

  async openRoom(input: OpenRoomInput): Promise<WatchRoomRead> {
    const client = requireClient();

    const room = await client
      .from(ROOMS)
      .insert({
        id: input.id,
        original_host_id: input.host.id,
        original_host_label: input.host.label.slice(0, 80) || 'Unknown',
        host_id: input.host.id,
        position_seconds: 0,
        is_playing: false,
        ...(input.privacy === undefined ? {} : { privacy: input.privacy }),
      })
      .select(ROOM_COLUMNS)
      .single<RoomRow>();
    if (room.error) throw refused(room.error, 'THE STREAM COULD NOT START.');
    if (input.privacy === 'password') {
      // A room with this setting and no password yet lets nobody in, so a failure here leaves nothing open.
      const set = await client.rpc('watch_room_set_privacy', { room: input.id, new_privacy: 'password', new_password: input.password ?? null });
      if (set.error) {
        await client.from(ROOMS).update({ is_playing: false, ended_at: new Date().toISOString() }).eq('id', input.id);
        throw refused(set.error, 'THE PASSWORD WAS NOT SET.');
      }
    }

    // The database crowned the host as the room was written (`watch_rooms_crown_host`).
    const crown: WatchCrown = { roomId: input.id, userId: input.host.id, givenBy: input.host.id, givenAt: room.data.started_at };
    // Empty (GO LIVE on CYTUBE): nothing on screen, the screen black until something is queued.
    if (input.mediaItemId === null) return { room: toRoom(room.data), queue: [], messages: [], crowns: [crown] };

    const entry = await client
      .from(QUEUE)
      .insert({ room_id: input.id, position: 0, media_item_id: input.mediaItemId, added_by: input.host.id, played_at: new Date().toISOString(), play_index: 0 })
      .select(QUEUE_COLUMNS)
      .single<QueueRow>();
    if (entry.error) throw refused(entry.error, 'THE STREAM COULD NOT START.');

    const live = await client
      .from(ROOMS)
      .update({ current_entry_id: entry.data.id, position_seconds: 0, is_playing: true })
      .eq('id', input.id)
      .select(ROOM_COLUMNS)
      .single<RoomRow>();
    if (live.error) throw refused(live.error, 'THE STREAM COULD NOT START.');

    return { room: toRoom(live.data), queue: [toEntry(entry.data)], messages: [], crowns: [crown] };
  }

  async findMusicRoom(hostId: string): Promise<WatchRoom | null> {
    const { data, error } = await requireClient()
      .from(ROOMS)
      .select(ROOM_COLUMNS)
      .eq('original_host_id', hostId)
      .eq('origin', 'music')
      // The OPEN one (SPEC-rooms-perpetual.md): an ended main room stays in the table, and there is at most one open.
      .is('ended_at', null)
      .maybeSingle<RoomRow>();
    if (error) throw refused(error, 'YOUR ROOM COULD NOT BE READ.');
    return data === null ? null : toRoom(data);
  }

  async openOwnRoom(input: OpenOwnRoomInput): Promise<WatchRoomRead> {
    const client = requireClient();
    const failed = 'YOUR ROOM COULD NOT BE MADE.';

    let room = await this.findMusicRoom(input.host.id);
    if (room === null) {
      // Private, and never public (`watch_rooms_own_room_private`). The database crowns its host and makes them its one member.
      const made = await client
        .from(ROOMS)
        .insert({
          id: input.id,
          original_host_id: input.host.id,
          original_host_label: input.host.label.slice(0, 80) || 'Unknown',
          host_id: input.host.id,
          origin: 'music',
          is_public: false,
          privacy: 'private',
          position_seconds: 0,
          is_playing: false,
        })
        .select(ROOM_COLUMNS)
        .single<RoomRow>();
      if (made.error === null) {
        room = toRoom(made.data);
      } else {
        // One room per person: another of their devices made it a moment ago, and that one is the room.
        if (made.error.code !== '23505') throw refused(made.error, failed);
        room = await this.findMusicRoom(input.host.id);
        if (room === null) throw new OwnRoomRefusal(failed);
      }
    }

    const read = await this.readRoom(room.id);
    if (read === null) throw new Error(failed);
    return read;
  }

  async addOwnEntries(roomId: string, by: string, rows: WatchQueueEntry[]): Promise<void> {
    if (rows.length === 0) return;
    for (const row of rows) {
      const refusal = row.link === null ? null : queueRefusal(row.link);
      if (refusal !== null) throw new OwnRoomRefusal(refusal);
    }
    // `ignoreDuplicates`: a write that landed but whose answer was lost is sent again, and must not fail the second time.
    const { error } = await requireClient()
      .from(QUEUE)
      .upsert(
        rows.map((row) => ({
          id: row.id,
          room_id: roomId,
          position: row.position,
          in_queue: true,
          media_item_id: row.mediaItemId,
          source_url: row.link?.url ?? null,
          source_kind: row.link?.kind ?? null,
          source_title: row.link?.title ?? null,
          added_by: by,
          played_at: row.playedAt,
          play_index: row.playIndex,
        })),
        { onConflict: 'id', ignoreDuplicates: true },
      );
    // 53400: the database's own cap on an own room (`watch_queue_own_room_cap`).
    if (error) throw error.code === '53400' ? new OwnRoomRefusal(OWN_QUEUE_FULL) : refused(error, 'YOUR QUEUE COULD NOT BE SAVED.');
  }

  async removeOwnEntries(roomId: string, _by: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await requireClient().from(QUEUE).delete().eq('room_id', roomId).in('id', ids);
    if (error) throw refused(error, 'YOUR QUEUE COULD NOT BE SAVED.');
  }

  /** The secret is kept where no request from the site can read it; only the database's own function hands it to its owner. */
  async ownRoomLink(refresh: boolean): Promise<string | null> {
    const { data, error } = await requireClient().rpc('watch_own_link', { refresh });
    if (error) throw refused(error, "YOUR ROOM'S LINK COULD NOT BE MADE.");
    return typeof data === 'string' ? data : null;
  }

  async joinByLink(secret: string): Promise<string | null> {
    const { data, error } = await requireClient().rpc('watch_join_link', { link: secret });
    // Only an answer says a link is dead: a request that failed says nothing about it.
    if (error) throw refused(error, 'THE ROOM COULD NOT BE REACHED.');
    return typeof data === 'string' ? data : null;
  }

  /** Through the database's own function, which checks the host or a crown and writes these three fields only. */
  async setChatOnDiscuss(roomId: string, on: boolean): Promise<void> {
    const { error } = await requireClient().rpc('watch_room_chat_on_discuss', { room: roomId, chat_on: on });
    if (error) throw refused(error, 'THE SWITCH DID NOT SAVE.');
  }

  async discussChat(query: DiscussQuery): Promise<DiscussLine[]> {
    const urls = query.urls.filter((url) => url.length > 0);
    if (query.webRef === null && query.mediaItemId === null && urls.length === 0) return [];
    const { data, error } = await requireClient().rpc('discuss_room_chat', { p_media_item_id: query.mediaItemId, p_web_ref: query.webRef, p_urls: urls.length === 0 ? null : urls });
    if (error) throw refused(error, 'THE ROOM CHAT COULD NOT BE READ.');
    // The database decides the names: a line from a private room reaches someone who was not in it already anonymised
    // (20261117023807_room_chat_private_anonymous.sql); nothing here hides or shows anything.
    type Row = { id: string; said_at: string; author_id: string | null; author_label: string; body: string; media_seconds: number | string; guest: boolean; private_room?: boolean | null; anonymous?: boolean | null };
    return ((data ?? []) as Row[]).map((row) => ({
      id: row.id,
      saidAt: row.said_at,
      authorId: row.author_id,
      authorLabel: row.author_label,
      body: row.body,
      mediaSeconds: Number(row.media_seconds) || 0,
      guest: row.guest === true,
      privateRoom: row.private_room === true,
      anonymous: row.anonymous === true,
    }));
  }

  async saveRoomSettings(input: RoomSettingsInput): Promise<void> {
    const { error } = await requireClient().rpc('watch_room_settings', { room: input.roomId, new_name: input.name, new_topic: input.topic, new_add_mode: input.addMode });
    if (error) throw refused(error, 'THE SETTINGS DID NOT SAVE.');
  }

  async playNow(input: PlayNowInput): Promise<WatchQueueEntry> {
    const refusal = queueRefusal(input.link);
    if (refusal !== null) throw new Error(refusal);
    const { data, error } = await requireClient()
      .from(QUEUE)
      .insert(linkRow(input.roomId, input.link, input.by, { position: input.position, played_at: new Date().toISOString(), play_index: input.playIndex }))
      .select(QUEUE_COLUMNS)
      .single<QueueRow>();
    if (error) throw refused(error, 'IT COULD NOT BE PLAYED IN THE ROOM.');
    await this.writePlayback(input.roomId, { currentEntryId: data.id, positionSeconds: 0, isPlaying: true });
    return toEntry(data);
  }

  async clearRoomQueue(roomId: string, by: string): Promise<void> {
    const client = requireClient();
    // The host's alone, as the mock says it: a room write anybody else makes matches no row (RLS) rather than failing,
    // so it is asked first, before anything is taken out.
    const marked = await client.from(ROOMS).update({ cleared_at: new Date().toISOString() }).eq('id', roomId).eq('host_id', by).select('id');
    if (marked.error) throw refused(marked.error, 'THE QUEUE COULD NOT BE CLEARED.');
    if ((marked.data ?? []).length === 0) throw new Error(NOT_ALLOWED);
    // A crown's to take out (RLS); the host without their crown only starts the window blank.
    const crowned = await client.from(CROWNS).select('user_id').eq('room_id', roomId).eq('user_id', by).limit(1);
    if (crowned.error) throw refused(crowned.error, 'THE QUEUE COULD NOT BE CLEARED.');
    if ((crowned.data ?? []).length > 0) {
      const { error } = await client.from(QUEUE).delete().eq('room_id', roomId).eq('in_queue', true).is('played_at', null);
      if (error) throw refused(error, 'THE QUEUE COULD NOT BE CLEARED.');
    }
  }

  async listLiveRooms(): Promise<LiveRoom[]> {
    const client = requireClient();
    // Quiet rooms are left to the list's own rule (`listedRooms`); past half an hour none is listed.
    const since = new Date(Date.now() - watchClockSkewMs() - MUSIC_ROOM_GONE_SECONDS * 1000).toISOString();
    const rooms = await client.from(ROOMS).select(ROOM_COLUMNS).is('ended_at', null).gte('updated_at', since).order('updated_at', { ascending: false }).limit(100);
    if (rooms.error) throw refused(rooms.error, 'THE ROOMS COULD NOT BE READ.');
    const found = (rooms.data as RoomRow[]).map(toRoom);
    const ids = found.flatMap((room) => (room.currentEntryId === null ? [] : [room.currentEntryId]));
    const entries = ids.length === 0 ? { data: [] as QueueRow[], error: null } : await client.from(QUEUE).select(QUEUE_COLUMNS).in('id', ids);
    if (entries.error) throw refused(entries.error, 'THE ROOMS COULD NOT BE READ.');
    const byId = new Map((entries.data as QueueRow[]).map((row) => [row.id, toEntry(row)]));
    return found.map((room) => ({ room, current: room.currentEntryId === null ? null : (byId.get(room.currentEntryId) ?? null) }));
  }

  subscribeLiveRooms(listener: () => void): () => void {
    const client = roomClient();
    if (client === null) return () => undefined;
    // Every host's heartbeat is a room write, every few seconds: the list is told at most once a few seconds.
    let waiting: ReturnType<typeof setTimeout> | null = null;
    const soon = () => {
      if (waiting !== null) return;
      waiting = setTimeout(() => {
        waiting = null;
        listener();
      }, LIVE_ROOMS_SETTLE_MS);
    };
    const channel = client
      .channel(`watch-rooms:${(channelSerial += 1)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: ROOMS }, soon)
      .subscribe();
    return () => {
      if (waiting !== null) clearTimeout(waiting);
      void client.removeChannel(channel);
    };
  }

  async attachThread(roomId: string, threadId: string): Promise<void> {
    const { error } = await requireClient().from(ROOMS).update({ forum_thread_id: threadId }).eq('id', roomId);
    if (error) throw refused(error, 'THE STREAM COULD NOT BE FILED.');
  }

  async writePlayback(roomId: string, patch: PlaybackPatch): Promise<void> {
    // Remembered before it is sent: its echo can come back before the answer (device-lead.ts).
    noteOwnPlayback(roomId, patch);
    const { error } = await requireClient()
      .from(ROOMS)
      .update({
        current_entry_id: patch.currentEntryId,
        position_seconds: Math.max(0, Math.round(patch.positionSeconds * 1000) / 1000),
        is_playing: patch.isPlaying,
      })
      .eq('id', roomId);
    if (error) throw refused(error, 'THE STREAM COULD NOT BE UPDATED.');
  }

  async pictureNext(roomId: string): Promise<boolean> {
    noteOwnPlayback(roomId, { currentEntryId: null, positionSeconds: 0, isPlaying: false });
    const { data, error } = await requireClient().rpc('watch_picture_next', { room: roomId });
    if (error) throw refused(error, 'THE PICTURE COULD NOT BE TAKEN OFF.');
    return data === true;
  }

  async startEntry(roomId: string, entryId: string, playIndex: number): Promise<void> {
    const client = requireClient();
    const marked = await client
      .from(QUEUE)
      .update({ played_at: new Date().toISOString(), play_index: playIndex })
      .eq('id', entryId)
      .eq('room_id', roomId)
      .is('played_at', null);
    if (marked.error) throw refused(marked.error, 'THE NEXT FILE COULD NOT START.');

    await this.writePlayback(roomId, { currentEntryId: entryId, positionSeconds: 0, isPlaying: true });
  }

  async handOver(roomId: string, toUserId: string): Promise<void> {
    const { error } = await requireClient().from(ROOMS).update({ host_id: toUserId }).eq('id', roomId);
    if (error) throw refused(error, 'THE STREAM COULD NOT BE HANDED OVER.');
  }

  async announceRoom(roomId: string, on: boolean, privacy: RoomPrivacy, password: string | null): Promise<void> {
    const { error } = await requireClient().rpc('watch_room_announce', { room: roomId, turn_on: on, new_privacy: privacy, new_password: password });
    if (error) throw error.code === '22023' ? new Error('THAT NEEDS A PASSWORD.') : await refusedBy(error, 'ONLY THE HOST CAN CHANGE THAT.');
  }

  async passOn(roomId: string, heirId: string): Promise<boolean> {
    const { data, error } = await requireClient().rpc('watch_room_pass_on', { room: roomId, heir: heirId });
    return error === null && data === true;
  }

  async takeOver(roomId: string, goneHostId: string): Promise<boolean> {
    const { data, error } = await requireClient().rpc('watch_take_over', { room: roomId, gone_host: goneHostId });
    return error === null && data === true;
  }

  async endRoom(roomId: string): Promise<void> {
    const { error } = await requireClient().from(ROOMS).update({ is_playing: false, ended_at: new Date().toISOString() }).eq('id', roomId);
    if (error) throw refused(error, 'THE STREAM COULD NOT BE ENDED.');
  }

  async closeStale(roomId: string): Promise<boolean> {
    const { data, error } = await requireClient().rpc('watch_close_stale', { room: roomId });
    return error === null && data === true;
  }

  async addToQueue(input: AddToQueueInput): Promise<WatchQueueEntry> {
    const refusal = input.link === undefined ? null : queueRefusal(input.link);
    if (refusal !== null) throw new Error(refusal);
    const { data, error } = await requireClient()
      .from(QUEUE)
      .insert({
        room_id: input.roomId,
        media_item_id: input.mediaItemId ?? null,
        source_url: input.link?.url ?? null,
        source_kind: input.link?.kind ?? null,
        source_title: input.link?.title ?? null,
        added_by: input.addedBy,
        position: input.position,
        in_queue: input.inQueue === true,
        // The MEDIA or KINO result it came from, for its DISCUSS page (SPEC-room-chat-discuss.md).
        web_ref: input.link !== undefined && typeof input.webRef === 'string' ? input.webRef.slice(0, 300) : null,
      })
      .select(QUEUE_COLUMNS)
      .single<QueueRow>();
    if (error) throw refused(error, 'THE FILE COULD NOT BE ADDED.');
    return toEntry(data);
  }

  async addSeriesToQueue(input: AddSeriesInput): Promise<WatchQueueEntry[]> {
    for (const link of input.links) {
      const refusal = queueRefusal(link);
      if (refusal !== null) throw new Error(refusal);
    }
    const title = input.seriesTitle.replace(/\s+/g, ' ').trim().slice(0, 200).trim();
    if (input.links.length === 0 || title.length === 0) throw new Error('NOTHING TICKED.');
    const client = requireClient();
    // The block's id is made here, so every batch of one add names the same series.
    const seriesId = crypto.randomUUID();
    const rows = input.links.map((link, index) => ({
      room_id: input.roomId,
      source_url: link.url,
      source_kind: link.kind,
      source_title: link.title,
      series_id: seriesId,
      series_title: title,
      series_episode: index + 1,
      added_by: input.addedBy,
      position: input.position,
      in_queue: input.inQueue === true,
    }));
    const written: WatchQueueEntry[] = [];
    for (let at = 0; at < rows.length; at += QUEUE_PAGE) {
      const { data, error } = await client.from(QUEUE).insert(rows.slice(at, at + QUEUE_PAGE)).select(QUEUE_COLUMNS);
      if (error) {
        // Nothing half added: the batches already written go again.
        if (written.length > 0) await client.from(QUEUE).delete().eq('series_id', seriesId).is('played_at', null);
        throw refused(error, 'THE SERIES COULD NOT BE ADDED.');
      }
      written.push(...((data ?? []) as QueueRow[]).map(toEntry));
    }
    return written;
  }

  /** Whether a series still has an episode that has not played (so a write that reached none of it was refused). */
  private async seriesUnplayed(seriesId: string): Promise<boolean> {
    const { data, error } = await requireClient().from(QUEUE).select('id').eq('series_id', seriesId).is('played_at', null).limit(1);
    return error !== null || (data ?? []).length > 0;
  }

  async removeSeries(seriesId: string): Promise<void> {
    const { data, error } = await requireClient().from(QUEUE).delete().eq('series_id', seriesId).is('played_at', null).select('id');
    if (error) throw refused(error, 'THE SERIES COULD NOT BE TAKEN OUT.');
    // None back: refused, or every episode played a moment ago. Only a refusal leaves one unplayed.
    if ((data ?? []).length === 0 && (await this.seriesUnplayed(seriesId))) throw new Error(NOT_ALLOWED);
  }

  // A row the rules hide from a write is left alone without an error, so each write asks for its rows back:
  // none back is a refusal (`by` is the mock's; the database knows who asks).
  async removeFromQueue(entryId: string): Promise<void> {
    const { data, error } = await requireClient().from(QUEUE).delete().eq('id', entryId).is('played_at', null).select('id');
    if (error) throw refused(error, 'THE FILE COULD NOT BE TAKEN OUT.');
    if ((data ?? []).length === 0) throw new Error(NOT_ALLOWED);
  }

  async reorderQueue(moves: QueueMove[]): Promise<void> {
    const client = requireClient();
    const results = await Promise.all(
      moves.map((move) => {
        const update = client.from(QUEUE).update(move.pull === true ? { position: move.position, in_queue: true } : { position: move.position });
        // A series move is one write for every episode of that add not yet played.
        return (move.series === true ? update.eq('series_id', move.id).is('played_at', null) : update.eq('id', move.id)).select('id');
      }),
    );
    const failed = results.find((result) => result.error !== null);
    if (failed !== undefined) throw refused(failed.error, 'THE QUEUE COULD NOT BE REORDERED.');
    for (const [index, result] of results.entries()) {
      if ((result.data ?? []).length > 0) continue;
      // A series whose last queued episode started a moment ago has nothing left to move: not a refusal.
      const move = moves[index];
      if (move.series === true && !(await this.seriesUnplayed(move.id))) continue;
      throw new Error(NOT_ALLOWED);
    }
  }

  async setCrown(roomId: string, userId: string, crowned: boolean, by: string): Promise<WatchCrown | null> {
    const client = requireClient();
    if (!crowned) {
      const { error } = await client.from(CROWNS).delete().eq('room_id', roomId).eq('user_id', userId);
      if (error) throw refused(error, 'THE CROWN COULD NOT BE TAKEN.');
      return null;
    }
    const { data, error } = await client.from(CROWNS).insert({ room_id: roomId, user_id: userId, given_by: by }).select(CROWN_COLUMNS).single<CrownRow>();
    // Already crowned (two presses, or the host's own at GO LIVE): the crown they hold is the answer.
    if (error?.code === '23505') return { roomId, userId, givenBy: by, givenAt: new Date().toISOString() };
    if (error) throw refused(error, 'THE CROWN COULD NOT BE GIVEN.');
    return toCrown(data);
  }

  async sendMessage(input: SendMessageInput): Promise<WatchMessage> {
    const body = input.body.trim().slice(0, 500);
    if (body.length === 0) throw new Error('SAY SOMETHING FIRST.');

    const { data, error } = await requireClient()
      .from(MESSAGES)
      .insert({
        room_id: input.roomId,
        queue_entry_id: input.queueEntryId,
        media_item_id: input.mediaItemId,
        author_id: input.author.id,
        author_label: input.author.label.slice(0, 80) || 'Unknown',
        body,
        media_seconds: Math.max(0, Math.round(input.mediaSeconds * 10) / 10),
      })
      .select(MESSAGE_COLUMNS)
      .single<MessageRow>();
    // The database's own words for a guest's line (20261106194444_guests_in_streams.sql).
    if (error?.code === 'GT401') throw new Error('PICK A NAME FIRST.');
    if (error?.code === 'GT415') throw new Error('PICTURES NEED AN ACCOUNT.');
    if (error?.code === 'GT429') throw new Error('SLOW DOWN. TRY AGAIN IN A MOMENT.');
    if (error) throw refused(error, 'THE MESSAGE WAS NOT SENT.');
    return toMessage(data);
  }

  async deleteMessage(messageId: string): Promise<void> {
    const { error } = await requireClient().from(MESSAGES).delete().eq('id', messageId);
    if (error) throw refused(error, 'THE MESSAGE COULD NOT BE DELETED.');
  }

  async listStreamFolds(mediaItemIds: string[]): Promise<Record<string, StreamFold[]>> {
    if (mediaItemIds.length === 0) return {};
    const client = requireClient();

    const plays = await client
      .from(QUEUE)
      .select('room_id, media_item_id')
      .in('media_item_id', mediaItemIds)
      .not('played_at', 'is', null)
      .order('played_at', { ascending: false })
      .limit(FOLD_ROOM_LIMIT * 4);
    if (plays.error) throw new Error('THE STREAM CHAT COULD NOT BE READ.');

    const playRows = (plays.data ?? []) as { room_id: string; media_item_id: string }[];
    const roomIds = [...new Set(playRows.map((row) => row.room_id))].slice(0, FOLD_ROOM_LIMIT);
    if (roomIds.length === 0) return {};

    const [rooms, messages] = await Promise.all([
      client.from(ROOMS).select(ROOM_COLUMNS).in('id', roomIds),
      client.from(MESSAGES).select(MESSAGE_COLUMNS).in('room_id', roomIds).in('media_item_id', mediaItemIds).order('created_at', { ascending: false }).limit(5000),
    ]);
    if (rooms.error || messages.error) throw new Error('THE STREAM CHAT COULD NOT BE READ.');

    const roomById = new Map(((rooms.data ?? []) as RoomRow[]).map((row) => [row.id, toRoom(row)]));
    // Read newest first so a limit drops the oldest lines; drawn oldest first.
    const said = ((messages.data ?? []) as MessageRow[]).map(toMessage).reverse();
    const out: Record<string, StreamFold[]> = {};

    for (const mediaId of mediaItemIds) {
      const ids = new Set(playRows.filter((row) => row.media_item_id === mediaId).map((row) => row.room_id));
      const folds = [...ids]
        .flatMap((id) => {
          const room = roomById.get(id);
          return room === undefined ? [] : [room];
        })
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .map((room) => ({ room, messages: said.filter((message) => message.roomId === room.id && message.mediaItemId === mediaId) }));
      if (folds.length > 0) out[mediaId] = folds;
    }

    return out;
  }

  subscribeRoom(roomId: string, onChange: (change: RoomChange) => void): () => void {
    const client = roomClient();
    if (client === null) return () => undefined;

    let reread: ReturnType<typeof setTimeout> | null = null;
    let deletes = 0;
    const settle = () => {
      if (reread !== null) clearTimeout(reread);
      reread = setTimeout(() => {
        reread = null;
        deletes = 0;
        onChange({ kind: 'refresh' });
      }, BURST_REREAD_MS);
    };
    const queueRow = (row: QueueRow) => {
      onChange({ kind: 'entry', entry: toEntry(row) });
      if (typeof row.series_id === 'string') settle();
    };

    // Joined again each time the database drops it (R1201-29, ./rejoin.ts): before, a dropped line was the end of it and the room
    // heard nothing more until reloaded.
    const line = () => client
      .channel(`watch-db:${roomId}:${(channelSerial += 1)}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: ROOMS, filter: `id=eq.${roomId}` }, (payload) => {
        onChange({ kind: 'room', room: toRoom(payload.new as RoomRow) });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: QUEUE, filter: `room_id=eq.${roomId}` }, (payload) => queueRow(payload.new as QueueRow))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: QUEUE, filter: `room_id=eq.${roomId}` }, (payload) => queueRow(payload.new as QueueRow))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: MESSAGES, filter: `room_id=eq.${roomId}` }, (payload) => {
        onChange({ kind: 'message', message: toMessage(payload.new as MessageRow) });
      })
      // Deletes cannot be filtered by column, and carry only the id: the receiver drops it if it has it.
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: QUEUE }, (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (typeof id === 'string') onChange({ kind: 'removed', table: 'queue', id });
        // Only the id comes, so a series taken out is told by its burst: two or more at once, read again after.
        deletes += 1;
        if (deletes >= 2) settle();
        else if (reread === null) setTimeout(() => (deletes = Math.max(0, deletes - 1)), BURST_REREAD_MS);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: MESSAGES }, (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (typeof id === 'string') onChange({ kind: 'removed', table: 'messages', id });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: CROWNS, filter: `room_id=eq.${roomId}` }, (payload) => {
        onChange({ kind: 'crown', crown: toCrown(payload.new as CrownRow) });
      })
      // A crown's key is the room and the person, so its delete says which room it was in.
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: CROWNS }, (payload) => {
        const old = payload.old as { room_id?: string; user_id?: string };
        if (old.room_id === roomId && typeof old.user_id === 'string') onChange({ kind: 'uncrowned', userId: old.user_id });
      });
    const stop = keepJoined(client, line, (status) => {
      // A (re)join may have missed writes: read the room again.
      if (status === 'SUBSCRIBED') onChange({ kind: 'refresh' });
    });

    return () => {
      if (reread !== null) clearTimeout(reread);
      stop();
    };
  }

  subscribeStreamActivity(listener: () => void): () => void {
    const client = roomClient();
    if (client === null) return () => undefined;

    // Plays and lines of chat, not the rooms: a live room is written every few seconds.
    const channel = client
      .channel(`watch-db-activity:${(channelSerial += 1)}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: QUEUE }, () => listener())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: MESSAGES }, () => listener())
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: MESSAGES }, () => listener())
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }

  joinRoom(roomId: string, me: Omit<WatchMember, 'joinedAt'>, onMembers: (members: WatchMember[]) => void): RoomMembership {
    const client = roomClient();
    const self: WatchMember = { ...me, joinedAt: Date.now() };
    if (client === null) {
      onMembers([self]);
      return { leave: () => undefined };
    }

    let left = false;
    let channel: RealtimeChannel | null = null;
    const topic = `watch:${roomId}`;
    let subscribed = false;
    let heardMembers = '';
    // A failed join's next try, and how many have failed in a row (see the subscribe below).
    let retry: ReturnType<typeof setTimeout> | null = null;
    let tries = 0;
    /**
     * This channel's presence calls, kept under Realtime's limit (`./presence-pace.ts`): past five in half a minute the
     * server shuts the channel, and this tab drops off everybody's list of watchers, its companion with it.
     */
    let pace: PresencePace | null = null;
    const presencePayload = () => ({
      user_id: self.userId,
      guest_id: self.guestId ?? null,
      name: self.name,
      joined_at: self.joinedAt,
      // This tab's companion, re-said only when it changes (SPEC-companion.md); null while it is off or a guest's.
      companion: self.userId === null ? null : companionOutState(),
    });
    /** Says this tab's presence on the channel it is in, by the pace, and as it stands when the pace sends it. */
    const sayPresence = () => {
      const current = channel;
      if (left || !subscribed || current === null || pace === null) return;
      pace.say(() => {
        if (left || channel !== current) return;
        void current.track(presencePayload()).catch(() => undefined);
      });
    };
    const offCompanion = subscribeToCompanionOut(() => {
      if (self.userId === null) return;
      sayPresence();
    });

    // Presence is per topic, so this channel cannot take a fresh name: a leave still in flight for the same
    // topic (a remount, guest -> signed in) is waited for, because the client hands back a channel that is
    // still in its list, and re-using one on its way out throws or never joins.
    const join = () => {
      if (left) return;
      // Private: while the room is live, and open to a signed-out watcher until private rooms exist
      // (20261105124800_presence_table_and_private_wires.sql).
      const joined = client.channel(topic, { config: { presence: { key: self.key }, private: true } });
      channel = joined;
      // The server counts each joined channel afresh.
      pace?.stop();
      pace = presencePace();
      joined.on('presence', { event: 'sync' }, () => {
      if (left) return;
      const members: WatchMember[] = [];
      const companions: RoomCompanion[] = [];
      for (const [key, metas] of Object.entries(joined.presenceState())) {
        const meta = metas[0] as { user_id?: unknown; guest_id?: unknown; name?: unknown; joined_at?: unknown; companion?: unknown } | undefined;
        if (meta === undefined) continue;
        const member: WatchMember = {
          key,
          userId: typeof meta.user_id === 'string' ? meta.user_id : null,
          guestId: typeof meta.guest_id === 'string' ? meta.guest_id : null,
          name: typeof meta.name === 'string' ? meta.name : '',
          joinedAt: typeof meta.joined_at === 'number' ? meta.joined_at : Date.now(),
        };
        members.push(member);
        // A companion is an account's (SPEC-companion.md): a guest's presence never carries one that is drawn, and your own
        // other tabs' companions are yours, already walking here.
        const wire = key === self.key || member.userId === null || member.userId === self.userId ? null : parseCompanionWire(meta.companion);
        if (wire !== null && member.userId !== null) companions.push({ key, userId: member.userId, name: member.name, joinedAt: member.joinedAt, wire });
      }
      if (!members.some((member) => member.key === self.key)) members.push(self);
      setRoomCompanions(companions);
      // A companion re-saying where it walks is a sync too: the room's own list is told only when who is here changes.
      const said = membersSignature(members);
      if (said === heardMembers) return;
      heardMembers = said;
      onMembers(members);
      });
      joined.subscribe((status) => {
        if (left || channel !== joined) return;
        if (status === 'SUBSCRIBED') {
          subscribed = true;
          tries = 0;
          sayPresence();
          return;
        }
        // A join that fails is tried again (Luke, 2026-11-13: two people in one room each heard only themselves). Until
        // now a refused or timed-out join was the end of it, and the room heard only this tab for good. The usual cause
        // is a sign-in that went stale while the tab slept, so a fresh one is asked for first. Waits 2 s, 4 s, 8 s...,
        // at most 30 s apart, for as long as the room is open here.
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          subscribed = false;
          if (retry !== null) return;
          const wait = Math.min(30_000, 2_000 * 2 ** tries);
          tries += 1;
          retry = setTimeout(() => {
            retry = null;
            if (left) return;
            void Promise.resolve(client.auth.getSession())
              .then(() => client.realtime.setAuth())
              .catch(() => undefined)
              .finally(() => {
                if (left || channel !== joined) return;
                channel = null;
                void Promise.resolve(client.removeChannel(joined))
                  .catch(() => undefined)
                  .then(join);
              });
          }, wait);
        }
      });
    };

    // The join is stamped by the database's clock (`watch_now`), not this machine's: "here longest" decides
    // who hosts next, and a slow clock must not jump the queue. A failed ask falls back to this clock
    // corrected by the skew read off the room's own writes.
    const stamped = Promise.resolve(client.rpc('watch_now'))
      .then(({ data, error }) => {
        const at = error === null && typeof data === 'string' ? Date.parse(data) : Number.NaN;
        self.joinedAt = Number.isFinite(at) ? at : Date.now() - watchClockSkewMs();
      })
      .catch(() => {
        self.joinedAt = Date.now() - watchClockSkewMs();
      });
    void Promise.all([leavingTopics.get(topic), stamped]).then(join);
    onMembers([self]);

    return {
      leave: () => {
        if (left) return;
        left = true;
        if (retry !== null) clearTimeout(retry);
        pace?.stop();
        offCompanion();
        setRoomCompanions([]);
        if (channel === null) return;
        const removal = client
          .removeChannel(channel)
          .catch(() => undefined)
          .finally(() => {
            if (leavingTopics.get(topic) === removal) leavingTopics.delete(topic);
          });
        leavingTopics.set(topic, removal);
      },
    };
  }

  subscribeWatching(listener: (watching: WatchingMap | null) => void): () => void {
    watchingListeners.add(listener);
    openWatchingChannel();
    listener(watchingView());

    return () => {
      watchingListeners.delete(listener);
      if (watchingListeners.size === 0) scheduleWatchingClose();
    };
  }

  setWatching(entry: WatchingEntry | null): void {
    const was = watchingTracked;
    watchingTracked = entry;

    const told = entry !== null && entry.unlisted !== true;
    // Taken back by the pace, as every call on this channel is.
    if (!told && was !== null && was.unlisted !== true) sayWatching();
    emitWatching(watchingSnapshot);

    if (entry === null) {
      if (watchingListeners.size === 0) scheduleWatchingClose();
      return;
    }

    openWatchingChannel();
    if (told) sayWatching();
  }

  joinOwnDevices(userId: string, onMessage: (message: OwnDeviceMessage) => void): OwnDeviceLine {
    // An account's own: the room's connection is the account's whenever one is signed in (the room only asks for an account).
    const client = roomClient();
    if (client === null) return { send: () => undefined, leave: () => undefined };
    const topic = ownDevicesTopic(userId);
    let line = ownLines.get(topic);
    if (line === undefined) {
      const made: OwnLine = { channel: null, listeners: new Set() };
      line = made;
      ownLines.set(topic, made);
      // A line of the same name still on its way out (a quick close and reopen) is let go first, as the canvas's is: the client
      // would hand that one back.
      const stale = client.getChannels().filter((held) => held.topic === `realtime:${topic}`);
      void Promise.all(stale.map((held) => client.removeChannel(held))).then(() => {
        if (ownLines.get(topic) !== made) return;
        // Private: only this account hears it or sends on it (the realtime.messages rules in *_own_device_line.sql).
        const channel = client.channel(topic, { config: { broadcast: { self: false }, private: true } });
        channel.on('broadcast', { event: 'own' }, ({ payload }) => {
          const message = readOwnDeviceMessage(payload);
          if (message !== null) for (const listener of made.listeners) listener(message);
        });
        channel.subscribe();
        made.channel = channel;
      });
    }
    const held = line;
    held.listeners.add(onMessage);
    return {
      send: (message) => {
        if (held.channel !== null) void held.channel.send({ type: 'broadcast', event: 'own', payload: message });
      },
      leave: () => {
        held.listeners.delete(onMessage);
        if (held.listeners.size > 0 || ownLines.get(topic) !== held) return;
        ownLines.delete(topic);
        if (held.channel !== null) void client.removeChannel(held.channel);
      },
    };
  }
}

/** The account's own line, one per tab however many rooms ask for it (`joinOwnDevices`). */
type OwnLine = { channel: RealtimeChannel | null; listeners: Set<(message: OwnDeviceMessage) => void> };
const ownLines = new Map<string, OwnLine>();

let supabaseWatchRepository: SupabaseWatchRepository | null = null;

export function getSupabaseWatchRepository(): WatchRepository {
  if (supabaseWatchRepository === null) supabaseWatchRepository = new SupabaseWatchRepository();
  return supabaseWatchRepository;
}
