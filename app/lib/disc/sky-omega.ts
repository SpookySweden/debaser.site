import { DOTS, GAS, behind, BENDS, gasInto, luck, starsOf, type Hole, type Plane } from '../backdrops/cyclical/one-hole';
import { dye, mix, pixel } from '../backdrops/engine';
import type { Heard } from './sky-ear';
import { grain, soft, type Scene, type SkyView } from './sky-scene';

/**
 * CYCLICAL OMEGA with the record as its hole (docs/disc.md, "The sky"). One black hole, and we are inside it, past its horizon:
 *   OPEN is the hole. Black; nothing comes out of it, and opening a place is falling in.
 *   The grooves are what circles there: OMEGA's own ring, by OMEGA's own laws (`cyclical/one-hole.ts`: how a galaxy falls in, is drawn
 *   long, goes round, grows hot; how light is bent), seen from straight above. A hand on the record drags it round, the near part at
 *   once, what is farther out after it.
 *   The record's edge is the border of what can be made out from in here. Towards it everything is pressed together, drawn out along it
 *   and dims, till there is nothing: no ring is drawn there. Up in the sky the border lies farther out, and one sees the universe one is in.
 *
 * Nothing of OMEGA is changed: this reads its laws and lays their dots itself.
 */
/** The ring's plane, all but face on; it runs as the record does. */
const ABOVE: Plane = { ax: 1, ay: 0, az: 0, bx: 0, by: 0.97, bz: 0.24 };
const CELL = 2;
/** Galaxies on their way in: how many at once, how long between two in one place, how long one falls (seconds of the sky's own time). */
const GALAXIES = 12;
const EVERY = 96;
const FALL = 52;
const STARS = 520;
/** The hand's pull on what goes round: so many bands out from the middle, each following the one within. */
const BANDS = 28;
const BLACK = pixel(0, 0, 0);
/** How fast a beat runs out through it, cells a second, and how wide it is. */
const WAVE = 190;
const WIDE = 26;

/** Where a thing that stands `d` off is seen when nothing can be made out past `edge`: as it is near by, pressed together towards the edge. */
export function pressed(d: number, edge: number): number {
  const t = d / edge;
  return d / Math.cbrt(1 + t * t * t);
}
/** How much light is left there. */
export const dimmed = (seen: number, edge: number): number => 1 - soft((seen / edge - 0.66) / 0.33);

class OmegaScene implements Scene {
  readonly cell = CELL;
  readonly settles = 0.1;
  // (Long after its beginning: the ring is full.)
  private clock = 20_000;
  private bands: Float64Array | null = null;
  private waves: number[] = [];
  private sky = Array.from({ length: STARS }, (_, n) => ({ a: luck(n, 1) * Math.PI * 2, d: Math.sqrt(luck(n, 2)), light: 0.25 + 0.75 * luck(n, 3) ** 2, tone: luck(n, 4) }));

  draw(pixels: Uint32Array, w: number, h: number, view: SkyView, heard: Heard, seconds: number): void {
    pixels.fill(0);
    const { look, near, share } = view;
    // Inside a place its page lies over everything; on the way there the dark has swallowed all there is.
    const gone = soft((near - 0.52) / 0.3);
    const [hx, hy] = [view.x / CELL, view.y / CELL];
    const grown = view.hub / view.deckHub;
    const r = view.deckHub / CELL;
    const R = view.deckR / CELL;
    // The dark comes up faster than the record does: one falls into it, and the place is what is found there.
    const dark = r * grown * (1 + 5 * soft(near / 0.42));

    this.clock += seconds * (heard.hears ? 0.5 + 1.9 * heard.loud : 0.7);
    this.follow(view.turn, seconds);
    if (heard.struck && seconds > 0) this.waves = [...this.waves.slice(-2), 0];
    this.waves = this.waves.map((each) => each + seconds).filter((each) => each * WAVE < h * 1.6);

    // The border: the record's own edge, or, up in the sky, as far as the top of the screen.
    const edge = (R + (Math.max(R * 1.5, hy * 0.985) - R) * soft(look)) * grown;
    this.ground(pixels, w, h, hx, hy, edge, dark, look, gone);
    if (near > 0.5) return;

    const white = dye(view.palette, 'white');
    const inks = [white, view.ink, dye(view.palette, 'light-blue')] as const;
    const hole: Hole = { x: 0, y: 0, r, plane: ABOVE, feast: heard.hears ? 0.22 + 0.5 * heard.loud + 0.5 * heard.bass * heard.beat : 0.42 };

    const put = (x: number, y: number, ink: number, light: number) => {
      const d = Math.hypot(x, y);
      if (d < r) return;
      const turn = this.turnAt(d / r);
      const at = Math.atan2(y, x) + turn;
      let far = d;
      let lit = light;
      for (const each of this.waves) {
        // A beat runs out through it: what it passes is moved a little and lights up.
        const off = (d - r - each * WAVE) / WIDE;
        if (off < -1 || off > 1) continue;
        const swell = (1 - off * off) ** 2;
        far += swell * 3.2;
        lit += swell * 0.3;
      }
      const seen = pressed(far * grown, edge);
      lit *= dimmed(seen, edge);
      if (lit < 0.1 || seen < dark) return;
      // Drawn out along the border, the more the nearer to it.
      const long = Math.min(5, Math.round((far * grown) / seen - 0.85) + 1);
      const own = mix(BLACK, ink, Math.min(1, 0.18 + 0.95 * lit));
      for (let k = 0; k < Math.max(1, long); k += 1) {
        const a = at + (k - (long - 1) / 2) / seen;
        const px = Math.floor(hx + Math.cos(a) * seen);
        const py = Math.floor(hy + Math.sin(a) * seen);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const n = py * w + px;
        if (brighter(own, pixels[n])) pixels[n] = own;
      }
    };

    if (look > 0.02) this.stars(put, r, edge / grown, look, heard, inks, share);
    this.rings(hole, view, inks, look, share);
    for (let n = 0; n < DOTS.n; n += 1) {
      if (share < 1 && (n * 0.618) % 1 > share) continue;
      put(DOTS.x[n], DOTS.y[n], DOTS.ink[n], DOTS.light[n]);
    }
  }

  /** OMEGA's own dots: gas that always falls, and galaxies that come in from far off. */
  private rings(hole: Hole, view: SkyView, inks: readonly [number, number, number], look: number, share: number): void {
    DOTS.n = 0;
    gasInto(hole, 5, this.clock, inks);
    for (let k = 0; k < Math.round(GALAXIES * (0.5 + 0.5 * share)); k += 1) {
      const shifted = this.clock + luck(k, 21) * EVERY;
      const turn = Math.floor(shifted / EVERY);
      const into = shifted - turn * EVERY;
      // On the record only the last of the way can be seen.
      if (look < 0.02 && into < FALL * 0.45) continue;
      const id = 40_000 + k * 977 + (turn % 311) * 13;
      // (Most of what there is to see lies above the record.)
      const a = -Math.PI / 2 + (luck(id, 2) - 0.5) * (k % 3 === 0 ? 6 : 1.5);
      const far = hole.r * (5 + 9 * luck(id, 3));
      const own = [[inks[0], inks[1], inks[2]], [dye(view.palette, 'vellum'), dye(view.palette, 'salmon'), inks[1]], [inks[0], dye(view.palette, 'orchid'), dye(view.palette, 'light-blue')]][Math.floor(luck(id, 4) * 3)] as [number, number, number];
      starsOf(hole, { id, at: this.clock - into + FALL, fall: FALL, dx: Math.cos(a) * far, dy: Math.sin(a) * far, size: hole.r * (0.45 + 0.9 * luck(id, 5)), flat: 0.35 + 0.6 * luck(id, 6), inks: own, stars: Math.round(130 * share), stay: 16, beam: 0, comes: Math.min(1, into / 7) }, this.clock, GAS.life);
    }
  }

  /** What stands still and far behind, its light bent round the hole. */
  private stars(put: (x: number, y: number, ink: number, light: number) => void, r: number, edge: number, look: number, heard: Heard, inks: readonly [number, number, number], share: number): void {
    const lens = [{ x: 0, y: 0, r }];
    for (let n = 0; n < STARS * share; n += 1) {
      const { a, d, light, tone } = this.sky[n];
      const far = r + d * edge * 2.3;
      const [x, y] = [Math.cos(a) * far, Math.sin(a) * far];
      const ink = tone < 0.62 ? inks[0] : tone < 0.84 ? inks[2] : inks[1];
      const lit = light * look * (0.75 + 0.5 * heard.loud * (tone > 0.5 ? 1 : 0.3));
      if (far < BENDS * r) behind(x, y, lens, 1, (bx, by, part) => put(bx, by, ink, lit * part));
      else put(x, y, ink, lit);
    }
  }

  /** The dark itself, and what no light comes from. */
  private ground(pixels: Uint32Array, w: number, h: number, hx: number, hy: number, edge: number, dark: number, look: number, gone: number): void {
    if (gone >= 1) return;
    const from = edge * (1 - 0.13 * (1 - look));
    for (let y = 0; y < h; y += 1) {
      const dy = y + 0.5 - hy;
      for (let x = 0; x < w; x += 1) {
        const dx = x + 0.5 - hx;
        const d = Math.sqrt(dx * dx + dy * dy);
        // Up in the sky it is black all over; on the record only the hole and, by grains, the edge.
        let black = look;
        if (d < dark) black = 1;
        else if (look < 1 && d > from && d <= edge) black = Math.max(black, (d - from) / (edge - from));
        if (black * (1 - gone) > grain(x, y)) pixels[y * w + x] = BLACK;
      }
    }
  }

  /** The record pulls round what lies on it at once, and the rest after it, the later the farther out. */
  private follow(turn: number, seconds: number): void {
    if (this.bands === null || seconds === 0) {
      this.bands ??= new Float64Array(BANDS).fill(turn);
      if (seconds === 0) this.bands.fill(turn);
      return;
    }
    for (let n = 0; n < BANDS; n += 1) {
      const rho = 1 + n / 2;
      const late = rho < 3 ? 0 : (rho - 3) * 0.16;
      this.bands[n] += (turn - this.bands[n]) * (late === 0 ? 1 : 1 - Math.exp(-seconds / late));
    }
  }
  private turnAt(rho: number): number {
    const bands = this.bands;
    if (bands === null) return 0;
    const v = Math.min(BANDS - 1.001, Math.max(0, (rho - 1) * 2));
    const n = Math.floor(v);
    return bands[n] + (bands[n + 1] - bands[n]) * (v - n);
  }
}

const sum = (p: number): number => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
const brighter = (a: number, b: number): boolean => b === 0 || sum(a) > sum(b);

export const omegaScene = (): Scene => new OmegaScene();
