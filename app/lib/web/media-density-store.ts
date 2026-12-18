'use client';

import { useSyncExternalStore } from 'react';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { currentTheme, subscribeToTheme } from '../ui/theme-slot';
import { DEFAULT_DENSITY, openingDensity, parseDensities, type MediaDensity } from './media-density';

/** The reader's DENSITY, one stop per theme (MEDIA-DESIGN 5d), kept in this browser and with the account like VIEW (media-view.ts). */
const KEY = 'debaser.media.density.v1';
const listeners = new Set<() => void>();
let memo: Record<string, MediaDensity> | null = null;

function read(): Record<string, MediaDensity> {
  try {
    return parseDensities(window.localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

const tell = () => listeners.forEach((listener) => listener());

/** The stop for the theme now on: the reader's own, else the one the theme opens at. */
export function densityNow(): MediaDensity {
  const theme = currentTheme().id;
  memo ??= read();
  return memo[theme] ?? openingDensity(theme);
}

export function setMediaDensity(stop: MediaDensity): void {
  memo = { ...(memo ?? read()), [currentTheme().id]: stop };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(memo));
  } catch {
    // Kept for this visit only: the listeners still hear it.
  }
  tell();
  noteSettingChanged('mediaDensity');
}

// Signed in, the account's stops are written into storage on sign-in: read them again then.
if (typeof window !== 'undefined') {
  subscribeToAccountSettings(() => {
    memo = read();
    tell();
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const offTheme = subscribeToTheme(listener);
  return () => {
    listeners.delete(listener);
    offTheme();
  };
}

/** The chosen stop; STANDARD on the server's draw and until the browser has been read. */
export function useMediaDensity(): MediaDensity {
  return useSyncExternalStore(subscribe, densityNow, () => DEFAULT_DENSITY);
}

/** The stop the theme now on opens at: an address leaves it unsaid. */
export function themeOpeningDensity(): MediaDensity {
  return openingDensity(currentTheme().id);
}
