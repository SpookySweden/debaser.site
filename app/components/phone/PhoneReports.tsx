'use client';

import { useAuth } from '../AuthProvider';
import { useModeration } from '../ModerationProvider';
import { ReportsBody } from '../ReportsWindow';
import PhoneLinks from './PhoneLinks';

/**
 * REPORTS on the phone (SPEC-android-app.md step 8d): the moderators' window's own insides (`ReportsBody`: OPEN, DONE, LOG and
 * MODERATORS, each report with HIDE, BAN, UNBAN and DISMISS), full width inside the phone links. Moderators only, as on the
 * desktop, where the window is never drawn for anyone else; here the screen says so instead of being blank. Until the
 * sign-in and the reader's role have been read it says READING... (ASK 5), so a moderator is never told it is not for them.
 */
export default function PhoneReports() {
  const { user, status } = useAuth();
  const { role, roleKnown } = useModeration();
  const reading = status === 'loading' || (user !== null && !roleKnown);
  return (
    <PhoneLinks className="phone-reports">
      {reading ? (
        <p className="phone-card-words">READING...</p>
      ) : user !== null && role.moderator ? (
        <ReportsBody me={user.id} owner={role.owner} />
      ) : (
        <p className="phone-card-words">REPORTS IS FOR MODERATORS.</p>
      )}
    </PhoneLinks>
  );
}
