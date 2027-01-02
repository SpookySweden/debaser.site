'use client';

import dynamic from 'next/dynamic';
import { useSketch } from '../../lib/door/try-store';
import { displayCrop } from '../../lib/profile/avatar-crop';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import { currentAvatarVersion } from '../../lib/profile/visibility';
import { useAuth } from '../AuthProvider';
import PhoneAccount from '../phone/PhoneAccount';
import PhoneProfile from '../phone/PhoneProfile';
import ProfileAvatar from '../ProfileAvatar';

/** The door's sketches (`?try=`) have a person's page of their own; nobody else fetches it. */
const PersonTry = dynamic(() => import('../door/PersonTry'), { ssr: false });

/** The sleeve's picture, in pixels. */
const PICTURE = 176;

function Sleeve({ userId }: { userId: string }) {
  const { profile, ready } = usePublicProfile(userId);
  return (
    <div className="disc-sleeve">
      <div className="disc-sleeve-cover">
        <span className="disc-sleeve-record" aria-hidden="true" />
        <span className="disc-sleeve-picture">
          <ProfileAvatar version={currentAvatarVersion(profile)} displayName={ready ? profile.displayName : ''} size={PICTURE} variant="plain" hideVersionLabel crop={displayCrop(profile)} />
        </span>
      </div>
      <h2 className="disc-big">{ready ? profile.displayName : ''}</h2>
      {profile.status === '' ? null : <p className="disc-line">{profile.status}</p>}
    </div>
  );
}

/**
 * A person as a record in its sleeve (docs/disc.md, PROFILE): their picture large, the record looking out of it, their name
 * and the line they wrote, then their whole page as the phone draws it. `null`: the reader's own, or signing in.
 */
export default function DiscPerson({ userId }: { userId: string | null }) {
  const { user, status } = useAuth();
  const { which } = useSketch();
  const who = userId ?? user?.id ?? null;
  // (With accounts behind the door only one's own page is the door's; everybody else's is the site's.)
  if (which === 'a' || (which === 'real' && userId === null && user !== null)) return <PersonTry userId={userId} />;
  if (who === null) return status === 'loading' ? null : <PhoneAccount />;
  return (
    <>
      <Sleeve userId={who} />
      <PhoneProfile userId={who} />
    </>
  );
}
