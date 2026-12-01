'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { destination, placeHref } from '../../lib/phone/destinations';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { pinsState, serverPins, subscribeToPins } from '../../lib/phone/pins';

/**
 * The thumb bar (SPEC-android-app.md, "OS home plus a thumb bar"): fixed along the bottom, HOME first, then the four
 * places the reader pinned. Words, not pictures, until Luke draws the tiles; each key is a full thumb's height.
 */
export default function ThumbBar() {
  const pathname = usePathname() ?? PHONE_ROOT;
  const pins = useSyncExternalStore(subscribeToPins, pinsState, serverPins);
  const places = pins.map((key) => destination(key)).filter((place) => place !== undefined);

  const key = (href: string, label: string, here: boolean) => (
    <Link key={href} href={href} className="phone-thumb-key" aria-current={here ? 'page' : undefined} data-here={here || undefined} data-explain={`Opens the ${label} screen; the thumb bar keeps it one press away from anywhere.`}>
      {label}
    </Link>
  );

  return (
    <nav className="phone-thumb-bar" aria-label="Thumb bar">
      {key(PHONE_ROOT, 'HOME', pathname === PHONE_ROOT)}
      {places.map((place) => key(placeHref(place), place.label, pathname === place.phone || pathname.startsWith(`${place.phone}/`)))}
    </nav>
  );
}
