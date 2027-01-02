/** What is told of the next one: the world's name, how many real seconds it is off at today's pace (under 0: it is on), and whether the whole face goes; `none`: none within the time looked ahead; `quick`: at this pace no eye could follow one. */
export type NextSaid = { name: string; left: number; whole: boolean } | 'none' | 'quick' | 'looking';
/** A TRUE ECLIPSE (eclipse.ts): its one switch, off; `?eclipse=1` in the address turns it on for that tab, for OMEGA alone. Apart, so that the page loads no ground for it. `next`: what the thread has to say of the next one (`cyclical/next-eclipse.ts`), taken once. */
export const ECLIPSE: { on: boolean; next: NextSaid | null } = { on: false, next: null };
export const eclipseAsked = (search: string): boolean => new URLSearchParams(search).get('eclipse') === '1';
