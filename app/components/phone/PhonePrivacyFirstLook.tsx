'use client';

import { useState } from 'react';
import type { ProfileVisibility } from '../../lib/profile/types';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import { useAuth } from '../AuthProvider';
import PrivacySwitches, { PRIVACY_SWITCHES } from '../PrivacySwitches';

/**
 * The PRIVACY first look on the phone (SPEC-privacy-phase-1.md): the desktop's `PrivacyFirstLook` is a docked window, which
 * the phone does not draw, and a phone visitor must still be told what is shared, and choose, the first time they sign in.
 * The same rule and the same save as the desktop's: shown once per account (remembered on the profile, so a desktop that
 * already showed it does not ask again here, and the other way round), the same words, the same switches (the desktop's
 * own `PrivacySwitches`, which save as they are pressed). Drawn as a full-height sheet over the phone's screen.
 */
export default function PhonePrivacyFirstLook() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { profile, read, repository, refresh } = usePublicProfile(userId);
  const [closedFor, setClosedFor] = useState<string | null>(null);

  // `read`, not ready: after a failed read the profile is an empty shell, and this would say everything is off.
  if (userId === null || !read || profile.privacySeen || closedFor === userId) return null;

  const sharing = PRIVACY_SWITCHES.filter((row) => profile.visibility[row.key]).map((row) => row.key);

  function finish(visibility?: Partial<ProfileVisibility>) {
    if (userId === null) return;
    setClosedFor(userId);
    void repository
      .saveProfile(userId, { privacySeen: true, ...(visibility === undefined ? {} : { visibility }) })
      .then(refresh)
      .catch(() => undefined);
  }

  return (
    <div className="phone-sheet-shade phone-privacy-shade">
      <section className="phone-sheet phone-privacy" role="dialog" aria-modal="true" aria-labelledby="phone-privacy-title">
        <h2 id="phone-privacy-title" className="phone-card-title">
          PRIVACY
        </h2>
        <p className="phone-card-words">
          {sharing.length === 0 ? 'EVERYTHING IS OFF. NOTHING IS SHARED UNTIL YOU SWITCH IT ON.' : 'THIS IS WHAT YOU SHARE NOW. CHANGE ANY OF IT, HERE OR LATER IN ACCOUNT.'}
        </p>
        <button type="button" className="phone-key phone-key-main" onClick={() => finish()} data-explain="Keeps the privacy settings exactly as they are set below and closes this sheet.">
          {sharing.length === 0 ? 'KEEP IT PRIVATE' : 'KEEP THESE SETTINGS'}
        </button>
        {sharing.length === 0 ? null : (
          <button type="button" className="phone-key" onClick={() => finish(Object.fromEntries(sharing.map((key) => [key, false])))} data-explain="Hides everything on your profile from other people, then closes this sheet.">
            TURN EVERYTHING OFF
          </button>
        )}
        <p className="phone-card-words">You can change any of these later in ACCOUNT, under PRIVACY. This does not come back.</p>
        <div className="phone-privacy-switches">
          <PrivacySwitches userId={userId} withMade={false} />
        </div>
      </section>
    </div>
  );
}
