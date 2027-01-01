import { NextResponse, type NextRequest } from 'next/server';
import { deviceOf } from '../../lib/phone/device-server';
import { layoutForward } from '../../lib/phone/forward';
import { LAYOUT_COOKIE, LAYOUT_COOKIE_MAX_AGE, layoutCookieValue, parseLayoutSwitch, phoneViewChoice, safeNext } from '../../lib/phone/layout-choice';

/**
 * The LAYOUT choice (SPEC-android-app.md; R1201-18): writes AUTOMATIC, PHONE VIEW or DESKTOP VIEW and sends the reader on.
 * `/m/switch?to=desktop&next=/forum`. A plain link, so it works before the page's scripts have loaded. `to=phone-view` is
 * the desktop title bar's PHONE VIEW key: AUTO where this browser reports a phone, PHONE anywhere else
 * (layout-choice.ts, `phoneViewChoice`).
 */
/** Any origin stands in for this site's: only whether an address stays on it is asked, and its path is what is kept. */
const THIS_SITE = 'http://this-site.invalid';

/** The path of an address on this site, or null if the address leaves it. */
function pathOnThisSite(address: string): string | null {
  const url = new URL(address, `${THIS_SITE}/`);
  return url.origin === THIS_SITE ? `${url.pathname}${url.search}${url.hash}` : null;
}

/**
 * A forward to a path on this site. The Location is the path alone, never an address built from the request's: behind
 * the Cloudflare tunnel the server is asked at localhost:3000, and a forward built from that sent every press to
 * https://localhost:3000/m on the reader's phone (seen live, 2026-12-01; Temp/check-phone-switch.cjs).
 */
function forwardTo(path: string): NextResponse {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

export function GET(request: NextRequest) {
  const asked = parseLayoutSwitch(request.nextUrl.searchParams.get('to'));
  if (asked === null) return forwardTo('/m');
  const device = deviceOf(request);
  const choice = asked === 'phone-view' ? phoneViewChoice(device.mobile) : asked;
  // Belt and braces: whatever the address said, the reader stays on this site.
  const target = pathOnThisSite(safeNext(request.nextUrl.searchParams.get('next'), choice)) ?? pathOnThisSite(safeNext(null, choice)) ?? '/m';
  // Straight to where the choice just made sends that address (AUTOMATIC on a phone: the record), not there by way of /m.
  const at = new URL(target, `${THIS_SITE}/`);
  const onward = layoutForward({ pathname: at.pathname, search: at.search, choice, ...device });
  const response = forwardTo(onward === null ? target : `${onward}${at.hash}`);
  const value = layoutCookieValue(choice);
  // AUTOMATIC takes the cookie away: no choice saved, the browser's own report decides.
  response.cookies.set(LAYOUT_COOKIE, value ?? '', { path: '/', maxAge: value === null ? 0 : LAYOUT_COOKIE_MAX_AGE, sameSite: 'lax' });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
