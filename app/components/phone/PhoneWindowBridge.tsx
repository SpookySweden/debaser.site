'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { closeDesk, deskWindowServerState, deskWindowState, subscribeToDeskWindow } from '../../lib/desk/desk-window';
import { arcadeWindowState, closeArcade, subscribeToArcadeWindow } from '../../lib/games/arcade-window';
import { closeLetter, letterWindowState, subscribeToLetterWindow } from '../../lib/letters/letter-window';
import { guardedGo } from '../../lib/phone/leave-guard';
import { PHONE_DESK_HREF, PHONE_REPORTS_HREF, phoneArcadeHref, phoneLetterHref } from '../../lib/phone/phone-href';
import {
  closeReport,
  closeReports,
  reportsWindowServerState,
  reportsWindowState,
  reportWindowServerState,
  reportWindowState,
  subscribeToReportsWindow,
  subscribeToReportWindow,
} from '../../lib/moderation/moderation-windows';
import { closeSearch, searchWindowServerState, searchWindowState, subscribeToSearchWindow } from '../../lib/search/site-search';
import { useAuth } from '../AuthProvider';
import { BlockPart, ReportForm } from '../ReportWindow';
import PhoneSheet, { usePhoneSheet } from './PhoneSheet';

/**
 * The desktop's windows asked for from a phone screen (SPEC-android-app.md step 8; android-step8-plan.md, "the window
 * bridge"). The desktop insides the phone mounts (a thread card, a comment) open their windows by setting a window slot
 * (`openReport(target)`). Those windows are not drawn on /m (`DesktopOnly` in the root layout), so a slot set here would
 * wait for nobody; this reads the same slots, inside the phone shell only, and answers them the phone's way. A slot set
 * on the desktop is never touched: this is never mounted there.
 *
 * REPORT (step 8d): the desktop window's own form (`ReportForm`, with `BlockPart` under it when opened as REPORT / BLOCK)
 * in the phone's sheet; REPORT SENT's [ CLOSE ] clears the slot, which shuts the sheet and takes its history step back.
 */
export default function PhoneWindowBridge() {
  const { user } = useAuth();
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

  // SEARCH, the ARCADE and YOUR DESK (step 8b): each has its phone screen (YOUR DESK since 11a, the ARCADE since 11b,
  // asked the same thing: a CHALLENGE on a profile lands on /m/arcade?challenge=...). Only a slot opened here is
  // followed: one already open when the phone shell is first drawn (left from a desktop page) is shut, never followed.
  const router = useRouter();
  const search = useSyncExternalStore(subscribeToSearchWindow, searchWindowState, searchWindowServerState);
  const arcade = useSyncExternalStore(subscribeToArcadeWindow, arcadeWindowState, arcadeWindowState);
  const desk = useSyncExternalStore(subscribeToDeskWindow, deskWindowState, deskWindowServerState);
  // A LETTER (step 8c): its own phone screen, `/m/letters/<id>` (a letter opened from HISTORY on MY MUSIC, say).
  const letter = useSyncExternalStore(subscribeToLetterWindow, letterWindowState, letterWindowState);
  // REPORTS (step 8d): the moderators' list on its own phone screen, `/m/reports`.
  const reports = useSyncExternalStore(subscribeToReportsWindow, reportsWindowState, reportsWindowServerState);
  const seen = useRef<{ search: boolean; arcade: boolean; desk: boolean; letter: string | null; reports: boolean } | null>(null);
  useEffect(() => {
    const before = seen.current;
    const letterId = letter.open ? letter.letterId : null;
    seen.current = { search: search.open, arcade: arcade.open, desk: desk.open, letter: letterId, reports: reports.open };
    if (before === null) {
      if (search.open) closeSearch();
      if (arcade.open) closeArcade();
      if (desk.open) closeDesk();
      if (letter.open) closeLetter();
      if (reports.open) closeReports();
      return;
    }
    if (reports.open && !before.reports) {
      closeReports();
      guardedGo(router, PHONE_REPORTS_HREF);
    }
    if (letterId !== null && letterId !== before.letter) {
      closeLetter();
      guardedGo(router, phoneLetterHref(letterId));
    }
    if (search.open && !before.search) {
      closeSearch();
      guardedGo(router, search.words.trim() === '' ? '/m/search' : `/m/search?q=${encodeURIComponent(search.words.trim())}`);
    }
    if (arcade.open && !before.arcade) {
      const to = phoneArcadeHref(arcade.focus);
      closeArcade();
      guardedGo(router, to);
    }
    // YOUR DESK (step 11a): its own phone screen.
    if (desk.open && !before.desk) {
      closeDesk();
      guardedGo(router, PHONE_DESK_HREF);
    }
  }, [search, arcade, desk, letter, reports, router]);

  if (!open || report.target === null) return null;
  return (
    <PhoneSheet label={report.target.block === true ? 'REPORT / BLOCK' : 'REPORT'} onClose={() => close()}>
      <div className="phone-card-title">{report.target.block === true ? 'REPORT / BLOCK' : 'REPORT'}</div>
      {user === null ? (
        <p className="phone-card-words">SIGN IN TO REPORT.</p>
      ) : (
        <div className="phone-report" data-phone-report>
          {/* A new form for each person or line, as the desktop window does, so nothing typed for one carries over. */}
          <ReportForm key={`${report.target.accountId}:${report.target.context?.id ?? ''}`} target={report.target} me={user.id} />
          {report.target.block === true ? <BlockPart key={report.target.accountId} target={report.target} /> : null}
        </div>
      )}
    </PhoneSheet>
  );
}
