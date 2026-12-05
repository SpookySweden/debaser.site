'use client';

import { useSearchParams } from 'next/navigation';
import { arcadeFocusFromSearch } from '../../lib/games/arcade-window';
import GamesHub from '../GamesHub';

/**
 * The ARCADE on the phone (step 11b, feature 26): the desktop window's own screen (`GamesHub`), full width, asked what
 * the address asks through the window's own reader (`arcadeFocusFromSearch`): the floor, one invitation (`?invite=`), or
 * one account asked for a game (`?challenge=&game=`). The address is a way in and stays as it is, as on the desktop.
 */
export default function PhoneArcade() {
  const search = useSearchParams().toString();
  const focus = arcadeFocusFromSearch(search === '' ? '' : `?${search}`) ?? { kind: 'floor' as const };
  return (
    <div className="phone-arcade">
      <GamesHub focus={focus} />
    </div>
  );
}
