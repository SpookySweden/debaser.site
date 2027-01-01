'use client';

import { useEffect, useState } from 'react';
/** So long the lists that are mixed wait for one another; who comes later stands below. */
const TOGETHER = 700;

/**
 * A list that never moves under one's eyes: what stands there keeps its place, and what comes later goes below it, whatever order it
 * would have had. `key`: another key is another list. `busy`: some of it is still on its way, and for a moment it is waited for, so
 * that answers that come together are mixed well.
 */
export function useSteady<T extends { id: string }>(key: string, wanted: readonly T[], busy: boolean): T[] {
  const [held, setHeld] = useState<{ key: string; list: T[] }>({ key, list: [] });
  const [late, setLate] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(key), TOGETHER);
    return () => window.clearTimeout(timer);
  }, [key]);
  const before = held.key === key ? held.list : [];
  const may = before.length > 0 || !busy || late === key;
  const there = new Set(before.map((thing) => thing.id));
  const fresh = may ? wanted.filter((thing) => !there.has(thing.id)) : [];
  const list = fresh.length === 0 ? before : [...before, ...fresh];
  if (held.key !== key || list !== before) setHeld({ key, list });
  return list;
}
