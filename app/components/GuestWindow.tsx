'use client';

import { PLATE_MAIN } from '../lib/ui/controls';
import type { RoomGuest } from '../lib/watch/types';
import { askWho, useSketch } from '../lib/door/try-store';
import AccountForms from './AccountForms';
import GuestNameForm from './GuestNameForm';
import PopoutWindow from './PopoutWindow';

/**
 * What opens the first time somebody without an account speaks or draws (SPEC-guests.md, Luke 2026-11-06): on the left, log in or create
 * an account; on the right, a name for a temporary guest. The database has the last word on a name. Logging in closes this from outside, once the
 * account has landed; a phone stacks the two, left side first.
 */
export default function GuestWindow({ onNamed, onClose }: { onNamed: (guest: RoomGuest) => void; onClose: () => void }) {
  const { which } = useSketch();
  return (
    <PopoutWindow title="WHO ARE YOU?" onClose={onClose} maxWidth="max-w-4xl">
      <div className="grid gap-3 p-2 text-label text-ink sm:grid-cols-2" data-guest-window>
        <section className="min-w-0" data-guest-window-account>
          <h2 className="text-title font-bold">LOG IN OR CREATE AN ACCOUNT</h2>
          {which === null ? (
            <AccountForms stacked />
          ) : (
            // The door's sketches (`?try=`, app/lib/door/try-store.ts): the walk comes up over the room, and the room is there after it.
            <button
              type="button"
              className={PLATE_MAIN}
              onClick={() => {
                onClose();
                void askWho('TALKING HERE');
              }}
              data-guest-door
              data-explain="Opens the walk in, and brings you back to this room."
            >
              [ COME IN ]
            </button>
          )}
        </section>
        <section className="flex min-w-0 flex-col gap-2" data-guest-window-guest>
          <h2 className="text-title font-bold">OR BE A GUEST</h2>
          <p>
            A TEMPORARY NAME FOR THIS BROWSER. IT SHOWS WITH [GUEST] AFTER IT. GUESTS CAN TALK AND DRAW IN STREAMS. GOING LIVE, THE QUEUE, SAVING A CANVAS AND CHAT PICTURES NEED AN ACCOUNT.
          </p>
          <GuestNameForm onNamed={onNamed} />
        </section>
      </div>
    </PopoutWindow>
  );
}
