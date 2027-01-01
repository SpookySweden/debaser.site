'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * A sheet that rises from the foot (SPEC-android-app.md, BACK): Android's back gesture closes it first, then the screen.
 * Opening it adds one history step with no new address; back takes that step away and the sheet closes. Closing it any
 * other way (CLOSE, a tap on the shade, a choice) takes the step back itself, so the history never fills with dead steps.
 *
 * `close(after)`: a choice that runs something (a search that writes the address) runs `after` once the step is gone, so
 * the address it writes is the screen's own, not the sheet's.
 */
export function usePhoneSheet(open: boolean, onClosed: () => void) {
  const pushed = useRef(false);
  const after = useRef<(() => void) | null>(null);
  const closed = useRef(onClosed);
  useEffect(() => {
    closed.current = onClosed;
  });

  useEffect(() => {
    if (!open) return;
    // Shutting it is a step back, and for that step the browser would put the page where it stood as the sheet opened, over whatever
    // was chosen in it. The page under a sheet has not moved: nothing is to be put back.
    window.history.scrollRestoration = 'manual';
    window.history.pushState({ phoneSheet: true }, '');
    pushed.current = true;
    const onPop = () => {
      pushed.current = false;
      window.setTimeout(() => {
        if (!pushed.current) window.history.scrollRestoration = 'auto';
      }, 1000);
      closed.current();
      const then = after.current;
      after.current = null;
      then?.();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Closed by the screen going (a link out): the step is left; back from the next screen passes over it harmlessly.
      pushed.current = false;
    };
  }, [open]);

  return useCallback((then?: () => void) => {
    if (pushed.current) {
      after.current = then ?? null;
      window.history.back();
      return;
    }
    closed.current();
    then?.();
  }, []);
}

export default function PhoneSheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  }, [onClose]);
  return (
    <div className="phone-sheet-shade" onClick={onClose}>
      <div className="phone-sheet phone-sheet-scroll" role="dialog" aria-modal="true" aria-label={label} onClick={(event) => event.stopPropagation()}>
        {children}
        <button type="button" className="phone-key" onClick={onClose} data-explain="Shuts this and goes back to the screen.">
          CLOSE
        </button>
      </div>
    </div>
  );
}
