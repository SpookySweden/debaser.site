'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { LANGUAGE_PREFS_KEY, parseLanguagePrefs, rememberLanguagePrefs, type LanguagePrefs } from './language-prefs';

/** The kept language choice for a component to draw; every list on the page hears a change made in any of them. */
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function kept(): string | null {
  try {
    return window.localStorage.getItem(LANGUAGE_PREFS_KEY);
  } catch {
    return null;
  }
}

export function useLanguagePrefs(): [LanguagePrefs, (change: Partial<LanguagePrefs>) => void] {
  const raw = useSyncExternalStore(subscribe, kept, () => null);
  const prefs = useMemo(() => parseLanguagePrefs(raw), [raw]);
  const change = (next: Partial<LanguagePrefs>) => {
    rememberLanguagePrefs(() => window.localStorage, next);
    listeners.forEach((listener) => listener());
  };
  return [prefs, change];
}
