'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { openAccountWindow } from '../lib/auth/account-window';
import { setSiteHidden } from '../lib/ui/site-hidden';
import type { VisitorPlace } from '../lib/ui/visitor-mode';
import { useAuth } from './AuthProvider';

const onPage = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/**
 * VISITOR's four places, pressed the same way from the dock and the top bar (SPEC-visitor-operator.md). COMIC, BOARD and ROOMS
 * are pages. YOU is the reader's profile with the ACCOUNT window over it when signed in, and the sign-in when not.
 */
export function useVisitorPlaces() {
  const { user, status } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const me = status === 'signed-in' && user !== null ? `/profile/${encodeURIComponent(user.id)}` : null;

  /** The page a place is, for this reader. */
  const hrefOf = useCallback((place: VisitorPlace) => place.href ?? me ?? '/account', [me]);

  const press = useCallback(
    (place: VisitorPlace) => {
      setSiteHidden(false);
      const href = hrefOf(place);
      if (!onPage(pathname, href)) router.push(href);
      if (place.id === 'you' && me !== null) openAccountWindow();
    },
    [hrefOf, me, pathname, router],
  );

  const isOn = useCallback((place: VisitorPlace) => onPage(pathname, hrefOf(place)), [hrefOf, pathname]);

  return { press, isOn, hrefOf };
}
