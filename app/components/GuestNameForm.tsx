'use client';

import { useState } from 'react';
import { FIELD_TIGHT, PLATE_MAIN } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { GUEST_NAME_MAX, guestNameLooksRight } from '../lib/watch/rules';
import type { RoomGuest } from '../lib/watch/types';
import { nameRoomGuest } from '../lib/watch/use-room-guest';

/** A name for a temporary guest (SPEC-guests.md): in the window that asks who somebody is, and for a room's own link. The database has the last word on a name. */
export default function GuestNameForm({ onNamed }: { onNamed?: (guest: RoomGuest) => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState<string | null>(null);

  async function pick() {
    if (!guestNameLooksRight(name)) {
      setFault(`A NAME IS 2 TO ${GUEST_NAME_MAX} LETTERS OR NUMBERS. SPACES, - AND _ ARE FINE.`);
      return;
    }
    setBusy(true);
    setFault(null);
    try {
      const { answer, guest } = await nameRoomGuest(name);
      if (answer === 'named' && guest !== null) {
        onNamed?.(guest);
        return;
      }
      setFault(answer === 'taken' ? 'SOMEBODY ALREADY HAS THAT NAME.' : answer === 'bad' ? 'THAT NAME IS NOT ALLOWED. TRY ANOTHER.' : 'THAT DID NOT WORK.');
    } catch (failure) {
      setFault(failure instanceof Error ? failure.message : 'THAT DID NOT WORK.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void pick();
      }}
    >
      <label className="flex min-w-0 flex-col gap-1 font-bold">
        YOUR NAME
        <input
          value={name}
          maxLength={GUEST_NAME_MAX}
          autoComplete="off"
          autoFocus
          onChange={(event) => setName(event.target.value)}
          className={`${FIELD_TIGHT} min-w-0 font-normal`}
          data-guest-name
        />
      </label>
      <div>
        <button type="submit" className={PLATE_MAIN} disabled={busy || name.trim().length === 0} data-guest-name-save {...explain('Takes the name in the box as your guest name here.', 'To talk or draw in the room. It shows with [GUEST] after it.', NOTE.others)}>
          {busy ? '[ JUST A MOMENT... ]' : '[ CONTINUE AS A GUEST ]'}
        </button>
      </div>
      {fault === null ? null : (
        <p className="w-fit bg-bubble-pale px-1 font-bold text-ink-bar" role="alert" data-guest-name-fault>
          {fault}
        </p>
      )}
    </form>
  );
}
