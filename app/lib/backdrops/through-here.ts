import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, cycleAt, keepPin, PINNED, universeMs, type Pin } from './cyclical/cycle';
import { THROUGH, THROUGH_AT, THROUGH_BACK, THROUGH_LINE, THROUGH_NEAR, throughAsked, throughWords } from './cyclical/through-switch';
import { wholeAsked } from './cyclical/whole-words';
import type { Reading } from './engine';
import { drawnValues } from './theme';

const here = { /** Gone home: the address asks no more. */ home: false, /** How far out of the black, and at which moment, the sky last said one is. */ near: 0, at: NaN, /** Gone past the shape (`?whole=1`): the page's clock is the sky's, and what it was before, to be given back. */ away: false, pin: null as Pin | null };
let byWhole = false;
/** Whether THE WHOLE's road is open, which leads here too (once asked for it stays). */
export function throughAhead(search: string): boolean {
  byWhole ||= wholeAsked(search);
  THROUGH.open ||= byWhole;
  return byWhole;
}

/**
 * ANOTHER LINE OF CAUSES on a page (`?through=1`, `?through=-1`; `cyclical/through.ts` is the law). The tab is PINNED (`PINNED`, cycle.ts) to the start of the universe there is now, and runs on from there at the reader's own CYCLE. Once
 * asked for it stays, whatever a window does to the address, until one goes home; and it goes on into the universe after, in the same line. It begins in the black (THE CROSSING, `cyclical/through-journey.ts`). Not together with THE BLOCK, or with an address that pins the tab elsewhere (THE TRUE MAP, THE WHOLE, THE ONE CENTRE): those win.
 */
export function throughHere(search: string): boolean {
  if (here.home) return false;
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (THROUGH.line !== 0) {
    keepPin(each, Date.now());
    return true;
  }
  const line = throughAsked(search);
  if (line === 0 || PINNED.by !== null || blockAsked(search)) return false;
  THROUGH.line = line;
  THROUGH.open = true;
  THROUGH.black = true;
  PINNED.by = { at: cycleAt(universeMs(Date.now()), each).n, from: Date.now(), minutes: each };
  return true;
}
/** Whether the sky still begins in the black, should it be made anew. */
export const throughBlack = (): boolean => THROUGH.line !== 0 && here.near <= 0;
/** What the sky has said (`throughEngine.meters`): the page's own clock and line go by it, and the top line's words are given. `apart`: the sky runs on a thread of its own (else the two have one clock already). */
export function throughHeard(meters: readonly Reading[], apart: boolean): string {
  const of = (id: string): number | undefined => meters.find((meter) => meter.id === id)?.value;
  const [line, at, near, back] = [of(THROUGH_LINE), of(THROUGH_AT), of(THROUGH_NEAR), of(THROUGH_BACK)];
  const { minutes: each } = drawnValues('cyclical');
  const pinTo = (moment: number): void => void (PINNED.by = { at: moment, from: Date.now(), minutes: typeof each === 'number' ? each : CYCLE_MINUTES.default });
  if (at !== undefined && back !== undefined) {
    // PAST THE SHAPE, going back in time (the corner says so).
    if (!apart) return '';
    if (!here.away) Object.assign(here, { away: true, pin: PINNED.by });
    if (at !== here.at) pinTo(at);
    here.at = at;
    THROUGH.line = 0;
    return '';
  }
  if (here.away && (line === undefined ? THROUGH.line === 0 : line === 0)) {
    // (At the shape again, or home.)
    PINNED.by = here.pin;
    if (typeof each === 'number') keepPin(each, Date.now());
    Object.assign(here, { away: false, pin: null, at: NaN, near: 100 });
    THROUGH.line = 0;
  }
  if (byWhole && (line === undefined || line === 0)) return '';
  if (line !== undefined && at !== undefined && near !== undefined) {
    here.near = near;
    if (line === 0 && !here.home) Object.assign(here, { home: true });
    if (!apart) return throughWords(line, near);
    if (here.home) PINNED.by = null;
    else if (at !== here.at) {
      pinTo(at);
    }
    here.at = at;
    THROUGH.line = line;
  }
  return throughWords(THROUGH.line, here.near);
}
