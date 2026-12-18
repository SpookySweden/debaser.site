'use client';

import { useState } from 'react';
import { authorFromAccount } from '../lib/auth/author';
import { resetMockAuth } from '../lib/auth/mock-auth';
import { isSiteAccount } from '../lib/auth/builtin-account';
import { canKeepMyThings, pressMyThings } from '../lib/export/export-press';
import { profileNameColour } from '../lib/profile/name-colours';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { PLATE_LARGE } from '../lib/ui/controls';
import AccountProfilePanel from './AccountProfilePanel';
import AccountSecurityPanel from './AccountSecurityPanel';
import { useAuth } from './AuthProvider';
import { useForum } from './ForumProvider';
import ProfileBoardActivity from './ProfileBoardActivity';
import ProfileName from './ProfileName';
import TimeStamp from './TimeStamp';
import { explain, NOTE } from '../lib/ui/explain';

/**
 * DOWNLOAD MY THINGS (SPEC-download-my-things.md push 4): one press starts the zip on SERVER, the DOWNLOADS window and the
 * side panel's key show how far it is (it is a line in that list), and the browser saves the file. Its own words here are
 * the job's, or why not (once a day, short of room).
 */
function MyThingsKey({ userId }: { userId: string }) {
  const [working, setWorking] = useState(false);
  const [words, setWords] = useState<string | null>(null);

  async function press() {
    setWorking(true);
    setWords('STARTING');
    const outcome = await pressMyThings(userId, undefined, (said, percent) => setWords(percent === null ? said : `${said} ${Math.round(percent)}%`));
    setWorking(false);
    setWords(outcome.state === 'sent' ? 'SENT TO YOUR BROWSER ✓' : outcome.words);
  }

  return (
    <>
      <button type="button" onClick={() => void press()} disabled={working} className={PLATE_LARGE} data-download-my-things {...explain('Makes one zip of everything you made here and what the site keeps about you, and your browser saves it.', 'It is made on the site\'s computer and takes a little while; once a day.')}>
        [ DOWNLOAD MY THINGS ]
      </button>
      {words === null ? null : (
        <p className="w-full text-label font-bold text-ink" role="status" data-my-things-said>
          {words}
        </p>
      )}
    </>
  );
}

/**
 * The signed-in half of the account page.
 *
 * Section order: the public profile (what visitors see), the account itself
 * (EDIT ACCOUNT: name, sign-in email, password), the board activity that carries
 * this account's id, and the session controls in the danger zone.
 */
export default function AccountDetails() {
  const { user, usingMockAuth, signOut, deleteAccount } = useAuth();
  const forum = useForum();
  // The account's own swatch, so its name reads here exactly as it does on the board.
  const { profile } = usePublicProfile(user?.id ?? null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (user === null) return null;

  // Captured after the guard so the handlers below keep a non-null id.
  const accountId = user.id;

  const keepsThings = canKeepMyThings(user);

  async function handleDelete() {
    if (!confirmDelete) {
      // The key itself turns to [ CONFIRM DELETE ], so no message.
      setConfirmDelete(true);
      return;
    }

    setBusy(true);
    const result = await deleteAccount();
    setBusy(false);
    // A success signs out, and this panel unmounts with it: only a failure has anyone to read it.
    if (!result.ok) setMessage(result.error);
  }

  return (
    <div className="space-y-3">
      <div id="public-profile">
        <AccountProfilePanel userId={accountId} />
      </div>

      <AccountSecurityPanel />

      <section
        id="account-summary"
      >
        <div className="title-line text-accent-ink">
          <span>ACCOUNT DETAILS</span>
        </div>

        <div className="space-y-2 p-3 text-label font-bold text-ink">
          {/* The one place the page names the account (SPEC-less-text.md): the account's own name, which
              is always set, rather than the profile row's, which can still read 'Anonymous'. */}
          <p>
            NAME:{' '}
            <ProfileName
              author={authorFromAccount(user)}
              colour={profileNameColour(profile)}
              lamp={false}
            />
          </p>
          <p>EMAIL: {user.email.length === 0 ? 'NONE' : user.email}</p>
          <p>
            CREATED: <TimeStamp at={user.createdAt} />
          </p>
          {isSiteAccount(accountId) ? (
            <p className="text-accent-ink">HOUSE ACCOUNT</p>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void signOut()} disabled={busy} className={PLATE_LARGE} {...explain('Signs you out of DEBASER_OS in this browser.', 'Your account and everything in it stay as they are; log in again to come back.')}>
              [ SIGN OUT ]
            </button>
          </div>

          {message === null ? null : <p className="text-label font-bold text-ink">{message}</p>}
        </div>
      </section>

      {/* The same list a profile carries (Luke, 2026-11-14): folded until its key is pressed, posts and replies, each
          row leading straight to its place on the board. The THREADS / REPLIES counts that stood here went with the
          old list: the fold is shut by default, so nothing was left to count over. */}
      <div id="activity">
        <ProfileBoardActivity userId={accountId} threads={forum.threads} ready={forum.ready} />
      </div>

      {keepsThings ? (
        <section id="your-things">
          <div className="title-line text-accent-ink">
            <span>YOUR THINGS</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 p-3 text-label font-bold text-ink">
            <p className="w-full">EVERYTHING YOU MADE HERE, AND WHAT THE SITE KEEPS ABOUT YOU, IN ONE ZIP.</p>
            <MyThingsKey userId={accountId} />
          </div>
        </section>
      ) : null}

      {/* Only the local backend can delete from here; on Supabase the section would hold nothing to press. */}
      {usingMockAuth ? (
        <section
          id="danger-zone"
        >
          <div className="flex items-center justify-between bg-bubble-pale px-2 py-1 text-key font-bold text-ink-bar">
            <span>DANGER ZONE</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 p-3 text-label font-bold text-ink">
            {confirmDelete && keepsThings ? (
              <div className="flex w-full flex-wrap items-center gap-2" data-delete-offer>
                <span>DOWNLOAD YOUR THINGS FIRST?</span>
                <MyThingsKey userId={accountId} />
              </div>
            ) : null}
            <button type="button" onClick={() => void handleDelete()} disabled={busy} className={PLATE_LARGE} {...explain(confirmDelete ? 'Deletes this account now, and signs you out.' : 'Asks to delete this account: the key turns into CONFIRM DELETE, and a second press deletes it.', 'Only on a copy of the site running with local test accounts; the real site has no such key here.', NOTE.undo)}>
              {confirmDelete ? '[ CONFIRM DELETE ]' : '[ DELETE ACCOUNT ]'}
            </button>
            {confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(false)} disabled={busy} className={PLATE_LARGE} data-keep-account {...explain('Calls the delete off: the key goes back to DELETE ACCOUNT.', 'Nothing was deleted.')}>
                [ KEEP MY ACCOUNT ]
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                resetMockAuth();
                setMessage('LOCAL ACCOUNTS CLEARED.');
              }}
              className={PLATE_LARGE}
              {...explain("Wipes every local test account kept in this browser, and signs you out; the site's house account is made again.", 'For trying the site afresh on a copy that runs with local test accounts.', NOTE.undo)}
            >
              [ CLEAR LOCAL ACCOUNTS ]
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
