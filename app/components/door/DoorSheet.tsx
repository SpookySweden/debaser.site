'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePhoneSheet } from '../phone/PhoneSheet';

/** How far a sheet is pulled down before letting go shuts it. */
const PULL_PX = 90;

/**
 * The sheet the door and the profile share: it rises from the foot over a page that stays still, and is shut by pulling it down,
 * by the phone's back, by Escape or by touching the page over it.
 */
export default function DoorSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const shut = usePhoneSheet(true, onClose);
  const sheet = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheet.current?.focus({ preventScroll: true });
    const keys = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      shut();
    };
    document.addEventListener('keydown', keys, { capture: true });
    return () => {
      document.removeEventListener('keydown', keys, { capture: true });
      before?.focus({ preventScroll: true });
    };
  }, [shut]);

  const move = (by: number) => {
    if (sheet.current !== null) sheet.current.style.transform = by > 0 ? `translateY(${by}px)` : '';
  };

  return (
    <div className="door-shade" onClick={(event) => (event.target === event.currentTarget ? shut() : undefined)} data-explain="Shuts the sheet; what you chose is kept.">
      <div
        ref={sheet}
        className="door-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div
          className="door-sheet-head"
          onTouchStart={(event) => {
            from.current = event.touches[0].clientY;
          }}
          onTouchMove={(event) => {
            if (from.current !== null) move(event.touches[0].clientY - from.current);
          }}
          onTouchEnd={(event) => {
            const by = from.current === null ? 0 : event.changedTouches[0].clientY - from.current;
            from.current = null;
            if (by > PULL_PX) shut();
            else move(0);
          }}
        >
          <h2>{title}</h2>
          <button type="button" className="door-word" onClick={() => shut()} data-door-shut data-explain="Shuts this; what you chose is kept.">
            DONE
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
