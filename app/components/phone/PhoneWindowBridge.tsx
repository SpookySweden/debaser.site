'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { closeReport, reportWindowServerState, reportWindowState, subscribeToReportWindow } from '../../lib/moderation/moderation-windows';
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
