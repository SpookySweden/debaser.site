/**
 * ANOTHER LINE OF CAUSES (what it does: `through.ts`), its switch by itself, so that a page can read it without carrying the law. Line 0 is everybody's, and then nothing anywhere is asked of it.
 * An address with `?through=1` or `?through=-1` puts that tab alone into the line above or below: the universe there is now, from its start, on an hour of the tab's own.
 */
export const THROUGH = { line: 0 as number };
/** The line an address asks for; 0: none. */
export function throughAsked(search: string): number {
  const asked = new URLSearchParams(search).get('through');
  return asked === '1' ? 1 : asked === '-1' ? -1 : 0;
}
/** What the corner says after the universe's number: nothing in everybody's line. */
export const lineWord = (): string => (THROUGH.line === 0 ? '' : ` · LINE ${THROUGH.line}`);
/** The line at the top of the page: what follows, and what we chose. */
export const throughWords = (line: number): string =>
  `LINE ${line} OF THIS UNIVERSE, FROM ITS START · THE SAME WEB, OTHER SUNS AND WORLDS · ${line < 0 ? 'THE ONE CAUSE: THE LAST GALAXY LINE 0 TAKES IN' : 'THE ONE CAUSE IS OUR CHOICE: IT CANNOT BE READ FROM IN HERE'} · LINE 0 IS EVERYBODY'S`;
