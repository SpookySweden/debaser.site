import { ClothCard, type CardSaid, type Shown } from './cloth-card';
import { ClothCompute } from './cloth-compute';
import { readTile, starName, tileName, type ClothIndex, type StarTile, type Tile } from './cloth-file';
import { ClothHand, END, viewAt, type ClothView } from './cloth-hand';
import { ClothKernel } from './cloth-kernel';
import { depthOf, FARTHEST, HALF, NEAREST, QUARTER, SHINE } from './cloth-laws';
import { ClothSight, PART, type Shelf } from './cloth-sight';

/**
 * THE APPROACH, all of it together: the hand says where the eye is, the sight which tiles that asks for, the shelf keeps what has
 * come, and the card (by plain sums or by triangles) or the floor lays it. Runs in `cloth.worker.ts`; a bench or a check can run it anywhere.
 */
export type By = 'compute' | 'card' | 'kernel';
export type Picture = { px: Uint8Array | Uint8ClampedArray; cells: number; high: number; said: CardSaid };

/** So many tiles a second go to the card, and at most so many for one picture: a tile is some .15 ms. */
const PUTS = 360;
const PUTS_AT_ONCE = 12;
/** Galaxies come in so softly (seconds), a tile a picture: the largest hold 100,000. */
const COME_IN = 0.5;
/** Unpacked tiles that come may wait; more than so many are not asked for at once. */
const ASKS = 60;

/** The whole web, coarsely: every tile of start.bin. */
export async function openStart(index: ClothIndex, bytes: Uint8Array<ArrayBuffer>): Promise<Map<string, Tile>> {
  const out = new Map<string, Tile>();
  await Promise.all(index.start.map(async ([k, s, i, j, from, long]) => { out.set(tileName(k, s, i, j), await readTile(bytes.subarray(from, from + long))); }));
  return out;
}

export class ClothLive {
  readonly by: By;
  readonly hand: ClothHand;
  readonly sight: ClothSight;
  /** Looks a little ahead of the hand, so that what comes next is asked for before it is seen. */
  private readonly ahead: ClothSight;
  private readonly drawer: ClothCompute | ClothCard | ClothKernel;
  private readonly slotOf: Int32Array;
  private readonly tileIn: number[] = [];
  /** Only where a tile lies and its step: its numbers are with the drawer. */
  private readonly middles: (Tile | null)[] = [];
  private readonly used: number[] = [];
  private readonly kept: boolean[] = [];
  private readonly names = new Map<string, number>();
  private readonly waiting = new Map<number, Tile>();
  /** The galaxies at hand: of each tile the roots of their lucks, the brightest first, and how much of it has come in. */
  private readonly starsHeld = new Map<string, { roots: Uint16Array; here: number }>();
  private readonly starsWaiting = new Map<string, StarTile>();
  private readonly starsUsed = new Map<string, number>();
  private frame = 0;
  private moving = true;
  private asked = '';
  private soon: string[] = [];
  private cells = 0;
  private high = 0;
  /** How many cells may lie between two dots. */
  near = HALF;
  /** Dirty: something came or changed, so the next picture must be drawn though nothing moves. */
  private fresh = true;
  wantsTiles = 0;
  wantsStars = 0;

  constructor(readonly index: ClothIndex, balls: Float32Array, on: ClothCompute | OffscreenCanvas | HTMLCanvasElement | null, by: By, private readonly ask: (names: string[]) => void, private readonly room = 31 * 31) {
    this.by = by;
    this.drawer = on instanceof ClothCompute ? on : by === 'card' && on !== null ? new ClothCard(on, index) : new ClothKernel(index);
    this.hand = new ClothHand(index);
    this.sight = new ClothSight(index, balls);
    this.ahead = new ClothSight(index, balls);
    this.slotOf = new Int32Array(this.sight.tiles).fill(-1);
  }

  private readonly shelf: Shelf = { at: (id) => this.slotOf[id] };

  /** The coarse web goes in first and stays. */
  begin(start: Map<string, Tile>): void {
    this.slots(this.drawer.room(this.room));
    for (const [name, tile] of start) { const id = this.idOf(name); if (id >= 0) this.shelve(id, tile, true); }
  }

  private slots(many: number): void { for (let n = this.tileIn.length; n < many; n += 1) { this.tileIn.push(-1); this.middles.push(null); this.used.push(-1); this.kept.push(false); } }
  /** More tiles at hand from now on (by compute; the others keep what they have). */
  grow(room: number): void { if (this.drawer instanceof ClothCompute) this.slots(this.drawer.grow(room)); }

  private idOf(name: string): number {
    const known = this.names.get(name);
    if (known !== undefined) return known;
    const [k, s, i, j] = name.split('-').map(Number);
    const level = this.index.levels.findIndex((l) => l.k === k);
    const id = level < 0 || s < 0 || s >= 6 ? -1 : this.sight.tile(level, s, i, j);
    this.names.set(name, id);
    return id;
  }

  private shelve(id: number, tile: Tile, keep = false): boolean {
    let slot = this.slotOf[id];
    if (slot < 0) {
      let oldest = this.frame;
      for (let n = 0; n < this.tileIn.length; n += 1) {
        if (this.tileIn[n] < 0) { slot = n; break; }
        if (!this.kept[n] && this.used[n] < oldest) { oldest = this.used[n]; slot = n; }
      }
      if (slot < 0) return false;
      if (this.tileIn[slot] >= 0) this.slotOf[this.tileIn[slot]] = -1;
    }
    this.drawer.put(slot, tile);
    this.slotOf[id] = slot;
    this.tileIn[slot] = id;
    this.middles[slot] = { mid: tile.mid, step: tile.step, balls: tile.balls, numbers: NOTHING };
    this.used[slot] = this.frame;
    this.kept[slot] = keep;
    this.fresh = true;
    return true;
  }

  arrived(name: string, tile: Tile): void { const id = this.idOf(name); if (id >= 0 && this.slotOf[id] < 0) this.waiting.set(id, tile); }
  arrivedStars(name: string, stars: StarTile): void { if (!this.starsHeld.has(name)) this.starsWaiting.set(name, stars); }
  private shelveStars(name: string, stars: StarTile, here: number): void {
    const k = Number(name.split('-')[0]);
    const level = this.index.levels.findIndex((l) => l.k === k);
    if (level < 0) return;
    this.drawer.putStars(name, level, stars);
    const roots = new Uint16Array(stars.count);
    for (let n = 0, at = 6; n < roots.length; n += 1, at += 10) roots[n] = stars.numbers[at];
    this.starsHeld.set(name, { roots, here });
    this.starsUsed.set(name, this.frame);
    this.fresh = true;
  }

  size(cells: number, high: number): void { if (cells === this.cells && high === this.high) return; this.cells = cells; this.high = high; this.drawer.size(cells, high); this.fresh = true; }

  get lost(): boolean { return this.drawer.lost; }

  /** Until the last picture is done: the floor's is as soon as it is made. */
  done(): Promise<void> | null { return this.drawer instanceof ClothKernel ? null : this.drawer.done(); }

  /** Galaxies near enough to shine: their tiles by name, and down to which luck one sees anything of them there. */
  private starsWanted(view: ClothView): [string, number][] {
    const out: [string, number][] = [];
    const depth = depthOf(view);
    this.index.levels.forEach((l) => {
      for (const [i, j, , reach, x, y, z] of l.stars ?? []) {
        const px = (x - view.eye[0]) / view.wide;
        const py = (y - view.eye[1]) / view.wide;
        const pz = (z - view.eye[2]) / view.wide;
        const far = reach / view.wide;
        const off = Math.hypot(px, py, pz);
        const nearest = Math.max(off - far, NEAREST);
        // (Fainter than a 255th of an ink for the brightest of them: 16 times fainter for each depth, and by the way.)
        const deep = depth - Math.log(nearest / view.lens) / Math.log(4);
        if (deep <= 3.02 || off - far > FARTHEST || px * view.a[0] + py * view.a[1] + pz * view.a[2] + far < 0) continue;
        const sx = 0.5 / view.lens;
        const ahead = px * view.a[0] + py * view.a[1] + pz * view.a[2];
        if (Math.abs(px * view.r[0] + py * view.r[1] + pz * view.r[2]) > ahead * sx + far * Math.sqrt(1 + sx * sx)) continue;
        const up = Math.min(1, deep - 3);
        const shine = Math.min(SHINE, 16 ** (deep - 4)) * up * up * (3 - 2 * up) * Math.min(1, view.lens / nearest) ** 2;
        out.push([starName(l.k, i, j), Math.min(65535, 65535 * ((0.055 * shine) / FAINT) ** 0.625)]);
      }
    });
    return out;
  }

  /**
   * One picture, so many seconds after the last. Nothing when nothing has changed. `settle`: no going over (a still); `whole`:
   * and nothing is drawn until everything it asks for has come.
   */
  picture(seconds: number, settle = false, whole = false): CardSaid | null {
    const moves = this.hand.go(seconds);
    const begun = moves && !this.moving;
    const stopped = !moves && this.moving;
    this.moving = moves;
    let puts = settle ? Infinity : begun ? 2 : Math.max(2, Math.min(PUTS_AT_ONCE, Math.round(PUTS * seconds)));
    for (const [id, tile] of this.waiting) { if (puts <= 0) break; this.waiting.delete(id); this.shelve(id, tile); puts -= 1; }
    for (const [name, stars] of this.starsWaiting) { this.starsWaiting.delete(name); this.shelveStars(name, stars, settle ? 1 : 0); if (!settle) break; }
    if (!moves && !stopped && !this.fresh && !this.sight.gliding && this.waiting.size === 0) return null;
    this.fresh = false;
    this.frame += 1;
    const view = this.hand.view;
    // (The floor: a quarter of the film's fineness while it moves, half at rest.)
    const near = this.by === 'kernel' && moves ? Math.max(this.near, QUARTER) : this.near;
    this.sight.look(view, this.cells, this.high, near, settle ? Infinity : seconds, this.shelf);
    const p = this.sight.parts;
    for (let n = 0; n < this.sight.count; n += 1) this.used[p[n * PART]] = this.frame;
    const stars = this.starsWanted(view);
    const shown: Shown[] = [];
    for (const [name, least] of stars) {
      this.starsUsed.set(name, this.frame);
      const held = this.starsHeld.get(name);
      if (held === undefined) continue;
      if (held.here < 1) { held.here = settle ? 1 : Math.min(1, held.here + seconds / COME_IN); this.fresh = true; }
      const many = upTo(held.roots, least);
      if (many > 0) shown.push([name, many, held.here]);
    }
    if (this.starsWaiting.size > 0) this.fresh = true;
    for (const name of this.starsHeld.keys()) if ((this.starsUsed.get(name) ?? 0) < this.frame - 600) { this.drawer.dropStars(name); this.starsHeld.delete(name); }
    this.want(view, near, stars.filter(([, least]) => least > 655).map(([name]) => name), settle);
    if (whole && this.wantsTiles + this.wantsStars > 0) return null;
    const patches = this.sight.trim(view, this.cells, this.high, this.middles);
    return this.drawer.draw(view, this.sight.cut, patches, this.middles, shown);
  }

  private want(view: ClothView, near: number, stars: string[], settle: boolean): void {
    const name = (id: number) => { const [level, s, i, j] = this.sight.name(id); return tileName(this.index.levels[level].k, s, i, j); };
    const tiles = this.sight.wants.filter((id) => !this.waiting.has(id));
    const galaxies = stars.filter((n) => !this.starsHeld.has(n) && !this.starsWaiting.has(n));
    this.wantsTiles = tiles.length + this.waiting.size;
    this.wantsStars = galaxies.length + this.starsWaiting.size;
    const names = [...tiles.slice(0, ASKS).map(name), ...galaxies];
    if (!settle && names.length < 8) {
      if (this.frame % 8 === 0 || !this.moving) {
        this.soon = [];
        for (const [by, about] of [[0.7, 0], [0, 12], [0, -12]]) {
          this.ahead.look(viewAt(this.index, Math.min(END, this.hand.second + by), this.hand.round + about), this.cells, this.high, near, Infinity, this.shelf);
          for (const id of this.ahead.wants.slice(0, 20)) if (!this.waiting.has(id)) this.soon.push(name(id));
        }
      }
      names.push(...this.soon);
    }
    if (names.length === 0) return;
    const list = names.join();
    if (list === this.asked) return;
    this.asked = list;
    this.ask([...new Set(names)]);
  }
  /** Ask again for what is still missing (something did not come). */
  again(): void { this.asked = ''; this.fresh = true; }

  /** The picture as it will be when everything has come. `wait`: lets the post work. */
  async still(second: number, round: number, wait: () => Promise<void>): Promise<Picture> {
    this.hand.put(second, round);
    let said: CardSaid | null = null;
    for (let n = 0; n < 6000; n += 1) {
      this.fresh = true;
      this.asked = '';
      said = this.picture(0, true, true);
      if (this.wantsTiles + this.wantsStars === 0) break;
      await wait();
    }
    if (said === null || this.wantsTiles + this.wantsStars > 0) throw new Error(`the picture is not whole: ${this.wantsTiles} tiles and ${this.wantsStars} of galaxies never came`);
    return { px: await this.drawer.read(), cells: this.cells, high: this.high, said };
  }

  /** What each picture took the card since asked last, in ms, where the browser tells. */
  cardTook(): number[] { if (this.drawer instanceof ClothKernel) return []; this.drawer.timed = true; return this.drawer.took.splice(0); }

  /** What each step of the picture at hand takes the card, in ms: the middle of so many (a bench's). */
  async split(many: number): Promise<[string, number][]> {
    if (this.drawer instanceof ClothKernel) return [];
    const all = new Map<string, number[]>();
    if (this.drawer instanceof ClothCompute) {
      const drawer = this.drawer;
      drawer.timed = true;
      for (let n = 0; n < many; n += 1) {
        this.fresh = true;
        this.picture(0, true, true);
        await drawer.finish();
        for (let k = 0; k < 20 && drawer.took.length === 0; k += 1) await new Promise((done) => setTimeout(done, 1));
        for (const [name, ms] of [...drawer.passes, ['ALL', drawer.took.splice(0)[0] ?? NaN] as const]) all.set(name, [...(all.get(name) ?? []), ms]);
      }
      return [...all].map(([name, ms]) => [name, ms.sort((a, b) => a - b)[ms.length >> 1]]);
    }
    for (let n = 0; n < many; n += 1) { this.drawer.steps = []; this.fresh = true; this.picture(0, true, true); for (const [name, ms] of this.drawer.steps) all.set(name, [...(all.get(name) ?? []), ms]); }
    this.drawer.steps = null;
    return [...all].map(([name, ms]) => [name, ms.sort((a, b) => a - b)[ms.length >> 1]]);
  }

  /** The floor's last picture (a card has put its own on the canvas already). */
  paint(): Uint8ClampedArray<ArrayBuffer> | null { return this.drawer instanceof ClothKernel ? (this.drawer.read() as Uint8ClampedArray<ArrayBuffer>) : null; }
  dispose(): void { this.drawer.dispose(); }
}
const NOTHING = new Int16Array(0);
/** A galaxy that gives less than this of its ink isn't seen. */
const FAINT = 0.0015;
/** How many of these, in rising order, are not above `most`. */
function upTo(roots: Uint16Array, most: number): number { let low = 0; let high = roots.length; while (low < high) { const mid = (low + high) >> 1; if (roots[mid] <= most) low = mid + 1; else high = mid; } return low; }
