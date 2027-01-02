import { PINNED, type Pin } from '../cyclical/cycle';
import * as rows from './list';

/**
 * ONE LIST OF ADDRESSES: what stands behind `?something=1` for OMEGA, each in a file of its own here, and `list.ts` names them, one line each. The page (`CanvasBackdrop.tsx`) and the sky's thread
 * (`backdrop.worker.ts`) only walk this list: neither knows an address by name, so two lanes that add one each never write in the same line.
 *
 * A NEW ONE: 1. its switch in a file of its own, as `cyclical/suns-switch.ts` (small: the page carries it for everybody); 2. a file here, as `suns.ts`; 3. one line in `list.ts`. `Temp/check-omega-addresses.cjs` asks the rest.
 * What needs the PAGE (the reader's settings, a line to SERVER, a file to be fetched) goes in a second file, as `ending.page.ts`, with a line in `page-list.ts`: the thread must never load that.
 * (Beside the list, with hands of their own on the page: FLY THE LAND's key, and the tables of THE TRUE MAP as they follow one another.)
 */
export type Address = {
  /** Its word in the address. */
  key: string;
  /** How it is asked for where `key=1` is not the way (`truemap=674`): by this its check tries it. */
  example?: string;
  /** Asked in this order, the least first (10 where it doesn't matter): who pins the tab's moment comes before who gives way to that. */
  rank?: number;
  /** ON THE PAGE, as a sky begins: reads the address and sets its switch. Once asked for it stays, whatever a window does to the address. (Here, or in its page's half.) */
  ask?: (asking: Asking) => void;
  /** ON THE PAGE, as another sky than OMEGA's begins: what is on for everybody in OMEGA steps back. */
  away?: () => void;
  /** Whether its switch is on, on either side. */
  on: () => boolean;
  /** What goes to the thread with its first message, where more is to be said than that it is on. */
  tell?: () => unknown;
  /** ON THE THREAD, for every address, as a sky begins: what was told, or undefined. `omega`: it is OMEGA's sky. */
  told: (what: unknown, omega: boolean) => void;
  /** What the corner says of it: one short line. */
  words?: () => string;
  /** It may pin the tab to a moment (`PINNED`, cycle.ts). */
  pins?: true;
  /** Addresses whose words step aside for its own. */
  hushes?: readonly string[];
  /** Its half on the thread: what it has to say after a picture (null: nothing), and what it hears from the page's. */
  says?: () => unknown;
  hears?: (what: unknown) => void;
};
export type Asking = { search: string; /** Motion is off. */ still: boolean; /** A fullscreen picture's copy, beside the page's own. */ stage: boolean };

/** All of them, in the order they are asked. */
export const ADDRESSES: readonly Address[] = (Object.values(rows) as Address[]).sort((a, b) => (a.rank ?? 10) - (b.rank ?? 10) || (a.key < b.key ? -1 : 1));

/** What the thread is told with its first message. */
export type Told = { readonly pin: Pin | null; readonly what: Readonly<Record<string, unknown>> };
/** The thread hears it. (No word of an address is its being off.) */
export function toldAll(told: Told | undefined, omega: boolean): void {
  PINNED.by = told?.pin ?? null;
  for (const row of ADDRESSES) row.told(told?.what[row.key], omega);
}
/** On the thread after each picture: what its halves there have to say, by their key; undefined: nothing. */
export function saysAll(): Record<string, unknown> | undefined {
  let said: Record<string, unknown> | undefined;
  for (const row of ADDRESSES) {
    const what = row.says !== undefined && row.on() ? row.says() : null;
    if (what !== null && what !== undefined) (said ??= {})[row.key] = what;
  }
  return said;
}
export const heardBy = (key: string, what: unknown): void => ADDRESSES.find((row) => row.key === key)?.hears?.(what);
