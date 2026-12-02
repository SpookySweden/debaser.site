'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getCommsRepository } from '../lib/comms/repository';
import { lastMessage, otherParticipant, participantFromThread, threadLabel, unreadCount } from '../lib/comms/threads';
import { MAX_GROUP_MEMBERS, MAX_GROUP_NAME_LENGTH } from '../lib/comms/types';
import { PLATE, PLATE_LINK } from '../lib/ui/controls';
import { useCompactViewport } from '../lib/ui/use-compact-viewport';
import CommsGroupBar from './CommsGroupBar';
import ConfirmKey from './ConfirmKey';
import CommsThreadPanel from './CommsThreadPanel';
import { useComms } from './CommsProvider';
import ProfileName from './ProfileName';
import TimeStamp from './TimeStamp';
import { explain, NOTE } from '../lib/ui/explain';

/**
 * The comms console: conversations down the left, the open one on the right.
 *
 * Simple by design, the way a small Slack would be - a rail of conversations with
 * unread counts, a message list, and a box at the bottom. The notification pop-up
 * draws the very same `CommsThreadPanel`, which is what makes it a mini version of
 * this page rather than a second implementation of it.
 */
export default function CommsConsole() {
  const comms = useComms();
  const { userId, threads, accounts, accountsReady, nameById, ready, source, error, retry, markRead } = comms;
  const [picking, setPicking] = useState(false);
  const compact = useCompactViewport();
  /** On a phone the console is one pane at a time: the list, or the open thread. */
  const [mobileView, setMobileView] = useState<'list' | 'thread'>('list');
  const [testNote, setTestNote] = useState<string | null>(null);
  // Opening a group: one form and one account list. What is done to a group once it
  // exists - renaming, handing it on, removing a member, leaving - is the strip under the
  // open conversation's own business (see ./CommsGroupBar).
  const [grouping, setGrouping] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [groupError, setGroupError] = useState<string | null>(null);

  const others = useMemo(
    () => (userId === null ? [] : accounts.filter((account) => account.id !== userId)),
    [accounts, userId],
  );

  const rows = useMemo(
    () =>
      threads.map((thread) => ({
        thread,
        row: participantFromThread(thread, userId ?? '', nameById),
      })),
    [threads, nameById, userId],
  );

  const active = threads.find((thread) => thread.id === comms.activeThreadId) ?? threads[0];
  const activeOtherId = active === undefined || userId === null ? null : otherParticipant(active, userId);
  // Read as soon as a conversation is on screen, and again when it grows.
  const newestAt = active === undefined ? null : (lastMessage(active)?.createdAt ?? null);

  // Only when something in it is unread (PERF): every inbox poll hands back new objects, so keyed on the thread itself this
  // wrote the read mark again every 15 seconds while the console was open (25,040 writes to a table of 3 rows).
  const activeId = active?.id ?? null;
  const unread = active === undefined || userId === null ? 0 : unreadCount(active, userId);
  useEffect(() => {
    if (activeId === null || unread === 0) return;
    void markRead(activeId);
  }, [activeId, unread, newestAt, markRead]);

  async function openWith(otherId: string) {
    setPicking(false);
    await comms.openThreadWith(otherId);
  }

  const nameFor = (id: string) => nameById.get(id) ?? id;

  async function openGroup() {
    setGroupError(null);

    // The store refuses an empty name as well; asking here means the reader is told
    // before anything is sent, and the name is trimmed once, in one place.
    if (groupName.trim().length === 0) {
      setGroupError('A GROUP NEEDS A NAME.');
      return;
    }

    try {
      await comms.createGroup(groupName, groupMembers);
      setGrouping(false);
      setGroupName('');
      setGroupMembers([]);
    } catch (caught) {
      setGroupError(caught instanceof Error ? caught.message : 'THAT GROUP COULD NOT BE OPENED.');
    }
  }

  async function simulateIncoming() {
    const peer = (activeOtherId === null ? undefined : others.find((account) => account.id === activeOtherId)) ?? others[0];
    if (peer === undefined) {
      setTestNote('NEEDS A SECOND ACCOUNT.');
      return;
    }

    setTestNote(null);
    await comms.simulateIncoming(peer.id, `TEST MESSAGE FROM ${peer.displayName.toUpperCase()}`);
  }

  /** Mock-only, like the board's purge button: these rows live in this browser. */
  async function purgeLocal() {
    await getCommsRepository().clearLocalThreads?.();
    setTestNote('LOCAL TEST CONVERSATIONS CLEARED.');
  }

  // Messages travel between accounts, so a guest has no inbox: one line says so and where to go.
  if (userId === null) {
    return (
      <p className="text-label text-ink">
        <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to sign in.', 'Messages travel between accounts, so a guest has no inbox.')}>
          [ LOG IN ]
        </Link>{' '}
        TO MESSAGE PEOPLE
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap">
      {/* A store that cannot be read is said out loud rather than left looking like an
          account with nothing in it. On a wide screen it takes the first row to itself. */}
      {error === null ? null : (
        <div className="flex flex-wrap items-center gap-2 p-2 text-label font-bold text-ink lg:basis-full">
          <span className="border border-ink-plate bg-bubble-pale px-1 text-ink-bar">[ COMMS OFFLINE ]</span>
          <span className="min-w-0 flex-1 break-words">
            <span className="bg-bubble-pale px-1 text-ink-bar box-decoration-clone">{error}</span>
          </span>
          <button type="button" onClick={retry} className={PLATE} {...explain('Tries to read your conversations again.', 'After the connection or the server comes back.')}>
            [ RETRY ]
          </button>
        </div>
      )}

      {/* Conversations rail */}
      <section className={`lg:w-64 lg:shrink-0 ${compact && mobileView === 'thread' ? 'hidden' : ''}`}>
        <div className="title-line text-accent-ink">
          <span>CONVERSATIONS</span>
        </div>

        <div className="p-2">
          <button type="button" onClick={() => setPicking(!picking)} className={PLATE} {...explain(picking ? 'Closes the list of accounts without opening anything.' : 'Opens the list of accounts you can message.', picking ? 'Your conversations stay as they were.' : 'To start talking to one person.')}>
            {picking ? '[ CANCEL ]' : '[ + NEW MESSAGE ]'}
          </button>

          {picking ? (
            <div className="mt-2 p-2">
              <p className="text-label font-bold text-ink">MESSAGE AN ACCOUNT:</p>
              {!accountsReady ? (
                <p className="mt-1 text-label text-ink">READING THE ACCOUNT LIST...</p>
              ) : others.length === 0 ? (
                <p className="mt-1 text-label text-ink">NO OTHER ACCOUNTS YET.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {others.map((account) => (
                    <li key={account.id}>
                      <button
                        type="button"
                        onClick={() => void openWith(account.id)}
                        className={`${PLATE} inline-flex items-center gap-1`}
                        {...explain('Opens your conversation with this person.', 'The one you already have, or a new empty one.', 'NOTHING IS SENT UNTIL YOU PRESS SEND.')}
                      >
                        [ MESSAGE ]{' '}
                        <ProfileName author={{ id: account.id, displayName: account.displayName }} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setGrouping(!grouping);
              // A refusal from the last attempt belongs to that attempt, not to this one.
              setGroupError(null);
            }}
            className={`ml-1 mt-1 ${PLATE}`}
            {...explain(grouping ? 'Closes the new group form without making a group.' : 'Opens a form to name a group and tick who is in it.', grouping ? 'No group is made.' : 'To talk to several people at once.')}
          >
            {grouping ? '[ CANCEL ]' : '[ + NEW GROUP ]'}
          </button>

          {grouping ? (
            <div className="mt-2 space-y-1 p-2 text-label font-bold text-ink">
              <label htmlFor="group-name" className="block">
                GROUP NAME:
              </label>
              <input
                id="group-name"
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="e.g. THE WARD"
                maxLength={MAX_GROUP_NAME_LENGTH}
                className="w-full frame bg-paper p-1 font-mono text-label text-ink outline-none focus:bg-sun-pale focus:outline-2 focus:outline-offset-1 focus:outline-dotted focus:outline-focus-ring"
              />

              <p className="pt-1">
                MEMBERS ({groupMembers.length + 1}/{MAX_GROUP_MEMBERS}):
              </p>

              {!accountsReady ? (
                <p className="text-ink">READING THE ACCOUNT LIST...</p>
              ) : others.length === 0 ? (
                <p className="text-ink">NO OTHER ACCOUNTS YET.</p>
              ) : (
                <ul className="space-y-1">
                  {others.map((account) => (
                    <li key={account.id}>
                      <label className="inline-flex cursor-pointer items-center gap-1">
                        <input
                          type="checkbox"
                          checked={groupMembers.includes(account.id)}
                          onChange={(event) =>
                            setGroupMembers((current) =>
                              event.target.checked
                                ? [...current, account.id]
                                : current.filter((id) => id !== account.id),
                            )
                          }
                        />
                        <ProfileName author={{ id: account.id, displayName: account.displayName }} />
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              <button type="button" onClick={() => void openGroup()} className={`mt-1 ${PLATE}`} {...explain('Makes a group with this name and the ticked members, and puts it on screen.', 'It is yours: only you can rename it, hand it over or remove people.', NOTE.others)}>
                [ OPEN GROUP ]
              </button>

              {groupError === null ? null : <p className="w-fit bg-bubble-pale px-1 text-ink-bar">{groupError}</p>}
            </div>
          ) : null}

          {rows.length === 0 ? (
            <p className="mt-2 text-label font-bold text-ink">NO CONVERSATIONS YET.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {rows.map(({ thread, row }) => (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => {
                      comms.setActiveThreadId(thread.id);
                      setMobileView('thread');
                    }}
                    className={`w-full cursor-pointer rounded-none border p-2 text-left text-label font-bold max-sm:p-3 max-sm:text-key ${
                      thread.id === active?.id
                        ? 'border-ink-plate bg-pointed'
                        : 'border-ink bg-ice-pale hover:bg-pointed'
                    }`}
                    {...explain('Puts this conversation on screen.', 'To read it and answer. Anything unread in it is marked as read.')}
                  >
                    <span className="flex flex-wrap items-center justify-between gap-1">
                      {thread.kind === 'group' ? (
                        <span>[ GROUP ] {threadLabel(thread, userId ?? '', nameFor)}</span>
                      ) : (
                        <ProfileName author={{ id: row.userId, displayName: row.displayName }} />
                      )}
                      <TimeStamp at={row.updatedAt} />
                    </span>
                    <span className="mt-1 block truncate font-normal text-ink">{row.preview}</span>
                    {/* A Rose chip, not Rose ink: Rose ink is under 4.5:1 on every surface this row wears
                        (4.15 on Flavine, 4.46 on Black, 1.98 on the dark theme's pointed Royal Blue);
                        White on Rose is 4.70:1 in both themes. */}
                    {row.unread === 0 ? null : (
                      <span className="mt-1 block w-fit bg-bubble-pale px-1 text-ink-bar">[ {row.unread} NEW ]</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {/* The open conversation */}
      <section className={`flex min-h-0 flex-1 flex-col ${compact && mobileView === 'list' ? 'hidden' : ''}`}>
        <div className="title-line text-accent-ink">
          <span className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className="shrink-0 cursor-pointer key px-1 py-1 text-label font-bold leading-none lg:hidden"
              {...explain('Goes back to the list of conversations.', 'On a narrow screen the list and the open conversation take turns.')}
            >
              [ ← LIST ]
            </button>
            <span className="truncate">
              COMMS
              {active === undefined ? '' : ` :: ${threadLabel(active, userId ?? '', nameFor)}`}
            </span>
          </span>
          {/* Said only while it is true, like the board's SYNCING...: a bracketed `[ LIVE ]` in the
              accent ink read as a key, and "live" is simply the normal state. */}
          {ready ? null : <span className="shrink-0">READING...</span>}
        </div>

        <div className="flex min-h-[24rem] flex-1 flex-col p-3">
          {/* A group's members are part of the conversation: who is in the room, who owns it,
              a way to pull somebody else in, and - for the owner alone - the controls that
              belong to whoever opened it. A dm has no such strip: it is a pair, and a third
              account would make it a group. */}
          {active === undefined || active.kind !== 'group' || userId === null ? null : (
            <CommsGroupBar
              thread={active}
              userId={userId}
              nameFor={nameFor}
              accounts={accounts}
              onAdd={(memberId) => comms.addMember(active.id, memberId).then(() => undefined)}
              onRename={(name) => comms.renameGroup(active.id, name).then(() => undefined)}
              onHandOver={(toUserId) => comms.transferGroupOwnership(active.id, toUserId).then(() => undefined)}
              onRemove={(memberId) => comms.removeMember(active.id, memberId).then(() => undefined)}
              onLeave={() => comms.leaveGroup(active.id).then(() => undefined)}
            />
          )}

          {active === undefined || activeOtherId === null ? (
            <p className="text-label font-bold text-ink">NONE OPEN.</p>
          ) : (
            <CommsThreadPanel
              idPrefix="comms-page"
              thread={active}
              userId={userId}
              otherId={active.kind === 'group' ? undefined : activeOtherId}
              nameById={nameById}
              onSend={(body) =>
                active.kind === 'group' ? comms.sendToThread(active.id, body) : comms.send(activeOtherId, body)
              }
            />
          )}
        </div>

        {source === 'mock' ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-ink p-2 text-label font-bold text-ink">
            <span className="text-ink">LOCAL MODE</span>
            <button type="button" onClick={() => void simulateIncoming()} className={PLATE} {...explain('Makes a pretend message arrive from another account.', 'A test of how an incoming message looks, in local mode only.', 'NOTHING IS SENT TO ANYBODY.')}>
              [ SIMULATE INCOMING ]
            </button>
            <ConfirmKey
              label="[ PURGE LOCAL COMMS ]"
              question="[ PURGE LOCAL COMMS? ]"
              onConfirm={() => void purgeLocal()}
              className={PLATE}
              what="Asks first, then deletes every test conversation kept in this browser."
              askingWhat="Press again to delete every test conversation kept in this browser."
              why="To start testing from empty. Local mode only. Leaving the key keeps them."
              note={NOTE.undo}
            />
            {testNote === null ? null : <span className="bg-bubble-pale px-1 text-ink-bar">{testNote}</span>}
          </div>
        ) : null}
      </section>
    </div>
  );
}


