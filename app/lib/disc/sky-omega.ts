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
const GALAXIES = 16;
const EVERY = 84;
const FALL = 52;
/** What stands still behind it all: stars, more of them along one band, and small far galaxies. Drawn once and kept. */
const STARS = 5200;
const AFAR = 16;
type Star = { a: number; d: number; light: number; tone: number };
/** As far out as 1, where the border is seen. */
function universe(): Star[] {
  const all: Star[] = [];
  const at = (x: number, y: number, light: number, tone: number) => all.push({ a: Math.atan2(y, x), d: Math.sqrt(x * x + y * y), light, tone });
  for (let n = 0; n < STARS; n += 1) {
    const [x, off] = [luck(n, 1) * 2 - 1, luck(n, 2) + luck(n, 5) + luck(n, 6) - 1.5];
    const band = n % 5 !== 0;
    // (The band goes up over the record from left to right, thick and thin, with a dark lane in it.)
    const thick = 0.2 + 0.16 * Math.sin(x * 4.3 + 1) + 0.1 * Math.sin(x * 11);
    const y = band ? -1.02 - x * 0.7 + off * thick * 2 : luck(n, 2) * 5 - 3.2;
    if (band && Math.abs(off + 0.16 * Math.sin(x * 12)) < 0.12 && luck(n, 7) < 0.8) continue;
    at(x, y, band ? 0.2 + 0.45 * luck(n, 3) ** 3 : 0.18 + 0.8 * luck(n, 3) ** 5, luck(n, 4));
  }
  for (let k = 0; k < AFAR; k += 1) {
    const [x, y, size, lean, flat] = [luck(k, 31) * 0.9 - 0.45, -0.35 - luck(k, 32) * 1.9, 0.05 + 0.1 * luck(k, 33) ** 2, luck(k, 34) * 3.14, 0.25 + 0.6 * luck(k, 35)];
    const many = Math.round(50 + 900 * size);
    for (let n = 0; n < many; n += 1) {
      // Two arms, wound up, and a bright middle.
      const out = luck(n, k, 36) ** 1.6;
      const round = (n % 2) * Math.PI + out * 5 + (luck(n, k, 37) - 0.5) * 1.3;
      const [u, v] = [Math.cos(round) * out * size, Math.sin(round) * out * size * flat];
      at(x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean), 0.22 + 0.75 * (1 - out) ** 2, (luck(k, 38) + 0.3 * out) % 1);
    }
  }
  return all;
}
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

/** How fast OMEGA's matter goes round `rho` discs out, radians a second, as measured from its own dots: what is turned on by this until they are worked out anew. */
export const goingRound = (rho: number): number => (rho < 1.35 ? 0.9 : 0.85 * (2.75 / rho) ** 1.7 * (1 - soft((rho - 5) / 2)));

/** Half cells out from the middle that anything is laid in. */
const RULED = 1400;

/** Dots worked out for a while to come: how far out, which way, ink and light. */
class Kept {
  n = 0;
  /** The sky's own time they were worked out for. */
  at = 0;
  d = new Float32Array(1024);
  ux = new Float32Array(1024);
  uy = new Float32Array(1024);
  ink = new Uint32Array(1024);
  light = new Float32Array(1024);
  /** Takes over what OMEGA has laid in `DOTS`, `scale` times as large. */
  take(scale: number, at: number): void {
    this.at = at;
    if (this.d.length < DOTS.n) {
      const room = DOTS.n + 1024;
      [this.d, this.ux, this.uy, this.ink, this.light] = [new Float32Array(room), new Float32Array(room), new Float32Array(room), new Uint32Array(room), new Float32Array(room)];
    }
    for (let n = 0; n < DOTS.n; n += 1) {
      const [x, y] = [DOTS.x[n], DOTS.y[n]];
      const d = Math.sqrt(x * x + y * y);
      this.d[n] = d * scale;
      this.ux[n] = x / Math.max(1e-6, d);
      this.uy[n] = y / Math.max(1e-6, d);
      this.ink[n] = DOTS.ink[n];
      this.light[n] = DOTS.light[n];
    }
    this.n = DOTS.n;
  }
}

class OmegaScene implements Scene {
  readonly cell = CELL;
  readonly settles = 0.1;
  // (Long after its beginning: the ring is full.)
  private clock = 20_000;
  private bands: Float64Array | null = null;
  private waves: number[] = [];
  /** The gas and the galaxies, each worked out every fourth picture and turned on in between; the hand and the beat are laid on afterwards. */
  private gas = new Kept();
  private galaxies = new Kept();
  private ruler = { seen: new Float32Array(RULED), cos: new Float32Array(RULED), sin: new Float32Array(RULED), left: new Float32Array(RULED), swell: new Float32Array(RULED), long: new Uint8Array(RULED) };
  private turnOf = 0;
  private lookWas = -1;
  /** The dark under it all, kept for as long as nothing about it changes. */
  private under = { of: '', cells: new Uint32Array(0) };
  private sky: Star[] | null = null;

  draw(pixels: Uint32Array, w: number, h: number, view: SkyView, heard: Heard, seconds: number): void {
    const { look, near, share } = view;
    // Inside a place its page lies over everything; on the way there the dark has swallowed all there is.
    const gone = soft((near - 0.52) / 0.3);
    const [hx, hy] = [view.x / CELL, view.y / CELL];
    const grown = view.hub / view.deckHub;
    const r = view.deckHub / CELL;
    const R = view.deckR / CELL;
    // The dark comes up faster than the record does: one falls into it, and the place is what is found there.
    const dark = r * grown * (1.03 + 5 * soft(near / 0.42));

    this.clock += seconds * (heard.hears ? 0.5 + 1.9 * heard.loud : 0.7);
    this.follow(view.turn, seconds);
    if (heard.struck && seconds > 0) this.waves = [...this.waves.slice(-2), 0];
    this.waves = this.waves.map((each) => each + seconds).filter((each) => each * WAVE < h * 1.6);

    // The border: the record's own edge, or, up in the sky, as far as the top of the screen.
    const edge = (R + (Math.max(R * 1.5, hy * 0.985) - R) * soft(look)) * grown;
    const white = dye(view.palette, 'white');
    const inks = [white, view.ink, dye(view.palette, 'light-blue')] as const;
    // (A smaller ring has room for fewer dots: a phone that cannot follow is given one, drawn as large.)
    const fine = 0.56 + 0.3 * share;
    const hole: Hole = { x: 0, y: 0, r: r * fine, plane: ABOVE, feast: heard.hears ? 0.22 + 0.5 * heard.loud + 0.5 * heard.bass * heard.beat : 0.42 };

    const lay = (d: number, at: number, ink: number, light: number, into: Uint32Array) => {
      if (d < r) return;
      const seen = pressed(d * grown, edge);
      const lit = light * dimmed(seen, edge);
      if (lit < 0.1 || seen < dark) return;
      // Drawn out along the border, the more the nearer to it.
      const long = Math.min(5, Math.round((d * grown) / seen - 0.85) + 1);
      const own = mix(BLACK, ink, Math.min(1, 0.3 + 1.1 * lit));
      for (let k = 0; k < Math.max(1, long); k += 1) {
        const a = at + (k - (long - 1) / 2) / seen;
        const px = Math.floor(hx + Math.cos(a) * seen);
        const py = Math.floor(hy + Math.sin(a) * seen);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const n = py * w + px;
        if (brighter(own, into[n])) into[n] = own;
      }
    };

    const of = [w, h, hx, hy, edge, dark, look, gone, view.ink].join();
    if (this.under.of !== of) {
      if (this.under.cells.length !== w * h) this.under.cells = new Uint32Array(w * h);
      const { cells } = this.under;
      cells.fill(0);
      this.ground(cells, w, h, hx, hy, edge, dark, look, gone);
      if (look > 0.02 && near < 0.5) this.stars((x, y, ink, light) => lay(Math.sqrt(x * x + y * y), Math.atan2(y, x), ink, light, cells), r, edge / grown, look, [white, view.ink, dye(view.palette, 'light-blue'), dye(view.palette, 'salmon')]);
      this.under.of = of;
    }
    pixels.set(this.under.cells);
    if (near > 0.5) return;

    const all = seconds === 0 || this.gas.n === 0 || Math.abs(look - this.lookWas) > 0.02;
    this.lookWas = look;
    this.turnOf += 1;
    if (all || this.turnOf % 4 === 0) {
      DOTS.n = 0;
      gasInto(hole, 5, this.clock, inks);
      this.gas.take(1 / fine, this.clock);
    }
    if (all || this.turnOf % 4 === 2) {
      this.fallen(hole, view, inks, look, share);
      this.galaxies.take(1 / fine, this.clock);
    }
    for (const kept of [this.gas, this.galaxies]) {
      this.rule(r, grown, edge, dark, this.clock - kept.at);
      this.cast(kept, pixels, w, h, hx, hy, r);
    }
  }

  /** For every half cell out from the middle: where it is seen, how far round it is turned, how much light is left and how far it is drawn out. */
  private rule(r: number, grown: number, edge: number, dark: number, since: number): void {
    const { seen, cos, sin, left, swell, long } = this.ruler;
    for (let n = 0; n < RULED; n += 1) {
      const d = n / 2;
      let far = d;
      swell[n] = 0;
      for (const each of this.waves) {
        // A beat runs out through it: what it passes is moved a little and lights up.
        const off = (d - r - each * WAVE) / WIDE;
        if (off < -1 || off > 1) continue;
        const much = (1 - off * off) ** 2;
        far += much * 3.2;
        swell[n] += much * 0.3;
      }
      seen[n] = pressed(far * grown, edge);
      left[n] = seen[n] < dark ? 0 : dimmed(seen[n], edge);
      long[n] = d === 0 ? 1 : Math.max(1, Math.min(5, Math.round((far * grown) / seen[n] - 0.85) + 1));
      const turn = this.turnAt(d / r) + goingRound(d / r) * since;
      cos[n] = Math.cos(turn);
      sin[n] = Math.sin(turn);
    }
  }

  /** The dots laid by that ruler: thousands of them every picture, so nothing is worked out here that the ruler knows. */
  private cast(kept: Kept, into: Uint32Array, w: number, h: number, hx: number, hy: number, r: number): void {
    const { seen, cos, sin, left, swell, long } = this.ruler;
    for (let n = 0; n < kept.n; n += 1) {
      const d = kept.d[n];
      if (d < r || d * 2 >= RULED - 1) continue;
      const i = Math.floor(d * 2);
      const lit = (kept.light[n] + swell[i]) * left[i];
      if (lit < 0.1) continue;
      const out = seen[i] + (seen[i + 1] - seen[i]) * (d * 2 - i);
      const ux = kept.ux[n] * cos[i] - kept.uy[n] * sin[i];
      const uy = kept.ux[n] * sin[i] + kept.uy[n] * cos[i];
      const own = mix(BLACK, kept.ink[n], Math.min(1, 0.3 + 1.1 * lit));
      for (let k = 0; k < long[i]; k += 1) {
        const along = k - (long[i] - 1) / 2;
        const px = Math.floor(hx + ux * out - uy * along);
        const py = Math.floor(hy + uy * out + ux * along);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const at = py * w + px;
        if (brighter(own, into[at])) into[at] = own;
      }
    }
  }

  /** Galaxies that come in from far off. */
  private fallen(hole: Hole, view: SkyView, inks: readonly [number, number, number], look: number, share: number): void {
    DOTS.n = 0;
    for (let k = 0; k < Math.round(GALAXIES * (0.5 + 0.5 * share)); k += 1) {
      const shifted = this.clock + luck(k, 21) * EVERY;
      const turn = Math.floor(shifted / EVERY);
      const into = shifted - turn * EVERY;
      // On the record only the last of the way can be seen.
      if (look < 0.02 && into < FALL * 0.45) continue;
      const id = 40_000 + k * 977 + (turn % 311) * 13;
      // (Most of what there is to see lies above the record.)
      const a = -Math.PI / 2 + (luck(id, 2) - 0.5) * (k % 3 === 0 ? 6 : 1.5);
      const far = hole.r * (4.5 + 8 * luck(id, 3));
      const own = [[inks[0], inks[1], inks[2]], [dye(view.palette, 'vellum'), dye(view.palette, 'salmon'), inks[1]], [inks[0], dye(view.palette, 'orchid'), dye(view.palette, 'light-blue')]][Math.floor(luck(id, 4) * 3)] as [number, number, number];
      starsOf(hole, { id, at: this.clock - into + FALL, fall: FALL, dx: Math.cos(a) * far, dy: Math.sin(a) * far, size: hole.r * (0.5 + 1.1 * luck(id, 5)), flat: 0.35 + 0.6 * luck(id, 6), inks: own, stars: Math.round((look < 0.02 ? 70 : 170) * share), stay: 16, beam: 0, comes: Math.min(1, into / 7) }, this.clock, GAS.life);
    }
  }

  /** What stands still and far behind, its light bent round the hole. */
  private stars(put: (x: number, y: number, ink: number, light: number) => void, r: number, edge: number, look: number, inks: readonly number[]): void {
    this.sky ??= universe();
    const lens = [{ x: 0, y: 0, r }];
    for (const { a, d, light, tone } of this.sky) {
      const far = d * edge;
      const [x, y] = [Math.cos(a) * far, Math.sin(a) * far];
      const ink = tone < 0.5 ? inks[0] : tone < 0.74 ? inks[2] : tone < 0.9 ? inks[3] : inks[1];
      if (far < BENDS * r) behind(x, y, lens, 1, (bx, by, part) => put(bx, by, ink, light * look * part));
      else put(x, y, ink, light * look);
    }
  }

  /** The dark itself, and what no light comes from. */
  private ground(pixels: Uint32Array, w: number, h: number, hx: number, hy: number, edge: number, dark: number, look: number, gone: number): void {
    if (gone >= 1) return;
    const from = edge * (1 - 0.07 * (1 - look));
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
