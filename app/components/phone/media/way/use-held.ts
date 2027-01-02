'use client';

import { useState } from 'react';

const held = new Map<string, unknown>();

/** Lets go of what was held: one begins anew. */
export const letGo = (...keys: string[]) => keys.forEach((key) => held.delete(key));

/** A choice that is still there when one comes back from the reader (which takes this view away): for the visit, not for ever. */
export function useHeld<T>(key: string, first: T): [T, (to: T) => void] {
  const [value, setValue] = useState<T>(() => (held.has(key) ? (held.get(key) as T) : first));
  return [
    value,
    (to) => {
      held.set(key, to);
      setValue(to);
    },
  ];
}
