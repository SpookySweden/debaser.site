import { Suspense } from 'react';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import TagStation from '../../components/TagStation';
import TagStationGate from '../../components/TagStationGate';

export const metadata = { title: 'DISCOVER | DEBASER' };

/**
 * DISCOVER on the phone (step 10b2): the desktop's own map of words (TagStation, signed-in people only as on the desktop),
 * its whole state riding the address as on the desktop (a phone asking for /discover?tag=... lands here with it). Its
 * links stay on the phone (PhoneLinks).
 */
export default function PhoneDiscoverPage() {
  return (
    <PhoneScreen title="DISCOVER">
      <PhoneLinks className="phone-discover">
        <TagStationGate>
          <Suspense fallback={null}>
            <TagStation />
          </Suspense>
        </TagStationGate>
      </PhoneLinks>
    </PhoneScreen>
  );
}
