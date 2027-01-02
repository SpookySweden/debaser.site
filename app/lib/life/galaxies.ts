/**
 * PORTABLE: HOW MUCH LIFE A GALAXY HOLDS, as one sees it from outside. What is true of a galaxy is the list of its worlds (`worlds.ts`), each by its own sun's dates; to know that list its suns have to be dealt, an eighth of a second each, and a map has
 * some 16,000 galaxies. So from outside it is told ABOUT how many of its worlds are green: what that law comes to, in the middle, for a galaxy of its kind so long after it lit. Nothing here is chosen: `LAW` is counted from 640 galaxies of
 * one universe (`Temp/LIFE/map-census.cjs`), and `Temp/check-omega-life-map.cjs` counts others against it. Pure: no clock, no Math.random.
 */
export type GalaxyKind = 'dwarf' | 'spiral' | 'giant';
/** Thousand million years since a galaxy lit, and the green worlds round its charted suns by then. */
export const LAW: { readonly since: readonly number[]; readonly green: Readonly<Record<GalaxyKind, readonly number[]>> } = {
  since: [0, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 30, 40, 50, 60],
  green: {
    dwarf: [0, 0, 0.8, 3, 7, 7.7, 8.9, 10, 10.7, 12.9, 15.2, 19.3, 22.8, 29.6, 35.1, 39.9, 45.1, 49.3, 53.6, 57.9, 59, 62.4, 62.4, 62.4],
    spiral: [0, 0, 1.4, 6.2, 16.2, 18, 20, 22, 23.8, 28.7, 33.2, 41.8, 49.9, 64.7, 77.6, 88.6, 102, 112.4, 122.4, 130.7, 135.4, 139, 139, 139],
    giant: [0, 0, 1.7, 6.2, 16, 18.4, 22, 25.1, 28.4, 36.2, 43.6, 57, 68.5, 85.5, 99.1, 108.5, 117.8, 124.2, 128.7, 132.6, 135.4, 135.9, 135.9, 135.9],
  },
};

/** About how many worlds are green in a galaxy of `kind`, `years` after it lit (0 before). */
export function greenAbout(kind: GalaxyKind, years: number): number {
  const { since } = LAW;
  const law = LAW.green[kind];
  const at = years / 1e9;
  if (!(at > 0)) return 0;
  const last = law.length - 1;
  if (at >= since[last]) return law[last];
  let k = 1;
  while (since[k] < at) k += 1;
  return law[k - 1] + ((law[k] - law[k - 1]) * (at - since[k - 1])) / (since[k] - since[k - 1]);
}

/** A number one may say aloud of something only known about: two figures of it. */
export function roundly(n: number): string {
  if (n < 10) return String(Math.round(n));
  const by = 10 ** (Math.floor(Math.log10(n)) - 1);
  return (Math.round(n / by) * by).toLocaleString('en-US');
}
