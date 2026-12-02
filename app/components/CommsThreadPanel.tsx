'use client';

import { useEffect, useRef, useState } from 'react';
import { insertAtCaret } from '../lib/comms/ascii-emoticons';
import { otherParticipant, resolveAuthor, validateMessage } from '../lib/comms/threads';
import { MAX_MESSAGE_LENGTH } from '../lib/comms/types';
import type { CommsThread } from '../lib/comms/types';
import { openArcade } from '../lib/games/arcade-window';
import { EVENT_LABELS, gameTitle } from '../lib/games/events';
import AsciiEmoticonPicker from './AsciiEmoticonPicker';
import { useComms } from './CommsProvider';
import ProfileName from './ProfileName';
import TimeStamp from './TimeStamp';
import { ReportKey } from './ModerationKeys';
import { SeeKeysIn } from './SeeKey';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';

type CommsThreadPanelProps = {
  thread: CommsThread;
  /** The signed-in account: its messages are marked as yours. */
  userId: string;
  /**
   * The account on the other side of a direct conversation. A group has no single
   * other side, so a group panel is given none and its box answers the whole group.
   */
  otherId?: string;
  nameById: Map<string, string>;
  onSend: (body: string) => Promise<void>;
  /** Show only the tail of a long conversation (the pop-up window does). */
  limit?: number;
  /** Put the caret in the box as the panel opens. */
  autoFocus?: boolean;
  /** Unique prefix for the field ids. */
  idPrefix: string;
};

/**
 * One conversation: the messages, and the box to answer in.
 *
 * Shared by the comms page and the notification pop-up, which is what makes the
 * pop-up a mini version of the page rather than a second implementation of it:
 * both draw the same list and send through the same call.
 */
export default function CommsThreadPanel({
  thread,
  userId,
  otherId,
  nameById,
  onSend,
  limit,
  autoFocus = false,
  idPrefix,
}: CommsThreadPanelProps) {
  const [body, setBodyState] = useState('');
  // The box's words as of this very moment: Enter reads and empties this in the same tick as the send,
  // so a second Enter before the screen has caught up finds nothing to send (R1130-52).
  const bodyRef = useRef('');
  const setBody = (value: string) => {
    bodyRef.current = value;
    setBodyState(value);
  };
  const { pending, retryPending, removePending } = useComms();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLTextAreaElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const shown = limit === undefined ? thread.messages : thread.messages.slice(-limit);
  // This conversation's lines on their way, after its own (a line drops out as its message arrives).
  const waiting = pending.filter(
    (line) => line.threadId === thread.id && !thread.messages.some((message) => message.id === line.id),
  );
  const isGroup = thread.kind === 'group';
  // A direct conversation has one other side; a group is answered as a whole. Who it is with is
  // the title line's business (the page's `COMMS :: name`, the pop-up's `NEW MESSAGE FROM`), so the
  // panel only says it inside the box, as the field's placeholder and its name for a screen reader.
  const peerId = otherId ?? (isGroup ? '' : otherParticipant(thread, userId));
  const peerName = nameById.get(peerId) ?? peerId;
  const length = body.trim().length;
  // The count is only worth reading near the limit: the last tenth before it.
  const nearLimit = length >= MAX_MESSAGE_LENGTH * 0.9;

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    const list = listRef.current;
    if (list === null) return;
    list.scrollTop = list.scrollHeight;
  }, [shown.length, waiting.length]);

  useEffect(() => {
    if (autoFocus) boxRef.current?.focus();
  }, [autoFocus]);

  async function handleSend(fromEnter = false) {
    const text = bodyRef.current;
    // Enter on an empty box (the second of two fast presses) does nothing; the button still says why.
    if (fromEnter && text.trim().length === 0) return;
    const problem = validateMessage(text);
    if (problem !== undefined) {
      setError(problem);
      return;
    }

    // Emptied before the send starts, in the same tick: the line is drawn by the store's side at once.
    setBody('');
    setBusy(true);
    setError(null);

    try {
      await onSend(text.trim());
    } catch (caught) {
      // Not sent (the very first message to somebody, which still waits): the words come back, unless
      // something new has been typed since.
      if (bodyRef.current.length === 0) setBody(text);
      setError(caught instanceof Error ? caught.message : 'UNKNOWN ERROR');
    } finally {
      setBusy(false);
    }
  }

  /**
   * Drop an emoticon in at the caret.
   *
   * The textarea is the only place that knows where the caret is, so this reads it
   * there, writes the whole value back through state, and then puts the caret after
   * what arrived - which is what makes picking two faces in a row feel like typing.
   */
  function insertEmoticon(text: string) {
    const box = boxRef.current;

    if (box === null) {
      setBody(`${bodyRef.current}${text}`);
      return;
    }

    const start = box.selectionStart ?? box.value.length;
    const end = box.selectionEnd ?? start;
    const next = insertAtCaret(box.value, start, end, text);

    setBody(next.value);
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(next.caret, next.caret);
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ul
        ref={listRef}
        className="min-h-32 flex-1 space-y-2 overflow-y-auto p-2"
      >
        {shown.length === 0 && waiting.length === 0 ? (
          <li className="text-label font-bold text-ink">NO MESSAGES YET.</li>
        ) : (
          shown.map((message) => (
            <li
              key={message.id}
              className={`rounded-none border p-2 ${
                message.event === undefined ? 'border-ink bg-ice-pale' : 'border-ink bg-sun-pale'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-label font-bold">
                <span className="inline-flex items-center gap-1">
                  <ProfileName author={resolveAuthor(message, nameById)} />
                  {message.authorId === userId ? <span className="text-ink">[ YOU ]</span> : null}
                </span>
                <span className="inline-flex items-center gap-1">
                  <TimeStamp at={message.createdAt} />
                  {/* REPORT the writer, carrying this one line (SPEC-moderation.md, 8A): the moderator sees nothing else of the conversation. */}
                  {message.event === undefined ? (
                    <ReportKey
                      target={{ accountId: message.authorId, name: resolveAuthor(message, nameById).displayName, context: { kind: 'message', id: message.id, text: message.body, private: true } }}
                      label="⚑"
                    />
                  ) : null}
                </span>
              </div>

              {/*
                A game challenge is drawn as a plate rather than as prose, and it is the one line in a
                conversation that gets a link: the invite is still the arcade's, so pressing it opens
                the arcade on that invitation rather than trying to re-send anything. Drawing it as a
                sentence would read as something one of them typed - which it is not, and which matters
                when the reader is scrolling back to work out who asked whom.
              */}
              {message.event === undefined ? (
                <p className="mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink">
                  {message.body}
                  <SeeKeysIn text={message.body} />
                </p>
              ) : (
                <p className="mt-1 flex flex-wrap items-center gap-2 text-key font-bold text-ink">
                  <span
                    className={`rounded-none border border-ink px-1 ${
                      message.event.kind === 'invite' ? 'bg-ena text-ink-bar' : 'bg-paper text-ink'
                    }`}
                  >
                    {EVENT_LABELS[message.event.kind]} {gameTitle(message.event.gameId)}
                  </span>

                  {message.event.kind === 'invite' ? (
                    <button
                      type="button"
                      onClick={() => openArcade({ kind: 'invite', inviteId: message.event!.inviteId })}
                      title="Open in the arcade"
                      className={PLATE}
                      {...explain('Opens this game invitation in the arcade.', 'To accept or decline it there. Opening it answers nothing.')}
                    >
                      [ OPEN ]
                    </button>
                  ) : null}
                </p>
              )}
            </li>
          ))
        )}

        {waiting.map((line) => (
          <li
            key={line.id}
            data-pending-line={line.state}
            data-message-id={line.id}
            // On its way: a dashed edge on paper (not faded text, which would fall under the 4.5:1 contrast rule).
            className={`rounded-none border p-2 ${line.state === 'sending' ? 'border-dashed border-ink bg-paper' : 'border-ink bg-bubble-pale'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-label font-bold">
              <span className="inline-flex items-center gap-1">
                <ProfileName author={{ id: line.authorId, displayName: nameById.get(line.authorId) ?? line.authorName }} />
                <span className="text-ink">[ YOU ]</span>
              </span>
              <span className="text-ink">{line.state === 'sending' ? 'SENDING...' : 'NOT SENT'}</span>
            </div>
            <p className="mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink">{line.body}</p>
            {line.state === 'failed' ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => retryPending(line.id)}
                  className={PLATE}
                  {...explain('Sends this message again.', 'It did not reach the other side the first time.')}
                >
                  [ TRY AGAIN ]
                </button>
                <button
                  type="button"
                  onClick={() => removePending(line.id)}
                  className={PLATE}
                  {...explain('Takes this unsent message away.', 'Nothing was sent, so nobody else saw it.')}
                >
                  [ REMOVE ]
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-2 p-2">
        <textarea
          id={`${idPrefix}-body`}
          ref={boxRef}
          rows={2}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            // Slack habit: Enter sends, Shift+Enter starts a new line.
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              void handleSend(true);
            }
          }}
          placeholder={isGroup ? 'Message the group...' : `Message ${peerName}...`}
          aria-label={isGroup ? 'Message to the group' : `Message to ${peerName}`}
          title="ENTER SENDS :: SHIFT+ENTER STARTS A NEW LINE"
          className="mt-1 w-full frame bg-paper p-2 font-mono text-prose text-ink outline-none focus:bg-sun-pale focus:outline-2 focus:outline-offset-1 focus:outline-dotted focus:outline-focus-ring max-sm:p-3"
        />

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={busy}
            className={PLATE_MAIN}
            {...explain('Sends what you have typed to this conversation.', 'Enter does the same; Shift and Enter start a new line.', NOTE.others)}
          >
            {busy ? '[ SENDING... ]' : '[ SEND ]'}
          </button>

          <AsciiEmoticonPicker onPick={insertEmoticon} disabled={busy} />

          {nearLimit ? (
            <span className="text-label text-ink">
              {length} / {MAX_MESSAGE_LENGTH}
            </span>
          ) : null}
          {error === null ? null : <p className="w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar">{error}</p>}
        </div>
      </div>
    </div>
  );
}
