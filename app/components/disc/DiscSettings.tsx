'use client';

import { useSyncExternalStore } from 'react';
import { aliveNever, discAlive } from '../../lib/disc/alive';
import { clicksOn, feelNotch, setClicks, subscribeToClicks, wakeFeel } from '../../lib/disc/feel';
import { scratchOn, setScratch, subscribeToScratch } from '../../lib/disc/scratch';
import PhoneSettings from '../phone/PhoneSettings';

/** SETTINGS on the record: the record's own switches first, then the phone's settings as they are. */
export default function DiscSettings() {
  const clicks = useSyncExternalStore(subscribeToClicks, clicksOn, () => true);
  const scratches = useSyncExternalStore(subscribeToScratch, scratchOn, () => true);
  const alive = useSyncExternalStore(aliveNever, discAlive, () => false);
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
        {alive ? (
          <button type="button" className="phone-key" aria-pressed={scratches} onClick={() => setScratch(!scratches)} data-disc-scratch data-explain="With music on, a hand on the record scratches the song. Off, the record only turns, and a flick still goes to the next song. Kept in this browser only.">
            SCRATCH THE MUSIC: {scratches ? 'ON' : 'OFF'}
          </button>
        ) : null}
      </section>
      <PhoneSettings />
    </>
  );
}
