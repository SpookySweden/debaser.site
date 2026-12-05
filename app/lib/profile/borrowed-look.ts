'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { wearTheme } from '../ui/theme-slot';
import { wearConstitution } from '../ui/constitution-slot';
import { wearBackdrop } from '../ui/backdrop-slot';
import { wearBackdropValues } from '../backdrops/store';
import { LOOK_CHOICE_KEY, lookChoiceFrom, parseLook, type LookChoice, type ProfileLookParts } from './look';

/*
 * Wearing a profile owner's look (SPEC-profile-pages.md, part 2): the whole screen takes their theme, material and
 * background while the profile is open, and the viewer's own comes back on leave. WORN, NOT SAVED: each slot's `wear*`
 * entry point puts a value on screen ahead of the viewer's saved one without writing this browser's storage, the
 * account's settings or the backgrounds' store (Temp/check-profile-look.cjs proves it). A viewer who chose MY LOOK
 * wears nothing.
 */

// ---- the viewer's choice: THEIR LOOK / MY LOOK -------------------------------------------------------------------

const listeners = new Set<() => void>();
/** The choice for this visit only, when this browser's storage can't be written. */
let held: string | null = null;

function storedChoice(): string | null {
  try {
    return window.localStorage.getItem(LOOK_CHOICE_KEY) ?? held;
  } catch {
    return held;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const stop = subscribeToAccountSettings(listener);
  const fromTab = (event: StorageEvent) => {
    if (event.key === LOOK_CHOICE_KEY) listener();
  };
  window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(listener);
    stop();
    window.removeEventListener('storage', fromTab);
  };
}

/** THEIR LOOK or MY LOOK in this browser. THEIR LOOK on the server, which has no storage (the default). */
export function useLookChoice(): LookChoice {
  return lookChoiceFrom(useSyncExternalStore(subscribe, storedChoice, () => null));
}

export function setLookChoice(choice: LookChoice): void {
  try {
    window.localStorage.setItem(LOOK_CHOICE_KEY, choice);
    held = null;
  } catch {
    held = choice;
  }
  noteSettingChanged('profileLook');
  for (const listener of listeners) listener();
}

// ---- wearing ---------------------------------------------------------------------------------------------------

function put(parts: ProfileLookParts | null): void {
  wearTheme(parts?.theme ?? null);
  wearConstitution(parts?.constitution ?? null);
  wearBackdropValues(parts?.backdrop ?? null, parts?.values ?? null);
  wearBackdrop(parts?.backdrop ?? null);
}

type Transitioning = Document & { startViewTransition?: (update: () => void) => unknown };

/** Puts a look on (or, with `null`, takes it off), cross-fading where the browser can and motion is welcome. */
export function wearLook(parts: ProfileLookParts | null): void {
  const doc = document as Transitioning;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (!still && typeof doc.startViewTransition === 'function') {
    try {
      doc.startViewTransition(() => put(parts));
      return;
    } catch {
      // A transition already running refuses a second: just switch.
    }
  }
  put(parts);
}

/**
 * While a profile is open: wear its owner's look when the viewer's choice is THEIR LOOK and the profile has one; take
 * it off when the choice turns to MY LOOK, the profile changes, or the page closes.
 */
export function useWearProfileLook(rawLook: unknown): ProfileLookParts | null {
  const choice = useLookChoice();
  const key = JSON.stringify(parseLook(rawLook));
  useEffect(() => {
    const parts = choice === 'theirs' ? (JSON.parse(key) as ProfileLookParts | null) : null;
    if (parts === null) return undefined;
    wearLook(parts);
    return () => wearLook(null);
  }, [choice, key]);
  return parseLook(rawLook);
}
