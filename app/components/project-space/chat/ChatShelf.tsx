'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getChatRepository } from '../../../lib/project-chat/repository';
import { CHAT_LIMITS, canTalk } from '../../../lib/project-chat/rules';
import type { ChatChannel } from '../../../lib/project-chat/types';
import { canManage } from '../../../lib/project-space/rules';
import type { Project, ProjectRepository, ProjectRole, ProjectViewer } from '../../../lib/project-space/types';
import { FIELD, PLATE, PLATE_PRESSED } from '../../../lib/ui/controls';
import { explain } from '../../../lib/ui/explain';
import ConfirmKey from '../../ConfirmKey';
import ProfileLink from '../../ProfileLink';
import { faultWords } from '../use-project-space';
import ChatRoom from './ChatRoom';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

type Person = { id: string | null; name: string };

function ChannelForm({ initial, submit, onSubmit, onCancel }: { initial: { name: string; line: string }; submit: string; onSubmit: (input: { name: string; line: string }) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(initial.name);
  const [line, setLine] = useState(initial.line);
  const [error, setError] = useState<string | null>(null);

  async function send(): Promise<void> {
    setError(null);
    try {
      await onSubmit({ name, line });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE CHANNEL WAS NOT KEPT.'));
    }
  }

  return (
    <form
      className="space-y-2 p-2"
      data-channel-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label className={LABEL}>
        CHANNEL NAME
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={CHAT_LIMITS.name} className={FIELD} autoComplete="off" autoFocus />
      </label>
      <label className={LABEL}>
        WHAT IT IS FOR (OPTIONAL)
        <input value={line} onChange={(event) => setLine(event.target.value)} maxLength={CHAT_LIMITS.line} className={FIELD} autoComplete="off" />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={name.trim() === ''} className={PLATE} {...explain('Keeps this channel, with its name and what it is for.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without changing anything.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type ChatShelfProps = { project: Project; role: ProjectRole | null; viewer: ProjectViewer | null; repository: ProjectRepository };

/** A project's CHAT: channels on the left, the lines in the middle, the people on the project on the right. */
export default function ChatShelf({ project, role, viewer, repository }: ChatShelfProps) {
  const chat = useMemo(() => getChatRepository(viewer), [viewer]);
  const [channels, setChannels] = useState<ChatChannel[] | null>(null);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [at, setAt] = useState<string | null>(null);
  const [form, setForm] = useState<'add' | 'edit' | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);
  const manages = canManage(role, viewer);
  const signedIn = viewer !== null;

  const read = useCallback(() => {
    Promise.all([chat.channels(project.id), chat.unread(project.id)])
      .then(([found, counts]) => {
        setChannels(found);
        setUnread(counts);
        setError(null);
      })
      .catch((caught: unknown) => setError(faultWords(caught, 'THE CHAT DID NOT LOAD.')));
  }, [chat, project.id]);

  useEffect(() => {
    if (!signedIn) return;
    read();
    return chat.subscribe(project.id, read);
  }, [chat, project.id, read, signedIn]);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    repository
      .listPeople(project.id)
      .then((crew) => {
        if (!cancelled) setPeople([crew.owner, ...crew.people.map((person) => ({ id: person.personId, name: person.personName }))]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.id, repository, signedIn]);

  // Opening another channel: the one just left has been read, so its NEW count is asked again.
  useEffect(() => {
    if (!signedIn || at === null) return;
    let cancelled = false;
    chat
      .unread(project.id)
      .then((counts) => {
        if (!cancelled) setUnread(counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [at, chat, project.id, signedIn]);

  if (!signedIn) return <p className="p-3 text-label font-bold text-ink">SIGN IN TO SEE THE CHAT.</p>;

  // The channel picked, or the first one: a picked channel that has been removed falls back to the first.
  const current = channels?.find((channel) => channel.id === at) ?? channels?.[0] ?? null;

  async function removeChannel(channel: ChatChannel): Promise<void> {
    try {
      await chat.removeChannel(channel.id);
      setAt(null);
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE CHANNEL WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-2">
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[12rem_minmax(0,1fr)_10rem]">
        <nav aria-label="Channels" className="min-w-0" data-channels="">
          <ul className="flex flex-wrap gap-1 md:block md:space-y-1">
            {(channels ?? []).map((channel) => (
              <li key={channel.id}>
                <button
                  type="button"
                  aria-pressed={current?.id === channel.id}
                  onClick={() => {
                    setAt(channel.id);
                    setForm(null);
                  }}
                  className={current?.id === channel.id ? PLATE_PRESSED : PLATE}
                  {...explain(`Opens the #${channel.name} channel.`, channel.line === '' ? undefined : channel.line)}
                >
                  # {channel.name}
                  {(unread[channel.id] ?? 0) > 0 && current?.id !== channel.id ? <span data-unread=""> ({unread[channel.id]} NEW)</span> : null}
                </button>
              </li>
            ))}
          </ul>
          {manages ? (
            form === 'add' ? (
              <ChannelForm
                initial={{ name: '', line: '' }}
                submit="ADD CHANNEL"
                onCancel={() => setForm(null)}
                onSubmit={async (input) => {
                  const made = await chat.addChannel(project.id, input);
                  setForm(null);
                  setAt(made.id);
                }}
              />
            ) : form === 'edit' && current !== null ? (
              <ChannelForm
                key={current.id}
                initial={current}
                submit="SAVE"
                onCancel={() => setForm(null)}
                onSubmit={async (input) => {
                  await chat.updateChannel(current.id, input);
                  setForm(null);
                }}
              />
            ) : (
              <div className="mt-2 flex flex-wrap gap-1">
                <button type="button" className={PLATE} onClick={() => setForm('add')} {...explain('Opens a box to make a new channel.', 'Only the owner and managers can.')}>
                  [ + CHANNEL ]
                </button>
                <button type="button" className={PLATE} onClick={() => setForm('edit')} {...explain('Changes this channel\'s name and what it is for.')}>
                  [ EDIT ]
                </button>
                {current !== null && (channels?.length ?? 0) > 1 ? (
                  <ConfirmKey key={current.id} label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void removeChannel(current)} className={PLATE} what="Removes this channel and everything said in it, after asking once more." askingWhat="Removes it for good." />
                ) : null}
              </div>
            )
          ) : null}
        </nav>

        {current === null ? (
          <p className="p-3 text-label font-bold text-ink">OPENING...</p>
        ) : (
          <ChatRoom key={current.id} chat={chat} channel={current} role={role} viewer={viewer} talks={canTalk(project, role, viewer)} />
        )}

        <aside aria-label="People on the project" className="min-w-0" data-chat-people="">
          <p className={LABEL}>ON THE PROJECT</p>
          <ul className="text-label font-bold text-ink">
            {people.map((person, n) => (
              <li key={person.id ?? `hidden-${n}`}>
                <ProfileLink author={{ id: person.id, displayName: person.name }} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
