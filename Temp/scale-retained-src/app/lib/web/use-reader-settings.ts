'use client';

import { useSyncExternalStore } from 'react';
import type { ReaderSettings } from './hover-preview';

function useQuery(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const noChange = () => () => undefined;
const savingData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/**
 * What the reader's browser says about motion, data and pointing, for the MEDIA window's grow and preview (`hover-preview.ts`):
 * reduced motion, the save-data wish, and whether the main pointer can hover (a mouse, not a finger). The server draws none of
 * them true, so nothing grows or previews before the page is live.
 */
export function useReaderSettings(): ReaderSettings {
  const reducedMotion = useQuery('(prefers-reduced-motion: reduce)');
  const canHover = useQuery('(hover: hover) and (pointer: fine)');
  const saveData = useSyncExternalStore(noChange, savingData, () => false);
  return { reducedMotion, saveData, canHover };
}
