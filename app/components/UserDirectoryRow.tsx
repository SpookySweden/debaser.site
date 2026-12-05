'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { UserDirectoryRow as DirectoryRow } from '../lib/profile/directory';
import { letterCatcherProps, useLetterCatcher } from '../lib/letters/letter-drag';
import { inkOnNameColour, nameColourDark, profileNameColour } from '../lib/profile/name-colours';
import { presenceLine } from '../lib/profile/presence';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import CharacterPortrait from './CharacterPortrait';
import ProfileAvatarLink from './ProfileAvatarLink';
import { usePresence } from './PresenceProvider';
import ProfileLink from './ProfileLink';
import ProfileName from './ProfileName';
import RelativeShort from './RelativeShort';
import StatusDot from './StatusDot';
import WatchKey from './WatchKey';

/**
 * The row's hover fill: the account's name colour, in the value each theme draws the name in, and the ink
 * that reads on it (`.name-glow` in globals.css). Undefined for a name with no colour, which lights up in
 * the page's own ink instead.
 */
function glowStyle(chosen: string | undefined): CSSProperties | undefined {
  if (chosen === undefined) return undefined;
  const dark = nameColourDark(chosen) ?? chosen;

  return {
    '--glow': chosen,
    '--glow-ink': inkOnNameColour(chosen),
    '--glow-dark': dark,
    '--glow-ink-dark': inkOnNameColour(dark),
  } as CSSProperties;
}

/** What the side panel's one-letter marks stand for, said under the pointer. */
const ADMIN_TIP = 'Admin';
const BANNED_TIP = 'Banned';

type UserDirectoryRowProps = {
  row: DirectoryRow;
  /** The signed-in account, or null: only a signed-in visitor gets a message button. */
  viewerId: string | null;
  /** True while this row's conversation is being opened. */
  busy?: boolean;
  /** Opens the conversation with this account. The row is inert without it. */
  onMessage?: (otherId: string) => void;
  /**
   * Anything else this screen can do with the account, drawn where the message button goes.
   *
   * The arcade invites where the directory messages, and both are a verb on the same account - so
   * the slot is here rather than a second row component: one row means the lamp, the picture, the
   * coloured name and the `[ ADMIN ]` / `[ YOU ]` / `[ BANNED ]` marks are the same on both screens,
   * and there is no second copy of them to fall out of step.
   */
  actions?: ReactNode;
  /**
   * The side panel's row: a glance rather than a listing.
   *
   * The panel is 18rem of column, so it keeps what identifies an account and what says whether they
   * are about: the picture, the name, its marks (`[ A ]` and `[ X ]` short, with a tip saying what
   * each stands for), and how long ago they were last here in one character (`22s`).
   */
  compact?: boolean;
  /** Off for a visitor with no session, who is not told who is around. */
  lamp?: boolean;
};

/**
 * One line of the user directory.
 *
 * Left to right: the lamp and how long ago the account was last here (`3w`, the side panel's reading;
 * the longer `LAST ONLINE ...` line is the lamp's tip), the account's picture and name (the name
 * in the colour that account chose, both opening its public profile), the `[ ADMIN ]` / `[ YOU ]` /
 * `[ BANNED ]` marks, and the buttons that ask something of it - a conversation, an invitation, or
 * whatever else the screen passing them in has to offer. No join date: it never changes, and the
 * profile has it (SPEC-efficiency.md).
 *
 * The lamp is drawn straight from `StatusDot` rather than through `ProfileName`,
 * and that is deliberate: the house account wears no lamp on the board - a post an
 * item owns is signed by the archive even though a visitor's comment opened it -
 * but this page is about accounts, and debaser.site is one of them.
 */
export default function UserDirectoryRow({
  row,
  viewerId,
  busy = false,
  onMessage,
  actions,
  compact = false,
  lamp = true,
}: UserDirectoryRowProps) {
  const author = { id: row.account.id, displayName: row.account.displayName };
  const showMessage = onMessage !== undefined && viewerId !== null && !row.you;
  const asked = showMessage || actions !== undefined;
  const { profile } = usePublicProfile(row.account.id);
  const glow = glowStyle(profileNameColour(profile));
  // No stamp to read is a lamp switched off: the plain box in the lamp's place, and no time for that person.
  const known = lamp && (row.you || row.record !== undefined);
  const { lampPrivate } = usePresence(row.account.id);
  // Until the lamps are read, the lamp's room is kept empty, so the row doesn't jump when the answer comes.
  const lampSlot = known ? <StatusDot status={row.status} record={row.record} /> : lamp ? <StatusDot status="private" className={lampPrivate ? undefined : 'invisible'} /> : null;

  // A letter in the air (SPEC-letter-drag.md; Luke, 2026-11-14): everyone who can catch it wears a dotted outline, and the
  // one under the pointer a solid one, because letting go there sends it at once. The outlines sit inside the row, so
  // nothing moves. Your own row never lights up.
  const caught = useLetterCatcher(row.account.id);
  const catching = row.you || caught === 'none' ? '' : caught === 'over' ? 'outline outline-2 -outline-offset-2 outline-accent-ink' : 'outline outline-2 -outline-offset-2 outline-dotted outline-accent-ink';

  /**
   * The panel's row: one line, and only the parts a glance needs.
   *
   * The lamp is the whole of the presence reading here - no word beside it, because the colours are
   * explained once, in the list's title-line tip - and the last-seen reading is the compact one (`22s`).
   *
   * No join date: it is the one fact on this row that never changes, which makes it the right one to
   * leave to the profile. The `[ A ]` mark still rides the name, because it changes how the account
   * is read; `[ YOU ]` does too, because a reader scanning for themselves should find themselves.
   */
  if (compact) {
    return (
      <li
        className={`name-glow flex items-center gap-1 border-b border-ink px-2 py-1 text-label font-bold last:border-b-0 ${row.admin ? 'bg-sun-pale' : ''} ${catching}`}
        style={glow}
        {...letterCatcherProps(row.account.id, row.you)}
      >
        {lampSlot}

        <ProfileAvatarLink author={author} size={20} showName={false} />

        {/* The cut-off long name is inside the link, not on it: a link that clips itself would clip its own 24px hit area
            (`.hit`, review fixes 2026-11-17). */}
        <ProfileLink author={author} className="glow-link min-w-0 flex-1">
          <span className="block truncate">
            <ProfileName author={author} lamp={false} />
          </span>
        </ProfileLink>

        {/* In a live room: the key that joins them (SPEC-watch-together.md, decision 4). */}
        <WatchKey userId={row.account.id} />

        {row.admin ? (
          <span className="shrink-0 border border-ink-plate bg-ena px-1 text-ink-bar" title={ADMIN_TIP}>
            [ A ]
          </span>
        ) : null}
        {row.you ? <span className="shrink-0 border border-ink-plate bg-paper px-1 text-ink">[ YOU ]</span> : null}
        {row.account.banned === true ? (
          <span className="shrink-0 border border-ink-plate bg-bubble-pale px-1 text-ink-bar" title={BANNED_TIP}>
            [ X ]
          </span>
        ) : null}

        {/* How long ago, in one character. `ONLINE NOW` is the lamp's green and needs no number; a
            reading that could not be taken says `--` rather than inventing one; yellow says `AWAY`. */}
        {known ? (
          <span className="glow-text shrink-0 text-ink" title={presenceLine(row.status, row.record)}>
            {row.status === 'online' ? 'NOW' : row.status === 'away' ? 'AWAY' : <RelativeShort at={row.record?.lastSeenAt ?? null} />}
          </span>
        ) : null}
      </li>
    );
  }

  return (
    <li
      className={`name-glow flex flex-wrap items-center gap-x-3 border-b border-ink p-1 text-label font-bold last:border-b-0 ${
        row.admin ? 'bg-sun-pale' : ''
      } ${catching}`}
      style={glow}
      {...letterCatcherProps(row.account.id, row.you)}
    >
      {/* The lamp and its age, as the side panel's rows draw them: `NOW` while the lamp is green, `AWAY` while it is yellow, else
          how long ago in one character (`3w`). A fixed narrow column, so the names still line up. */}
      {lamp ? (
        <span
          className="inline-flex w-12 shrink-0 items-center gap-1"
          title={known ? presenceLine(row.status, row.record) : undefined}
        >
          {lampSlot}
          {known ? (
            <span className="glow-text text-ink">
              {row.status === 'online' ? 'NOW' : row.status === 'away' ? 'AWAY' : <RelativeShort at={row.record?.lastSeenAt ?? null} />}
            </span>
          ) : null}
        </span>
      ) : null}

      <span className="inline-flex min-w-0 flex-wrap items-center gap-1">
        <ProfileAvatarLink author={author} size={28} showName={false} />
        <ProfileLink author={author} className="glow-link">
          <ProfileName author={author} lamp={false} />
        </ProfileLink>
        {/* Their character's still portrait (SPEC-character-everywhere.md): the full USERS rows, not the side panel's. */}
        <CharacterPortrait author={author} />
        <WatchKey userId={row.account.id} />
        {row.admin ? (
          <span className="border border-ink-plate bg-ena px-1 text-ink-bar">[ ADMIN ]</span>
        ) : null}
        {row.you ? <span className="border border-ink-plate bg-paper px-1 text-ink">[ YOU ]</span> : null}
        {/* Banned is worth saying out loud: their posts are hidden from everybody
            but the admin, so the name would otherwise just look quiet. */}
        {row.account.banned === true ? (
          <span className="border border-ink-plate bg-bubble-pale px-1 text-ink-bar">[ BANNED ]</span>
        ) : null}
      </span>

      {asked ? (
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {showMessage ? (
            <button
              type="button"
              onClick={() => onMessage?.(row.account.id)}
              disabled={busy}
              className={PLATE}
              {...explain('Opens a private conversation with this person in COMMS.', 'If you have talked before, it opens that conversation; otherwise it starts a new one. Only the two of you see it.')}
            >
              {busy ? '[ OPENING... ]' : '[ MESSAGE ]'}
            </button>
          ) : null}
          {actions}
        </span>
      ) : null}
    </li>
  );
}
