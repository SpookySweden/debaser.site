'use client';

import { createContext, useEffect, useState, useSyncExternalStore } from 'react';
import { siteOfAddress } from '../lib/history/visits/visit-address';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { laterAddress, thingOfItem } from '../lib/watch-later/later';
import { laterState, laterStateOnServer, NO_LATER, openLater, saveLater, subscribeToLater, takeLater, type LaterState } from '../lib/watch-later/store';
import type { WebItem } from '../lib/web/types';
import { useAuth } from './AuthProvider';

/** Set by the WATCH LATER list round its cards (WatchLaterShelf.tsx): each card then draws a key that takes it off the list. */
export const OnWatchLater = createContext<((item: WebItem) => void) | null>(null);

/** Whose WATCH LATER this is and what is on it. `me` is null signed out and for a room's guest (no address): it needs an account. */
export function useWatchLater(): { me: string | null; later: LaterState } {
  const { user, status } = useAuth();
  const me = user !== null && status === 'signed-in' && user.email !== '' ? user.id : null;
  const state = useSyncExternalStore(subscribeToLater, laterState, laterStateOnServer);
  useEffect(() => {
    if (me !== null) openLater(me);
  }, [me]);
  return { me, later: me !== null && state.person === me ? state : NO_LATER };
}

/** Why a save did not take, in words fit to show. */
export function whyNotSaved(as: 'forgotten' | 'full' | 'failed', address: string): string {
  if (as === 'full') return 'YOUR WATCH LATER IS FULL (10,000). TAKE SOMETHING OUT FIRST.';
  if (as === 'forgotten') return `YOU TOLD HISTORY TO FORGET ${siteOfAddress(address).toUpperCase()}. TAKE THAT BACK IN HISTORY TO SAVE THIS.`;
  return 'COULD NOT SAVE IT. TRY AGAIN.';
}

/**
 * `[ WATCH LATER ]` on a MEDIA card (SPEC-bring-your-history.md): saves it to the person's own list; while it is on the list it reads
 * IN WATCH LATER, and the same press takes it off. Accounts only, and only a thing with an address to come back to. `link` and
 * `picture` are the card's own checked addresses. `menu`: drawn as a line of the MEDIA window card's menu.
 */
export default function WatchLaterKey({ item, link, picture, menu = false }: { item: WebItem; link: string | null; picture: string | null | undefined; menu?: boolean }) {
  const { me, later } = useWatchLater();
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState<string | null>(null);
  const address = laterAddress(link);
  if (me === null || address === null) return null;
  const on = later.things.some((thing) => thing.address === address);

  const press = async () => {
    const thing = thingOfItem(item, link, picture, Date.now());
    if (busy || thing === null) return;
    setBusy(true);
    setFault(null);
    if (on) {
      if (!(await takeLater(me, address))) setFault('COULD NOT TAKE IT OUT. TRY AGAIN.');
    } else {
      const as = await saveLater(me, thing);
      if (as !== 'saved') setFault(whyNotSaved(as, address));
    }
    setBusy(false);
  };

  const words = on ? 'IN WATCH LATER' : 'WATCH LATER';
  return (
    <>
      <button
        type="button"
        role={menu ? 'menuitem' : undefined}
        onClick={() => void press()}
        // Until the list is read nobody knows whether this is on it, so the key waits that moment.
        disabled={busy || later.status === 'idle' || later.status === 'reading'}
        aria-pressed={menu ? undefined : on}
        aria-label={on ? `In Watch Later: take "${item.title}" out` : `Watch Later: save "${item.title}" for later`}
        className={menu ? `${PLATE} text-left` : on ? PLATE_PRESSED : PLATE}
        data-watch-later={on ? 'on' : 'off'}
        {...explain(on ? 'Takes this off your Watch Later.' : 'Saves this to your Watch Later, to play another time.', on ? 'It is on the list now. A press takes it off.' : 'The list is WATCH LATER at the top of MEDIA. Only you see it.')}
      >
        {menu ? (on ? `${words} ✓` : words) : `[ ${words} ]`}
      </button>
      {fault !== null ? (
        <p role="alert" className="col-span-2 w-fit bg-bubble-pale px-1 text-label text-ink-bar wrap-anywhere" data-watch-later-fault>
          {fault}
        </p>
      ) : null}
    </>
  );
}

/** On the WATCH LATER list: a small × on the card's picture that takes it off. Always there, so a finished thing is one press to clear. */
export function TakeOutKey({ title, onPress, className = '' }: { title: string; onPress: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onPress();
      }}
      aria-label={`Take "${title}" out of Watch Later`}
      title="Take out of Watch Later"
      className={`cursor-pointer bg-paper px-1.5 py-0.5 text-label font-strong leading-none text-ink hover:bg-accent-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring ${className}`}
      data-watch-later-take
      {...explain('Takes this off your Watch Later.', 'PUT BACK, at the top of the list, undoes it. On YouTube nothing changes.')}
    >
      ×
    </button>
  );
}
