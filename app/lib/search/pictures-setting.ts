'use client';

/**
 * SEARCH's PICTURES switch (SPEC-search-everything.md: "pictures are an enableable setting as they would change how stuff is
 * displayed"): off at first, kept in this browser only. A browser that won't keep it keeps it for this visit.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'debaser.search.pictures.v1';
const listeners = new Set<() => void>();
let memo: boolean | null = null;

function read(): boolean {
  if (memo === null) {
    try {
      memo = window.localStorage.getItem(KEY) === '1';
    } catch {
      memo = false;
    }
  }
  return memo;
}

export function setSearchPictures(on: boolean): void {
  memo = on;
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function useSearchPictures(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
