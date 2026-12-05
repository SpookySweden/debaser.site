'use client';

import Link from 'next/link';
import { useAuth } from '../AuthProvider';
import { DeskBody } from '../DeskWindow';

/** Nothing to close on the phone: a row's link is the move (the desktop window shuts itself on a row's press). */
const stay = () => undefined;

/**
 * YOUR DESK on the phone (SPEC-android-app.md step 11a, feature 27): the desktop window's own body (`DeskBody`), its
 * folding sections as cards: CONTINUE READING, REPLIES TO YOU, LIVE NOW, FROM PEOPLE YOU TALK TO, WAITING FOR YOU. Its
 * rows' links land on phone screens through `PhoneLinks` (the page around it). The desk is a signed-in reader's, as on the
 * desktop, where the window never opens signed out: here a signed-out reader is told so, with the way in.
 */
export default function PhoneDesk() {
  const { user, status } = useAuth();
  if (user !== null) return <DeskBody me={user.id} onLeave={stay} />;
  if (status === 'loading') return <p className="p-3 text-label font-bold text-ink">READING YOUR DESK...</p>;
  return (
    <p className="phone-music-line" data-desk-signed-out>
      YOUR DESK IS WHAT IS WAITING FOR YOU: REPLIES, BOOKS YOU STARTED, PEOPLE ON NOW.{' '}
      <Link href="/m/account" className="phone-way-out-link" data-explain="Goes to the account screen to log in or make an account. Your desk shows what is waiting for you once you are logged in.">
        LOG IN
      </Link>{' '}
      TO SEE IT.
    </p>
  );
}
