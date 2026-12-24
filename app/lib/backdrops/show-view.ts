/**
 * SHOW VIEW, on or off: OMEGA set out for a room (docs/lanes/show-and-true/). The page's windows, bars and dock are put out of sight,
 * the act's name and line stand large along the top and the corner's words are large (`components/backdrops/ShowView.tsx`,
 * globals.css). Never kept: a reload is the ordinary page. `./store.ts` lays it over OMEGA's values, which is all the drawing sees.
 */
let showing = false;
const listeners = new Set<() => void>();

export const showingNow = (): boolean => showing;
export const showingOnServer = (): boolean => false;

export function setShowing(next: boolean): void {
  if (next === showing) return;
  showing = next;
  for (const listener of listeners) listener();
}

export function subscribeToShow(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The key of the keyboard that puts it up and takes it down (ESC takes it down too). */
export const SHOW_KEY = 's';
