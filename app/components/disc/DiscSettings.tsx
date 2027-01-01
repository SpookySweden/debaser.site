'use client';

import { useSyncExternalStore } from 'react';
import { clicksOn, feelNotch, setClicks, subscribeToClicks, wakeFeel } from '../../lib/disc/feel';
import PhoneSettings from '../phone/PhoneSettings';

/** SETTINGS on the record: the record's own switch first, then the phone's settings as they are. */
export default function DiscSettings() {
  const clicks = useSyncExternalStore(subscribeToClicks, clicksOn, () => true);
  return (
    <>
      <section className="phone-card" aria-label="The disc">
        <h2 className="phone-card-title">THE DISC</h2>
        <button
          type="button"
          className="phone-key"
          aria-pressed={clicks}
          onClick={() => {
            setClicks(!clicks);
            wakeFeel();
            feelNotch('land', 0);
          }}
          data-disc-clicks
          data-explain="The click and the small buzz at each notch of the record. Kept in this browser only."
        >
          CLICKS AND BUZZES: {clicks ? 'ON' : 'OFF'}
        </button>
      </section>
      <PhoneSettings />
    </>
  );
}
