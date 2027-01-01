'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import {
  accountTier,
  accountWindowRequested,
  accountWindowServerState,
  accountWindowState,
  ACCOUNT_WINDOW,
  closeAccountWindow,
  openAccountWindow,
  subscribeToAccountWindow,
  withoutAccountWindow,
  type AccountTier,
} from '../lib/auth/account-window';
import { authorFromAccount } from '../lib/auth/author';
import type { AccountUser } from '../lib/auth/types';
import { displayCrop } from '../lib/profile/avatar-crop';
import { profileNameColour } from '../lib/profile/name-colours';
import { presenceLabel } from '../lib/profile/presence';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { currentAvatarVersion } from '../lib/profile/visibility';
import { PLATE, PLATE_LINK, PLATE_MAIN, TITLE_BAR_INACTIVE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { setSiteHidden } from '../lib/ui/site-hidden';
import { resetLayout } from '../lib/ui/window-layout';
import { useAuth } from './AuthProvider';
import DockWindow from './DockWindow';
import { useForum } from './ForumProvider';
import NotificationMenu from './NotificationMenu';
import { ConstitutionChoice, ThemeList } from './PreferencesWindow';
import { usePresence } from './PresenceProvider';
import PrivacySwitches from './PrivacySwitches';
import ProfileAvatar from './ProfileAvatar';
import ProfileBoardActivity from './ProfileBoardActivity';
import ProfileCustomiserWindow from './ProfileCustomiserWindow';
import ProfileName from './ProfileName';
import TimeStamp from './TimeStamp';
import { subscribeToTheme, themeState, type ThemeId } from '../lib/ui/theme-slot';

/** Set by OPEN IN OS (and the guest's LOG IN) as its link moves the page, so the window shutting under it leaves the address to that move. */
let leavingForOs = false;

/** No-op: a notification row or the menu's BOARD key moves the page and leaves the window as it is. */
const stay = () => undefined;

/**
 * THE ACCOUNT window (R1202-12 THE DOCK step 6; `app/lib/auth/account-window.ts` says what each size shows). Reads what the
 * account page and PREFERENCES already read: the session (`useAuth`), your profile (`usePublicProfile`), your lamp
 * (`usePresence`), the bell (`NotificationMenu`), the board (`useForum`), and the theme and constitution slots. Nothing new is
 * fetched or stored: the window writes only through keys the site already has (mark read, a theme, a constitution, the
 * windows' reset, a privacy switch, SIGN OUT). The keys that change how you get in or end the account are never drawn in it
 * (`ACCOUNT_PAGE_ONLY`): OPEN IN OS goes to the page that holds them.
 */
export default function AccountWindow() {
  const state = useSyncExternalStore(subscribeToAccountWindow, accountWindowState, accountWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();

  useEffect(() => {
    if (accountWindowRequested(asked)) openAccountWindow();
  }, [asked]);

  // However it was shut, `?accountwin=1` is spent with it (the FORUM window's way); the page's own address stays.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (state.open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // OPEN IN OS is already moving to an address without `?accountwin=1`: a replace now would land after it and undo it.
    if (leavingForOs) {
      leavingForOs = false;
      return;
    }
    if (!accountWindowRequested(asked)) return;
    const left = withoutAccountWindow(asked);
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [state.open, asked, pathname, router]);

  if (!state.open) return null;

  return (
    <DockWindow
      title="ACCOUNT"
      foldKey="account"
      id="account-window"
      onClose={closeAccountWindow}
      defaultSize={ACCOUNT_WINDOW.size}
      minSize={ACCOUNT_WINDOW.min}
      maximisable
      aboveBottomBar
      status="Your card, notifications and settings, more as it grows"
    >
      <AccountWindowBody />
    </DockWindow>
  );
}

/** OPEN IN OS and the guest's LOG IN: the account page in the site window; the window shuts. */
function useOpenInOs() {
  return useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    // A press that opens a new tab (Ctrl, Cmd, Shift, the middle button) leaves this page and the window as they are.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    setSiteHidden(false);
    leavingForOs = true;
    closeAccountWindow();
  }, []);
}

/** The window's inside. `width`: what to draw before the body is first measured (a server render, `check-account-window-render`). */
export function AccountWindowBody({ width: before = 0 }: { width?: number }) {
  const { user, status } = useAuth();
  const openInOs = useOpenInOs();

  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(before);
  useLayoutEffect(() => {
    const element = root.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const tier: AccountTier = accountTier(width);

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col gap-2" data-account-window-tier={tier} data-account-window-who={user === null ? 'guest' : 'account'}>
      <div className="flex flex-wrap items-center gap-1">
        <Link
          href="/account"
          onClick={openInOs}
          className={`${PLATE} ml-auto`}
          data-account-window-open-in-os
          {...explain('Opens the account page in the site window, and shuts this window.', 'For the rest: your password, email, the Google link and the danger zone live there.')}
        >
          OPEN IN OS
        </Link>
      </div>

      {status === 'loading' ? (
        <p className="px-1 text-label">READING YOUR ACCOUNT...</p>
      ) : user === null ? (
        <GuestCard tier={tier} onLogIn={openInOs} />
      ) : (
        // Keyed by the account, so nothing one account opened or typed here is still there for the next (SIGN OUT, a new LOG IN).
        <SignedIn key={user.id} user={user} tier={tier} />
      )}
    </div>
  );
}

/**
 * What an account gives, each a part of the guest's card (R1205-17, Luke, 2026-12-05: "Yes, draft words for me"). DRAFT
 * WORDS until Luke has OK'd them. No word here may name a page-only part (`ACCOUNT_PAGE_ONLY`: no PASSWORD, no GOOGLE).
 */
export const ACCOUNT_GIVES = [
  { mark: 'music', title: 'YOUR MUSIC', words: 'YOUR SHELF, YOUR PLAYLISTS AND THE SONGS YOU SAVE STAY WITH YOU, ON ANY DEVICE YOU LOG IN ON.' },
  { mark: 'post', title: 'POST', words: 'START THREADS AND REPLY ON THE FORUM. THE BELL TELLS YOU WHEN SOMEONE ANSWERS.' },
  { mark: 'messages', title: 'MESSAGES', words: 'WRITE TO PEOPLE AND MAKE GROUPS IN COMMS.' },
  { mark: 'room', title: 'YOUR ROOM', words: 'A CHARACTER OF YOUR OWN AND A ROOM FOR IT, WHERE OTHER PEOPLE CAN DROP IN.' },
  { mark: 'profile', title: 'A PROFILE', words: "A PAGE THAT'S YOURS: ARRANGE ITS BLOCKS, GIVE IT YOUR LOOK AND A SONG. VISITORS SEE IT YOUR WAY." },
] as const;

/**
 * A guest's card: what an account gives, filling the window the way the signed-in window does (one column when small, two
 * when wider, three when big), and the LOG IN key. The account page holds the forms (and their password fields), so the
 * window only points there.
 */
function GuestCard({ tier, onLogIn }: { tier: AccountTier; onLogIn: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  // Filled, the parts share the height in equal rows; smaller, each takes its own height and the list scrolls.
  const columns = tier === 'big' ? 'grid-cols-3 auto-rows-fr' : tier === 'wider' ? 'grid-cols-2 content-start' : 'grid-cols-1 content-start';
  return (
    <section className="flex min-h-0 flex-1 flex-col" data-account-window-part="NOT LOGGED IN" data-account-window-mark="guest">
      <div className="title-line text-ink">
        <span>NOT LOGGED IN</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <Link
          href="/account"
          onClick={onLogIn}
          className={PLATE_MAIN}
          data-account-window-log-in
          {...explain('Goes to the account page to log in or make an account, and shuts this window.', 'The forms live on the page, not in a window over another one.')}
        >
          [ LOG IN ]
        </Link>
        <p className="min-w-0 grow basis-64 text-label">
          YOU&apos;RE LOOKING AROUND AS A VISITOR: READING, LISTENING AND WATCHING ARE OPEN TO EVERYONE. AN ACCOUNT LETS YOU KEEP THINGS AND JOIN IN.
        </p>
      </div>
      <div className={`mt-3 grid min-h-0 flex-1 gap-3 overflow-y-auto ${columns}`} data-account-window-gives>
        {ACCOUNT_GIVES.map((part) => (
          <section key={part.mark} className="flex flex-col" data-account-window-give={part.mark}>
            <div className={TITLE_BAR_INACTIVE}>
              <span>{part.title}</span>
            </div>
            <p className="p-2 text-label">{part.words}</p>
          </section>
        ))}
      </div>
    </section>
  );
}

function SignedIn({ user, tier }: { user: AccountUser; tier: AccountTier }) {
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  // Here, not in the big column, so the editor (and what is typed in it) stays open if the window changes size under it.
  const [customising, setCustomising] = useState(false);
  const wider = tier !== 'small';
  const big = tier === 'big';

  const card = (
    <div className={`dock-gap-foot min-h-0 overflow-y-auto ${wider ? 'w-72 shrink-0' : 'flex-1'}`} data-account-window-column="you">
      <Card user={user} />
      <Part title="NOTIFICATIONS" mark="notifications">
        <NotificationMenu chrome={false} onClose={stay} />
      </Part>
      <p className="mt-2 px-1">
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void signOut().finally(() => setLeaving(false));
          }}
          className={PLATE}
          data-account-window-sign-out
          {...explain('Signs you out of DEBASER_OS in this browser.', 'Your account and everything in it stay as they are; log in again to come back.')}
        >
          {leaving ? '[ SIGNING OUT... ]' : '[ SIGN OUT ]'}
        </button>
      </p>
    </div>
  );

  const editor = customising ? <ProfileCustomiserWindow userId={user.id} onClose={() => setCustomising(false)} /> : null;

  // One shape at every size, the editor always in the same place beside the columns, so a size change never remounts it.
  return (
    <>
      <div className={`flex min-h-0 flex-1 ${wider ? 'gap-3' : ''}`}>
        {card}
        {wider ? (
          <div className={`dock-gap-foot min-h-0 overflow-y-auto ${big ? 'w-80 shrink-0' : 'min-w-0 flex-1'}`} data-account-window-column="settings">
            <Settings />
          </div>
        ) : null}
        {big ? (
          <div className="dock-gap-foot min-h-0 min-w-0 flex-1 overflow-y-auto" data-account-window-column="page">
            <AccountPage user={user} onCustomise={() => setCustomising(true)} />
          </div>
        ) : null}
      </div>
      {editor}
    </>
  );
}

/** Your card: the picture, the name with its lamp, the line you wrote, and whether the site has you as here. */
function Card({ user }: { user: AccountUser }) {
  const { profile } = usePublicProfile(user.id);
  const presence = usePresence(user.id);
  return (
    <section className="flex items-start gap-2 p-1" data-account-window-card={user.id}>
      <ProfileAvatar version={currentAvatarVersion(profile)} displayName={user.displayName} size={64} crop={displayCrop(profile)} hideVersionLabel />
      <div className="min-w-0 flex-1 space-y-1 text-label">
        <p className="truncate text-prose font-strong">
          <ProfileName author={authorFromAccount(user)} colour={profileNameColour(profile)} />
        </p>
        <p className="wrap-anywhere" data-account-window-status>
          {profile.status.length > 0 ? profile.status : 'NO STATUS YET.'}
        </p>
        {presence.status === undefined ? null : <p className="text-ink-quiet">{presenceLabel(presence.status)}</p>}
      </div>
    </section>
  );
}

/** The wider window's switches: what the surfaces are made of, the colours, and the windows' reset (PREFERENCES' own). */
function Settings() {
  const { id } = useSyncExternalStore(subscribeToTheme, themeState, themeState);
  return (
    <>
      <div data-account-window-part="CONSTITUTION">
        <ConstitutionChoice />
      </div>
      <section className="mt-2" data-account-window-part="THEME">
        <div className={TITLE_BAR_INACTIVE}>
          <span>THEME</span>
        </div>
        <div className="space-y-1 p-2">
          <ThemeList id={id as ThemeId} />
        </div>
      </section>
      <section className="mt-2" data-account-window-part="WINDOWS">
        <div className={TITLE_BAR_INACTIVE}>
          <span>WINDOWS</span>
        </div>
        <p className="p-2">
          <button
            type="button"
            onClick={resetLayout}
            className={PLATE}
            data-account-window-reset
            {...explain(
              'Puts every window back where it starts: its corner and its size.',
              'For when windows have been dragged off somewhere awkward, made too small, or stacked on top of each other. The windows stay open; only where they sit changes.',
              'WHERE YOU HAD MOVED THEM IS FORGOTTEN.',
            )}
          >
            [ RESET LAYOUT ]
          </button>
        </p>
      </section>
    </>
  );
}

/**
 * The big window: nearly the whole account page. Your profile's two keys, the account's details, your board activity and
 * the PRIVACY switches. Left on the page (OPEN IN OS): EDIT ACCOUNT's name, email and password, the Google link, the danger
 * zone, and the PRIVACY tab's history, thumbs and tab lists.
 */
function AccountPage({ user, onCustomise }: { user: AccountUser; onCustomise: () => void }) {
  const forum = useForum();
  const { profile } = usePublicProfile(user.id);
  return (
    <>
      <Part title="PUBLIC PROFILE" mark="profile">
        <div className="flex flex-wrap items-center gap-1 px-1">
          <button type="button" onClick={onCustomise} aria-haspopup="dialog" className={PLATE_MAIN} data-account-window-edit-profile {...explain('Opens the profile editor: your picture, track, name, bio, name colour, tags, character and privacy.', 'Changes are kept when you press SAVE or file a version; it asks before closing on unsaved work.')}>
            [ EDIT PROFILE ]
          </button>
          <Link href={`/profile/${encodeURIComponent(user.id)}`} onClick={() => setSiteHidden(false)} className={PLATE_LINK} {...explain('Goes to your profile page, as other people see it.', 'To check how your picture, track and words look to visitors.')}>
            [ VIEW PROFILE ]
          </Link>
        </div>
      </Part>
      <Part title="ACCOUNT DETAILS" mark="details">
        <div className="space-y-1 px-1 text-label">
          <p>
            NAME: <ProfileName author={authorFromAccount(user)} colour={profileNameColour(profile)} lamp={false} />
          </p>
          <p>EMAIL: {user.email.length === 0 ? 'NONE' : user.email}</p>
          <p>
            CREATED: <TimeStamp at={user.createdAt} />
          </p>
        </div>
      </Part>
      <div data-account-window-part="ACTIVITY">
        <ProfileBoardActivity userId={user.id} threads={forum.threads} ready={forum.ready} />
      </div>
      <Part title="PRIVACY" mark="privacy">
        <div className="px-1">
          <PrivacySwitches userId={user.id} />
        </div>
      </Part>
    </>
  );
}

/** A part of the window: its name between two rules, as the FORUM window's are. */
function Part({ title, mark, children }: { title: string; mark: string; children: ReactNode }) {
  return (
    <section className="mb-3 last:mb-0" data-account-window-part={title} data-account-window-mark={mark}>
      <div className="title-line text-ink">
        <span>{title}</span>
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}
