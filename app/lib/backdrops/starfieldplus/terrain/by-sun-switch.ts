/** WORLDS BY THEIR SUN (by-sun.ts): its one switch, off; `?bysun=1` in the address turns it on for that tab, for OMEGA alone. Apart, so that the page loads no ground for it. */
export const BY_SUN = { on: false as boolean };
export const bySunAsked = (search: string): boolean => new URLSearchParams(search).get('bysun') === '1';
