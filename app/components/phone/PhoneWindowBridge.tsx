'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { closeDesk, DESK_HREF, deskWindowServerState, deskWindowState, subscribeToDeskWindow } from '../../lib/desk/desk-window';
import { arcadeHref, arcadeWindowState, closeArcade, subscribeToArcadeWindow } from '../../lib/games/arcade-window';
import { closeLetter, letterWindowState, subscribeToLetterWindow } from '../../lib/letters/letter-window';
import { phoneLetterHref } from '../../lib/phone/phone-href';
import { closeReport, reportWindowServerState, reportWindowState, subscribeToReportWindow } from '../../lib/moderation/moderation-windows';
import { closeSearch, searchWindowServerState, searchWindowState, subscribeToSearchWindow } from '../../lib/search/site-search';
import PhoneSheet, { usePhoneSheet } from './PhoneSheet';

/**
 * The desktop's windows asked for from a phone screen (SPEC-android-app.md step 8; android-step8-plan.md, "the window
 * bridge"). The desktop insides the phone mounts (a thread card, a comment) open their windows by setting a window slot
 * (`openReport(target)`). Those windows are not drawn on /m (`DesktopOnly` in the root layout), so a slot set here would
 * wait for nobody; this reads the same slots, inside the phone shell only, and answers them the phone's way. A slot set
 * on the desktop is never touched: this is never mounted there.
 *
 * REPORT: the phone's own sheet with the report form is step 8d; until then the sheet says where to report from.
 */
export default function PhoneWindowBridge() {
  const report = useSyncExternalStore(subscribeToReportWindow, reportWindowState, reportWindowServerState);
  const open = report.target !== null;
  const close = usePhoneSheet(open, closeReport);
  // Shut by something other than the sheet (the slot cleared elsewhere): its history step goes too, so the next back is
  // not a dead one. Shut by the sheet or the back gesture, that step is already gone and nothing more is taken.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open && (window.history.state as { phoneSheet?: boolean } | null)?.phoneSheet === true) window.history.back();
    wasOpen.current = open;
  }, [open]);

  // SEARCH, the ARCADE and YOUR DESK (step 8b): SEARCH has its phone screen; the arcade and the desk are desktop windows
  // until steps 9-11, so they open on their desktop pages. Only a slot opened here is followed: one already open when the
  // phone shell is first drawn (left from a desktop page) is shut, never followed.
  const router = useRouter();
  const search = useSyncExternalStore(subscribeToSearchWindow, searchWindowState, searchWindowServerState);
  const arcade = useSyncExternalStore(subscribeToArcadeWindow, arcadeWindowState, arcadeWindowState);
  const desk = useSyncExternalStore(subscribeToDeskWindow, deskWindowState, deskWindowServerState);
  // A LETTER (step 8c): its own phone screen, `/m/letters/<id>` (a letter opened from HISTORY on MY MUSIC, say).
  const letter = useSyncExternalStore(subscribeToLetterWindow, letterWindowState, letterWindowState);
  const seen = useRef<{ search: boolean; arcade: boolean; desk: boolean; letter: string | null } | null>(null);
  useEffect(() => {
    const before = seen.current;
    const letterId = letter.open ? letter.letterId : null;
    seen.current = { search: search.open, arcade: arcade.open, desk: desk.open, letter: letterId };
    if (before === null) {
      if (search.open) closeSearch();
      if (arcade.open) closeArcade();
      if (desk.open) closeDesk();
      if (letter.open) closeLetter();
      return;
    }
    if (letterId !== null && letterId !== before.letter) {
      closeLetter();
      router.push(phoneLetterHref(letterId));
    }
    if (search.open && !before.search) {
      closeSearch();
      router.push(search.words.trim() === '' ? '/m/search' : `/m/search?q=${encodeURIComponent(search.words.trim())}`);
    }
    if (arcade.open && !before.arcade) {
      const to = arcadeHref(arcade.focus);
      closeArcade();
      window.location.assign(to);
    }
    if (desk.open && !before.desk) {
      closeDesk();
      window.location.assign(DESK_HREF);
    }
  }, [search, arcade, desk, letter, router]);

  if (!open || report.target === null) return null;
  return (
    <PhoneSheet label="REPORT" onClose={() => close()}>
      <div className="phone-card-title">REPORT {report.target.name}</div>
      <p className="phone-card-words" data-phone-report-later>
        REPORTING FROM THE PHONE IS COMING NEXT. FOR NOW, PRESS DESKTOP AT THE TOP AND REPORT IT FROM THE SAME POST THERE.
      </p>
    </PhoneSheet>
  );
}
