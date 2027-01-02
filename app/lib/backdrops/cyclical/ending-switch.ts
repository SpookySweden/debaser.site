/**
 * THE ONE CENTRE (`ending.ts`), its switch and its numbers by themselves, so that a page can read them without carrying the law. Off: every picture is as it was. An address with `?ending=1` turns it on for
 * that tab, for OMEGA alone, and opens it half a minute of the hour before the turn, so that one sees the ending from its start.
 */
export const ONE_CENTRE = { on: false as boolean, first: 0.08, pull: 6, wide: 1.3, light: 5.2, holds: 0.15, meal: 0.45 };
export const endingAsked = (search: string): boolean => new URLSearchParams(search).get('ending') === '1';
/** Where in its universe such a tab opens: 35:30 of 60. */
export const ENDING_OPENS = 35.5 / 60;
/** What the corner says of it: one short line, with the new black holes' too where both are asked for. What of it follows from the law and what we chose is on the card WHAT IS REAL (`ENDING_REAL`, `real-words.ts`). */
export const endingWords = (holes: boolean): string => (holes ? 'THE ENDING, WITH THE NEW BLACK HOLES' : 'THE ENDING: ALL FALLS INTO ONE DARK');
export const ENDING_REAL = {
  computed: 'THE ENDING: WHERE ALL FALLS TO, WHEN EACH GOES IN, AND WHICH PLACE IS LAST, BY GRAVITY',
  chosen: 'THE ENDING: HOW STRONG, HOW WIDE, HOW FAST, AND WHERE ONE LOOKS',
  drawn: 'THE ENDING: THE GOLD, THE RED AND THE DUST AT THE EDGE OF THE DARK',
};
