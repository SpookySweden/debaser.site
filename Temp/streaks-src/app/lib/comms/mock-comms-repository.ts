import { createLocalId } from '../forum/ids';
import { groupThreadId, lastMessage, sortThreadsNewestFirst, threadIdFor, validateMessage } from './threads';
import type { CommsMessage, CommsRepository, CommsThread, CreateGroupInput, SendMessageInput } from './types';
import { isGroupOwner, nextGroupOwner, openedThread } from './threads';
import { MAX_GROUP_MEMBERS, MAX_GROUP_NAME_LENGTH } from './types';

/**
 * Comms storage used while Supabase is not wired up.
 *
 * Everything lives in localStorage next to the board's rows and the profiles, so
 * a conversation survives navigation and reloads. `subscribe` mimics the Supabase
 * channel: every write pushes a fresh snapshot to all listeners.
 *
 * Two honest limits, both of which Supabase Realtime removes:
 *
 *   1. this store is per browser, so two accounts only ever talk to each other
 *      here if they are both accounts of this browser, one signed in at a time;
 *   2. another tab of this browser hears a write through the browser's `storage`
 *      event (below), which carries no more than the stored threads.
 *
 * `listThreads` filters to the signed-in account, which is the same rule the RLS
 * policies enforce on the real thing. Group conversations are the same shape as
 * direct ones here: `participants` holds the members either way, so one screen reads
 * both (`kind` says which it is).
 */

// v2: threads carry `kind` and `name` now. The versioned key is what keeps a payload
// written by the older build from being read as if it had them.
const STORAGE_KEY = 'debaser.comms.mock.v2';
const STORAGE_VERSION = 2;

type PersistedState = {
  version: number;
  threads: CommsThread[];
};

type Listener = (threads: CommsThread[]) => void;

let state: CommsThread[] | null = null;
const listeners = new Set<Listener>();

/**
 * Test-only: how long a send takes in this store, so a drive can see what shows before the store
 * answers (R1130-52). Zero unless NEXT_PUBLIC_MOCK_DELAY_MS is set when a local dev server starts; it
 * is in no committed .env file. Read only in the mock stores, never in a Supabase store or a component
 * (Temp/check-kept.cjs).
 */
const MOCK_DELAY_MS = Math.max(0, Number(process.env.NEXT_PUBLIC_MOCK_DELAY_MS ?? 0) || 0);

/**
 * Test-only, this browser store only: `fail` refuses every send; `lose` takes it and never hands it
 * back by any road, as a row whose realtime event and poll both go missing; `stored-lost` files it
 * quietly and then fails, as a send whose answer was lost on the way back; `refuse-id` refuses it as a
 * duplicate id without filing it. Set by
 * scripts/drive-comms-send.cjs in localStorage; nothing else writes it.
 */
const SEND_KNOB_KEY = 'debaser.comms.mock.send-test';

type MockSendKnob = 'fail' | 'lose' | 'stored-lost' | 'refuse-id';

function mockSendKnob(): MockSendKnob | null {
  if (!hasStorage()) return null;
  try {
    const value = window.localStorage.getItem(SEND_KNOB_KEY);
    return value === 'fail' || value === 'lose' || value === 'stored-lost' || value === 'refuse-id' ? value : null;
  } catch {
    return null;
  }
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function isMessageShaped(value: unknown): value is CommsMessage {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Partial<CommsMessage>;

  return (
    typeof row.id === 'string' &&
    typeof row.threadId === 'string' &&
    typeof row.authorId === 'string' &&
    typeof row.body === 'string' &&
    typeof row.createdAt === 'string'
  );
}

function isThreadShaped(value: unknown): value is CommsThread {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Partial<CommsThread>;

  return (
    typeof row.id === 'string' &&
    Array.isArray(row.participants) &&
    // A dm is a pair; a group is as small as its creator and as large as its limit.
    row.participants.length >= 1 &&
    (row.kind === 'dm' || row.kind === 'group') &&
    typeof row.name === 'string' &&
    typeof row.createdAt === 'string' &&
    typeof row.updatedAt === 'string' &&
    Array.isArray(row.messages)
  );
}

/** Defensive read: an older or hand-edited payload still loads. */
function loadThreads(): CommsThread[] {
  if (!hasStorage()) return [];

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null || raw.length === 0) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return [];

    const candidate = parsed as Partial<PersistedState>;
    if (!Array.isArray(candidate.threads)) return [];

    return candidate.threads.filter(isThreadShaped).map((thread) => ({
      ...thread,
      participants: thread.participants.map(String),
      messages: thread.messages.filter(isMessageShaped),
      readAt: typeof thread.readAt === 'object' && thread.readAt !== null ? thread.readAt : {},
    }));
  } catch {
    return [];
  }
}

function ensureState(): CommsThread[] {
  if (state === null) state = loadThreads();
  return state;
}

function snapshot(): CommsThread[] {
  return sortThreadsNewestFirst(ensureState());
}

function persist(): void {
  if (!hasStorage()) return;

  const payload: PersistedState = { version: STORAGE_VERSION, threads: ensureState() };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage disabled or full: comms keeps working in memory.
  }
}

function notify(): void {
  const all = snapshot();
  for (const listener of listeners) listener(all);
}

function commit(threads: CommsThread[]): void {
  state = threads;
  persist();
  notify();
}

// A write by another tab of this browser (the same accounts, one signed in at a time) reaches this one as the
// browser's `storage` event: read the store again and tell every listener, as a write here does. This is how the
// phone's comms line (step 8c) is driven: a second page of the drive files a message (scripts/drive-phone-comms.cjs).
if (hasStorage()) {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    state = loadThreads();
    notify();
  });
}


class MockCommsRepository implements CommsRepository {
  readonly source = 'mock' as const;

  async listThreads(userId: string): Promise<CommsThread[]> {
    return snapshot().filter((thread) => thread.participants.includes(userId));
  }

  async openThread(userId: string, otherId: string): Promise<CommsThread> {
    if (userId === otherId) throw new Error('AN ACCOUNT CANNOT MESSAGE ITSELF.');

    const threads = ensureState();
    const id = threadIdFor(userId, otherId);
    const existing = threads.find((thread) => thread.id === id);
    if (existing !== undefined) return existing;

    const createdAt = new Date().toISOString();
    const thread: CommsThread = {
      id,
      participants: [userId, otherId].sort(),
      kind: 'dm',
      name: '',
      // A dm has no owner: it belongs to both sides equally, and either may clear it.
      ownerId: null,
      createdAt,
      updatedAt: createdAt,
      messages: [],
      // An empty conversation has been "read" by both sides by definition.
      readAt: { [userId]: createdAt, [otherId]: createdAt },
    };

    commit([...threads, thread]);
    return thread;
  }

  /**
   * Opens a group: a name, any number of accounts, and nobody waiting on an invite.
   *
   * The mock has no membership table to keep in step - a thread's `participants` are
   * its members, for both kinds - so a group is simply a thread of `kind: 'group'`
   * with its own minted id, and adding somebody later is one array append.
   */
  async createGroup(input: CreateGroupInput): Promise<CommsThread> {
    const name = input.name.trim();
    if (name.length === 0) throw new Error('A GROUP NEEDS A NAME.');
    if (name.length > MAX_GROUP_NAME_LENGTH) {
      throw new Error(`GROUP NAMES ARE ${MAX_GROUP_NAME_LENGTH} CHARACTERS OR FEWER.`);
    }

    const members = [...new Set([input.creatorId, ...input.memberIds])].sort();
    if (members.length > MAX_GROUP_MEMBERS) {
      throw new Error(`A GROUP HOLDS ${MAX_GROUP_MEMBERS} ACCOUNTS OR FEWER.`);
    }

    const createdAt = new Date().toISOString();
    const thread: CommsThread = {
      id: groupThreadId(),
      participants: members,
      kind: 'group',
      name,
      // Whoever opened it owns it, and only they may rename it or hand it on.
      ownerId: input.creatorId,
      createdAt,
      updatedAt: createdAt,
      messages: [],
      readAt: Object.fromEntries(members.map((id) => [id, createdAt])),
    };

    commit([...ensureState(), thread]);
    return thread;
  }

  async addMember(threadId: string, userId: string, actorId?: string): Promise<CommsThread> {
    const threads = ensureState();
    const thread = threads.find((item) => item.id === threadId);
    if (thread === undefined) throw new Error('THAT CONVERSATION IS NOT HERE YET.');
    if (thread.kind !== 'group') throw new Error('ONLY A GROUP TAKES NEW MEMBERS.');
    if (thread.participants.includes(userId)) return thread;

    // Adding yourself is how a group's creator gets into the group they just opened, and
    // nothing else: anybody else in it may add somebody, but not add themselves to a room
    // they were never invited to.
    if (actorId !== undefined && userId === actorId && !openedThread(thread, actorId)) {
      throw new Error('ONLY THE ACCOUNT THAT OPENED A GROUP CAN ADD ITSELF.');
    }

    if (thread.participants.length >= MAX_GROUP_MEMBERS) {
      throw new Error(`A GROUP HOLDS ${MAX_GROUP_MEMBERS} ACCOUNTS OR FEWER.`);
    }

    const next: CommsThread = { ...thread, participants: [...thread.participants, userId].sort() };
    commit(threads.map((item) => (item.id === threadId ? next : item)));

    return next;
  }

  /**
   * The owner's four, enforced in the browser as they are in the database.
   *
   * The mock keeps a thread's `ownerId` the same way the project keeps `created_by`, and holds
   * the same line: only the owner renames, hands over or removes; anybody may leave; the owner
   * leaving passes the group to the next member, and the last member out takes it with them.
   * `actorId` is the account asking, because the mock has no session to ask.
   */
  private groupFor(threadId: string, actorId: string | undefined): CommsThread {
    const thread = ensureState().find((item) => item.id === threadId);

    if (thread === undefined) throw new Error('THAT GROUP IS NOT HERE YET.');
    if (thread.kind !== 'group') throw new Error('THAT IS NOT A GROUP.');
    if (actorId === undefined) throw new Error('AN ACCOUNT HAS TO BE SIGNED IN TO CHANGE A GROUP.');
    if (!thread.participants.includes(actorId)) throw new Error('YOU ARE NOT IN THIS GROUP.');

    return thread;
  }

  private requireOwner(thread: CommsThread, actorId: string): void {
    if (!isGroupOwner(thread, actorId)) throw new Error('ONLY THE OWNER MAY CHANGE THIS GROUP.');
  }

  async renameGroup(threadId: string, name: string, actorId?: string): Promise<CommsThread> {
    const thread = this.groupFor(threadId, actorId);
    this.requireOwner(thread, actorId as string);

    const trimmed = name.trim();
    if (trimmed.length === 0) throw new Error('A GROUP NEEDS A NAME.');
    if (trimmed.length > MAX_GROUP_NAME_LENGTH) {
      throw new Error(`GROUP NAMES ARE ${MAX_GROUP_NAME_LENGTH} CHARACTERS OR FEWER.`);
    }

    return this.replace({ ...thread, name: trimmed, updatedAt: new Date().toISOString() });
  }

  async transferGroupOwnership(threadId: string, toUserId: string, actorId?: string): Promise<CommsThread> {
    const thread = this.groupFor(threadId, actorId);
    this.requireOwner(thread, actorId as string);

    if (!thread.participants.includes(toUserId)) throw new Error('A GROUP CAN ONLY BE HANDED TO SOMEBODY IN IT.');

    return this.replace({ ...thread, ownerId: toUserId, updatedAt: new Date().toISOString() });
  }

  async removeMember(threadId: string, userId: string, actorId?: string): Promise<CommsThread> {
    const thread = this.groupFor(threadId, actorId);

    // Taking yourself out is leaving, which anybody may do.
    if (userId === actorId) {
      const left = await this.leaveGroup(threadId, actorId);
      if (left === null) throw new Error('THE GROUP IS GONE.');
      return left;
    }

    this.requireOwner(thread, actorId as string);

    return this.replace({
      ...thread,
      participants: thread.participants.filter((id) => id !== userId),
      updatedAt: new Date().toISOString(),
    });
  }

  async leaveGroup(threadId: string, actorId?: string): Promise<CommsThread | null> {
    const thread = this.groupFor(threadId, actorId as string);
    const remaining = thread.participants.filter((id) => id !== actorId);

    // The last one out closes the group: nobody could read it after this anyway.
    if (remaining.length === 0) {
      commit(ensureState().filter((item) => item.id !== threadId));
      return null;
    }

    return this.replace({
      ...thread,
      participants: remaining,
      ownerId: isGroupOwner(thread, actorId ?? null)
        ? nextGroupOwner(thread.participants, actorId as string)
        : thread.ownerId,
      updatedAt: new Date().toISOString(),
    });
  }

  /** One changed thread, written back and handed to the caller. */
  private replace(next: CommsThread): CommsThread {
    commit(ensureState().map((item) => (item.id === next.id ? next : item)));
    return next;
  }

  async sendMessage(input: SendMessageInput): Promise<void> {
    const problem = validateMessage(input.body);
    if (problem !== undefined) throw new Error(problem);

    if (MOCK_DELAY_MS > 0) await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    const knob = mockSendKnob();
    if (knob === 'fail') throw new Error('THE COMMS STORE DID NOT ANSWER.');

    const thread =
      input.threadId === undefined
        ? await this.openThread(input.authorId, input.recipientId)
        : ensureState().find((item) => item.id === input.threadId);

    if (thread === undefined) throw new Error('THAT CONVERSATION IS NOT HERE YET.');

    // An id already filed is refused, as the database's primary key refuses it.
    if (
      knob === 'refuse-id' ||
      (input.id !== undefined && ensureState().some((item) => item.messages.some((message) => message.id === input.id)))
    ) {
      throw new Error('DUPLICATE KEY VALUE VIOLATES UNIQUE CONSTRAINT "COMMS_MESSAGES_PKEY"');
    }
    // Stored but never heard: the copy does not come back by any road (drive step C4).
    if (knob === 'lose') return;

    const createdAt = new Date().toISOString();
    const message: CommsMessage = {
      id: input.id ?? createLocalId('message'),
      threadId: thread.id,
      authorId: input.authorId,
      authorName: input.authorName,
      body: input.body.trim(),
      createdAt,
      // Carried through untouched, so a thread stored in this browser reads exactly like one stored in
      // Supabase - which is the whole point of keeping the event on the message rather than in a side
      // table only one of the two stores has.
      ...(input.event === undefined ? {} : { event: input.event }),
    };

    const next: CommsThread = {
      ...thread,
      messages: [...thread.messages, message],
      updatedAt: createdAt,
      // Writing is reading: the sender's own marker moves with the message.
      readAt: { ...thread.readAt, [input.authorId]: createdAt },
    };

    const threads = ensureState().map((item) => (item.id === thread.id ? next : item));
    if (knob === 'stored-lost') {
      // Filed, but nobody is told and the sender hears an error (drive step C5).
      state = threads;
      persist();
      throw new Error('THE ANSWER WAS LOST ON THE WAY BACK.');
    }
    commit(threads);
  }

  async markRead(userId: string, threadId: string): Promise<CommsThread> {
    const threads = ensureState();
    const thread = threads.find((item) => item.id === threadId);
    if (thread === undefined) throw new Error('THAT CONVERSATION IS NOT HERE YET.');

    const stamp = lastMessage(thread)?.createdAt ?? thread.createdAt;
    // Already read: no write, so this can never loop through the subscription.
    if (thread.readAt[userId] === stamp) return thread;

    const next: CommsThread = { ...thread, readAt: { ...thread.readAt, [userId]: stamp } };
    commit(threads.map((item) => (item.id === threadId ? next : item)));
    return next;
  }

  subscribe(listener: Listener): () => void {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  async clearLocalThreads(): Promise<void> {
    if (hasStorage()) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Nothing to clean up.
      }
    }

    state = [];
    notify();
  }
}

let mockCommsRepository: MockCommsRepository | null = null;

export function getMockCommsRepository(): CommsRepository {
  if (mockCommsRepository === null) mockCommsRepository = new MockCommsRepository();
  return mockCommsRepository;
}
