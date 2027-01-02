'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PHONE_ROOT } from '../../../lib/phone/paths';
import { phoneRoomAddress, phoneStreamAddress } from '../../../lib/phone/rooms';
import { getWatchRepository } from '../../../lib/watch/repository';
import { GUESTS_BY_LINK, isJoinSecret, joinAskedFromSearch } from '../../../lib/watch/watch-window';
import { useAuth } from '../../AuthProvider';
import GuestNameForm from '../../GuestNameForm';
import { useRoomIdentity } from '../../use-room-identity';
import PhoneScreen from '../PhoneScreen';

/**
 * A room's own link opened on a phone (`phoneJoinAddress`), the same question the desktop's JOIN A ROOM asks (`JoinByLink` in
 * WatchWindow.tsx): the secret is handed to the database, which answers the room only if it is that room's current link and the
 * person may come in. Then the phone's own room takes this screen's place, so back never returns to a spent link and the secret
 * does not stay in the address.
 */
export default function PhoneJoin() {
  const router = useRouter();
  const words = useSearchParams()?.toString() ?? '';
  const { status } = useAuth();
  const identity = useRoomIdentity();
  // Kept from the first look: the address moves on before this screen goes.
  const [secret] = useState(() => joinAskedFromSearch(`?${words}`) ?? '');
  const whole = isJoinSecret(secret);
  // An account; or, where the database lets them (`GUESTS_BY_LINK`), somebody who has given a name in the rooms.
  const who = identity !== null && (identity.kind === 'account' || (GUESTS_BY_LINK && identity.named)) ? identity.id : null;
  const [dead, setDead] = useState(!whole);

  useEffect(() => {
    if (!whole || status === 'loading' || who === null) return;
    let alive = true;
    void getWatchRepository()
      .joinByLink(secret)
      .catch(() => null)
      .then((roomId) => {
        if (!alive) return;
        if (roomId === null) setDead(true);
        else router.replace(phoneRoomAddress(roomId));
      });
    return () => {
      alive = false;
    };
  }, [secret, whole, status, who, router]);

  const state = dead ? 'dead' : status === 'loading' || who !== null ? 'asking' : GUESTS_BY_LINK ? 'who' : 'signed-out';
  return (
    <PhoneScreen title="JOIN A ROOM">
      <div className="flex flex-col gap-3" data-phone-join={state}>
        {state === 'asking' ? (
          <p className="phone-room-note" role="status">
            ASKING THE ROOM...
          </p>
        ) : state === 'dead' ? (
          <>
            <p className="phone-room-note" role="alert">
              THAT LINK DOES NOT WORK ANY MORE. ASK FOR A NEW ONE.
            </p>
            <div className="phone-room-keys">
              <Link href={phoneStreamAddress()} replace className="phone-key" data-explain="Goes to the rooms that are open now.">
                SEE THE OPEN ROOMS
              </Link>
            </div>
          </>
        ) : state === 'who' ? (
          <>
            <p className="phone-room-note">SAY WHO YOU ARE, AND YOU ARE IN. IT IS A NAME FOR THIS BROWSER, WITH [GUEST] AFTER IT.</p>
            <GuestNameForm />
            <div className="phone-room-keys">
              <Link href={`${PHONE_ROOT}/account`} className="phone-key" data-explain="Goes to ACCOUNT to log in. Open the room's link again afterwards.">
                I HAVE AN ACCOUNT
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="phone-room-note">LOG IN TO JOIN THIS ROOM. THEN OPEN THE LINK AGAIN.</p>
            <div className="phone-room-keys">
              <Link href={`${PHONE_ROOT}/account`} className="phone-key" data-explain="Goes to ACCOUNT to log in or make an account. Open the room's link again afterwards.">
                LOG IN
              </Link>
            </div>
          </>
        )}
      </div>
    </PhoneScreen>
  );
}
