'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PHONE_ROOT } from '../../../lib/phone/paths';
import { phoneRoomAddress, phoneStreamAddress } from '../../../lib/phone/rooms';
import { GUESTS_BY_LINK, joinAskedFromSearch } from '../../../lib/watch/watch-window';
import GuestNameForm from '../../GuestNameForm';
import { useJoinByLink } from '../../use-join-by-link';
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
  // Kept from the first look: the address moves on before this screen goes.
  const [secret] = useState(() => joinAskedFromSearch(`?${words}`) ?? '');
  const { state: asked, again } = useJoinByLink(secret, (roomId) => router.replace(phoneRoomAddress(roomId)));
  const state = asked === 'who' && !GUESTS_BY_LINK ? 'signed-out' : asked;
  return (
    <PhoneScreen title="JOIN A ROOM">
      <div className="flex flex-col gap-3" data-phone-join={state}>
        {state === 'asking' ? (
          <p className="phone-room-note" role="status">
            ASKING THE ROOM...
          </p>
        ) : state === 'lost' ? (
          <>
            <p className="phone-room-note" role="alert">
              THE ROOM COULD NOT BE REACHED. YOUR LINK MAY STILL BE GOOD.
            </p>
            <div className="phone-room-keys">
              <button type="button" onClick={again} className="phone-key" data-join-again data-explain="Asks the room again with the same link.">
                TRY AGAIN
              </button>
            </div>
          </>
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
