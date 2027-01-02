/** A TRUE ECLIPSE (eclipse.ts): its one switch, off; `?eclipse=1` in the address turns it on for that tab, for OMEGA alone. Apart, so that the page loads no ground for it. */
export const ECLIPSE = { on: false as boolean };
export const eclipseAsked = (search: string): boolean => new URLSearchParams(search).get('eclipse') === '1';
