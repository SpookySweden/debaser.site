import { Suspense } from 'react';
import PhoneArcade from '../../components/phone/PhoneArcade';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'ARCADE | DEBASER' };

/**
 * The ARCADE on the phone (step 11b, feature 26): what there is to play, who is around, the invitations, and the game,
 * as the desktop's arcade window shows them. An arcade asked for on a phone screen (a CHALLENGE, an invitation in COMMS
 * or the bell) lands here with the same words (PhoneWindowBridge, phoneHref).
 */
export default function PhoneArcadePage() {
  return (
    <PhoneScreen title="ARCADE">
      <PhoneLinks>
        <Suspense fallback={null}>
          <PhoneArcade />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
