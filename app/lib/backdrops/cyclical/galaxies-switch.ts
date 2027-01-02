/**
 * GALAXIES THAT LIVE (`form.ts`), its switch by itself, so that a page can read it without carrying the galaxies. Off: every picture is as it was. An address with `?galaxies=1` turns it on for that tab, for OMEGA alone.
 */
export const GALAXIES_LIVE = { on: false as boolean };
export const galaxiesAsked = (search: string): boolean => new URLSearchParams(search).get('galaxies') === '1';
