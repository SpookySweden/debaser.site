'use client';

import { useEffect, useEffectEvent, useState, useSyncExternalStore, type RefObject } from 'react';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { AUTOPLAY_SECONDS, autoplayOnFrom, autoplayStopped, mayCountDown, secondsLeft, stopAutoplay, type AutoplayState } from './up-next-auto';

/**
 * The browser's half of UP NEXT's AUTOPLAY (`up-next-auto.ts` holds the rules): the switch, which follows the account
 * like the site's other settings (`upNextAutoplay` in `../settings/settings-bus.ts`), and the ten seconds.
 */

export const AUTOPLAY_KEY = 'debaser.upnext.autoplay.v1';

const listeners = new Set<() => void>();
/** The choice for this visit only, when this browser's storage can't be written. */
let held: string | null = null;

function storedChoice(): string | null {
  try {
    return window.localStorage.getItem(AUTOPLAY_KEY) ?? held;
  } catch {
    return held;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const stop = subscribeToAccountSettings(listener);
  const fromTab = (event: StorageEvent) => {
    if (event.key === AUTOPLAY_KEY) listener();
  };
  window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(listener);
    stop();
    window.removeEventListener('storage', fromTab);
  };
}

export function useAutoplayMode(): boolean {
  return autoplayOnFrom(useSyncExternalStore(subscribe, storedChoice, () => null));
}

export function setAutoplayMode(on: boolean): void {
  const text = on ? '1' : '0';
  try {
    window.localStorage.setItem(AUTOPLAY_KEY, text);
    held = null;
  } catch {
    held = text;
  }
  noteSettingChanged('upNextAutoplay');
  for (const listener of listeners) listener();
}

/** When this page moved a room past its last entry, by that entry: an ending somebody was here for. */
const roomEndings = new Map<string, number>();
export const noteRoomRanOut = (entryId: string): void => void roomEndings.set(entryId, Date.now());
export const roomRanOutAt = (entryId: string): number | null => roomEndings.get(entryId) ?? null;

/** Drawn nowhere (a folded window, another screen chosen over the picture): nothing counts down out of sight. */
const inSight = (box: Element | null): boolean =>
  box !== null && (typeof box.checkVisibility !== 'function' || box.checkVisibility({ visibilityProperty: true, opacityProperty: true }));

const TICK_MS = 250;

/**
 * The first card's countdown: the seconds left while it runs, else null. It starts once the card is in sight and the
 * rules allow it; any press or key anywhere on the page ends it for this ending; at zero it calls `fire` once.
 */
export function useCountdown({
  ending,
  state,
  box,
  fire,
}: {
  /** The ending's own name, the same wherever its cards are drawn. Null: this card never counts. */
  ending: string | null;
  state: Omit<AutoplayState, 'now' | 'stopped'>;
  box: RefObject<Element | null>;
  fire: () => void;
}): number | null {
  const [left, setLeft] = useState<number | null>(null);
  const press = useEffectEvent(fire);
  const allowed = useEffectEvent((of: string) => mayCountDown({ ...state, now: Date.now(), stopped: autoplayStopped(of) }));
  const { on, keyKind, leads, ranOutAt, cards } = state;

  useEffect(() => {
    if (ending === null) return;
    let until: number | null = null;
    const end = () => {
      stopAutoplay(ending);
      until = null;
      setLeft(null);
    };
    // Only while it runs: a press before it began (a NEXT that brought the cards) is not a press against it.
    const pressed = () => {
      if (until !== null) end();
    };
    const tick = () => {
      if (!inSight(box.current)) {
        until = null;
        setLeft(null);
        return;
      }
      if (until === null) {
        if (!allowed(ending)) {
          setLeft(null);
          return;
        }
        until = Date.now() + AUTOPLAY_SECONDS * 1000;
      }
      const seconds = secondsLeft(until, Date.now());
      if (seconds > 0) {
        setLeft(seconds);
        return;
      }
      end();
      press();
    };
    const timer = window.setInterval(tick, TICK_MS);
    window.addEventListener('pointerdown', pressed, true);
    window.addEventListener('keydown', pressed, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', pressed, true);
      window.removeEventListener('keydown', pressed, true);
      setLeft(null);
    };
    // The facts that can change under it: switched off, or another device taking the lead, begins it again from nothing.
  }, [ending, box, on, keyKind, leads, ranOutAt, cards]);

  return ending === null ? null : left;
}
