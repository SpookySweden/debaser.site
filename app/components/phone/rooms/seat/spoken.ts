import { readRemark } from '../../../../lib/watch/remarks';
import { isGuestLabel } from '../../../../lib/watch/rules';
import type { DiscussLine, WatchMessage } from '../../../../lib/watch/types';

/** One thing said, as the phone's room shows it: chat, or a comment with the moment it was left at. */
export type Spoken = {
  key: string;
  who: string;
  /** Null for a guest, and for a name the reader may not know. */
  authorId: string | null;
  guest: boolean;
  mine: boolean;
  words: string;
  /** The moment of a comment; null for chat. */
  at: number | null;
  /** Where it stands in the talk. */
  since: string;
  /** What to say of when it was said. */
  when: string;
  /** The play it was said over. */
  play: string | null;
  /** From another evening, come again as its moment went by. */
  again: boolean;
  message: WatchMessage | null;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `21:04` today, `1 November` before. */
export function whenSaid(iso: string, now: Date): string {
  const said = new Date(iso);
  if (said.toDateString() === now.toDateString()) return `at ${String(said.getHours()).padStart(2, '0')}:${String(said.getMinutes()).padStart(2, '0')}`;
  return `on ${said.getDate()} ${MONTHS[said.getMonth()]}${said.getFullYear() === now.getFullYear() ? '' : ` ${said.getFullYear()}`}`;
}

const bare = (label: string) => label.replace(/ \[GUEST\]$/, '');

export function spoken(message: WatchMessage, me: string | null, now: Date): Spoken {
  const remark = readRemark(message);
  const guest = isGuestLabel(message.authorLabel);
  return {
    key: message.id,
    who: bare(message.authorLabel),
    authorId: guest ? null : message.authorId,
    guest,
    mine: message.authorId === me,
    words: remark?.words ?? message.body,
    at: remark?.at ?? null,
    since: message.createdAt,
    when: whenSaid(message.createdAt, now),
    play: message.queueEntryId,
    again: false,
    message,
  };
}

/** A comment from another evening (the thing's DISCUSS lines, which the database has already cut to what this reader may see). */
export function spokenAgain(line: DiscussLine, me: string | null, since: string, play: string, now: Date): Spoken | null {
  const remark = readRemark(line);
  if (remark === null) return null;
  return {
    key: `again-${line.id}`,
    who: bare(line.authorLabel),
    authorId: line.guest ? null : line.authorId,
    guest: line.guest,
    mine: line.authorId !== null && line.authorId === me,
    words: remark.words,
    at: remark.at,
    since,
    when: whenSaid(line.saidAt, now),
    play,
    again: true,
    message: null,
  };
}

/** The newest first. */
export const newestFirst = (said: readonly Spoken[]): Spoken[] => [...said].sort((a, b) => b.since.localeCompare(a.since));
