'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { feelNotch } from '../../../../lib/disc/feel';
import { ALL, COLUMN_OF, factsOf, inPart, KIND_WORDS, PLACES, shuffled, smallPic, type Part, type Thing } from './data';
import { Foot, Screen, useOpen, useSteps, useStill } from './shared';

/*
 * B. NEAR AND FAR. All of it on one wall: what one watches, hears and reads side by side, today at the top and older the
 * further down. From afar one sees hundreds of covers and the names of the times; a tap comes nearer to a spot, once more
 * and one stands before one thing. Where one is, is the filter. Drawn on one canvas so that it moves as one piece.
 */
const COLUMNS = ['watch', 'hear', 'read'] as const;
const COLUMN_WORDS = { watch: 'Watch', hear: 'Listen', read: 'Read' } as const;
const WIDE = 4;
const BETWEEN = 0.4;
const ROWS = 6;
const HEAD = 1.2;
const WORLD = COLUMNS.length * WIDE + (COLUMNS.length - 1) * BETWEEN;
const SIDE = 0.94;

type Spot = { thing: Thing; x: number; y: number };
type Band = { label: string; y: number };
type Wall = { spots: Spot[]; bands: Band[]; tall: number; rows: Map<number, Spot[]> };

function bandOf(thing: Thing): { label: string; at: number } {
  if (thing.kind === 'live' || thing.kind === 'news') return { label: 'Today', at: 9999 };
  if (thing.year === undefined) return { label: 'Who knows when', at: -1 };
  if (thing.year < 1900) return { label: 'Before 1900', at: 1800 };
  const decade = Math.floor(thing.year / 10) * 10;
  return { label: `${decade}s`, at: decade };
}

function build(part: Part): Wall {
  const bands = new Map<number, { label: string; piles: Record<(typeof COLUMNS)[number], Thing[]> }>();
  // (Only what has a picture: from afar a name can't be read, and a grey square says nothing. FIND still has the rest.)
  for (const thing of shuffled(ALL.filter((each) => each.pic !== undefined && (part !== 'youtube' || inPart(each, part))))) {
    const { label, at } = bandOf(thing);
    const band = bands.get(at) ?? { label, piles: { watch: [], hear: [], read: [] } };
    bands.set(at, band);
    band.piles[COLUMN_OF[thing.kind]].push(thing);
  }
  const wall: Wall = { spots: [], bands: [], tall: 0, rows: new Map() };
  let y = 0;
  for (const [, band] of [...bands].sort((a, b) => b[0] - a[0])) {
    wall.bands.push({ label: band.label, y });
    y += HEAD;
    let most = 0;
    COLUMNS.forEach((name, column) => {
      band.piles[name].slice(0, ROWS * WIDE).forEach((thing, index) => {
        const row = Math.floor(index / WIDE);
        most = Math.max(most, row + 1);
        const spot = { thing, x: column * (WIDE + BETWEEN) + (index % WIDE) + 0.5, y: y + row + 0.5 };
        wall.spots.push(spot);
        const bucket = Math.floor(spot.y);
        wall.rows.set(bucket, [...(wall.rows.get(bucket) ?? []), spot]);
      });
    });
    y += most;
  }
  wall.tall = y;
  return wall;
}

type Cam = { x: number; y: number; z: number };
type Pic = { image: ImageBitmap | null; asked: boolean; failed: boolean };

/** The names of the columns above it; the one line under the thumb, and room for what one stands before, below. */
const TOP = 48;
const FOOT = 196;

class WallEngine {
  cam: Cam = { x: WORLD / 2, y: 0, z: 30 };
  to: Cam | null = null;
  w = 1;
  h = 1;
  still = false;
  private speed = { x: 0, y: 0 };
  private frame = 0;
  private last = 0;
  private pics = new Map<string, Pic>();
  private flying = 0;
  private inks = { paper: '', ink: '', quiet: '', dye: '', onDye: '', face: '', strong: '' };
  private centre: Spot | null = null;
  private context: CanvasRenderingContext2D | null;
  private gone = false;

  constructor(private canvas: HTMLCanvasElement, readonly wall: Wall, private tell: (at: { level: number; centre: Spot | null; resting: boolean }) => void, private moved: (cam: Cam, w: number) => void) {
    this.context = canvas.getContext('2d', { alpha: false });
    this.readInks();
    this.size();
  }

  stop() {
    this.gone = true;
    window.cancelAnimationFrame(this.frame);
    for (const pic of this.pics.values()) pic.image?.close();
  }

  readInks() {
    const style = window.getComputedStyle(this.canvas);
    const of = (name: string) => style.getPropertyValue(name).trim();
    this.inks = { paper: of('--color-paper'), ink: of('--color-ink'), quiet: of('--color-line') || of('--color-ink'), dye: of('--dye-flavine'), onDye: of('--dye-black'), face: style.fontFamily, strong: of('--font-strong') || style.fontFamily };
    this.wake();
  }

  size() {
    const box = this.canvas.parentElement?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return;
    const level = this.level;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.w = box.width;
    this.h = box.height;
    this.canvas.width = Math.round(box.width * ratio);
    this.canvas.height = Math.round(box.height * ratio);
    this.context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.cam.z = this.levels[level];
    this.clamp(this.cam);
    this.wake();
  }

  get levels(): readonly [number, number, number] {
    return [this.w / (WORLD + 0.3), this.w / (WIDE + 0.25), Math.min(this.w * 0.84, (this.h - TOP - FOOT) * 0.86) / SIDE];
  }
  get level(): number {
    const [far, mid, near] = this.levels;
    const z = this.to?.z ?? this.cam.z;
    return z > Math.sqrt(mid * near) ? 2 : z > Math.sqrt(far * mid) ? 1 : 0;
  }
  /** The middle of what shows between the names and the foot. */
  private get midY() {
    return TOP + (this.h - TOP - FOOT) / 2;
  }

  clamp(cam: Cam): Cam {
    const half = this.w / 2 / cam.z;
    const single = cam.z > this.levels[1] * 1.5;
    const edge = single ? 0.5 : Math.min(WORLD / 2, half - 0.12);
    cam.x = Math.min(WORLD - edge, Math.max(edge, cam.x));
    const up = single ? 0.5 : (this.midY - TOP) / cam.z;
    const down = single ? 0.5 : (this.h - FOOT * 0.75 - this.midY) / cam.z;
    cam.y = Math.min(Math.max(up, this.wall.tall - down), Math.max(up, cam.y));
    return cam;
  }

  go(to: Partial<Cam>, at = false) {
    const next = this.clamp({ ...(this.to ?? this.cam), ...to });
    this.speed = { x: 0, y: 0 };
    if (at || this.still) {
      this.cam = next;
      this.to = null;
    } else this.to = next;
    this.wake();
  }

  /** A finger laid on it stops it. Whether it was going so fast that this is all the finger meant. */
  hold(): boolean {
    const fast = Math.hypot(this.speed.x, this.speed.y) > 150;
    this.to = null;
    this.speed = { x: 0, y: 0 };
    return fast;
  }

  drag(dx: number, dy: number) {
    this.cam.x -= dx / this.cam.z;
    this.cam.y -= dy / this.cam.z;
    this.clamp(this.cam);
    this.wake();
  }

  /** Two fingers: the spot between them stays between them. */
  pinch(by: number, x: number, y: number) {
    const [far, , near] = this.levels;
    const was = { x: this.cam.x + (x - this.w / 2) / this.cam.z, y: this.cam.y + (y - this.midY) / this.cam.z };
    this.cam.z = Math.min(near * 1.05, Math.max(far * 0.95, this.cam.z * by));
    this.cam.x = was.x - (x - this.w / 2) / this.cam.z;
    this.cam.y = was.y - (y - this.midY) / this.cam.z;
    this.clamp(this.cam);
    this.wake();
  }

  /** Let go with this speed (a second), after this way from where the finger came down. */
  letGo(vx: number, vy: number, dx = 0, dy = 0) {
    const { level } = this;
    if (level === 2) {
      // One thing at a time: on to the next in the way it was pushed.
      const ahead = { x: this.cam.x - (vx * 0.16) / this.cam.z, y: this.cam.y - (vy * 0.16) / this.cam.z };
      const from = this.centre;
      let near = this.nearest(ahead.x, ahead.y);
      // Pushed over an empty stretch: on to the first thing beyond it. Quickly or far, either is a push.
      const quick = Math.hypot(vx, vy) > 250;
      if (from !== null && near === from && (quick || Math.hypot(dx, dy) > this.w * 0.2)) near = (quick ? this.toward(from, -vx, -vy) : this.toward(from, -dx, -dy)) ?? near;
      if (near !== null) this.go({ x: near.x, y: near.y, z: this.levels[2] });
      return;
    }
    if (Math.abs(this.cam.z - this.levels[level]) > 0.5) {
      this.go({ z: this.levels[level] });
      return;
    }
    if (!this.still) this.speed = { x: vx, y: vy };
    this.wake();
  }

  /** The first thing from `from` the way (`dx`, `dy`) points, or null where the wall ends. */
  toward(from: Spot, dx: number, dy: number): Spot | null {
    const long = Math.hypot(dx, dy);
    let best: Spot | null = null;
    let least = Infinity;
    for (let row = Math.floor(from.y) - 10; row <= Math.floor(from.y) + 10; row += 1)
      for (const spot of this.wall.rows.get(row) ?? []) {
        const on = ((spot.x - from.x) * dx + (spot.y - from.y) * dy) / long;
        const aside = Math.abs((spot.x - from.x) * dy - (spot.y - from.y) * dx) / long;
        if (on < 0.5 || on + aside * 2 >= least) continue;
        least = on + aside * 2;
        best = spot;
      }
    return best;
  }
  nearest(x: number, y: number, reach = 3): Spot | null {
    let best: Spot | null = null;
    let least = Infinity;
    for (let row = Math.floor(y) - reach; row <= Math.floor(y) + reach; row += 1)
      for (const spot of this.wall.rows.get(row) ?? []) {
        const far = (spot.x - x) ** 2 + (spot.y - y) ** 2;
        if (far < least) {
          least = far;
          best = spot;
        }
      }
    return best;
  }
  at(x: number, y: number): Spot | null {
    const wx = this.cam.x + (x - this.w / 2) / this.cam.z;
    const wy = this.cam.y + (y - this.midY) / this.cam.z;
    // From afar a thumb covers several, and a name or a gap means what lies beside it.
    return this.nearest(wx, wy, 20);
  }

  wake() {
    if (this.frame === 0 && !this.gone) this.frame = window.requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    const dt = Math.min(0.05, this.last === 0 ? 0.016 : (now - this.last) / 1000);
    this.last = now;
    let moving = false;
    if (this.to !== null) {
      // The size goes evenly to the eye (by its logarithm); the place goes with it, so that the spot tapped leads the way.
      const k = 1 - Math.exp(-dt * 9);
      const { to, cam } = this;
      const z = Math.exp(Math.log(cam.z) + (Math.log(to.z) - Math.log(cam.z)) * k);
      cam.x += (to.x - cam.x) * k;
      cam.y += (to.y - cam.y) * k;
      cam.z = z;
      moving = Math.abs(Math.log(to.z / cam.z)) > 0.002 || Math.hypot(to.x - cam.x, to.y - cam.y) * cam.z > 0.4;
      if (!moving) {
        this.cam = { ...to };
        this.to = null;
      }
    } else if (this.speed.x !== 0 || this.speed.y !== 0) {
      const before = { ...this.cam };
      this.cam.x -= (this.speed.x * dt) / this.cam.z;
      this.cam.y -= (this.speed.y * dt) / this.cam.z;
      this.clamp(this.cam);
      const slow = Math.exp(-2.6 * dt);
      this.speed = { x: this.speed.x * slow, y: this.speed.y * slow };
      moving = Math.hypot(this.speed.x, this.speed.y) > 12 && (before.x !== this.cam.x || before.y !== this.cam.y);
      if (!moving) this.speed = { x: 0, y: 0 };
    }
    this.draw();
    this.moved(this.cam, this.w);
    const centre = this.level === 2 ? this.nearest(this.to?.x ?? this.cam.x, this.to?.y ?? this.cam.y) : null;
    if (centre !== this.centre && centre !== null && this.centre !== null) feelNotch('tick', 4);
    this.centre = centre;
    this.tell({ level: this.level, centre, resting: !moving });
    if (moving) this.wake();
    else this.last = 0;
  };

  private ask(url: string, size: number): Pic {
    const known = this.pics.get(url);
    if (known !== undefined && known.asked) return known;
    const pic: Pic = known ?? { image: null, asked: false, failed: false };
    this.pics.set(url, pic);
    if (this.flying >= 24) return pic;
    pic.asked = true;
    this.flying += 1;
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.onload = () => {
      const by = Math.min(1, size / Math.min(image.naturalWidth, image.naturalHeight));
      void createImageBitmap(image, { resizeWidth: Math.max(1, Math.round(image.naturalWidth * by)), resizeHeight: Math.max(1, Math.round(image.naturalHeight * by)), resizeQuality: 'medium' })
        .then((made) => {
          if (this.gone) made.close();
          else pic.image = made;
        })
        .catch(() => {
          pic.failed = true;
        })
        .finally(done);
    };
    const done = () => {
      this.flying -= 1;
      this.wake();
    };
    image.onerror = () => {
      pic.failed = true;
      done();
    };
    image.src = url;
    return pic;
  }

  private draw() {
    const c = this.context;
    if (c === null) return;
    const { cam, w, h, inks, midY } = this;
    const { z } = cam;
    c.fillStyle = inks.paper;
    c.fillRect(0, 0, w, h);
    const side = z * SIDE;
    const from = Math.floor(cam.y - midY / z) - 1;
    const to = Math.ceil(cam.y + (h - midY) / z) + 1;
    const near = z > this.levels[1] * 1.5;
    for (let row = from; row <= to; row += 1)
      for (const spot of this.wall.rows.get(row) ?? []) {
        const x = (spot.x - cam.x) * z + w / 2 - side / 2;
        const y = (spot.y - cam.y) * z + midY - side / 2;
        if (x > w || x + side < 0 || y > h || y + side < 0) continue;
        const { pic } = spot.thing;
        let drawn = pic === undefined ? null : this.ask(smallPic(pic), 150);
        if (near && pic !== undefined) {
          const full = this.ask(`${pic}#full`, 720);
          if (full.image !== null) drawn = full;
        }
        if (drawn?.image) {
          const { image } = drawn;
          // Cut square from the middle, a tall one from nearer its top, where faces and titles are.
          const cut = Math.min(image.width, image.height);
          c.drawImage(image, (image.width - cut) / 2, (image.height - cut) * 0.22, cut, cut, x, y, side, side);
        } else this.sleeve(c, spot.thing, x, y, side, pic === undefined || drawn?.failed === true);
      }
    c.fillStyle = inks.ink;
    c.textBaseline = 'middle';
    const size = Math.min(44, Math.max(22, z * 0.72));
    c.font = `600 ${size}px ${inks.strong}`;
    if (!near)
      for (const band of this.wall.bands) {
        const y = (band.y + HEAD / 2 - cam.y) * z + midY;
        if (y < -40 || y > h + 40) continue;
        c.fillText(band.label, 10, y + z * 0.06);
      }
  }

  private sleeve(c: CanvasRenderingContext2D, thing: Thing, x: number, y: number, side: number, words: boolean) {
    const { inks } = this;
    // (From afar its words can't be read: then it is a quiet square, not a loud one.)
    const loud = words && side >= 60;
    c.fillStyle = loud ? inks.dye : inks.quiet;
    c.globalAlpha = loud ? 1 : 0.25;
    c.fillRect(x, y, side, side);
    c.globalAlpha = 1;
    if (!loud) return;
    const size = Math.max(11, side * 0.115);
    c.fillStyle = inks.onDye;
    c.font = `600 ${size}px ${inks.strong}`;
    c.textBaseline = 'top';
    let line = '';
    let row = 0;
    const room = side - size;
    for (const word of `${thing.title} `.split(/(?<= )/)) {
      if (c.measureText(line + word).width > room && line !== '') {
        c.fillText(line, x + size / 2, y + size / 2 + row * size * 1.2, room);
        line = '';
        row += 1;
        if (row > 5) return;
      }
      line += word;
    }
    c.fillText(line, x + size / 2, y + size / 2 + row * size * 1.2, room);
  }
}

export default function TryWall({ part }: { part: Part }) {
  const key = `b:${part}`;
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<WallEngine | null>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const wall = useMemo(() => build(part), [part]);
  const [view, setView] = useState<{ level: number; centre: Spot | null; resting: boolean }>({ level: 0, centre: null, resting: true });
  const still = useStill();
  const { on, open, close } = useOpen();
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    if (canvas.current === null) return;
    const made = new WallEngine(
      canvas.current,
      wall,
      (next) => setView((before) => (before.level === next.level && before.centre === next.centre && before.resting === next.resting ? before : next)),
      (cam, w) => {
        PLACES.set(key, { ...cam });
        // The three names stay over their columns.
        names.current.forEach((element, column) => {
          if (element === null) return;
          const left = (column * (WIDE + BETWEEN) - cam.x) * cam.z + w / 2;
          const wide = WIDE * cam.z;
          const middle = Math.min(Math.max(left + wide / 2, left + 60), left + wide - 60);
          element.style.transform = `translate3d(${middle.toFixed(1)}px, 0, 0) translateX(-50%)`;
        });
      },
    );
    engine.current = made;
    const kept = PLACES.get(key) as Cam | undefined;
    if (kept !== undefined) made.go(kept, true);
    else {
      const column = part === 'hear' ? 1 : part === 'read' ? 2 : part === 'all' ? -1 : 0;
      made.go(column < 0 ? { y: 0, z: made.levels[0] } : { x: column * (WIDE + BETWEEN) + WIDE / 2, y: 0, z: made.levels[1] }, true);
    }
    const resize = new ResizeObserver(() => made.size());
    if (canvas.current.parentElement !== null) resize.observe(canvas.current.parentElement);
    const theme = new MutationObserver(() => made.readInks());
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
    void document.fonts.ready.then(() => made.readInks());
    return () => {
      made.stop();
      resize.disconnect();
      theme.disconnect();
      engine.current = null;
    };
  }, [wall, key, part]);
  useEffect(() => {
    if (engine.current !== null) engine.current.still = still;
  }, [still, wall]);

  // (The hand below stays on the wall while the page is drawn anew: a finger that stops a glide causes just that.)
  const opens = useRef(open);
  useEffect(() => {
    opens.current = open;
  });
  const nearer = useCallback((spot: Spot) => {
    const made = engine.current;
    if (made === null) return;
    const { level } = made;
    if (level === 2) {
      if (Math.hypot(spot.x - made.cam.x, spot.y - made.cam.y) < 0.3) opens.current(spot.thing);
      else made.go({ x: spot.x, y: spot.y });
      return;
    }
    feelNotch('land', 5);
    made.go({ x: spot.x, y: spot.y, z: made.levels[level === 0 ? 1 : 2] });
  }, []);
  const further = useCallback(() => {
    const made = engine.current;
    if (made === null || made.level === 0) return;
    feelNotch('tick', 5);
    made.go({ z: made.levels[made.level === 2 ? 1 : 0] });
  }, []);

  useSteps(view.level + (on === null ? 0 : 1) + (finding ? 1 : 0), () => (finding ? setFinding(false) : on !== null ? close() : further()));

  // The hand.
  useEffect(() => {
    const element = canvas.current;
    if (element === null) return;
    const fingers = new Map<number, { x: number; y: number }>();
    let trail: { at: number; x: number; y: number }[] = [];
    let start = { x: 0, y: 0 };
    let moved = false;
    let wasMoving = false;
    let two = 0;
    const place = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const down = (event: PointerEvent) => {
      const at = place(event);
      element.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, at);
      if (fingers.size === 1) {
        start = at;
        moved = false;
        trail = [{ at: event.timeStamp, ...at }];
        wasMoving = engine.current?.hold() ?? false;
      } else {
        moved = true;
        const [a, b] = [...fingers.values()];
        two = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (event: PointerEvent) => {
      const before = fingers.get(event.pointerId);
      if (before === undefined) return;
      const at = place(event);
      fingers.set(event.pointerId, at);
      if (fingers.size === 1) {
        if (!moved && Math.hypot(at.x - start.x, at.y - start.y) < 8) return;
        if (!moved) before.x = at.x;
        if (!moved) before.y = at.y;
        moved = true;
        engine.current?.drag(at.x - before.x, at.y - before.y);
        // The last 80 ms, and always the point before them: on a phone that stutters there may be no other, and a push would count as none.
        const from = trail.findIndex((each) => event.timeStamp - each.at < 80);
        trail = [...trail.slice(from < 0 ? -1 : Math.max(0, from - 1)), { at: event.timeStamp, ...at }];
      } else if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (two > 0 && now > 0) engine.current?.pinch(now / two, (a.x + b.x) / 2, (a.y + b.y) / 2);
        two = now;
      }
    };
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      if (fingers.size > 0) {
        trail = [];
        return;
      }
      const made = engine.current;
      if (made === null) return;
      if (!moved && !wasMoving && event.type === 'pointerup') {
        const spot = made.at(start.x, start.y);
        if (spot !== null) nearer(spot);
        else made.letGo(0, 0);
        return;
      }
      const first = trail[0];
      const end = trail[trail.length - 1];
      const span = first === undefined ? 0 : (end.at - first.at) / 1000;
      made.letGo(span > 0.01 ? (end.x - first.x) / span : 0, span > 0.01 ? (end.y - first.y) / span : 0, end === undefined ? 0 : end.x - start.x, end === undefined ? 0 : end.y - start.y);
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey) engine.current?.pinch(Math.exp(-event.deltaY / 200), event.offsetX, event.offsetY);
      else engine.current?.drag(-event.deltaX, -event.deltaY);
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
    };
  }, [nearer]);

  const keys = (event: React.KeyboardEvent) => {
    const made = engine.current;
    if (made === null) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (by !== undefined) {
      const from = made.to ?? made.cam;
      const spot = made.nearest(from.x + by[0], from.y + by[1]);
      made.go(made.level === 2 && spot !== null ? { x: spot.x, y: spot.y } : { x: from.x + by[0], y: from.y + by[1] });
    } else if (event.key === 'Enter') {
      const spot = made.nearest(made.cam.x, made.cam.y);
      if (spot !== null) nearer(spot);
    } else if (event.key === 'Escape') further();
    else return;
    event.preventDefault();
  };

  const pick = (thing: Thing) => {
    const made = engine.current;
    const spot = wall.spots.find((each) => each.thing.id === thing.id);
    if (made !== null && spot !== undefined) made.go({ x: spot.x, y: spot.y, z: made.levels[2] });
    else open(thing);
  };
  const { centre, level } = view;

  return (
    <div className="try try-wall" data-level={level}>
      <canvas ref={canvas} tabIndex={0} role="application" aria-label="Everything on one wall: arrows move, Enter comes nearer and plays, Escape goes further away" onKeyDown={keys} data-explain="The wall: push it about with a finger, tap to come nearer." />
      <Foot up={finding} setUp={setFinding} onPick={pick}>
        {level === 0 ? (
          <p className="try-where">Touch to come nearer</p>
        ) : (
          <button type="button" className="try-further" onClick={further} data-explain="Steps back, to see more at once.">
            STEP BACK
          </button>
        )}
      </Foot>
      <div className="try-columns" data-hidden={level === 2 || undefined}>
        {COLUMNS.map((name, column) => (
          <button
            key={name}
            ref={(element) => {
              names.current[column] = element;
            }}
            type="button"
            tabIndex={level === 2 ? -1 : 0}
            onClick={() => engine.current?.go({ x: column * (WIDE + BETWEEN) + WIDE / 2, z: engine.current.levels[1] })}
            data-explain={`Comes nearer to what there is to ${COLUMN_WORDS[name].toLowerCase()}.`}
          >
            {COLUMN_WORDS[name]}
          </button>
        ))}
      </div>
      {centre === null ? null : (
        <div className="try-under" data-wall>
          <h2>{centre.thing.title}</h2>
          <p>{factsOf(centre.thing)}</p>
          <span className="try-act">{KIND_WORDS[centre.thing.kind].act}</span>
        </div>
      )}
      <p role="status" className="sr-only">
        {view.resting && centre !== null ? `${centre.thing.title}. ${factsOf(centre.thing)}` : ''}
      </p>
      {on === null ? null : <Screen thing={on} onClose={close} />}
    </div>
  );
}
