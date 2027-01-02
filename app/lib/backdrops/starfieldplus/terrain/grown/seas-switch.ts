/**
 * THE SEAS THAT SHRINK (seas.ts): their one switch. A world keeps what it was made with (`World.seas`), so it is set before any world is made and never under way. OFF; an address with `?seas=1` turns it on for that tab, for OMEGA
 * alone: today's globe and the new land then show one and the same shore. Apart, so that the page loads no ground for it.
 */
export const GROWN: { seas: boolean } = { seas: false };
export const seasAsked = (search: string): boolean => new URLSearchParams(search).get('seas') === '1';
