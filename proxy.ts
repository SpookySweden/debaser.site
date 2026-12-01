import { NextResponse, userAgent, type NextRequest } from 'next/server';
import { phoneForward } from './app/lib/phone/forward';
import { LAYOUT_COOKIE, parseLayoutChoice } from './app/lib/phone/layout-choice';

/**
 * The site's one proxy (this Next's name for middleware: it sees a page request before the page is made). It sends a
 * phone to the phone layout under /m (SPEC-android-app.md, step 3; Luke, 2026-11-30: "Every phone visitor now"). The rule
 * is `phoneForward` in `app/lib/phone/forward.ts`; this file only reads the request.
 *
 * It runs for the front doors listed in `matcher` and nothing else: never `/api`, `/assets`, `/_next`, a file, or any
 * other page. Each phone build step adds its own address to both lists.
 */
export function proxy(request: NextRequest) {
  const { device, isBot } = userAgent(request);
  const target = phoneForward({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    choice: parseLayoutChoice(request.cookies.get(LAYOUT_COOKIE)?.value ?? null),
    mobile: device.type === 'mobile',
    bot: isBot,
  });
  if (target === null) return NextResponse.next();

  const response = NextResponse.redirect(new URL(target, request.url), 307);
  // The answer depends on who asks: no cache in between may keep a phone's forward for a computer, or the other way.
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'User-Agent, Cookie');
  return response;
}

export const config = {
  // Keeps the proxy off every other request. The rule itself forwards only these exact addresses, so if a pattern here
  // also reaches deeper ones (`/account/...`), they pass through untouched.
  matcher: ['/', '/account', '/media'],
};
