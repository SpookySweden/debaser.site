'use client';

import { useEffect } from 'react';
import { TORN_ON } from '../../lib/backdrops/cyclical/torn-word';
import { fireBackdropAction } from '../../lib/backdrops/runtime';

/** How often the switch is said, and for how long: the sky's thread may still be starting, and a sky chosen later starts one anew. */
const AGAIN_MS = 2000;

/**
 * A GALAXY TORN BY A HOLE for one tab (docs/lanes/torn-galaxy): with `?torn=1` at the end of the address, the switch is said to OMEGA's own thread, and with it that this tab is without the new black holes; asked for by name (`?holes=1`), they have it and none is torn. Draws nothing.
 */
export default function OmegaTorn() {
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    if (asked.get('torn') !== '1' || asked.get('holes') === '1') return undefined;
    const say = () => fireBackdropAction('cyclical', TORN_ON);
    say();
    const timer = window.setInterval(say, AGAIN_MS);
    return () => window.clearInterval(timer);
  }, []);
  return null;
}
