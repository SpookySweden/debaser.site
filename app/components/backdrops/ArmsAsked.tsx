'use client';

import { useEffect } from 'react';
import { ARMS_OFF, ARMS_ON, armsAsked } from '../../lib/backdrops/starfieldplus/arms';
import { fireBackdropAction } from '../../lib/backdrops/runtime';

/** How often the sky is told, until it must have heard (its thread may still be starting): and for how long. */
const AGAIN_MS = 700;
const TIMES = 40;

/** GALAXY ARMS asked for in the address: `?arms=1` turns the way into a galaxy on for this tab, `?arms=0` off (docs/lanes/galaxy-arms/BRIEF.md). The sky runs on a thread that has no address: it is told. Draws nothing. */
export default function ArmsAsked() {
  useEffect(() => {
    const asked = armsAsked(window.location.search);
    if (asked === null) return;
    let left = TIMES;
    const say = () => {
      fireBackdropAction('cyclical', asked ? ARMS_ON : ARMS_OFF);
      if ((left -= 1) <= 0) window.clearInterval(timer);
    };
    const timer = window.setInterval(say, AGAIN_MS);
    say();
    return () => window.clearInterval(timer);
  }, []);
  return null;
}
