/**
 * THE SKY behind the record (docs/disc.md, "The sky"): what the sky and the record say to each other, which skies there are, and
 * who sees them. At `/m/disc?sky=1`, and with the record's second version (`?alive=1`), kept for the tab; off for everybody else.
 *
 * THE AGREEMENT. The sky asks for a `SkyAsk` and gives nothing back that moves the record:
 *   what it reads   where the record lies and how large (`layout`, `near`), how far a hand has turned it and how fast (`turn`, `speed`)
 *   what it does    draws on a layer of its own over the record's canvas and under everything else; writes `data-sky` (the sky's key),
 *                   `data-sky-look` ('down', 'between', 'up') and `--sky-look`, `--sky-sink` on the root, by which `sky.css` lets the words
 *                   step aside and the record sink out of the way; takes a finger that comes down over the record and goes UP, and every
 *                   finger while one is up in the sky, but for the record's own edge
 */
import { discAlive } from './alive';
import { discAt, type DiscLayout } from './geometry';

export type SkyAsk = {
  readonly layout: DiscLayout;
  /** 0 the whole record, 1 inside a place. */
  readonly near: number;
  /** How far a hand has turned the record, radians, clockwise; and how fast, a second. */
  readonly turn: number;
  /** (Null: not told, it is seen from `turn`.) */
  readonly speed: number | null;
  /** How far from the middle the records in sight lie, the nearest first: one, there; or two, while one place's goes and the next comes. */
  readonly records: readonly { x: number; y: number }[];
  /** The neighbours' names stand small at either side, where the record's edge is highest. */
  readonly beside: boolean;
};

/** The same, asked of the engine. Where each place is a record of its own (`alive`), the hand turns what plays, and the ring only says which place it is. */
export const askOf = (engine: { layout: DiscLayout; o: number; ring: { angle: number; speed: number }; alive: boolean; handed: number; records: SkyAsk['records'] }): SkyAsk => ({
  get layout() {
    return engine.layout;
  },
  get near() {
    return engine.o;
  },
  get turn() {
    return engine.alive ? engine.handed : engine.ring.angle;
  },
  get speed() {
    return engine.alive ? null : engine.ring.speed;
  },
  get records() {
    return engine.records;
  },
  get beside() {
    return engine.alive;
  },
});

/** Where the record is now: middle, half width, and its label's. */
export function recordAt(ask: SkyAsk) {
  const { layout, near } = ask;
  const { x, y, z } = discAt(layout, near);
  return { x, y, R: layout.R * z, hub: layout.hub * z };
}

export type SkyKey = 'starfield' | 'mystify' | 'fluid' | 'omega';
export type Sky = {
  key: SkyKey;
  name: string;
  words: string;
  /** Up in it the record stays where it is (OPEN is its hole), and the sky opens round it. */
  hole?: true;
};
/** In the order a finger goes through them. Left out, too heavy for a phone or not made for one: SAND, AQUARIUM, STARFIELDPLUS, and OMEGA's whole map. */
export const SKIES: readonly Sky[] = [
  { key: 'starfield', name: 'STARFIELD', words: 'Stars out of OPEN. Loud is fast.' },
  { key: 'mystify', name: 'MYSTIFY', words: 'Lines that bounce off the record.' },
  { key: 'fluid', name: 'FLUID', words: 'Ink in water. Each beat is a drop.' },
  { key: 'omega', name: 'CYCLICAL OMEGA', words: 'One black hole. OPEN is its dark.', hole: true },
];

const TRIAL = 'debaser.disc.sky';
let asked: boolean | null = null;
/** Whether this tab was opened at `?sky=1` or `?alive=1`; `?sky=0` ends it in both. */
export function discSky(): boolean {
  if (asked !== null) return asked;
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  const word = search.get('sky') ?? (search.get('alive') === '1' ? '1' : null);
  try {
    if (word === '1') window.sessionStorage.setItem(TRIAL, '1');
    else if (word !== null) window.sessionStorage.setItem(TRIAL, '0');
    const kept = window.sessionStorage.getItem(TRIAL);
    asked = kept === '1' || (kept === null && discAlive());
  } catch {
    asked = word === '1';
  }
  return asked;
}
/** It never changes while a page is up. */
export const skyNever = () => () => undefined;

const CHOICE = 'debaser.disc.sky.v1';
export type SkyChoice = { key: SkyKey; on: boolean };
/** What was chosen in this browser, or the first one, on. */
export function readSky(): SkyChoice {
  try {
    const kept = JSON.parse(window.localStorage.getItem(CHOICE) ?? '{}') as Partial<SkyChoice>;
    return { key: SKIES.some((each) => each.key === kept.key) ? (kept.key as SkyKey) : SKIES[0].key, on: kept.on !== false };
  } catch {
    return { key: SKIES[0].key, on: true };
  }
}
export function keepSky(choice: SkyChoice): void {
  try {
    window.localStorage.setItem(CHOICE, JSON.stringify(choice));
  } catch {
    // Chosen again next time.
  }
}

export const skyAt = (key: SkyKey): number => SKIES.findIndex((each) => each.key === key);
/** The one `by` further on, round and round. */
export const skyBeside = (key: SkyKey, by: number): SkyKey => SKIES[(((skyAt(key) + by) % SKIES.length) + SKIES.length) % SKIES.length].key;

/** How far the record sinks with the sky up: its edge is left at the foot, for the hand. */
export const sinkOf = (layout: DiscLayout): number => (layout.sideways ? 0 : Math.max(0, layout.h * 0.87 - (layout.cy - layout.R)));

/** What a finger that has just gone `dx`, `dy` means to the sky; null: not the sky's. */
export function skyMove(up: boolean, overRecord: boolean, dx: number, dy: number): 'raise' | 'lower' | 'side' | 'record' | null {
  // (What is not more up than sideways is the record's: no way a finger goes means nothing to either.)
  if (!up) return !overRecord && dy < 0 && -dy > Math.abs(dx) ? 'raise' : null;
  const upright = Math.abs(dy) > Math.abs(dx) * 1.15;
  // (From the record's edge: along it is the record's, across it brings it back.)
  if (overRecord) return upright ? 'lower' : 'record';
  return upright ? 'lower' : 'side';
}
