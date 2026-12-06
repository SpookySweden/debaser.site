'use client';

import { useLayoutEffect, useSyncExternalStore } from 'react';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { wearTheme } from '../ui/theme-slot';
import { wearConstitution } from '../ui/constitution-slot';
import { wearBackdrop } from '../ui/backdrop-slot';
import { wearBackdropValues } from '../backdrops/store';
import { LOOK_BOOT_MARK, LOOK_CHOICE_KEY, lookChoiceFrom, parseLook, type LookChoice, type ProfileLookParts } from './look';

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

/** The look on screen now, as `parseLook`'s JSON, or `null`. */
let wornKey: string | null = null;
/** Taking a look off waits one turn, so a look put straight back on (the next profile, React's dev re-run) never flashes. */
let pendingOff: ReturnType<typeof setTimeout> | null = null;

/**
 * While a profile is open: wear its owner's look when the viewer's choice is THEIR LOOK and the profile has one; take
 * it off when the choice turns to MY LOOK, the profile changes, or the page closes.
 *
 * A look the page's first-paint script already put on `<html>` (3b, `./look-boot.ts`, marked `LOOK_BOOT_MARK`) goes into
 * the slots without a cross-fade: it is already on screen. A layout effect, so that happens before the hosts' own effects
 * write `<html>` again (`ThemeHost`) and before the backgrounds start the viewer's own simulation.
 *
 * `waiting` (R1206-21): the page does not know yet whether the reader blocked the owner (their block list is still being
 * read). A look not already on screen waits; one the first-paint script put on stays, since that script already asked
 * this browser's memory of the reader's blocks.
 */
export function useWearProfileLook(rawLook: unknown, waiting = false): ProfileLookParts | null {
  const choice = useLookChoice();
  const key = JSON.stringify(parseLook(rawLook));
  useLayoutEffect(() => {
    const root = document.documentElement;
    const booted = root.hasAttribute(LOOK_BOOT_MARK);
    // Waiting: a look not on screen yet stays off. One already worn (the first-paint one, taken in by a run before this:
    // React's dev re-run, or the list still on its way) stays on; going on here keeps its take-off from firing.
    if (waiting && !booted && wornKey !== key) return undefined;
    root.removeAttribute(LOOK_BOOT_MARK);
    // The choice as stored now: while the page hydrates, `choice` is still the server's default (it only re-runs this).
    const parts = choice === 'theirs' && lookChoiceFrom(storedChoice()) === 'theirs' ? (JSON.parse(key) as ProfileLookParts | null) : null;
    if (parts === null) return undefined;
    if (pendingOff !== null) {
      clearTimeout(pendingOff);
      pendingOff = null;
    }
    if (wornKey !== key) {
      if (booted) put(parts);
      else wearLook(parts);
      wornKey = key;
    }
    return () => {
      pendingOff = setTimeout(() => {
        pendingOff = null;
        wornKey = null;
        wearLook(null);
      }, 0);
    };
  }, [choice, key, waiting]);
  return parseLook(rawLook);
}
