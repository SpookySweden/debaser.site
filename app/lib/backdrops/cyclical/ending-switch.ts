/**
 * THE ENDING, its switches and their numbers by themselves, so that a page can read them without carrying the laws. Off: every picture is as it was. An address with `?ending=1` turns `MASS` on for that tab, with the new black holes
 * (`one-hole-switch.ts`), for OMEGA alone, and opens it half a minute of the hour before the turn, so that one sees the ending from its start.
 */
/**
 * THE DRAWING OUT (the law: `drawing-in.ts`; how it looks: `mass-draw.ts`): all falls towards one great dark that lies off the map, and its edge comes in from one side. Lengths are widths of the map as it stands at the turn, counted from where the
 * fall goes to: `far`, how far off the map's middle is; `end`, the farthest there is anything; `share`, how much of its own fall that has done by the last swallow; `first`, the edge's weight before anything is in it.
 * Off: every date and every picture is as before. (None of these numbers is ever said on the screen.)
 */
export const MASS = { on: false, far: 5, end: 6.5, share: 0.74, first: 0.02 };
/** THE ONE CENTRE (`ending.ts`): the other law, all into the heaviest hole ON the map. No address turns it on since 2 January 2027: `MASS` is the ending that was chosen. It is out wherever `MASS` is on (`centreFrom`). */
export const ONE_CENTRE = { on: false as boolean, first: 0.15, pull: 9, wide: 0.6, light: 7.5, holds: 0.15, meal: 0.45 };
export const endingAsked = (search: string): boolean => new URLSearchParams(search).get('ending') === '1';
/** Where in its universe such a tab opens: 35:30 of 60. */
export const ENDING_OPENS = 35.5 / 60;
/** What the corner says of it: one short line. What of it follows from the law and what we chose is on the card WHAT IS REAL (`ENDING_REAL`, `real-words.ts`). */
export const ENDING_WORDS = 'THE ENDING: ALL FALLS INTO ONE DARK';
export const ENDING_REAL = {
  computed: 'THE ENDING: HOW EACH THING FALLS, AND WHEN THE DARK HAS IT, BY GRAVITY; THAT ITS TIDE HEATS A RING, THE MORE THE NEARER',
  chosen: 'THE ENDING: HOW FAR OFF THE DARK LIES, ON WHICH SIDE, WHERE ONE LOOKS, AND HOW BRIGHTLY A SQUEEZED RING GLOWS',
  drawn: 'THE ENDING: THE GOLD, THE RED AND THE DUST AT ITS EDGE, AND WHAT COMES FROM BEHIND THE MAP: THE MAP AGAIN',
};
