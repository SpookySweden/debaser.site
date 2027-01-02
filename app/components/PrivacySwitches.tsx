'use client';

import { BannedNotice, BlockedList } from './ModerationStanding';
import { useState, useSyncExternalStore } from 'react';
import {
  accountSettingsLoaded,
  madeSwitches,
  serverAccountSettingsLoaded,
  serverMadeSwitches,
  setMadeSwitch,
  subscribeToAccountSettingsLoaded,
  subscribeToMadeSwitches,
} from '../lib/settings/account-settings';
import { MADE_KINDS } from '../lib/settings/settings-rules';
import type { ProfileVisibility } from '../lib/profile/types';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { VISITOR_NAME_KEY } from '../lib/profile/visitor-name';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { RECOMMEND_NOTE } from '../lib/web/recommendations';
import { explain } from '../lib/ui/explain';

/** Each switch and what it shares, in the plain words the PRIVACY tab and the first-look window both use. */
export const PRIVACY_SWITCHES: { key: keyof ProfileVisibility; label: string; note: string }[] = [
  { key: 'showOnline', label: 'ONLINE LAMP', note: 'OTHERS SEE YOUR LAMP, WHEN YOU WERE LAST HERE, AND WHICH STREAM YOU ARE IN.' },
  { key: 'showListening', label: 'MY LISTENING', note: "YOUR PLAYS COUNT, AND YOUR PICTURE CAN SHOW BESIDE SONGS IN OTHER PEOPLE'S PICKS." },
  { key: 'showProfileComments', label: 'PROFILE COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR PROFILE.' },
  { key: 'showAvatarComments', label: 'PICTURE COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR PICTURE.' },
  { key: 'showSongComments', label: 'TRACK COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR TRACK.' },
  { key: 'showTags', label: 'TAGS', note: 'TAGS PEOPLE GAVE YOU SHOW ON YOUR PROFILE. EACH TAG ALSO HAS ITS OWN SWITCH.' },
  // SPEC-room-chat-discuss.md (Luke, 2026-11-16): on by default.
  { key: 'roomChatOnDiscuss', label: 'MY ROOM CHAT ON DISCUSSION PAGES', note: 'WHAT YOU SAY IN A ROOM WHILE SOMETHING PLAYS SHOWS ON ITS DISCUSS PAGE. FROM A PRIVATE ROOM, ONLY PEOPLE WHO WERE IN IT SEE YOUR NAME. OFF TAKES YOUR PAST LINES AWAY TOO.' },
  ...(VISITOR_NAME_KEY.on ? [{ key: 'showNameToVisitors' as const, label: 'MY NAME TO VISITORS', note: 'SOMEBODY NOT SIGNED IN SEES YOUR NAME IN ROOM CHAT ON DISCUSSION PAGES, AND ON PROJECTS AND THEIR DOCUMENTS. OFF: THEY SEE ANON THERE. THE BOARD SHOWS IT EITHER WAY.' }] : []),
];

/** The owner's half of the profile song playing by itself (SPEC-profile-pages.md part 3; Luke, 2026-12-05: "Owner off, visitor on"). */
const SONG_SWITCH = { label: 'PLAY MY SONG TO VISITORS', note: 'YOUR PROFILE SONG STARTS BY ITSELF FOR VISITORS WHO ALSO ALLOW IT. IT NEVER CUTS OFF SOMETHING THEY ALREADY HAVE ON.' };

/**
 * The switches, in large type, each saved the moment it is pressed (SPEC-privacy-phase-1.md).
 *
 * A row's key says what it is now, and being pressed down means ON. A whole row of words beside a small key rather
 * than a checkbox, because the people this tab is for may well be reading it from across a room.
 */
/** `withMade`: the PRIVACY tab shows the POST WHAT I MAKE switches; the first-look window, whose TURN EVERYTHING OFF does not touch them, leaves them out. */
export default function PrivacySwitches({ userId, withMade = true }: { userId: string; withMade?: boolean }) {
  const { profile, read, repository, refresh } = usePublicProfile(userId);
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState<string | null>(null);

  // PLAY MY SONG TO VISITORS (SPEC-profile-pages.md part 3): off until the owner turns it on; saved on the profile.
  const songOn = profile.songAutoplay === true;
  async function pressSong() {
    setBusy(true);
    setFault(null);
    try {
      await repository.saveProfile(userId, { songAutoplay: !songOn });
      await refresh();
    } catch {
      setFault('THAT DID NOT SAVE. TRY AGAIN.');
    } finally {
      setBusy(false);
    }
  }

  async function press(key: keyof ProfileVisibility) {
    setBusy(true);
    setFault(null);
    try {
      await repository.saveProfile(userId, { visibility: { [key]: !profile.visibility[key] } });
      await refresh();
    } catch {
      setFault('THAT DID NOT SAVE. TRY AGAIN.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 text-ink">
      {withMade ? <BannedNotice /> : null}
      <ul>
        {PRIVACY_SWITCHES.map((row) => {
          const on = profile.visibility[row.key];
          return (
            <li key={row.key} className="rule-pixel flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-heading font-bold">{row.label}</p>
                <p className="text-prose">{row.note}</p>
              </div>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${row.label}: ${on ? 'ON' : 'OFF'}`}
                onClick={() => void press(row.key)}
                disabled={busy || !read}
                {...explain(on ? `Turns the ${row.label} switch off.` : `Turns the ${row.label} switch on.`, `On: ${row.note.charAt(0)}${row.note.slice(1).toLowerCase()} Saved the moment you press it.`)}
                className={`${on ? `${PLATE_PRESSED} cursor-pointer` : PLATE} shrink-0 text-heading max-sm:min-h-tap`}
              >
                [ {on ? 'ON' : 'OFF'} ]
              </button>
            </li>
          );
        })}
        {withMade ? (
          <li className="rule-pixel flex items-start justify-between gap-3 py-2" data-privacy-song-autoplay={songOn ? 'on' : 'off'}>
            <div className="min-w-0">
              <p className="text-heading font-bold">{SONG_SWITCH.label}</p>
              <p className="text-prose">{SONG_SWITCH.note}</p>
            </div>
            <button
              type="button"
              aria-pressed={songOn}
              aria-label={`${SONG_SWITCH.label}: ${songOn ? 'ON' : 'OFF'}`}
              onClick={() => void pressSong()}
              disabled={busy || !read}
              {...explain(songOn ? 'Stops your song playing by itself for visitors.' : 'Lets your song play by itself for visitors.', 'It plays only for visitors who also allow it, never over something they already have on, and never for you. Saved the moment you press it.')}
              className={`${songOn ? `${PLATE_PRESSED} cursor-pointer` : PLATE} shrink-0 text-heading max-sm:min-h-tap`}
            >
              [ {songOn ? 'ON' : 'OFF'} ]
            </button>
          </li>
        ) : null}
      </ul>

      {withMade ? <MadeSwitches /> : null}

      {withMade ? <BlockedList /> : null}

      <p className="text-prose">YOU STAY LISTED IN THE DIRECTORY. YOUR COUNTRY FLAG SHOWS ONLY TO PEOPLE WHO ARE SIGNED IN: SET IT IN EDIT PROFILE.</p>

      {fault === null ? null : <p className="text-prose font-bold">{fault}</p>}
      <p className="text-prose text-ink">{RECOMMEND_NOTE}</p>
    </div>
  );
}

/**
 * POST WHAT I MAKE TO THE BOARD (SPEC-forum-v3.md, M1A and M2B): a switch per kind, each on by default, saved with the
 * account's settings (`user_settings.settings.made`). Off stops new `[ MADE ]` rows; it never deletes old ones. Pressable
 * once the account's settings have been read, so a press never saves a guess over them.
 */
function MadeSwitches() {
  const switches = useSyncExternalStore(subscribeToMadeSwitches, madeSwitches, serverMadeSwitches);
  const loaded = useSyncExternalStore(subscribeToAccountSettingsLoaded, accountSettingsLoaded, serverAccountSettingsLoaded);

  return (
    <section aria-labelledby="made-switches-heading" data-made-switches>
      <h3 id="made-switches-heading" className="text-heading font-bold">POST WHAT I MAKE TO THE BOARD</h3>
      <p className="text-prose">ONE LINE A DAY ON THE BOARD, LISTING WHAT YOU MADE PUBLIC. OFF STOPS NEW LINES; OLD ONES STAY.</p>
      <ul>
        {MADE_KINDS.map((row) => {
          const on = switches[row.kind];
          return (
            <li key={row.kind} className="rule-pixel flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-heading font-bold">{row.label}</p>
                <p className="text-prose">{row.line}</p>
              </div>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Post ${row.label.toLowerCase()} to the board: ${on ? 'ON' : 'OFF'}`}
                onClick={() => setMadeSwitch(row.kind, !on)}
                disabled={!loaded}
                {...explain(on ? `Stops posting ${row.label.toLowerCase()} to the board.` : `Starts posting ${row.label.toLowerCase()} to the board.`, 'On, one line a day on the board lists what you made public. Off stops new lines; old ones stay.')}
                className={`${on ? `${PLATE_PRESSED} cursor-pointer` : PLATE} shrink-0 text-heading max-sm:min-h-tap`}
                data-made-switch={row.kind}
              >
                [ {on ? 'ON' : 'OFF'} ]
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
