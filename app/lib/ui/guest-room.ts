/**
 * ROOM FOR THE GUEST STRIP, FROM THE FIRST PICTURE ON (2027-01-02, the site walk). Nobody signed in sees a strip across the top
 * (`../../components/GuestPrompt.tsx`), but only once the sign-in has been read, about a second in; the site window then stood
 * 73 px lower. On every page a visitor loaded, whatever was pressed in that second missed: the link had gone from under the pointer.
 *
 * So a small script in `<head>` keeps the strip's room free (`--top-bar`, which `SiteWindow.tsx` leaves above the window) when this
 * browser holds no session. Only the room: the strip itself is still not drawn until the sign-in has been read, so it can never
 * flash at somebody who is signed in. Its height is the one it had last time in this browser, or the usual one.
 */
const KEPT_KEY = 'debaser.shell.guest-strip.v1';
/** The strip's height at the usual type size, in px (Temp/check-settings-sheet.cjs says how it was measured). */
const USUAL = 73;
/** On `<html>` while the room is only kept, by the script. */
const MARK = 'data-guest-room';

/** What the script asks of this browser: Supabase's own session, or (`mock`) the practice sign-in's. */
export type SessionPlace = { key: string; mock: boolean };

/**
 * The script, for `<head>`. ES5, inside one `try`: a browser that refuses storage simply gets no room kept. Not on the phone's own pages,
 * whose top line says its own height, and not on the way back from a sign-in, when the session is still in the address.
 */
export function guestRoomBootScript(place: SessionPlace): string {
  const k = JSON.stringify;
  return [
    '(function(){try{',
    'var d=document.documentElement,s=localStorage,l=location,p=l.pathname;',
    'if(p==="/m"||p.indexOf("/m/")===0||/[?&#](code|access_token|error_description)=/.test(l.search+l.hash))return;',
    place.mock ? `if((JSON.parse(s.getItem(${k(place.key)}))||{}).sessionUserId)return;` : `if(s.getItem(${k(place.key)})!==null)return;`,
    `var h=parseInt(s.getItem(${k(KEPT_KEY)}),10);if(!(h>0&&h<400))h=${USUAL};`,
    `d.style.setProperty("--top-bar",h+"px");d.setAttribute(${k(MARK)},"");`,
    '}catch(e){}})();',
  ].join('');
}

/** The sign-in has been read: the strip says its own height from here on, and with no strip the room is given back. */
export function settleGuestRoom(stripIsThere: boolean): void {
  const root = document.documentElement;
  if (!root.hasAttribute(MARK)) return;
  root.removeAttribute(MARK);
  if (!stripIsThere) root.style.removeProperty('--top-bar');
}

/** The strip's height as it stands, for the next page this browser loads. */
export function keepGuestRoom(height: number): void {
  try {
    if (height > 0) window.localStorage.setItem(KEPT_KEY, String(Math.ceil(height)));
  } catch {
    // Blocked storage: the usual height next time.
  }
}
