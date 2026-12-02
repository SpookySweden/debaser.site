'use client';

import { useSearchParams } from 'next/navigation';
import { SearchBody } from '../SearchWindow';
import PhoneLinks from './PhoneLinks';

const stay = () => undefined;

/**
 * SEARCH on the phone (SPEC-android-app.md step 8b, feature 2): the desktop SEARCH window's own body, the same groups
 * from the same stores, inside the phone's link catcher, so a post found opens on its phone screen and a place with no
 * phone screen opens its desktop page. The words come from the address (`/m/search?q=`); a new address starts a new
 * search (the key), since the body reads its words only when first drawn.
 */
export default function PhoneSearch() {
  const words = useSearchParams().get('q') ?? '';
  return (
    <PhoneLinks className="phone-search">
      <SearchBody key={words} initial={words} onLeave={stay} />
    </PhoneLinks>
  );
}
