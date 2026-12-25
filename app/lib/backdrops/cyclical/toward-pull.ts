/**
 * FROM THE ROPE TO ONE GALAXY, law 1: THE GALAXY STEERED AT PULLS. Its dark halo is ten times as wide as its disc and holds as much matter as lies evenly in a ball of some six million light-years; that weight goes into the web's own fall (`web-zoom.ts`)
 * from the first step on. So strands run to any galaxy, on a rope or in a hollow, and nobody draws them there.
 * It rides with the matter that ends where the galaxy stands (a weight standing still would only leave a wake in what streams past), and grows with it, as a halo does.
 */
type V3 = readonly [number, number, number];
/** `at`: where the galaxy stands (map widths). `mass`: its halo, as a volume of even matter (map widths cubed). `core`: how soft its middle is. `top`: the growth now. `reach`: runs whose ball is wider than that don't feel it. */
export type Pull = { at: V3; mass: number; core: number; top: number; reach: number };
/** `path`: where it stood at each step's middle (map widths). `core`: as soft as this run's squares let it be. */
export type Pulled = { path: readonly V3[]; core: number };

/** HOW WIDE THE MAP IS (light-years): the map's own number (`WEB_LY` in `map-width.ts`), told by the page (`toward-pane.ts`) and by it to the helper, which knows nothing of the map. At 2,000 million a picture of the fifth depth is 7.8 million wide. */
export const MAP_WIDE = { ly: 0 };
export const inMaps = (ly: number): number => ly / MAP_WIDE.ly;
export const inLight = (maps: number): number => maps * MAP_WIDE.ly;
/** Suns' weights in a cube of even matter a light-year wide: 0.315 of 1.26e11 suns a cubic megaparsec (Planck 2018, h 0.674). */
export const EVEN = (0.315 * 1.26e11) / 3.2616e6 ** 3;
/** HOW MUCH OF THE HALO IS PUT IN: the rest falls in by itself, for what comes to it weighs too. Set so that its halo ends with its weight (`Temp/ROPE-TO-GALAXY/halo-weight.cjs`). */
export const PULLS = { share: 0.7, soft: 0.025, reach: 0.7 / 256 };
/** A galaxy's pull. `suns`: its halo's weight; `scale`: the halo's scale radius (light-years). */
export const pullOf = (at: V3, suns: number, scale: number, top: number): Pull => ({ at, mass: (PULLS.share * suns) / EVEN / MAP_WIDE.ly / MAP_WIDE.ly / MAP_WIDE.ly, core: inMaps(scale), top, reach: PULLS.reach });

/** So many of the dots that end nearest the galaxy say which way it went. */
const RIDERS = 64;
/** Where the matter that ends at a galaxy (`to`) was at every step: read off a run without it. */
export function pathOf(steps: readonly Float32Array[], end: Float32Array, sure: number, to: readonly number[]): V3[] {
  const far = Float64Array.from({ length: Math.min(sure, end.length / 4) }, (_, i) => (end[i * 4] - to[0]) * (end[i * 4] - to[0]) + (end[i * 4 + 1] - to[1]) * (end[i * 4 + 1] - to[1]) + (end[i * 4 + 2] - to[2]) * (end[i * 4 + 2] - to[2]));
  const which = [...far.keys()].sort((a, b) => far[a] - far[b] || a - b).slice(0, RIDERS);
  const middle = (dots: Float32Array): number[] => [0, 1, 2].map((c) => which.reduce((sum, i) => sum + dots[i * 4 + c], 0) / which.length);
  const last = middle(end);
  // (They end about it, not in it: what is missing is made up on the way.)
  return steps.map((dots, s) => middle(dots).map((v, c) => v + ((to[c] - last[c]) * (s + 1)) / steps.length) as unknown as V3);
}
/** What a run is told of it. The first that feels it finds its way (`ridden`); every finer one goes by the same. */
export function pulledIn(pull: Pull | null, coarser: Pulled | null, place: V3, ball: number, ridden: () => V3[]): Pulled | null {
  if (pull === null || ball > pull.reach) return null;
  const core = Math.max(pull.core, PULLS.soft * ball);
  return { path: coarser !== null ? coarser.path : ridden().map((at) => at.map((v, c) => v + place[c]) as unknown as V3), core };
}
/** The halo's hill laid into a run's own, at a step (`s`) of growth `g`: all of it in the first run that feels it, in a finer one what the coarser could not hold as sharply. `lists`: where the run's hills lie (bytes). */
export function weighIn(f: Float32Array, lists: readonly number[], [nx, ny, nz]: readonly number[], from: readonly number[], cell: number, middle: V3, { mass, top }: Pull, own: Pulled, coarser: Pulled | null, g: number, s: number): void {
  const much = (mass * g) / top / (4 * Math.PI);
  const its = own.path[Math.min(s, own.path.length - 1)];
  const [px, py, pz] = [0, 1, 2].map((c) => its[c] - middle[c] - from[c]);
  const [a, b] = [own.core * own.core, coarser === null ? 0 : coarser.core * coarser.core];
  if (coarser !== null && a === b) return;
  for (let z = 0, i = 0; z < nz; z += 1) {
    const dz = (z + 0.5) * cell - pz;
    for (let y = 0; y < ny; y += 1) {
      const dy = (y + 0.5) * cell - py;
      const r2 = dy * dy + dz * dz;
      for (let x = 0; x < nx; x += 1, i += 1) {
        const dx = (x + 0.5) * cell - px;
        const v = -much * (1 / Math.sqrt(r2 + dx * dx + a) - (coarser === null ? 0 : 1 / Math.sqrt(r2 + dx * dx + b)));
        for (const list of lists) f[list / 4 + i] += v;
      }
    }
  }
}
