/**
 * EVERY SPECK A SUN (`any-sun.ts`), its switch by itself, so that a page can read it without carrying the suns. Off: every picture is as it was. An address with `?suns=1` turns it on for that tab, for OMEGA alone.
 */
export const SUNS = { on: false as boolean };
export const sunsAsked = (search: string): boolean => new URLSearchParams(search).get('suns') === '1';
