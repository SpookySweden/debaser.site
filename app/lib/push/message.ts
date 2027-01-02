import { shownName } from '../auth/neutral-name';
import { notificationHref } from '../notifications/links';
import { isNotificationKind } from '../notifications/types';
import { phoneHref } from '../phone/phone-href';
import { PHONE_ROOT } from '../phone/paths';

/**
 * What one ping says (R1130-71 pings; the plan Luke OK'd: "the kind, who did it, up to ~100 characters and the page it
 * opens"), built from one row the database hands the ping route (`notify_push_payload`). Nothing else goes in: no email
 * address, no id beyond the address, no private room's secret.
 */
export type PingRow = {
  kind: string;
  actor_name: string | null;
  words: string | null;
  /** The post's title for a bell line, a group's name for a message ('' in a two-person conversation). */
  place: string | null;
  thread_id: string | null;
  invite_id: string | null;
  recommendation_id: string | null;
  room_id: string | null;
  href: string | null;
};

export type Ping = {
  /** "REPLY · DRIVE C" */
  title: string;
  /** Up to 100 characters of the words. */
  body: string;
  /** The phone address it opens. */
  url: string;
  /** One line a notification: a second ping for the same line replaces the first on the phone. */
  tag: string;
};

export const PING_WORDS_MAX = 100;

const KIND_WORD: Record<string, string> = {
  tag: 'TAG',
  reply: 'REPLY',
  invite: 'GAME',
  recommend: 'RECOMMENDED',
  letter: 'LETTER',
  live: 'LIVE',
  comic: 'COMIC',
  comic_reply: 'REPLY',
  message: 'MESSAGE',
};

const SITE = 'https://debaser.site';
const clip = (text: string | null | undefined, max: number): string => {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
};

/** The phone address for a bell line (the bell's own address, as the phone names it), or the phone's NOTIFICATIONS. */
function bellUrl(row: PingRow): string {
  if (!isNotificationKind(row.kind)) return `${PHONE_ROOT}/notifications`;
  const desktop = notificationHref({
    id: '',
    userId: '',
    kind: row.kind,
    actorId: null,
    actorName: shownName(row.actor_name) ?? '',
    threadId: row.thread_id,
    threadTitle: row.place ?? '',
    body: row.words ?? '',
    gameId: null,
    inviteId: row.invite_id,
    recommendationId: row.recommendation_id,
    href: row.href,
    roomId: row.room_id,
    createdAt: '',
    readAt: null,
  });
  if (desktop === null) return `${PHONE_ROOT}/notifications`;
  return phoneHref(desktop, `${SITE}${PHONE_ROOT}/notifications`) ?? `${PHONE_ROOT}/notifications`;
}

export function pingFrom(row: PingRow, source: 'bell' | 'message', id: string): Ping {
  const word = KIND_WORD[row.kind] ?? 'DEBASER';
  const who = clip(shownName(row.actor_name), 60).toUpperCase();
  const place = clip(row.place, 60);
  const title = source === 'message' && place !== '' ? `${word} · ${who} IN ${place.toUpperCase()}` : who === '' ? word : `${word} · ${who}`;
  return {
    title,
    body: clip(row.words, PING_WORDS_MAX),
    url: source === 'message' ? `${PHONE_ROOT}/comms` : bellUrl(row),
    tag: `${source}:${id}`,
  };
}
