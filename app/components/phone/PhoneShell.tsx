'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useEdgeReserve } from '../../lib/ui/use-edge-reserve';
import { useOptionalAuth } from '../AuthProvider';
import { useNotifications } from '../NotificationsProvider';
import MiniPlayer from './MiniPlayer';
import PhonePrivacyFirstLook from './PhonePrivacyFirstLook';
import PhoneVideoDock from './PhoneVideoDock';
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
 * The phone's frame (SPEC-android-app.md, THE PHONE SHELL): a thin top line (the bell and who is signed in), the screen,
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
  useEdgeReserve(foot, '--bottom-bar', true);

  return (
    <div className="phone-shell" data-typing={typing || undefined}>
      <header ref={top} className="phone-top-line">
        <Link href="/m" className="phone-top-mark">
          DEBASER
        </Link>
        <span className="phone-top-right">
          {unread > 0 ? (
            <span className="phone-top-bell" aria-label={`${unread} new`}>
              {unread} NEW
            </span>
          ) : null}
          <Link href="/m/account" className="phone-top-who">
            {user ? user.displayName : auth?.status === 'loading' ? '...' : 'SIGN IN'}
          </Link>
        </span>
      </header>
      <div className="phone-body">{children}</div>
      <footer ref={foot} className="phone-foot">
        <PhoneVideoDock />
        <MiniPlayer />
        <ThumbBar />
      </footer>
      <PhonePrivacyFirstLook />
    </div>
  );
}
