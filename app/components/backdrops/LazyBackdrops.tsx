'use client';

import dynamic from 'next/dynamic';
import { isPhonePath } from '../../lib/phone/paths';

/**
 * The door to `./Backdrops`: import the moving backgrounds from HERE, never from there. Their code is most of the site's
 * (every engine, and tables each builds as it loads), and the phone's own pages under `/m` draw none of them. Imported
 * straight, it was loaded and run on every phone before THE DISC could be touched: 1.3 s of a slowed processor (measured
 * 2027-01-01, `scripts/profile-disc-first.cjs`). So it is fetched only where a background is drawn.
 */
const load = () => import('./Backdrops');

const Backdrops = dynamic(load, { ssr: false });
export const StageBackdrop = dynamic(() => load().then((all) => all.StageBackdrop), { ssr: false });

// On a desktop page it is asked for at once, with the rest of the page's code, not after the page is up.
if (typeof window !== 'undefined' && !isPhonePath(window.location.pathname)) void load();

export default Backdrops;
