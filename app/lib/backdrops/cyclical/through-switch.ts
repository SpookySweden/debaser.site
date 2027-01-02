/**
 * ANOTHER LINE OF CAUSES (what it does: `through.ts`), its switch by itself, so that a page can read it without carrying the law. Line 0 is everybody's, and then nothing anywhere is asked of it.
 * An address with `?through=1` or `?through=-1` puts that tab alone into the line above or below: the universe there is now, from its start, on an hour of the tab's own.
 */
export const THROUGH = { line: 0 as number, /** The tab begins in the black, where nothing has a size or an hour (`through-journey.ts` takes it from there). */ black: false as boolean };
/** What the sky tells the page: which line, which moment (universes, and the share of this one), and how far out of the black (0: in it; 100: past the crossing). */
export const THROUGH_LINE = 'through-line';
export const THROUGH_AT = 'through-at';
export const THROUGH_NEAR = 'through-near';
/** On THE WHOLE's road: that a roll more goes on from its last stop; and, past it, how far back in time one is (1 to 100). Then one is still in everybody's line. */
export const THROUGH_ON = 'through-on';
export const THROUGH_BACK = 'through-back';
/** The corner's words for the two. */
export const ON_WORDS = 'ROLL OUT STILL: WHAT IS FARTHER IS EARLIER';
export const BACK_WORDS = 'WHAT IS FARTHER IS EARLIER. ROLL OUT: BACK TO ITS BEGINNING. ROLL IN: FORWARD AGAIN. W TAKES YOU TO THE MAP, AND NOW';
/** Whether the tab is in the black, by what the sky last said (before it has said anything: whether it begins there). */
export function inBlack(meters: readonly { id: string; value: number }[]): boolean {
  const near = meters.find((meter) => meter.id === THROUGH_NEAR)?.value;
  if (near === undefined) return THROUGH.line !== 0 && THROUGH.black;
  return near <= 0 && meters.find((meter) => meter.id === THROUGH_LINE)?.value !== 0;
}
/** Whether the hour goes by the wheel now, past the shape or on the way out of the black: then the corner has to hear of it oftener, or it says another hour than one sees. */
export const movesThrough = (meters: readonly { id: string; value: number }[]): boolean => meters.some(({ id, value }) => id === THROUGH_BACK || (id === THROUGH_NEAR && value < 100));
/** All the corner says there: which universe, and that there is nothing to measure. (The way out stands at the top of the page.) */
export const blackTitle = (n: number): string => `CYCLICAL OMEGA · CYCLE ${n}${lineWord()} · NO SCALE`;
/** The line an address asks for; 0: none. */
export function throughAsked(search: string): number {
  const asked = new URLSearchParams(search).get('through');
  return asked === '1' ? 1 : asked === '-1' ? -1 : 0;
}
/** What the corner says after the universe's number: nothing in everybody's line. */
export const lineWord = (): string => (THROUGH.line === 0 ? '' : ` · LINE ${THROUGH.line}`);
/** The line at the top of the page while one is in the black (`near` 0) or on the way out of it. In everybody's line: none. */
export function throughWords(line: number, near: number): string {
  if (line === 0) return '';
  if (near <= 0) return line > 0
    ? 'NO SCALE: NOTHING HAS A SIZE OR AN HOUR HERE · ROLL OUT: OUT OF A BLACK HOLE, TO THE START OF THIS UNIVERSE, IN ANOTHER LINE · ROLL IN, OR W: HOME'
    : 'NO SCALE: NOTHING HAS A SIZE OR AN HOUR HERE · ROLL IN: INTO A BLACK HOLE, WHICH IS THIS UNIVERSE FROM ITS START, IN ANOTHER LINE · ROLL OUT, OR W: HOME';
  if (near < 100) return `LINE ${line} · OUT OF THE CENTRAL BLACK HOLE · NEARER ITS EDGE IS EARLIER, AND AT THE EDGE THERE IS NO HOUR · A MODEL: NOTHING COMES OUT OF ONE · W: HOME`;
  return lineWords(line);
}
/** And past it: what follows, and what we chose. */
export const lineWords = (line: number): string =>
  `LINE ${line} OF THIS UNIVERSE, FROM ITS START · THE SAME WEB, OTHER SUNS AND WORLDS · ${line < 0 ? 'THE ONE CAUSE: THE LAST GALAXY LINE 0 TAKES IN' : 'THE ONE CAUSE IS OUR CHOICE: IT CANNOT BE READ FROM IN HERE'} · W: HOME, TO EVERYBODY'S LINE`;
