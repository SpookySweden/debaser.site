'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAuthRepository } from '../lib/auth/auth-repository';
import { listedAccounts } from '../lib/auth/hidden';
import type { AccountUser } from '../lib/auth/types';
import { COMMS_DATA_SOURCE, getCommsRepository } from '../lib/comms/repository';
import {
  COMMS_POLL_LIVE_MS,
  COMMS_POLL_MS,
  PENDING_CHECK_MS,
  newMessageId,
  sortThreadsNewestFirst,
  threadIdFor,
  unreadCount,
} from '../lib/comms/threads';
import type { CommsEvent, CommsThread } from '../lib/comms/types';
import { commsEventBody } from '../lib/games/events';
import { formatStamp } from '../lib/forum/format';
import { useAuth } from './AuthProvider';
import { useModeration } from './ModerationProvider';

/**
 * A line this account has sent that the store has not handed back yet (R1130-52): drawn dashed at
 * once, under the conversation's own lines, and gone when the message with the same id arrives. A
 * line whose send failed, or whose copy never came back, stays as NOT SENT with its words, to try
 * again (the same id) or remove.
 */
export type PendingLine = {
  id: string;
  threadId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  state: 'sending' | 'failed';
};

export type CommsContextValue = {
  /** False until the read lands. */
  ready: boolean;
  /** Null while nobody is signed in: comms is an accounts-only place. */
  userId: string | null;
  /** Conversations this account is in, liveliest first. */
  threads: CommsThread[];
  /** Messages waiting across every conversation, for the nav badge. */
  unreadTotal: number;
  /**
   * The people a list may show: every account but the hidden test accounts (`listedAccounts`). The
   * directory, its online counts, the "new message" and tagging pickers and the arcade's challenge list
   * all read this, so none of them can offer a test account.
   */
  accounts: AccountUser[];
  /**
   * Every account, the hidden test accounts included - for looking one person up by id (a join date, a
   * challenger's name), never for a list.
   */
  allAccounts: AccountUser[];
  /**
   * False until the account list has been read.
   *
   * Separate from `ready`, which follows the signed-in account's conversations and
   * so stays false for a visitor who is not signed in - the users page lists
   * accounts for guests too, and needs to know when that read is done.
   */
  accountsReady: boolean;
  /** id -> display name, so a message can be signed with a live name. */
  nameById: Map<string, string>;
  /**
   * What the store said when a read failed, in its own words, or null while it is
   * answering. A comms screen that cannot read has to say so: an empty conversation
   * list looks exactly like an account with no conversations, and they are not the
   * same thing at all.
   */
  error: string | null;
  /** Asks the store again after a failure (`[ RETRY ]` on the console). */
  retry: () => void;
  /** The conversation on screen, if any. */
  activeThreadId: string | null;
  setActiveThreadId: (threadId: string | null) => void;
  openThreadWith: (otherId: string) => Promise<CommsThread>;
  /** Opens a group with those accounts in it, and makes it the open conversation. */
  createGroup: (name: string, memberIds: string[]) => Promise<CommsThread>;
  /** Adds an account to a group. Anybody in it may, which is the RLS rule. */
  addMember: (threadId: string, userId: string) => Promise<CommsThread>;
  /**
   * The owner's four. A group belongs to whoever opened it: renaming, handing it on and taking
   * a member out are theirs alone; anybody may leave, and an owner who leaves passes the group
   * on. The database is what enforces it (`supabase/migrations/20260922000016_group_ownership.sql`);
   * these are how the screen asks.
   */
  renameGroup: (threadId: string, name: string) => Promise<CommsThread>;
  transferGroupOwnership: (threadId: string, toUserId: string) => Promise<CommsThread>;
  removeMember: (threadId: string, memberId: string) => Promise<CommsThread>;
  leaveGroup: (threadId: string) => Promise<CommsThread | null>;
  send: (otherId: string, body: string) => Promise<void>;
  /** Writes to a conversation that already exists - which is how a group is written to. */
  sendToThread: (threadId: string, body: string) => Promise<void>;
  /**
   * Files a game event into the DM with that account.
   *
   * A challenge is news between two accounts, so it is written as a *message* in the conversation they
   * already have - same ordering, same read markers, same realtime - rather than into a table of its
   * own that only the arcade would ever read. The body is written by the event's own module
   * (`lib/games/events.ts`), so this store and the screen cannot disagree about what the line says, and
   * the two stores (mock and Supabase) file the same words.
   *
   * Errors are swallowed after a warning, deliberately: a challenge that was filed in the arcade but
   * whose record did not land is a conversation missing a line, and failing here would report it as a
   * challenge that was never sent - which would be false, and worse.
   */
  recordGameEvent: (input: { withUserId: string; event: CommsEvent }) => Promise<void>;
  markRead: (threadId: string) => Promise<void>;
  /** Mock-only: file a message from the other side, to see the pop-up work. */
  simulateIncoming: (otherId: string, body: string) => Promise<void>;
  /** Sent lines not back from the store yet, or not sent (PendingLine). */
  pending: PendingLine[];
  /** Sends a NOT SENT line again, under the same id. */
  retryPending: (id: string) => void;
  /** Takes a NOT SENT line away. */
  removePending: (id: string) => void;
  source: typeof COMMS_DATA_SOURCE;
};

const CommsContext = createContext<CommsContextValue | null>(null);

/** The waiting lines whose messages are not in these conversations yet (the same list back when none arrived). */
function withoutArrived(lines: PendingLine[], threads: CommsThread[]): PendingLine[] {
  if (lines.length === 0) return lines;
  const arrived = new Set(threads.flatMap((thread) => thread.messages.map((message) => message.id)));
  return lines.some((line) => arrived.has(line.id)) ? lines.filter((line) => !arrived.has(line.id)) : lines;
}

/**
 * Conversations for the signed-in account, for the whole site.
 *
 * Mounted in `app/layout.tsx` under the auth provider, so the console, the nav's
 * unread badge and the notification window all read the same list. Every write
 * broadcasts the store, so one subscription covers every conversation; the filter
 * to `participants.includes(userId)` is the mock's stand-in for the RLS rule that
 * keeps a thread visible only to its two accounts.
 */
export default function CommsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userName = user?.displayName ?? null;
  const repository = useMemo(() => getCommsRepository(), []);

  const [mine, setMine] = useState<CommsThread[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allAccounts, setAllAccounts] = useState<AccountUser[]>([]);
  const [accountsReady, setAccountsReady] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  /** Bumped by `retry`: every read below runs again when it changes. */
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState<PendingLine[]>([]);
  // Read by the timers below, which outlive the render that started them.
  const mineRef = useRef<CommsThread[]>([]);
  const pendingRef = useRef<PendingLine[]>([]);
  const userIdRef = useRef<string | null>(userId);
  useEffect(() => {
    mineRef.current = mine;
  }, [mine]);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);
  // Another account, or nobody: the lines waiting were somebody else's (reset while rendering, as React advises).
  const [pendingFor, setPendingFor] = useState<string | null>(userId);
  if (pendingFor !== userId) {
    setPendingFor(userId);
    setPending([]);
  }

  useEffect(() => {
    if (userId === null) return;

    let cancelled = false;
    /** When the inbox last arrived, by any road: a read, an event or a write. */
    let fresh = Date.now();
    const apply = (threads: CommsThread[]) => {
      if (cancelled) return;
      fresh = Date.now();
      setMine(threads);
      // A line whose message has come back is drawn by the conversation itself now.
      setPending((current) => withoutArrived(current, threads));
      setError(null);
      setReady(true);
    };

    const unsubscribe = repository.subscribe((snapshot) =>
      apply(snapshot.filter((thread) => thread.participants.includes(userId))),
    );

    repository
      .listThreads(userId)
      .then(apply)
      .catch((caught: unknown) => {
        if (cancelled) return;
        // Kept, not swallowed: the console prints it and offers `[ RETRY ]`.
        setError(caught instanceof Error ? caught.message : 'THE COMMS STORE DID NOT ANSWER.');
        setReady(true);
      });

    // And the same read on a timer, so a message arrives even when no event does: a
    // blocked socket, or a project whose realtime channel is quiet (a table missing from
    // the publication - see the note on `openChannel`). A poll that fails leaves what is
    // on screen alone rather than flashing an error over a working page.
    // While the channel is joined the read is only a backstop, once a minute (PERF; `COMMS_POLL_LIVE_MS`).
    const poll = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const every = repository.isLive?.() === true ? COMMS_POLL_LIVE_MS : COMMS_POLL_MS;
      if (Date.now() - fresh < every - 1000) return;
      void repository.listThreads(userId).then(apply).catch(() => undefined);
    }, COMMS_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      unsubscribe();
    };
  }, [attempt, repository, userId]);

  // The picker's names: the accounts this browser can see. Re-read when the
  // signed-in account changes, which is also when a new account is created.
  useEffect(() => {
    const auth = getAuthRepository();
    if (auth.listAccounts === undefined) return;

    let cancelled = false;

    auth
      .listAccounts()
      .then((next) => {
        if (cancelled) return;
        setAllAccounts(next);
        setAccountsReady(true);
      })
      .catch(() => {
        if (!cancelled) setAccountsReady(true);
      });

    return () => {
      cancelled = true;
    };
    // The account's id and name, not the user object: a new object arrives with every sign-in event (the session found,
    // the sign-in, the profile loaded), and each used to read the list again (R1130-53). A rename still reads it again.
  }, [attempt, userId, userName]);

  /** The console's `[ RETRY ]`: run the reads above again, once the store is back. */
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  // Derived rather than stored, so signing out empties the list with no write.
  // Moderation (SPEC-moderation.md, 4B): a conversation with somebody the reader blocked goes, and a blocked person's lines in a
  // group are left out. The database does the same; this is for the mock store and for a block made a moment ago.
  const { isBlocked } = useModeration();
  const mineForUser = useMemo(
    () =>
      userId === null
        ? []
        : mine
            .filter((thread) => thread.participants.includes(userId))
            .filter((thread) => thread.kind !== 'dm' || !thread.participants.some((person) => person !== userId && isBlocked(person)))
            .map((thread) => {
              const messages = thread.messages.filter((message) => !isBlocked(message.authorId));
              return messages.length === thread.messages.length ? thread : { ...thread, messages };
            }),
    [mine, userId, isBlocked],
  );
  const threads = useMemo(() => sortThreadsNewestFirst(mineForUser), [mineForUser]);
  const accounts = useMemo(() => listedAccounts(allAccounts), [allAccounts]);
  // Names come from everybody, so a test account's messages are still signed with its name.
  const nameById = useMemo(
    () => new Map(allAccounts.map((account) => [account.id, account.displayName])),
    [allAccounts],
  );
  const unreadTotal = useMemo(
    () => (userId === null ? 0 : threads.reduce((total, thread) => total + unreadCount(thread, userId), 0)),
    [threads, userId],
  );


  const openThreadWith = useCallback(
    async (otherId: string) => {
      if (userId === null) throw new Error('SIGN IN TO SEND MESSAGES.');

      const thread = await repository.openThread(userId, otherId);
      setActiveThreadId(thread.id);
      return thread;
    },
    [repository, userId],
  );

  const createGroup = useCallback(
    async (name: string, memberIds: string[]) => {
      if (userId === null) throw new Error('SIGN IN TO OPEN A GROUP.');

      const thread = await repository.createGroup({
        creatorId: userId,
        creatorName: user?.displayName ?? 'Anonymous',
        name,
        memberIds,
      });

      setActiveThreadId(thread.id);
      return thread;
    },
    [repository, user, userId],
  );

  const addMember = useCallback(
    async (threadId: string, memberId: string) => {
      if (userId === null) throw new Error('SIGN IN TO ADD ANYBODY.');

      // `userId` is passed so the browser store can apply the same rule the database does:
      // adding somebody else is anybody's, adding yourself is the group's opener's.
      return repository.addMember(threadId, memberId, userId);
    },
    [repository, userId],
  );

  /**
   * The owner's four, through the store.
   *
   * Each one hands the account asking to the store as well: the project decides that from the
   * session, and the in-browser store has no session to decide it from. Nothing here checks
   * whether the caller owns the group - the screen does not draw the controls for anybody else,
   * and the database refuses the write if it is tried anyway.
   */
  const renameGroup = useCallback(
    async (threadId: string, name: string) => {
      if (userId === null) throw new Error('SIGN IN TO RENAME A GROUP.');

      return repository.renameGroup(threadId, name, userId);
    },
    [repository, userId],
  );

  const transferGroupOwnership = useCallback(
    async (threadId: string, toUserId: string) => {
      if (userId === null) throw new Error('SIGN IN TO HAND A GROUP OVER.');

      return repository.transferGroupOwnership(threadId, toUserId, userId);
    },
    [repository, userId],
  );

  const removeMember = useCallback(
    async (threadId: string, memberId: string) => {
      if (userId === null) throw new Error('SIGN IN TO CHANGE A GROUP.');

      return repository.removeMember(threadId, memberId, userId);
    },
    [repository, userId],
  );

  const leaveGroup = useCallback(
    async (threadId: string) => {
      if (userId === null) throw new Error('SIGN IN TO LEAVE A GROUP.');

      const thread = await repository.leaveGroup(threadId, userId);
      if (thread === null) setActiveThreadId(null);

      return thread;
    },
    [repository, userId],
  );

  const failPending = useCallback((id: string) => {
    setPending((current) => current.map((line): PendingLine => (line.id === id ? { ...line, state: 'failed' } : line)));
  }, []);

  /**
   * Sends one waiting line, and makes sure it never stays on SENDING... for ever. The wait starts with the send,
   * not after it, so a request that never answers (a laptop asleep, the network gone mid-send) is
   * caught too: PENDING_CHECK_MS later the inbox is read once more, and a line still missing from it is
   * NOT SENT. Refused outright, it is NOT SENT at once - except an id already taken, which means an
   * earlier try did land (its answer lost): then the inbox is read at once to find it.
   * `line` is this try: a TRY AGAIN is a new object, so an older try's timer or answer leaves it alone,
   * and a late success after NOT SENT still clears the line when the message arrives.
   */
  const deliver = useCallback(
    async (line: PendingLine) => {
      const stillWaiting = () => userIdRef.current === line.authorId && pendingRef.current.some((item) => item === line);
      const arrived = (threads: CommsThread[]) =>
        threads.some((thread) => thread.messages.some((message) => message.id === line.id));

      const check = () => {
        if (!stillWaiting() || arrived(mineRef.current)) return;
        repository
          .listThreads(line.authorId)
          .then((threads) => {
            if (userIdRef.current !== line.authorId) return;
            const theirs = threads.filter((thread) => thread.participants.includes(line.authorId));
            if (arrived(theirs)) {
              setMine(theirs);
              setPending((current) => withoutArrived(current, theirs));
            } else if (stillWaiting()) failPending(line.id);
          })
          .catch(() => {
            if (stillWaiting()) failPending(line.id);
          });
      };

      const timer = window.setTimeout(check, PENDING_CHECK_MS);
      try {
        await repository.sendMessage({
          id: line.id,
          authorId: line.authorId,
          threadId: line.threadId,
          authorName: line.authorName,
          body: line.body,
        });
      } catch (caught) {
        window.clearTimeout(timer);
        const message = caught instanceof Error ? caught.message : '';
        if (/DUPLICATE KEY|23505/i.test(message)) check();
        else if (stillWaiting()) failPending(line.id);
      }
    },
    [failPending, repository],
  );

  /** Draws the line at once and sends it behind; the box is free again straight away. */
  const sendNow = useCallback(
    (threadId: string, body: string) => {
      if (userId === null) throw new Error('SIGN IN TO SEND MESSAGES.');

      const line: PendingLine = {
        id: newMessageId(),
        threadId,
        authorId: userId,
        authorName: user?.displayName ?? 'Anonymous',
        body: body.trim(),
        createdAt: new Date().toISOString(),
        state: 'sending',
      };
      pendingRef.current = [...pendingRef.current, line];
      setPending((current) => [...current, line]);
      void deliver(line);
    },
    [deliver, user, userId],
  );

  const send = useCallback(
    async (otherId: string, body: string) => {
      if (userId === null) throw new Error('SIGN IN TO SEND MESSAGES.');

      // A conversation already open with them: its id is known, so the line shows at once. The very
      // first message to somebody opens the conversation, and waits for it as before.
      const threadId = threadIdFor(userId, otherId);
      if (mineRef.current.some((thread) => thread.id === threadId)) {
        sendNow(threadId, body);
        return;
      }

      await repository.sendMessage({
        authorId: userId,
        recipientId: otherId,
        authorName: user?.displayName ?? 'Anonymous',
        body,
      });
    },
    [repository, sendNow, user, userId],
  );

  /** The same write, addressed to a conversation instead of to an account. */
  const sendToThread = useCallback(
    async (threadId: string, body: string) => {
      sendNow(threadId, body);
    },
    [sendNow],
  );

  const retryPending = useCallback(
    (id: string) => {
      const line = pendingRef.current.find((item) => item.id === id && item.state === 'failed');
      if (line === undefined) return;
      const again: PendingLine = { ...line, state: 'sending' };
      pendingRef.current = pendingRef.current.map((item) => (item.id === id ? again : item));
      setPending((current) => current.map((item) => (item.id === id ? again : item)));
      void deliver(again);
    },
    [deliver],
  );

  const removePending = useCallback((id: string) => {
    pendingRef.current = pendingRef.current.filter((item) => item.id !== id);
    setPending((current) => current.filter((item) => item.id !== id));
  }, []);

  /**
   * The conversation's record of a game event.
   *
   * Deliberately quiet: it warns and returns rather than throwing. The caller is mid-press on a
   * challenge that *has* been filed in the arcade, and an error from here would be reported as a
   * challenge that failed - which would be a lie about the one thing that did succeed. A missing line
   * in a conversation is worth a console warning, not a broken button.
   */
  const recordGameEvent = useCallback(
    async ({ withUserId, event }: { withUserId: string; event: CommsEvent }) => {
      if (userId === null) return;

      try {
        await repository.sendMessage({
          authorId: userId,
          recipientId: withUserId,
          authorName: user?.displayName ?? 'Anonymous',
          body: commsEventBody(event.kind, event.gameId),
          event,
        });
      } catch (caught) {
        console.warn('comms: could not record the game event in the conversation', caught);
      }
    },
    [repository, user, userId],
  );

  const markRead = useCallback(
    async (threadId: string) => {
      if (userId === null) return;

      try {
        await repository.markRead(userId, threadId);
      } catch {
        // The conversation is gone: nothing to mark.
      }
    },
    [repository, userId],
  );

  /**
   * Mock-only test aid.
   *
   * A second browser is the only honest way to receive a message today, so this
   * files one from the other side through the very same `sendMessage` call that
   * browser would make - which means the notification pop-up, the mobile hop to
   * /comms and the unread badge are all exercised without a special code path.
   */
  const simulateIncoming = useCallback(
    async (otherId: string, body: string) => {
      if (userId === null) throw new Error('SIGN IN FIRST.');

      const name = nameById.get(otherId) ?? otherId;
      const text = body.trim().length === 0 ? `TEST MESSAGE :: ${formatStamp(new Date().toISOString())}` : body.trim();

      await repository.sendMessage({ authorId: otherId, recipientId: userId, authorName: name, body: text });
    },
    [nameById, repository, userId],
  );

  const value = useMemo<CommsContextValue>(
    () => ({
      ready,
      userId,
      threads,
      unreadTotal,
      accounts,
      allAccounts,
      accountsReady,
      nameById,
      error,
      retry,
      activeThreadId,
      setActiveThreadId,
      openThreadWith,
      createGroup,
      addMember,
      renameGroup,
      transferGroupOwnership,
      removeMember,
      leaveGroup,
      send,
      sendToThread,
      recordGameEvent,
      markRead,
      simulateIncoming,
      pending,
      retryPending,
      removePending,
      source: COMMS_DATA_SOURCE,
    }),
    [
      ready,
      userId,
      threads,
      unreadTotal,
      accounts,
      allAccounts,
      accountsReady,
      nameById,
      error,
      retry,
      activeThreadId,
      openThreadWith,
      createGroup,
      addMember,
      renameGroup,
      transferGroupOwnership,
      removeMember,
      leaveGroup,
      send,
      sendToThread,
      recordGameEvent,
      markRead,
      simulateIncoming,
      pending,
      retryPending,
      removePending,
    ],
  );

  return <CommsContext.Provider value={value}>{children}</CommsContext.Provider>;
}

export function useComms(): CommsContextValue {
  const value = useContext(CommsContext);
  if (value === null) throw new Error('useComms must be used inside <CommsProvider>.');
  return value;
}
