/**
 * PRESS A SUN AND BE TOLD WHY (`?why=1`). Every word comes of a line THE BOOK holds (`book.ts`) and of the branch of the rule that decided (`sun-fate.ts` WHY): nothing is
 * told a second time beside the rule, so the two can't drift apart. Where the book holds no cause, none is said.
 *
 * PURE: the same words for everyone at the same moment.
 */
import { NEVER, STEPS, type Book, type Line } from './book';
import { WHY, type Why } from './sun-fate';

/** `?why=1` in the address. */
export const whyAsked = (search: string): boolean => new URLSearchParams(search).get('why') === '1';

/** How each rule is said: what is so, and what comes of it, while it is still to come and once it has happened. */
export const SAID: Readonly<Record<Why, readonly [because: string, toCome: string, done: string]>> = {
  [WHY.small]: ['IT IS UNDER HALF OUR SUN', 'SO IT OUTLASTS THIS WHOLE TURN OF THE UNIVERSE', 'SO IT OUTLASTS THIS WHOLE TURN OF THE UNIVERSE'],
  [WHY.faint]: ['IT IS TOO LIGHT TO THROW MUCH OFF', 'SO IT WILL SWELL AND FADE TO AN EMBER', 'SO IT SWELLED AND FADED TO AN EMBER'],
  [WHY.middle]: ['IT IS A MIDDLING SUN, LEFT ALONE', 'SO IT WILL SWELL, PULSE AND SHED ITS SKIN IN LIT SHELLS', 'SO IT SWELLED, PULSED AND SHED ITS SKIN IN LIT SHELLS'],
  [WHY.stripped]: ['A PARTNER GOES ROUND CLOSE BY IT', 'SO ITS SKIN WILL BE TAKEN BEFORE IT IS A GIANT', 'SO ITS SKIN WAS TAKEN BEFORE IT WAS A GIANT'],
  [WHY.torn]: ['SUNS PASS CLOSE HERE BY THE HEART', 'SO ONE WILL TEAR ITS SKIN OFF WHEN IT SWELLS', 'SO ONE TORE ITS SKIN OFF WHEN IT SWELLED'],
  [WHY.great]: ['IT IS OVER EIGHT SUNS HEAVY', 'SO IT WILL END IN A BLAST', 'SO IT ENDED IN A BLAST'],
  [WHY.partner]: ['IT IS HEAVY AND A PARTNER TAKES ITS SKIN', 'SO IT WILL SHINE ON BARE, THEN BLOW UP', 'SO IT SHONE ON BARE, THEN BLEW UP'],
  [WHY.window]: ['SUNS OF JUST THIS WEIGHT RARELY BLOW UP', 'SO IT WILL FALL IN AND GO DARK', 'SO IT FELL IN AND WENT DARK'],
  [WHY.ownLight]: ['ITS OWN LIGHT IS SO STRONG IT PUSHES ON ITS DUSTY SKIN', 'SO IT WILL BLOW THE SKIN OFF, THEN BLOW UP', 'SO IT BLEW THE SKIN OFF, THEN BLEW UP'],
  [WHY.cleanGreat]: ['IT IS VERY HEAVY, OF GAS TOO CLEAN FOR ITS LIGHT TO STRIP IT', 'SO IT WILL BLOW UP WITH ITS SKIN ON', 'SO IT BLEW UP WITH ITS SKIN ON'],
  [WHY.cleanVast]: ['IT IS VAST AND OF CLEAN GAS', 'SO IT WILL FALL IN WHOLE AND GO DARK', 'SO IT FELL IN WHOLE AND WENT DARK'],
};

/** A weight against our Sun (the Sun = 1), as it is said. */
export const weightWords = (suns: number): string => (suns >= 10 ? String(Math.round(suns)) : String(Math.round(suns * 10) / 10));

/** A true life, from the book's thousands of years. */
export function yearsWords(thousands: number): string {
  const millions = thousands / 1000;
  if (millions >= 1000) return `${Math.round(millions / 1000)} THOUSAND MILLION YEARS`;
  if (millions >= 10) return `${Math.round(millions)} MILLION YEARS`;
  return `${Math.round(millions * 10) / 10} MILLION YEARS`;
}

/** What set its gas falling together: the line its birth names as its cause, or nobody. */
function birthWords(book: Book, line: Line, name: (place: number) => string): string {
  const by = line.because < 0 ? undefined : book.lines[line.because];
  if (by === undefined) return 'BORN WHERE THE GAS FELL TOGETHER BY ITSELF.';
  return by.what === 'BLAST' ? `BORN WHERE THE BLAST OF ${name(by.place)} DROVE THE GAS TOGETHER.` : `BORN WHERE THE LIGHT OF ${name(by.place)} PUSHED THE GAS TOGETHER.`;
}

/**
 * Why sun `k` is as it is at moment `f` of the cycle, or null where the book has nothing to tell (no sun born there yet). `name`: a sun's name by its place.
 */
export function whySun(book: Book, k: number, f: number, name: (place: number) => string): string | null {
  const now = Math.floor(f * STEPS);
  const born = book.born[k] ?? -1;
  if (born < 0 || born > now) return null;
  const line = book.lines.find((one) => one.what === 'BORN' && one.place === k);
  if (line === undefined) return null;
  const why = book.why[k] as Why;
  const [because, toCome, done] = SAID[why];
  const parts = [birthWords(book, line, name)];
  if ((book.marks[k] & 1) !== 0) parts.push('TWO SUNS THAT TOUCHED ARE THIS ONE.');
  // (The weight it lives by. The card's MASS row is an older, milder number till SUNS LIVE makes them one: "born as" keeps both true.)
  const bornAs = `BORN AS ${weightWords(book.mass[k] / 1000)} SUNS`;
  const ended = book.dies[k] <= now;
  parts.push(why === WHY.small ? `${bornAs}.` : `${bornAs}, IT ${ended ? 'BURNED' : 'BURNS'} FOR ${yearsWords(book.years[k])}.`);
  parts.push(`${because}, ${ended ? done : toCome}.`);
  if (book.late[k] < NEVER) parts.push(book.late[k] <= now ? 'LATER ITS PARTNER FED THE EMBER TILL IT BLEW UP.' : 'LONG AFTER, ITS PARTNER WILL FEED THE EMBER TILL IT BLOWS UP.');
  return parts.join(' ');
}
