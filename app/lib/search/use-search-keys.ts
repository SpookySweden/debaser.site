'use client';

/**
 * SEARCH by keyboard (SPEC-search-everything.md: "arrows walk the results"): down from the box enters the results, up and down
 * walk them, left and right change tab, Enter opens (the rows are real links), Q queues, L saves for later, Esc goes back to
 * the box and from the box shuts the window.
 */
import { useCallback, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

export type SearchKeyAct = {
  /** The tab one to the left (-1) or right (1) that has something. */
  step: (by: -1 | 1) => void;
  queue: (rowId: string) => void;
  later: (rowId: string) => void;
  leave: () => void;
};

export const ROWS = 'a[data-search-row]';

export function useSearchKeys(root: RefObject<HTMLElement | null>, box: RefObject<HTMLInputElement | null>, act: SearchKeyAct) {
  return useCallback(
    (event: ReactKeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
      const rows = [...(root.current?.querySelectorAll<HTMLAnchorElement>(ROWS) ?? [])];
      const target = event.target as HTMLElement;
      const at = rows.indexOf(target as HTMLAnchorElement);
      const take = () => {
        event.preventDefault();
        event.stopPropagation();
      };
      if (target === box.current) {
        if (event.key === 'ArrowDown' && rows.length > 0) {
          take();
          rows[0].focus();
        } else if (event.key === 'Escape' && !event.defaultPrevented && !event.repeat) {
          take();
          act.leave();
        }
        return;
      }
      if (event.key === 'Escape') {
        // A row, a tab, MORE or a PREVIEW key: back to the box first.
        take();
        box.current?.focus();
        return;
      }
      if (at === -1) return;
      const id = target.dataset.searchRow ?? '';
      if (event.key === 'ArrowDown') {
        take();
        rows[Math.min(at + 1, rows.length - 1)].focus();
      } else if (event.key === 'ArrowUp') {
        take();
        if (at === 0) box.current?.focus();
        else rows[at - 1].focus();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        take();
        act.step(event.key === 'ArrowLeft' ? -1 : 1);
      } else if (event.key.toLowerCase() === 'q' && !event.shiftKey && !event.repeat) {
        take();
        act.queue(id);
      } else if (event.key.toLowerCase() === 'l' && !event.shiftKey && !event.repeat) {
        take();
        act.later(id);
      }
    },
    [root, box, act],
  );
}
