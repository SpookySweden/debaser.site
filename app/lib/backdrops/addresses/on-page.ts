import { PINNED } from '../cyclical/cycle';
import { ADDRESSES, type Address, type Asking, type Told } from './address';
import * as halves from './page-list';

/** THE PAGE'S SIDE of the one list of addresses (`address.ts` says how): who was asked for, what the thread is told, what the corner says. Never loaded by the thread. */
/** What an address with a life of its own on the page may do: speak to its half on the thread (`hears`), and have the corner's line said anew. */
export type Hands = { tell: (what: unknown) => void; say: () => void; /** The sky runs on a thread, and not on the page. */ apart: boolean };
export type Live = { /** What its half on the thread said (`says`). */ hear?: (what: unknown) => void; words?: () => string; close: () => void };
/** An address's page half: what it needs the page for, and whose it is. */
export type PageHalf = Partial<Pick<Address, 'ask' | 'tell' | 'words'>> & {
  key: string;
  /** Something to be fetched before the world is made; nobody else waits. */
  waits?: () => Promise<void>;
  /** A life of its own (a line to SERVER, say), for as long as the sky stands. */
  live?: (hands: Hands) => Live;
};

const HALVES = new Map((Object.values(halves) as PageHalf[]).map((half) => [half.key, half]));
const ROWS: readonly (Address & PageHalf)[] = ADDRESSES.map((row) => ({ ...row, ...HALVES.get(row.key) }));
const on = (): (Address & PageHalf)[] => ROWS.filter((row) => row.on());

/** As OMEGA's sky begins: every address is asked. Where one waits for something first, that comes back, and nobody after it is asked yet (`waited`: it has come). */
export function askAll(asking: Asking, waited: boolean): (() => Promise<void>) | null {
  for (const row of ROWS) {
    row.ask?.(asking);
    if (!waited && row.waits !== undefined && row.on()) return row.waits;
  }
  return null;
}
/** Another sky begins on this page. */
export const awayAll = (): void => ROWS.forEach((row) => row.away?.());
/** Whether an address that is on holds the tab's moment. */
export const pinsNow = (): boolean => on().some((row) => row.pins === true);
export const tellAll = (): Told => ({ pin: pinsNow() ? PINNED.by : null, what: Object.fromEntries(on().map((row) => [row.key, row.tell?.() ?? true])) });

/** Those with a life of their own, begun; by their key. */
export type Lives = ReadonlyMap<string, Live>;
export const beginLives = (hands: (key: string) => Hands): Lives => new Map(on().flatMap((row) => (row.live === undefined ? [] : [[row.key, row.live(hands(row.key))] as const])));
/** What the corner says of all that are on ('': nothing). */
export function cornerOf(lives: Lives): string {
  const now = on(), hushed = new Set(now.flatMap((row) => row.hushes ?? []));
  return now.filter((row) => !hushed.has(row.key)).map((row) => lives.get(row.key)?.words?.() ?? row.words?.() ?? '').filter((words) => words !== '').join(' · · · ');
}
