'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { accountSettingsLoaded, serverAccountSettingsLoaded, subscribeToAccountSettingsLoaded } from '../lib/settings/account-settings';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { offerOwed } from '../lib/ui/visitor-mode';
import { chooseMode, currentMode, endOffer, offerSnapshot, serverMode, serverOfferSnapshot, showOffer, subscribeToMode, type OfferView } from '../lib/ui/visitor-mode-store';
import { useAuth } from './AuthProvider';

/**
 * The one-time offer (SPEC-visitor-operator.md; Luke, 2026-12-05): after a newcomer's first post, or on their fifth day here,
 * one line under the top bar offers the full desktop. Either press, or 20 seconds, ends it for good. It lies over the top of
 * the page rather than pushing it down, so nothing moves under a pointer when it comes or goes.
 */
export default function FullDesktopOffer() {
  const mode = useSyncExternalStore(subscribeToMode, currentMode, serverMode);
  // Only a newcomer's browser asks anything further, so the full desktop asks for no sign-in here.
  return mode === 'visitor' ? <Offer /> : null;
}

function Offer() {
  const { status } = useAuth();
  const loaded = useSyncExternalStore(subscribeToAccountSettingsLoaded, accountSettingsLoaded, serverAccountSettingsLoaded);
  const snapshot = useSyncExternalStore(subscribeToMode, offerSnapshot, serverOfferSnapshot);
  const view = snapshot === '' ? null : (JSON.parse(snapshot) as OfferView);
  // An account's own "had it" arrives with its settings: nothing is offered before it has.
  const ready = status === 'anonymous' || (status === 'signed-in' && loaded);
  const owed = view !== null && ready && offerOwed({ mode: 'visitor', chosen: view.chosen, ended: view.ended, signedIn: status === 'signed-in', posted: view.posted, visitDays: view.visitDays });

  useEffect(() => {
    if (owed) showOffer();
  }, [owed]);

  if (view === null || !view.standing) return null;
  return (
    // Row 3 of the window's head: filled, row 1 stands empty and the line would drop onto the tabs.
    <div className="relative z-float row-start-3 h-0" data-full-desktop-offer>
      <div role="group" aria-label="READY FOR THE FULL DESKTOP?" className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-center gap-2 border-b-line border-ink bg-sun px-2 py-1 text-label font-bold text-ink-plate">
        <span>READY FOR THE FULL DESKTOP?</span>
        <button
          type="button"
          onClick={() => {
            endOffer();
            chooseMode('operator');
          }}
          className={PLATE_MAIN}
          data-offer="yes"
          {...explain('Brings the whole desktop: every page on the bar, the side panel and the full row of buttons.', 'PREFERENCES has a MODE row to come back to the simple one.')}
        >
          [ YES, SHOW ME EVERYTHING ]
        </button>
        <button type="button" onClick={endOffer} className={`${PLATE} [--key-ink:var(--color-ink-plate)] [--key-hover-ink:var(--color-sun)]`} data-offer="not-now" {...explain('Closes this line and keeps the simple desktop.', 'It is not asked again. FULL DESKTOP stays at the end of the dock.')}>
          [ NOT NOW ]
        </button>
      </div>
    </div>
  );
}
