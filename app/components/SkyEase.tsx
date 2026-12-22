'use client';

import { useEffect } from 'react';
import { backgroundCovered, subscribeToMeters, backdropMeters } from '../lib/backdrops/runtime';
import { backdropDef } from '../lib/backdrops/registry';
import { backdropKnobsWorn, backdropUntouched, backdropValues, easeBackdropValues, savedBackdropValues } from '../lib/backdrops/store';
import { EASE_DRIVE_KEY, EASE_MARK, EASE_START, easeStep, easedKnobs, type EaseState } from '../lib/ui/sky-ease';

const SKY = 'starfieldplus';
const OMEGA = 'cyclical';
/** The biggest dot AUTO makes by itself (Luke, 2026-12-22: "even if it needs to go up to 6px"). */
const OMEGA_BIGGEST_CELL = 6;

/**
 * AUTO EVERYWHERE: CYCLICAL OMEGA's last step near a star, a world or the ground (`../lib/backdrops/cyclical/auto-near.ts` decides, and says so
 * by its `auto-dot` reading) is dots one size bigger, worn as STARFIELDPLUS's are here, and taken off again when it says so. Only with
 * DETAIL on AUTO and DOT SIZE as it comes: one picked is kept.
 */
function omegaDots(): void {
  if (backdropKnobsWorn() || backdropMeters().length === 0) return;
  const own = savedBackdropValues(OMEGA);
  const cell = Number(own.cell);
  const wants = backdropMeters().some((meter) => meter.id === 'auto-dot') && own.detail === 'auto' && own.cell === backdropDef(OMEGA)?.defaults.cell && cell < OMEGA_BIGGEST_CELL;
  const worn = backdropValues(OMEGA).cell !== own.cell;
  if (wants !== worn) easeBackdropValues(OMEGA, wants ? { cell: cell + 1 } : null);
}

/** A test browser eases only when it asks: other lanes' drives run the sky on a slow software renderer and expect it whole. */
function automatedWithoutAsking(): boolean {
  try {
    return navigator.webdriver === true && window.localStorage.getItem(EASE_DRIVE_KEY) === null;
  } catch {
    return navigator.webdriver === true;
  }
}

/**
 * PRESENTABLE (R1201-14 step 5a; the rule is `../lib/ui/sky-ease.ts`): watches STARFIELDPLUS's own STEPS A SECOND, and on a
 * machine that cannot keep 50 steps a second steps it down once, quietly: fewer systems, then a bigger dot. Worn for this
 * page through the store's EASED layer, never saved; a new visit starts whole. Only for a reader who never moved
 * STARFIELDPLUS's knobs, never while a profile's look is worn, never in a test browser that did not ask. Draws nothing.
 */
export default function SkyEase() {
  useEffect(() => {
    if (automatedWithoutAsking()) return;
    let state: EaseState = EASE_START;
    // Whether the sky rested since the last reading: the tab out of sight, or the background covered (the sky's own rest,
    // `backgroundCovered`). Looked at as it happens, since a reading that comes late can as well be a slow page.
    let rested = false;
    const hid = () => {
      if (document.hidden) rested = true;
    };
    document.addEventListener('visibilitychange', hid);
    const look = window.setInterval(() => {
      if (backgroundCovered()) rested = true;
    }, 500);
    const heard = () => {
      if (document.documentElement.getAttribute('data-backdrop') === OMEGA) omegaDots();
      if (document.documentElement.getAttribute('data-backdrop') !== SKY) return;
      // A knob of the reader's own (which also ends any easing) or a profile's worn look: theirs, not ours, from then on.
      if (!backdropUntouched(SKY) || backdropKnobsWorn()) return;
      const steps = backdropMeters().find((meter) => meter.id === 'steps');
      if (steps === undefined) return;
      const next = easeStep(state, { at: performance.now(), steps: steps.value, most: steps.most, hidden: document.hidden, rested });
      rested = false;
      state = next.state;
      if (next.step === null) return;
      const own = savedBackdropValues(SKY);
      const knobs = easedKnobs(next.step, { systems: Number(own.systems), cell: Number(own.cell) });
      easeBackdropValues(SKY, knobs);
      document.documentElement.setAttribute(EASE_MARK, String(next.step));
    };
    const stop = subscribeToMeters(heard);
    return () => {
      stop();
      window.clearInterval(look);
      document.removeEventListener('visibilitychange', hid);
    };
  }, []);
  return null;
}
