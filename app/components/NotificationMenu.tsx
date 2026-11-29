'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { openDesk } from '../lib/desk/desk-window';
import { openArcade } from '../lib/games/arcade-window';
import {
  notificationLabel,
  notificationPlaceWord,
  splitNotifications,
  unreadNotificationCount,
} from '../lib/notifications/feed';
import { notificationHref } from '../lib/notifications/links';
import type { AppNotification } from '../lib/notifications/types';
import { useLiveRooms } from '../lib/watch/use-music-room';
import { useNotifications } from './NotificationsProvider';
import ProfileName from './ProfileName';
import TimeStamp from './TimeStamp';
import { PLATE_LINK, TITLE_BAR, TITLE_BAR_BUTTON } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * What kind of news a row is, as the badge this site already uses for that: navy for a tag and
 * maroon for a reply, the same two colours the board's own plates wear (`♪ MP3` is navy, `PINNED`
 * is maroon). An invitation takes the third colour Win95 gave a "go" - the dark green - because a
 * row you can act on in one press should not look like the two you can only read.
 *
 * None of the three moves with the theme, so the letters are the bar ink: `text-paper` turned
 * Nigrosine in the dark theme, 1.91:1 on navy and 1.18:1 on the Black invite badge.
 */
const KIND_BADGE: Record<AppNotification['kind'], string> = {
  tag: 'bg-ena',
  reply: 'bg-bubble-pale',
  invite: 'bg-ena-deep',
  recommend: 'bg-ena',
  // SPEC-notifications.md: the same three colours, so no new pair to prove readable.
  letter: 'bg-ena',
  live: 'bg-bubble-pale',
  comic: 'bg-ena-deep',
  comic_reply: 'bg-bubble-pale',
  report: 'bg-bubble-pale',
};

/** The three letters on that badge. */
const KIND_TAG: Record<AppNotification['kind'], string> = {
  tag: 'TAG',
  reply: 'REPLY',
  invite: 'GAME',
  recommend: 'REC',
  letter: 'LETTER',
  live: 'LIVE',
  comic: 'COMIC',
  comic_reply: 'REPLY',
  report: 'REPORT',
};

/** A group heading inside the list: the flat grey bar a Win95 list view headed a section with. */
const GROUP_HEAD = 'border-y border-ink bg-bubble-pale px-1 py-0.5 text-label font-bold text-ink-bar';

/**
 * One line of the feed.
 *
 * Everything it says comes off the row: who did it, what they did, which post, and a snippet of
 * the words. Nothing is looked up and nothing is guessed, so a notification cannot describe
 * something other than what happened.
 *
 * It is laid out as a list row rather than a paragraph - marker, kind, who, when, then the words
 * and the post - because that is what a feed of twelve of them has to be read as: down the left
 * edge the two things that differ between rows (is it new, is it a tag or a reply), down the right
 * the sentence. The tagger's name carries the presence lamp every other name in the app carries,
 * so a row can say that the account behind it is around.
 *
 * Opening one is what marks it read - a notification you have acted on is a notification you have
 * seen - and it takes the reader to the post itself, via the same `#thread-<id>` anchor the
 * board's own links use.
 */
function NotificationRow({
  item,
  liveRooms,
  onOpen,
  onDismiss,
}: {
  item: AppNotification;
  /** The rooms on now (null until known), so a live line says IS LIVE or WAS LIVE. */
  liveRooms: Set<string> | null;
  onOpen: (item: AppNotification) => void;
  onDismiss: () => void;
}) {
  const unread = item.readAt === null;
  // A row written before the arcade exists has no `inviteId` at all, so absence means "no game".
  const inviteId = item.inviteId ?? null;
  const isInvite = item.kind === 'invite' && inviteId !== null;
  // Where the row goes, asked of the one place every screen asks (`notificationHref`): an invitation is the arcade's
  // own address, a letter or recommendation opens on RECOMMENDED, a live room or comic page the address the database
  // filed, anything else the post itself.
  const target = notificationHref(item);
  const label =
    item.kind === 'live' && item.roomId && liveRooms !== null
      ? liveRooms.has(item.roomId)
        ? 'IS LIVE'
        : 'WAS LIVE'
      : notificationLabel(item.kind);
  // A live room or a comic alert carries no words of anybody's: no quoted line for them.
  const quiet = (item.kind === 'live' || item.kind === 'comic') && item.body.length === 0;

  const body = (
    <>
      <span className="flex flex-wrap items-center gap-x-1">
        {/* The marker: filled navy while unread, flat grey once seen. */}
        <span
          {...(unread ? { 'aria-label': 'Unread', title: 'Unread' } : { 'aria-hidden': true })}
          className={`inline-block h-2 w-2 shrink-0 border ${
            unread ? 'border-ink-plate bg-ena' : 'border-ink bg-sun-pale'
          }`}
        />
        <span
          className={`shrink-0 px-1 text-label leading-readout text-ink-bar ${KIND_BADGE[item.kind]}`}
          title={notificationLabel(item.kind)}
        >
          {KIND_TAG[item.kind]}
        </span>
        {item.kind === 'comic' ? null : <ProfileName author={{ id: item.actorId, displayName: item.actorName }} />}
        <span className={unread ? 'text-ink' : 'text-ink'}>{label}</span>
        <span className="ml-auto shrink-0 font-normal text-ink">
          <TimeStamp at={item.createdAt} />
        </span>
      </span>

      {quiet ? null : (
        <span className={`mt-1 block truncate ${unread ? 'text-ink' : 'font-normal text-ink'}`}>
          {item.body.length === 0 ? '...' : `"${item.body}"`}
        </span>
      )}

      <span className="mt-0.5 flex items-center gap-2 font-normal text-ink">
        <span className="truncate">
          {`${notificationPlaceWord(item.kind)}: `}
          {item.threadTitle.length === 0
            ? item.kind === 'invite'
              ? 'A GAME'
              : item.kind === 'live'
                ? 'THEIR ROOM'
                : item.kind === 'letter'
                  ? 'A LETTER'
                  : 'A POST'
            : item.threadTitle}
        </span>
        {isInvite ? (
          <span className="ml-auto shrink-0 key px-0.5 py-0.5 text-label font-bold">
            [ SEE INVITE ]
          </span>
        ) : null}
      </span>
    </>
  );

  const className = `block w-full rounded-none border p-1 text-left text-label font-bold ${
    unread
      ? 'border-ink bg-paper text-ink'
      : 'border-ink bg-bubble-pale text-ink-bar [--key-ink:var(--color-ink-bar)] [--key-hover-ink:var(--color-bubble-pale)] [--key-quiet-ink:var(--color-ink-bar)] hover:text-ink hover:[--key-ink:var(--color-accent-ink)]'
  } hover:bg-ice-pale max-sm:min-h-tap`;

  // EXPLAIN (Luke, 2026-11-27): what pressing a notification does.
  const explainWords = isInvite
    ? explain('Opens the ARCADE on this game invitation, to accept or decline it there.', 'Nothing is answered by opening it. The notification then counts as read.')
    : explain(
        target === null ? 'Marks this notification read.' : 'Goes to what this notification is about, and marks it read.',
        'Who did it, what kind it is, when, and the words they wrote. A filled square means you have not opened it yet.',
      );

  if (target === null) {
    return (
      <li>
        <button
          type="button"
          {...explainWords}
          className={`${className} cursor-pointer`}
          onClick={() => {
            onOpen(item);
            onDismiss();
          }}
        >
          {body}
        </button>
      </li>
    );
  }

  return (
    <li>
      <Link
        href={target}
        {...explainWords}
        className={`${className} cursor-pointer`}
        onClick={(event) => {
          // An invitation opens the arcade *here*, over whatever is being read: walking the reader to
          // `/forum` would cost them their place to answer a knock. The address stays on the row, so
          // a middle click, a copy or a reload still means exactly what it says.
          if (isInvite && inviteId !== null) {
            event.preventDefault();
            openArcade({ kind: 'invite', inviteId });
          }

          onOpen(item);
          onDismiss();
        }}
      >
        {body}
      </Link>
    </li>
  );
}

/** One group of rows under its own heading. */
function NotificationGroup({
  label,
  items,
  liveRooms,
  onOpen,
  onClose,
}: {
  label: string;
  items: AppNotification[];
  liveRooms: Set<string> | null;
  onOpen: (item: AppNotification) => void;
  onClose: () => void;
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <p className={GROUP_HEAD}>
        {label} :: {items.length}
      </p>
      <ul className="space-y-1 p-1">
        {items.map((item) => (
          <NotificationRow key={item.id} item={item} liveRooms={liveRooms} onOpen={onOpen} onDismiss={onClose} />
        ))}
      </ul>
    </section>
  );
}

type NotificationMenuProps = {
  /** Closes the menu: the side panel hides its panel, a phone closes its window. */
  onClose: () => void;
  /**
   * True when the menu draws its own Win95 title bar (the panel under the bell). False inside a
   * `PopoutWindow`, which already has one - two title bars on one pop-up is one too many.
   */
  chrome?: boolean;
};

/**
 * The notification menu: recent tags and replies, newest first, together.
 *
 * It is one list rather than two because recency is the only order that matters here - what is
 * waiting for an answer is at the top whichever kind it is. Unread rows carry the filled square
 * and the white row; read ones go flat and grey, so what is new is legible at a glance without
 * a separate counter to reconcile.
 *
 * Drawn as a panel and as a phone window over the same code: the bell in the side panel opens it
 * in place, and the profile button on a phone opens it in a pop-up.
 */
export default function NotificationMenu({ onClose, chrome = true }: NotificationMenuProps) {
  const notifications = useNotifications();
  const { userId, items, error, ready, markRead, markAllRead, retry } = notifications;
  const unread = unreadNotificationCount(items);
  // What is waiting, then what has been seen: the two groups the list is drawn in.
  const { fresh, earlier } = splitNotifications(items);
  const open = (opened: AppNotification) => {
    void markRead(opened.id);
  };
  // The rooms on now, read while the menu is open, so a picked person's line says IS LIVE or WAS LIVE.
  const { rooms } = useLiveRooms();
  const liveRooms = useMemo(() => (rooms === null ? null : new Set(rooms.map(({ room }) => room.id))), [rooms]);

  return (
    <div className={chrome ? 'w-full frame bg-sun-pale' : 'w-full'}>
      {!chrome ? null : (
        <div className={TITLE_BAR}>
          {/* The count is on the bell under it already; the panel is too narrow for both and the close key. */}
          <span>NOTIFICATIONS</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the notifications"
            title="Close"
            className={TITLE_BAR_BUTTON}
            {...explain('Closes the notifications list.', 'Nothing is marked read by closing; the bell keeps its count.')}
          >
            [ × ]
          </button>
        </div>
      )}

      {userId === null ? (
        <p className="p-2 text-label font-bold text-ink">
          <Link href="/account" onClick={onClose} className={PLATE_LINK} {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Notifications are for an account: replies to your posts, tags, letters and invitations.')}>
            [ LOG IN ]
          </Link>{' '}
          TO GET NOTIFICATIONS
        </p>
      ) : !ready ? (
        <p className="p-2 text-label font-bold text-ink">READING THE NOTIFICATIONS...</p>
      ) : error !== null ? (
        <div className="p-2 text-label font-bold text-ink">
          <p className="w-fit bg-bubble-pale px-1 text-ink-bar">FEED OFFLINE :: {error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-1 cursor-pointer key px-1 py-1 text-label font-bold"
            {...explain('Asks for your notifications again.', 'They could not be read just now, often because the connection dropped for a moment.')}
          >
            [ RETRY ]
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="p-2 text-label font-bold text-ink">NOTHING YET.</p>
      ) : (
        // One scrolling pane for both groups, so the headings stay with their rows.
        <div className="max-h-64 overflow-y-auto">
          <NotificationGroup label="[ NEW ]" items={fresh} liveRooms={liveRooms} onOpen={open} onClose={onClose} />
          <NotificationGroup label="[ EARLIER ]" items={earlier} liveRooms={liveRooms} onOpen={open} onClose={onClose} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-ink p-1">
        <button
          type="button"
          disabled={unread === 0}
          onClick={() => {
            void markAllRead();
          }}
          className="cursor-pointer key px-1 py-1 text-label font-bold disabled:cursor-not-allowed"
          {...explain('Marks every notification read at once, without opening them.', 'Clears the bell\'s NEW count. They all stay in the list under EARLIER.', "CAN'T BE UNDONE: THEY CAN'T BE MADE UNREAD AGAIN.")}
        >
          [ MARK ALL READ ]
        </button>
        <Link
          href="/forum"
          onClick={onClose}
          className="cursor-pointer key px-1 py-1 text-label font-bold"
          {...explain('Goes to the FORUM board.', 'Where the posts and replies these notifications point at live.')}
        >
          [ BOARD ]
        </Link>
        {/* The DESK from where the notifications are (Luke, 2026-11-21): what is waiting, gathered. Signed in only. */}
        {userId === null ? null : (
          <button
            type="button"
            onClick={() => {
              openDesk();
              onClose();
            }}
            className="cursor-pointer key px-1 py-1 text-label font-bold"
            data-bell-desk
            {...explain('Opens YOUR DESK: what is waiting for you, gathered in one window.', 'Continue reading, replies to you, who is live now, news from people you talk to, and what is waiting for you.')}
          >
            [ ▭ DESK ]
          </button>
        )}
      </div>
    </div>
  );
}
