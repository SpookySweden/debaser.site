/**
 * EVERY SPECK A SUN (`any-sun.ts`), its switch by itself, so that a page can read it without carrying the suns. Off: every picture is as it was before them. An address says it for its own tab, for OMEGA alone: `?suns=1` on, `?suns=0` off.
 */
export const SUNS = { on: false as boolean };
/** What the address asks for; null: nothing. */
export function sunsAsked(search: string): boolean | null {
  const said = new URLSearchParams(search).get('suns');
  return said === '1' ? true : said === '0' ? false : null;
}
