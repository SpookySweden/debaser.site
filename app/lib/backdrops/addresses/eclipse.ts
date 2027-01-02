import { ECLIPSE, eclipseAsked } from '../starfieldplus/terrain/eclipse-switch';
import { paceAsked } from '../starfieldplus/shared-pace';
import { ONE_TIME } from '../starfieldplus/world-pace';
import type { Address } from './address';

/** A TRUE ECLIPSE. (With the calm day of `?onetime=1`, unless `?pace=1` slows things itself: at the quick pace a moon is round in a second and its shadow over the world in six thousandths of one.) */
export const eclipse: Address = {
  key: 'eclipse',
  ask: ({ search }) => {
    if (!eclipseAsked(search)) return;
    ECLIPSE.on = true;
    if (!paceAsked(search)) ONE_TIME.on = true;
  },
  on: () => ECLIPSE.on,
  told: (what) => void (ECLIPSE.on = what === true),
  // (The next one, for the corner: each word once.)
  says: () => {
    const next = ECLIPSE.next;
    ECLIPSE.next = null;
    return next;
  },
};
