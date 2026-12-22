'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { desktopAddressFor } from '../../lib/phone/destinations';
import { switchHref } from '../../lib/phone/layout-choice';
import { registerAsleepWorker } from '../../lib/shell/asleep-worker';
import { useEdgeReserve } from '../../lib/ui/use-edge-reserve';
import { useOptionalAuth } from '../AuthProvider';
import { useNotifications } from '../NotificationsProvider';
import MiniPlayer from './MiniPlayer';
import PhoneCommsBanner from './PhoneCommsBanner';
import PhonePrivacyFirstLook from './PhonePrivacyFirstLook';
import PhoneWelcome from './PhoneWelcome';
import PhoneShellHookups from './PhoneShellHookups';
import PhoneVideoDock from './PhoneVideoDock';
import PhoneWindowBridge from './PhoneWindowBridge';
import ThumbBar from './ThumbBar';

/** True while a text field has the keyboard up: the bars tuck away so the field and the keyboard get the screen. */
function useTyping(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (target: EventTarget | null) =>
      target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    const onIn = (event: FocusEvent) => setTyping(isField(event.target));
    const onOut = () => setTyping(false);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);
  return typing;
}

/**
 * DESKTOP, in the top line of every phone screen (R1201-18, the coordinator's B): the desktop page that shows the same
 * thing, saved as DESKTOP VIEW in this browser. A plain link that works without JavaScript; a plain press reads the
 * address bar at that moment, so MEDIA's search goes along.
 */
function DesktopKey() {
  const pathname = usePathname() ?? '/m';
  return (
    <a
      href={switchHref('desktop', desktopAddressFor(pathname, ''))}
      className="phone-top-desktop"
      data-desktop-key
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.location.assign(switchHref('desktop', desktopAddressFor(window.location.pathname, window.location.search)));
      }}
      data-explain="Shows the desktop site in this browser and keeps it. To come back: PHONE VIEW in the title bar, or LAYOUT in PREFERENCES."
    >
      DESKTOP
    </a>
  );
}

/**
 * The phone's frame (SPEC-android-app.md, THE PHONE SHELL): a thin top line (the bell, DESKTOP and who is signed in), the screen,
 * and at the foot the music bar above the thumb bar. Every phone screen is drawn inside it; the desktop's own frame
 * (`SiteWindow`) is never used here.
 *
 * The top line and the foot publish how much of the screen they cover (`--top-bar`, `--bottom-bar` on <html>), so a screen
 * that scrolls in its own pane (MEDIA) sits exactly between them and the one video layer never shows over either. The foot
 * holds the video tile too (`PhoneVideoDock`), above the music bar, so it grows while a video is docked there.
 */
export default function PhoneShell({ children }: { children: React.ReactNode }) {
  const auth = useOptionalAuth();
  const { unread } = useNotifications();
  const typing = useTyping();
  const user = auth?.user ?? null;
  const top = useRef<HTMLElement>(null);
  const foot = useRef<HTMLElement>(null);
  useEdgeReserve(top, '--top-bar', true);
  useEdgeReserve(foot, '--bottom-bar', true, true);
  // The asleep page's worker (R1205-27): DEBASER_OS IS ASLEEP the next time SERVER is off; never in the Android app.
  useEffect(registerAsleepWorker, []);

  return (
    <div className="phone-shell" data-typing={typing || undefined}>
      <header ref={top} className="phone-top-line">
        <Link href="/m" className="phone-top-mark">
          DEBASER
        </Link>
        <span className="phone-top-right">
          <Link href="/m/search" className="phone-top-search" aria-label="Search" data-explain="Searches the whole site: posts, people, docs, files, drawings and more.">
            ⌕
          </Link>
          {user ? (
            <Link
              href="/m/notifications"
              className={unread > 0 ? 'phone-top-bell' : 'phone-top-bell phone-top-bell-quiet'}
              aria-label={unread > 0 ? `${unread} new notifications` : 'Notifications'}
              data-explain="Your notifications: replies, tags, letters and invitations."
            >
              {unread} NEW
            </Link>
          ) : null}
          <DesktopKey />
          <Link href="/m/account" className="phone-top-who">
            {user ? user.displayName : auth?.status === 'loading' ? '...' : 'SIGN IN'}
          </Link>
        </span>
      </header>
      <PhoneCommsBanner />
      <div className="phone-body">{children}</div>
      <footer ref={foot} className="phone-foot">
        <PhoneVideoDock />
        <MiniPlayer />
        <ThumbBar />
      </footer>
      <PhonePrivacyFirstLook />
      {/* After PRIVACY, so on a first visit that owes both the welcome is in front (step 9c). */}
      <PhoneWelcome />
      <PhoneWindowBridge />
      <PhoneShellHookups />
    </div>
  );
}
