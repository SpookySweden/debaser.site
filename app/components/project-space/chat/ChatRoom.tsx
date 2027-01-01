'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { insertAtCaret } from '../../../lib/comms/ascii-emoticons';
import { CHAT_LIMITS, canEditLine, canRemoveLine } from '../../../lib/project-chat/rules';
import type { ChatChannel, ChatLine, ChatRepository } from '../../../lib/project-chat/types';
import type { ProjectRole, ProjectViewer } from '../../../lib/project-space/types';
import { chatPicture } from '../../../lib/watch/chat-picture';
import { FIELD, PLATE, PLATE_MAIN } from '../../../lib/ui/controls';
import { explain, NOTE } from '../../../lib/ui/explain';
import AsciiEmoticonPicker from '../../AsciiEmoticonPicker';
import ConfirmKey from '../../ConfirmKey';
import { ReportKey } from '../../ModerationKeys';
import { useModeration } from '../../ModerationProvider';
import ProfileName from '../../ProfileName';
import TimeStamp from '../../TimeStamp';
import { faultWords } from '../use-project-space';

const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

/** What a line says: a picture where the whole line is a picture's address (the site's room-chat rule), else its words. */
function Said({ body }: { body: string }) {
  const picture = chatPicture(body, false);
  const [shown, setShown] = useState(picture !== null && !picture.outside);
  if (picture !== null && shown) {
    // eslint-disable-next-line @next/next/no-img-element -- hotlinked by address, never copied
    return <img src={picture.url} alt="A picture somebody sent" loading="lazy" referrerPolicy="no-referrer" className="max-h-60 w-auto max-w-full" />;
  }
  return (
    <p className="whitespace-pre-wrap break-words text-prose leading-normal text-ink">
      {body}
      {picture === null ? null : (
        <button type="button" className={PLATE} onClick={() => setShown(true)} {...explain('Shows the picture at this address.', 'It loads from another site, which sees that you looked.')}>
          [ SHOW ]
        </button>
      )}
    </p>
  );
}

type ChatRoomProps = { chat: ChatRepository; channel: ChatChannel; role: ProjectRole | null; viewer: ProjectViewer | null; talks: boolean };

/** One channel: the newest lines at the bottom, older ones as the reader scrolls up, and the box to talk in. */
export default function ChatRoom({ chat, channel, role, viewer, talks }: ChatRoomProps) {
  const { isBlocked } = useModeration();
  const [lines, setLines] = useState<ChatLine[] | null>(null);
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [answering, setAnswering] = useState<ChatLine | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [rewrite, setRewrite] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pane = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  /** Whether the reader is at the bottom, where new lines should keep them. */
  const atEnd = useRef(true);
  /** How far from the bottom the reader was before older lines went in above them. */
  const keep = useRef<number | null>(null);
  const held = useRef<ChatLine[]>([]);
  /** Counts the readings, so a slow one never puts back what a later one has replaced. */
  const turn = useRef(0);
  useEffect(() => {
    held.current = lines ?? [];
  }, [lines]);

  /** Reads the newest page again, keeping the older lines already scrolled in above it. */
  const read = useCallback(async () => {
    const mine = (turn.current += 1);
    try {
      const page = await chat.lines(channel.id);
      if (mine !== turn.current) return;
      const first = page.lines[0];
      const above = first === undefined ? [] : held.current.filter((line) => line.createdAt < first.createdAt);
      setLines([...above, ...page.lines]);
      if (above.length === 0) setMore(page.more);
      setError(null);
      await chat.markRead(channel.id);
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE CHAT DID NOT LOAD.'));
    }
  }, [channel.id, chat]);

  useEffect(() => {
    void read();
    return chat.subscribe(channel.projectId, () => void read());
  }, [channel.projectId, chat, read]);

  async function older(): Promise<void> {
    const first = held.current[0];
    const list = pane.current;
    if (!more || first === undefined || keep.current !== null) return;
    keep.current = list === null ? 0 : list.scrollHeight - list.scrollTop;
    try {
      const page = await chat.lines(channel.id, first.id);
      setMore(page.more);
      setLines([...page.lines, ...held.current]);
    } catch (caught: unknown) {
      keep.current = null;
      setError(faultWords(caught, 'THE OLDER LINES DID NOT LOAD.'));
    }
  }

  useLayoutEffect(() => {
    const list = pane.current;
    if (list === null) return;
    if (keep.current !== null) {
      list.scrollTop = list.scrollHeight - keep.current;
      keep.current = null;
    } else if (atEnd.current) list.scrollTop = list.scrollHeight;
  }, [lines]);

  async function send(): Promise<void> {
    if (draft.trim() === '') return;
    try {
      atEnd.current = true;
      await chat.send(channel.id, draft, answering?.id ?? null);
      setDraft('');
      setAnswering(null);
      // Read here, not left to the live line alone: that one hears nothing in its first seconds, or while it is down.
      await read();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT SENT.'));
    }
  }

  async function save(id: string): Promise<void> {
    try {
      await chat.edit(id, rewrite);
      setEditing(null);
      await read();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT KEPT.'));
    }
  }

  async function remove(id: string): Promise<void> {
    try {
      await chat.remove(id);
      // An older line is not in the newest page: dropped here as well.
      setLines(held.current.filter((line) => line.id !== id));
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT REMOVED.'));
    }
  }

  function drop(text: string): void {
    const field = box.current;
    if (field === null) return setDraft((words) => `${words}${text}`);
    const next = insertAtCaret(draft, field.selectionStart, field.selectionEnd, text);
    setDraft(next.value);
    // After what arrived, so two faces in a row read like typing.
    window.requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(next.caret, next.caret);
    });
  }

  // Somebody the reader has blocked says nothing to them.
  const shown = (lines ?? []).filter((line) => !isBlocked(line.authorId));
  const answered = (id: string) => shown.find((line) => line.id === id);

  return (
    <section aria-label={`# ${channel.name}`} className="flex min-w-0 flex-col" data-chat-room="">
      {channel.line === '' ? null : <p className="rule-pixel p-1 text-label font-bold text-ink">{channel.line}</p>}
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <ul
        ref={pane}
        className="max-h-96 min-h-40 overflow-y-auto"
        data-chat-lines=""
        onScroll={(event) => {
          const list = event.currentTarget;
          atEnd.current = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
          if (list.scrollTop < 40) void older();
        }}
      >
        {more ? (
          <li className="p-1">
            <button type="button" className={PLATE} onClick={() => void older()} {...explain('Brings in the lines said before these.', 'Scrolling to the top does the same.')}>
              [ OLDER LINES ]
            </button>
          </li>
        ) : null}
        {lines !== null && shown.length === 0 ? <li className="p-3 text-label font-bold text-ink">NOTHING SAID YET.</li> : null}
        {shown.map((line) => {
          const to = line.replyTo === null ? null : answered(line.replyTo);
          return (
            <li key={line.id} className="rule-pixel p-1" data-line="">
              {line.replyTo === null ? null : <p className="truncate text-label text-ink">{to ? `↳ ${to.authorName}: ${to.body}` : '↳ A LINE NOT SHOWN'}</p>}
              <p className="flex flex-wrap items-baseline gap-x-2 text-label font-bold">
                <ProfileName author={{ id: line.authorId, displayName: line.authorName }} />
                <TimeStamp at={line.createdAt} />
                {line.editedAt === null ? null : <span className="text-ink">(CHANGED)</span>}
              </p>
              {editing === line.id ? (
                <form
                  className="space-y-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(line.id);
                  }}
                >
                  <input value={rewrite} onChange={(event) => setRewrite(event.target.value)} maxLength={CHAT_LIMITS.body} aria-label="THE LINE" className={FIELD} autoFocus />
                  <button type="submit" className={PLATE} {...explain('Keeps the line as rewritten.', 'It is marked as changed.')}>
                    [ SAVE ]
                  </button>
                  <button type="button" className={PLATE} onClick={() => setEditing(null)} {...explain('Leaves the line as it was.')}>
                    [ CANCEL ]
                  </button>
                </form>
              ) : (
                <Said body={line.body} />
              )}
              <div className="flex flex-wrap gap-1">
                {talks ? (
                  <button type="button" className={PLATE} onClick={() => { setAnswering(line); box.current?.focus(); }} aria-label={`REPLY TO ${line.authorName}: ${line.body.slice(0, 40)}`} {...explain('Starts your answer to this line.', 'Your line shows which one it answers.')}>
                    [ REPLY ]
                  </button>
                ) : null}
                {canEditLine(line, viewer) && editing !== line.id ? (
                  <button type="button" className={PLATE} onClick={() => { setEditing(line.id); setRewrite(line.body); }} {...explain('Opens your line to be rewritten.', 'It is marked as changed once you keep it.')}>
                    [ EDIT ]
                  </button>
                ) : null}
                {line.authorId === '' ? null : <ReportKey target={{ accountId: line.authorId, name: line.authorName, context: { kind: 'project_line', id: line.id, text: line.body } }} />}
                {canRemoveLine(line, role, viewer) ? (
                  <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(line.id)} className={PLATE} what="Takes this line out of the channel, after asking once more." askingWhat="Removes it for everybody." />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {talks ? (
        <div className="mt-2 space-y-1">
          {answering === null ? null : (
            <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-answering="">
              ↳ ANSWERING {answering.authorName}
              <button type="button" className={PLATE} onClick={() => setAnswering(null)} {...explain('Says your line to the channel instead of as an answer.')}>
                [ NOT A REPLY ]
              </button>
            </p>
          )}
          <textarea
            ref={box}
            rows={2}
            value={draft}
            maxLength={CHAT_LIMITS.body}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter starts a new line, as in COMMS.
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            placeholder={`Message # ${channel.name}...`}
            aria-label={`Message to # ${channel.name}`}
            title="ENTER SENDS :: SHIFT+ENTER STARTS A NEW LINE"
            className={FIELD}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void send()} disabled={draft.trim() === ''} className={PLATE_MAIN} {...explain('Says what you have typed in this channel.', 'Enter does the same; Shift and Enter start a new line.', NOTE.others)}>
              [ SEND ]
            </button>
            <AsciiEmoticonPicker onPick={drop} />
          </div>
        </div>
      ) : (
        <p className="p-2 text-label font-bold text-ink">YOU CAN READ HERE, NOT TALK.</p>
      )}
    </section>
  );
}
