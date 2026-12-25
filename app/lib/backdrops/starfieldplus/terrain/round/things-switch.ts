/**
 * THINGS ANYWHERE'S ONE SWITCH (`docs/lanes/things-anywhere/`; `things-held.ts`), in a file of its own that loads nothing. OFF until its turn comes (docs/lanes/the-line/ORDER.md).
 * Off: every program's words are what they were before it, letter for letter, and `round.anywhere` does nothing: a landing has its packed things, or none. It is read once, when the programs' words are put together.
 */
export let ANYWHERE: boolean = false;
/** LAND FOR EVERYBODY: on for the world of the hour alone, whose files have no near things (`land-for-all-anywhere.ts` says it before the programs' words are put together). With the key, or with that switch off, nobody says it. */
export function bringThings(): void {
  ANYWHERE = true;
}
