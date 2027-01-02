/**
 * Whether this browser has NOTES ON VIDEOS. `?notes=1` in an address turns it on and keeps it on here, `?notes=0` turns it off.
 * Off, nothing of it is drawn, loaded or listened to (`VideoNotesHost.tsx`).
 */
const KEPT_AS = 'debaser.video-notes.v1';

let on: boolean | null = null;

/** Read once for the page: an address one types loads the page anew. */
export function videoNotesOn(): boolean {
  if (on !== null) return on;
  const asked = new URLSearchParams(window.location.search).get('notes');
  on = asked === '1';
  try {
    if (asked === '1') window.localStorage.setItem(KEPT_AS, '1');
    else if (asked === '0') window.localStorage.removeItem(KEPT_AS);
    else on = window.localStorage.getItem(KEPT_AS) === '1';
  } catch {
    // A browser that keeps nothing: only what the address says, for this page.
  }
  return on;
}
