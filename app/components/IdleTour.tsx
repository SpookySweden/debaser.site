'use client';

import { useEffect, useRef } from 'react';
import { fireBackdropAction } from '../lib/backdrops/runtime';
import { floatingState } from '../lib/ui/floating-player';
import { gateUp } from '../lib/ui/gate';
import { IDLE_DRIVE_KEY, IDLE_MARK, IDLE_PULL_GAP_MS, IDLE_PULL_STEPS, idleDue, idleHeld, idleWaits } from '../lib/ui/idle-tour';
import { watchWindowState } from '../lib/watch/watch-window';
import { useMusicPlayer } from './MusicPlayerProvider';

const SKY = 'starfieldplus';
/** What counts as the reader being there. */
const TOUCHES = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

function driveAsked(): string | null {
  try {
    return window.localStorage.getItem(IDLE_DRIVE_KEY);
  } catch {
    return null;
  }
}

/** Any sound or picture playing in the page itself (the room's own player, a file's player). */
function mediaPlaying(): boolean {
  for (const media of document.querySelectorAll('audio, video')) {
    if (media instanceof HTMLMediaElement && !media.paused && !media.ended) return true;
  }
  return false;
}

/**
 * IDLE TOUR (R1201-14 step 6; the rules are `../lib/ui/idle-tour.ts`): after 3 minutes untouched, STARFIELDPLUS pulls back and
 * travels on to the nearest system not yet seen, then on to the next every 60 s while still untouched. Any touch, key, wheel,
 * scroll or mouse move stops it at once, mid-pull too. Never while the tab is hidden, the loading screen is up, the reader
 * asked for less motion, another background is drawn, or a room, the player, a video or any sound plays. Never in a test
 * browser that did not ask. Sends only what the sky already understands (the HOOK RULE). Draws nothing.
 */
export default function IdleTour() {
  const { playing } = useMusicPlayer();
  const music = useRef(playing);
  useEffect(() => {
    music.current = playing;
  }, [playing]);

  useEffect(() => {
    const drive = driveAsked();
    if (navigator.webdriver === true && drive === null) return;
    const { first, again } = idleWaits(drive);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let touched = performance.now();
    let lastTour: number | null = null;
    let sent = 0;
    let pulling: number[] = [];
    const stopPull = () => {
      for (const id of pulling) window.clearTimeout(id);
      pulling = [];
    };
    const touch = () => {
      touched = performance.now();
      stopPull();
    };
    for (const name of TOUCHES) window.addEventListener(name, touch, { capture: true, passive: true });

    const tick = window.setInterval(() => {
      const now = performance.now();
      const held = idleHeld({
        hidden: document.hidden,
        gate: gateUp(),
        reduced: reduced.matches,
        otherSky: document.documentElement.getAttribute('data-backdrop') !== SKY,
        playing: music.current || floatingState().entry !== null || watchWindowState().open || mediaPlaying(),
      });
      if (held) {
        touched = now;
        stopPull();
        return;
      }
      if (pulling.length > 0 || !idleDue({ now, touched, lastTour, first, again })) return;
      // Pull back a few steps, then on to the next sun. A touch in between stops the rest.
      for (let step = 0; step < IDLE_PULL_STEPS; step += 1) {
        pulling.push(window.setTimeout(() => fireBackdropAction(SKY, 'zoom-out'), step * IDLE_PULL_GAP_MS));
      }
      pulling.push(
        window.setTimeout(() => {
          pulling = [];
          lastTour = performance.now();
          sent += 1;
          fireBackdropAction(SKY, 'next');
          document.documentElement.setAttribute(IDLE_MARK, String(sent));
        }, IDLE_PULL_STEPS * IDLE_PULL_GAP_MS),
      );
    }, 1000);

    return () => {
      window.clearInterval(tick);
      stopPull();
      for (const name of TOUCHES) window.removeEventListener(name, touch, { capture: true });
    };
  }, []);
  return null;
}
