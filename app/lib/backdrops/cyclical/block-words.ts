/**
 * CYCLICAL OMEGA's block (`block.ts`) and the page: the words between them. The switch is the end of an address (`?block=1`), read
 * by `../../../components/backdrops/OmegaBlock.tsx`; off, nothing here is used.
 */

/** What the page asks of the block. The ones held down go on until their `stop`. */
export const BLOCK = {
  on: 'block-on',
  off: 'block-off',
  turn: 'block-turn',
  turnBack: 'block-turn-back',
  turnStop: 'block-turn-stop',
  more: 'block-more',
  less: 'block-less',
  moreStop: 'block-more-stop',
  map: 'block-map',
  still: 'block-still',
  rings: 'block-rings',
  look: 'block-look',
} as const;
/** With motion off, these fade from one still picture to the next. */
export const BLOCK_FADES: ReadonlySet<string> = new Set([BLOCK.turn, BLOCK.turnBack, BLOCK.more, BLOCK.less, BLOCK.map, BLOCK.rings]);

/** How many cuts the whole depth is. */
export const CUTS = 12;
/** Turned with more than so many let in, it draws slower, and the strip says so. */
export const SLOWER = 3;

/** What the block says of itself, for the page's words. */
export type BlockSays = {
  /** `map`: the first cut, today's map. `cut`: turned, or with more let in. `away`: the whole universe is not on the screen. `panes`: more than one universe is. */
  view: 'map' | 'cut' | 'away' | 'panes';
  made: 'making' | 'yes' | 'failed';
  /** Whole degrees turned, from -359 to 359, and how many cuts are let in, 1 to `CUTS`. */
  angle: number;
  cuts: number;
  /** Whether it turns at this moment of the cycle, and if not, seconds until it does (0: not known). */
  can: boolean;
  wait: number;
  /** What stays where it is while it turns, and whether black holes just off the cut show as rings. */
  still: 'screen' | 'universe';
  rings: boolean;
  /** Whether it draws slower just now: turning or slid, with much let in. */
  slow: boolean;
};

/** Whether an address asks for the block. */
export const blockAsked = (search: string): boolean => new URLSearchParams(search).get('block') === '1';

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The large words: how far it is turned, how much is let in. */
export function blockLines(says: BlockSays | null): [string, string] {
  if (says === null) return ['ONE MOMENT', ''];
  if (says.view === 'panes') return ['SET PARALLEL TO OFF FIRST', ''];
  if (says.made === 'failed') return ['THIS BROWSER COULD NOT MAKE IT', 'RELOAD THE PAGE TO TRY AGAIN'];
  if (says.view === 'away') return ['PRESS W', 'FOR THE WHOLE UNIVERSE'];
  if (!says.can && says.view === 'map') return ['YOUR MAP', says.wait > 0 ? `TURNS AGAIN IN ${clock(says.wait)}` : 'IT CAN NOT TURN JUST NOW'];
  if (says.made === 'making') return ['MAKING THE UNIVERSE', 'A FEW SECONDS'];
  if (says.view === 'map') return ['YOUR MAP', 'NOT TURNED'];
  const turned = says.angle === 0 ? 'NOT TURNED' : `TURNED ${Math.abs(says.angle)}°${says.angle < 0 ? ' BACK' : ''}`;
  // (Whole cuts: the last only once all are in.)
  const cuts = Math.min(CUTS - 1, Math.round(says.cuts));
  // (Turning with much let in, a picture takes longer than a sixtieth of a second on most machines: said, so that nobody takes it for a fault.)
  const slower = says.slow ? ' · DRAWS SLOWER' : '';
  return [turned, `${says.cuts >= CUTS ? `ALL ${CUTS} CUTS` : `${cuts} CUT${cuts === 1 ? '' : 'S'} OF ${CUTS}`} LET IN${slower}`];
}
