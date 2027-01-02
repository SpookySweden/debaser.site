import { SUN_FACE } from '../starfieldplus/sun-face-switch';
import type { Address } from './address';

/** SUNS UP CLOSE. With the name of a place (`?faces=young`) the tab is pinned to that sun's hour, unless another address has pinned it, and the thread is told which sun to open at. */
export const faces: Address = {
  key: 'faces',
  // (`?faces=1` pins nothing; a place by its name does.)
  example: 'faces=young',
  rank: 3,
  pins: true,
  on: () => SUN_FACE.on,
  tell: () => SUN_FACE.opens ?? true,
  told: (what) => {
    SUN_FACE.on = what !== undefined;
    SUN_FACE.opens = typeof what === 'string' ? what : null;
  },
};
