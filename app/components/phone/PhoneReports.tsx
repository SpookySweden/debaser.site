'use client';

import { useAuth } from '../AuthProvider';
import { useModeration } from '../ModerationProvider';
import { ReportsBody } from '../ReportsWindow';
import PhoneLinks from './PhoneLinks';

/**
 * REPORTS on the phone (SPEC-android-app.md step 8d): the moderators' window's own insides (`ReportsBody`: OPEN, DONE, LOG and
 * MODERATORS, each report with HIDE, BAN, UNBAN and DISMISS), full width inside the phone links. Moderators only, as on the
 * desktop, where the window is never drawn for anyone else; here the screen says so instead of being blank.
 */
export default function PhoneReports() {
  const { user } = useAuth();
  const { role } = useModeration();
  return (
    <PhoneLinks className="phone-reports">
      {user !== null && role.moderator ? <ReportsBody me={user.id} owner={role.owner} /> : <p className="phone-card-words">REPORTS IS FOR MODERATORS.</p>}
    </PhoneLinks>
  );
}
