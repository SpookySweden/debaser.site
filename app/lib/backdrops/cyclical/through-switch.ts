/**
 * ANOTHER LINE OF CAUSES (what it does: `through.ts`), its switch by itself, so that a page can read it without carrying the law. Line 0 is everybody's, and then nothing anywhere is asked of it.
 * An address with `?through=1` or `?through=-1` puts that tab alone into the line above or below: the universe there is now, from its start, on an hour of the tab's own.
 */
export const THROUGH = { line: 0 as number, /** The page has a way there (`through-here.ts`): then the card WHAT IS REAL speaks of it. */ open: false as boolean, /** The tab begins in the black, where nothing has a size or an hour (`through-journey.ts` takes it from there). */ black: false as boolean };
/** What the sky tells the page: which line, which moment (universes, and the share of this one), and how far out of the black (0: in it; 100: past the crossing). */
export const THROUGH_LINE = 'through-line';
export const THROUGH_AT = 'through-at';
export const THROUGH_NEAR = 'through-near';
/** On THE WHOLE's road: that a roll more goes on from its last stop; and, past it, how far back in time one is (1 to 100). Then one is still in everybody's line. */
export const THROUGH_ON = 'through-on';
export const THROUGH_BACK = 'through-back';
/** The corner's words for the two. */
export const ON_WORDS = 'ROLL OUT STILL: WHAT IS FARTHER IS EARLIER';
export const BACK_WORDS = 'WHAT IS FARTHER IS EARLIER. W: THE MAP, NOW';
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
/** The line at the top of the page: one thing at a time, short enough to be read at a glance (the rest is on the card WHAT IS REAL, `THROUGH_REAL`). `near` 0: in the black; under 100: on the way out of it. In everybody's line: none. */
export function throughWords(line: number, near: number): string {
  if (line === 0) return '';
  if (near <= 0) return line > 0 ? 'NO SCALE. ROLL OUT: THROUGH A BLACK HOLE. ROLL IN: BACK' : 'NO SCALE. ROLL IN: INTO A BLACK HOLE. ROLL OUT: BACK';
  if (near < 100) return 'OUT OF THE CENTRAL BLACK HOLE. A MODEL: NOTHING COMES OUT OF ONE';
  return line > 0 ? 'THIS UNIVERSE FROM ITS START, OTHER SUNS. W: HOME' : 'THIS UNIVERSE FROM ITS START, OTHER SUNS, BY THE LAST GALAXY TAKEN IN. W: HOME';
}
/** And what of it follows, and what we chose, for the card WHAT IS REAL. */
export const THROUGH_REAL = {
  computed: ['ANOTHER LINE: THE SAME WEB AND HOLES, AND EVERY SUN FROM THE ONE CAUSE THAT DIFFERS', 'THE CROSSING: HOW MUCH OF THE SKY A BLACK HOLE HIDES, AND HOW IT BENDS THE LIGHT BESIDE IT'],
  chosen: ['ANOTHER LINE: ITS ONE CAUSE, WHERE ONE COMES OUT. IT CANNOT BE READ FROM IN THERE. WHERE ONE GOES IN IT IS THE LAST GALAXY TAKEN IN', 'THE CROSSING: THAT ONE COMES OUT OF A BLACK HOLE AT ALL. AS PHYSICS HAS IT NOTHING DOES', 'PAST THE WHOLE: THAT FARTHER IS EARLIER, AND HOW FAR BACK A ROLL GOES'],
} as const;
