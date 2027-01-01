import { NextResponse, type NextRequest } from 'next/server';
import { desktopForward } from './app/lib/phone/destinations';
import { deviceOf } from './app/lib/phone/device-server';
import { layoutForward } from './app/lib/phone/forward';
import { LAYOUT_COOKIE, parseLayoutChoice } from './app/lib/phone/layout-choice';

/**
 * The site's one proxy (this Next's name for middleware: it sees a page request before the page is made). It sends a
 * phone to the phone layout under /m (SPEC-android-app.md, step 3; Luke, 2026-11-30: "Every phone visitor now"; R1201-18,
 * 2026-12-01: "make the phone view on mobile devices default, they can still acess desktop view through browser
 * settings"), which on AUTOMATIC is THE DISC, /m/disc (docs/disc.md), since 2027-01-01. The rule is `layoutForward` in
 * `app/lib/phone/forward.ts`; this file only reads the request.
 *
 * It runs for the front doors listed in `matcher` and nothing else: never `/api`, `/assets`, `/_next`, a file, or any
 * other page. Each phone build step adds its own address to both lists.
 */
export function proxy(request: NextRequest) {
  const ask = {
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    choice: parseLayoutChoice(request.cookies.get(LAYOUT_COOKIE)?.value ?? null),
    ...deviceOf(request),
  };
  // A phone on a desktop address (or, on AUTOMATIC, an older phone one) goes to its phone screen; a computer on a phone address (R1205-28) to its desktop page.
  const target = layoutForward(ask) ?? desktopForward(ask);
  if (target === null) return NextResponse.next();

  const response = NextResponse.redirect(new URL(target, request.url), 307);
  // The answer depends on who asks: no cache in between may keep a phone's forward for a computer, or the other way.
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'User-Agent, Cookie, Sec-CH-UA-Mobile');
  return response;
}

export const config = {
  // Keeps the proxy off every other request. The rule itself forwards only these exact addresses, so if a pattern here
  // also reaches deeper ones (`/account/...`), they pass through untouched.
  matcher: ['/', '/account', '/media', '/stream', '/forum', '/comms', '/users', '/profile/:userId', '/recommendations', '/projects', '/projects/debaser', '/concepts', '/notes', '/links', '/docs', '/docs/:id', '/lore', '/lore/:slug', '/discover', '/files', '/read', '/read/:ref', '/comic', '/comic/:chapter', '/comic/:chapter/:page', '/media/book/:ref', '/leaguebot', '/m', '/m/:path*'],
};
