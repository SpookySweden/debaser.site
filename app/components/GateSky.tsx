'use client';

import { useEffect } from 'react';
import { fireBackdropAction, subscribeToMeters, backdropMeters } from '../lib/backdrops/runtime';
import { holdTour } from '../lib/ui/first-visit-tour';
import { gateUp, onGateEntered } from '../lib/ui/gate';

/**
 * The sky's part in THE LOADING SCREEN (`../lib/ui/gate.ts`): while the gate is up, the sky flies in to a star system behind
 * DEBASER, and the first-visit tour waits until the gate has gone (it would otherwise start unseen behind it). Draws nothing.
 *
 * The fly-in is sent only through what the page already sends the sky (the HOOK RULE: a new hook inside the engine is
 * STARFIELD's to build): once the sky reports its first readings (its first frames are drawn), the gate presses FIND's
 * A BIG ONE, which flies to the nearest sun with a full family of planets and goes round it. STARFIELD is asked for an action
 * of its own, `arrive` (start pulled far back, every system a far coloured star, and fly in), to swap in here when it exists.
 * Under reduced motion nothing is sent: the still sky, DEBASER and the click.
 */
export const GATE_FLY_ACTION = 'big';

export default function GateSky() {
  useEffect(() => {
    if (!gateUp()) return;
    // Let go once: the tour's hold counts holds, so a second release would let another window's hold go.
    const release = holdTour();
    let held = true;
    const releaseTour = () => {
      if (held) release();
      held = false;
    };
    let flown = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopMeters = () => {};
    const fly = () => {
      if (flown || !gateUp() || backdropMeters().length === 0) return;
      flown = true;
      stopMeters();
      fireBackdropAction('starfieldplus', GATE_FLY_ACTION);
      // Said on <html> for the gate's drive (scripts/drive-starfield-default.cjs): the sky was sent on its way.
      document.documentElement.setAttribute('data-gate-sky', 'flown');
    };
    if (!flown) {
      stopMeters = subscribeToMeters(fly);
      fly();
    }
    const stopGate = onGateEntered(() => {
      stopMeters();
      releaseTour();
    });
    return () => {
      stopMeters();
      stopGate();
      releaseTour();
    };
  }, []);
  return null;
}
