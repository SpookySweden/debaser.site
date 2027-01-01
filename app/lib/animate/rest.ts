/**
 * The moving background holds still while a line is being drawn or the animation plays, so both have the machine to themselves. It used to rest
 * all the while ANIMATE was open, being covered; at the usual window size it shows round the sheet (`backdrops/runtime.ts` reads the mark).
 */
const MARK = 'data-page-rest';
/** Strokes come one after another: it starts again only once the hand has stopped for a moment. */
const LINGER_MS = 1500;

const wanted = new Set<'pen' | 'play'>();
let timer: ReturnType<typeof setTimeout> | null = null;

export function restBackground(why: 'pen' | 'play', on: boolean): void {
  if (on) wanted.add(why);
  else if (!wanted.delete(why)) return;
  if (timer !== null) clearTimeout(timer);
  timer = null;
  if (wanted.size > 0) document.documentElement.setAttribute(MARK, '');
  else timer = setTimeout(() => document.documentElement.removeAttribute(MARK), LINGER_MS);
}
