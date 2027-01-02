'use client';

import { useCallback, useRef, type RefObject } from 'react';
import type { Aside, Way } from './Sideways';

/** What lies over the list, and the foot: a finger there means something else. */
export const NOT_THE_LIST = '.way-show, .way-find, .way-now, .disc-foot';

/** The parts of a view, turned by their keys or sideways, round and round; each is where one left it. */
export function useTurns<T extends string>(top: RefObject<HTMLElement | null>, parts: readonly { id: T; label: string }[], part: T, put: (to: T) => void) {
  const places = useRef(new Map<T, number>());
  const frame = useRef(0);
  const turn = useCallback(
    (to: T) => {
      const page = top.current?.closest('.disc-page');
      places.current.set(part, page?.scrollTop ?? 0);
      put(to);
      // (Its own word touched again: to its top.)
      const at = to === part ? 0 : (places.current.get(to) ?? 0);
      // (The list is as long as it was a moment after it is drawn: until then it goes as far as it can.)
      let tries = 0;
      const settle = () => {
        page?.scrollTo({ top: at, behavior: 'instant' });
        tries += 1;
        if (page !== null && page !== undefined && page.scrollTop < at - 1 && tries < 20) frame.current = requestAnimationFrame(settle);
      };
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(settle);
    },
    [part, put, top],
  );
  const aim = (way: Way): Aside => {
    const to = parts[(parts.findIndex((each) => each.id === part) + way + parts.length) % parts.length];
    return { name: to.label, go: () => turn(to.id) };
  };
  return { turn, aim };
}
