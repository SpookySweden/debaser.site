'use client';

import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePhoneSheet } from '../../PhoneSheet';
import { SeatLeave } from './use-seat';

/** A sheet from the foot, over everything but the picture; the phone's own back shuts it. */
export function RoomSheet({ label, onClose, children }: { label: string; onClose: () => void; children: (shut: (then?: () => void) => void) => ReactNode }) {
  const shut = usePhoneSheet(true, onClose);
  const sheet = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // Right under the picture and its row, wherever they stand just now. (On its side a sheet stands beside them: the style sheet.)
    const picture = document.querySelector('[data-rt-picture]');
    if (sheet.current === null || picture === null) return;
    const under = picture.getBoundingClientRect().bottom;
    const row = document.querySelector('.rt-time')?.getBoundingClientRect();
    const joined = row !== undefined && row.height > 0 && Math.abs(row.top - under) < 3;
    sheet.current.style.setProperty('--rt-below', `${Math.round(joined ? row.bottom : under)}px`);
  }, []);
  return (
    <section ref={sheet} className="rt-sheet" role="dialog" aria-label={label} data-rt-sheet>
      <header>
        <h2>{label}</h2>
        <button type="button" className="rt-word" onClick={() => shut()} data-rt-shut data-explain="Shuts this and goes back to the room.">
          CLOSE
        </button>
      </header>
      <div className="rt-sheet-in">{children(shut)}</div>
    </section>
  );
}

/** Gives the seat the way out of a room that is somebody else's (null in one's own), and stands it in the head. */
export function WayOut({ onLeave, children }: { onLeave: (() => void) | null; children: ReactNode }) {
  return (
    <SeatLeave.Provider value={onLeave}>
      {onLeave === null ? null : <LeaveWord onLeave={onLeave} />}
      {children}
    </SeatLeave.Provider>
  );
}

const headLine = () => document.querySelector('.disc-head-line');
/** LEAVE stands in the head, for a room that is somebody else's. One's own is never left, only turned away from. */
export function LeaveWord({ onLeave }: { onLeave: () => void }) {
  const head = useSyncExternalStore(() => () => undefined, headLine, () => null);
  if (head === null) return null;
  return createPortal(
    <button type="button" className="disc-word rt-leave" onClick={onLeave} data-rt-leave data-phone-room-leave data-explain="Leaves this room. HOME only turns away from it, and it plays on.">
      LEAVE ROOM
    </button>,
    head,
  );
}
