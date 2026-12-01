import { NextResponse, type NextRequest } from 'next/server';
import { deviceOf } from '../../lib/phone/device-server';
import { LAYOUT_COOKIE, LAYOUT_COOKIE_MAX_AGE, layoutCookieValue, parseLayoutSwitch, phoneViewChoice, safeNext } from '../../lib/phone/layout-choice';

/**
 * The LAYOUT choice (SPEC-android-app.md; R1201-18): writes AUTOMATIC, PHONE VIEW or DESKTOP VIEW and sends the reader on.
 * `/m/switch?to=desktop&next=/forum`. A plain link, so it works before the page's scripts have loaded. `to=phone-view` is
 * the desktop title bar's PHONE VIEW key: AUTO where this browser reports a phone, PHONE anywhere else
 * (layout-choice.ts, `phoneViewChoice`).
 */
export function GET(request: NextRequest) {
  const asked = parseLayoutSwitch(request.nextUrl.searchParams.get('to'));
  if (asked === null) return NextResponse.redirect(new URL('/m', request.url));
  const choice = asked === 'phone-view' ? phoneViewChoice(deviceOf(request).mobile) : asked;
  const here = new URL(request.url);
  let target = new URL(safeNext(request.nextUrl.searchParams.get('next'), choice), here);
  // Belt and braces: whatever the address said, the reader stays on this site.
  if (target.origin !== here.origin) target = new URL(safeNext(null, choice), here);
  const response = NextResponse.redirect(target);
  const value = layoutCookieValue(choice);
  // AUTOMATIC takes the cookie away: no choice saved, the browser's own report decides.
  response.cookies.set(LAYOUT_COOKIE, value ?? '', { path: '/', maxAge: value === null ? 0 : LAYOUT_COOKIE_MAX_AGE, sameSite: 'lax' });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
