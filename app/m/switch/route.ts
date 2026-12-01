import { NextResponse, type NextRequest } from 'next/server';
import { LAYOUT_COOKIE, LAYOUT_COOKIE_MAX_AGE, parseLayoutChoice, safeNext } from '../../lib/phone/layout-choice';

/**
 * DESKTOP VIEW and PHONE VIEW (SPEC-android-app.md): writes the reader's choice of layout and sends them on.
 * `/m/switch?to=desktop&next=/forum`. A plain link, so it works before the page's scripts have loaded.
 */
export function GET(request: NextRequest) {
  const choice = parseLayoutChoice(request.nextUrl.searchParams.get('to'));
  if (choice === null) return NextResponse.redirect(new URL('/m', request.url));
  const here = new URL(request.url);
  let target = new URL(safeNext(request.nextUrl.searchParams.get('next'), choice), here);
  // Belt and braces: whatever the address said, the reader stays on this site.
  if (target.origin !== here.origin) target = new URL(safeNext(null, choice), here);
  const response = NextResponse.redirect(target);
  response.cookies.set(LAYOUT_COOKIE, choice, { path: '/', maxAge: LAYOUT_COOKIE_MAX_AGE, sameSite: 'lax' });
  return response;
}
