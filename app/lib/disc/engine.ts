import { discAt, discLayout, MODULE_STEP, PART_STEP, pullTravel, shortTurn, zoomTravel, type DiscLayout } from './geometry';
import { Hand, type Flick } from './hand';
import { DIAL_FRICTION, RECORD_FRICTION, Spin, type SpinEvent } from './spin';
import { Vinyl, type Ink } from './vinyl';
import { bringsRecord, isPullBack, keepFromBrowser, pullFrom, watchTop, type PullFrom } from './way-back';

/**
 * THE DISC in motion (docs/disc.md): one record, held, spun, brought near and taken back. Outside React on purpose: while
 * a finger moves, nothing but a handful of transforms and one small canvas changes, so the page it lies on is never asked
 * to think. React hands it the elements and hears back only when something has come to rest.
 */
export type PlaceInks = { field: Ink; light: Ink };
export type DiscInks = { paper: Ink; vinyl: Ink; hot: Ink; places: readonly PlaceInks[] };

export type DiscCalls = {
  /** The notch at the top changed (also in passing), and whether the dial still moves. */
  onPlace(index: number, moving: boolean): void;
  /** A part's notch was come to rest on by turning. */
  onPart(index: number): void;
  /** The hand (or a tap) brought the record all the way near, or back. */
  onOpened(): void;
  onClosed(): void;
  /** The record is edge on: the other side's names go on now. */
  onEdge(): void;
  feel(event: SpinEvent, speed: number): void;
  wake(): void;
  /**
   * Given (`?alive=1`): every place is a record of its own, changed by a swipe on the words, and the record is for what is playing.
   * This hears the hand on it: its angle, unwound, and when; and at the end whether it was a flick, on (1) or back (-1).
   */
  hand?: { down(angle: number, at: number): void; move(angle: number, at: number): void; up(at: number, flick: Flick): void };
};

type Grip = {
  id: number;
  startX: number;
  startY: number;
  startAt: number;
  x: number;
  y: number;
  doing: 'waiting' | 'turn' | 'zoom' | 'crate' | 'play';
  /** On the record for what is playing: what the hand does, and the record's angle under it. */
  hand: Hand | null;
  under: number;
  /** What the finger's angle is measured about, and its last angle, unwound. */
  pivotX: number;
  pivotY: number;
  lastAngle: number;
  angle: number;
  zoomFrom: number;
  zoomY: number;
  /** What it took hold of: the whole record, an open place's head, or its page. */
  from: PullFrom;
  trail: { at: number; o: number }[];
  /** A touch that stopped a turning record is not a tap. */
  stopped: boolean;
};

const RINGS = 8;
/** Before this far a touch is a tap. */
const SLOP = 7;
const RIM_TEXT = 24;
/** Where the names lie on the rim, of the radius. */
const RIM_AT = 0.905;
/** The seam between two pages starts and ends this far to the side (radians): past the screen's corners. */
const SEAM = 0.62;
const TITLE_TEXT = 32;
/** 33 and a third turns a minute. */
const RECORD_SPEED = (100 / 3 / 60) * Math.PI * 2;
/** From a tap, or let go of halfway: there within 300 ms. */
const ZOOM_SPRING = 28;
const FASTEST = 26;
const FLIP_MS = 420;
/** A record of its own has its neighbours' names beside its own, this large, this far from the screen's edge. */
const BESIDE_TEXT = 22;
const BESIDE_EDGE = 10;
/** Down to here an open place is one whole thing on the record, its name lying on its head; from there the name flies and the page goes. */
const WHOLE = 0.5;
const GONE = 0.34;
/** So far, and so long, the record comes into sight by itself, once, for somebody new inside a place. */
const DIP = 0.86;
const DIP_MS = 550;

const ease = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mixOf = (a: number, b: number, t: number) => a + (b - a) * t;

export class DiscEngine {
  layout: DiscLayout;
  readonly ring = new Spin(MODULE_STEP, RECORD_FRICTION, null);
  readonly dial = new Spin(PART_STEP, DIAL_FRICTION, 1);
  /** 0 the whole record, 1 open. */
  o: number;

  private oTo: number;
  private oSpeed = 0;
  private told: 'open' | 'deck';
  private vinyl: Vinyl | null;
  private inks: DiscInks | null = null;
  private names: HTMLElement[] = [];
  private nameSize: number[] = [];
  private nameWidth: number[] = [];
  private head: HTMLElement | null = null;
  private top: { look: () => void; stop: () => void };
  private pages = new Map<HTMLElement, number>();
  private hub: HTMLElement | null = null;
  private turning: HTMLElement | null = null;
  private grip: Grip | null = null;
  private frame = 0;
  private lastTime = 0;
  private odd = false;
  private record = 0;
  /** How far a hand has turned the record for what plays, radians, and how far it then ran on: the platter's own turning is not in it. (For the sky.) */
  handed = 0;
  private recordSpeed = 0;
  private music = false;
  private flip = 0;
  private flipped = false;
  private lastPlace = -1;
  private lastMoving = false;
  private lastPart = -1;
  private dirty = true;
  private swallowClick = false;
  private off: (() => void)[] = [];

  constructor(
    private root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private calls: DiscCalls,
    private still: boolean,
    start: { place: number; part: number; parts: number; open: boolean },
  ) {
    this.o = start.open ? 1 : 0;
    this.oTo = this.o;
    this.told = start.open ? 'open' : 'deck';
    this.ring.set(start.place);
    this.dial.ends = start.parts;
    this.dial.set(start.part);
    this.lastPart = start.part;
    this.layout = this.measure();
    this.vinyl = Vinyl.on(canvas);
    root.toggleAttribute('data-no-vinyl', this.vinyl === null);

    const on = <K extends keyof HTMLElementEventMap>(name: K, heard: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
      root.addEventListener(name, heard, options);
      this.off.push(() => root.removeEventListener(name, heard, options));
    };
    on('pointerdown', this.onDown);
    on('pointermove', this.onMove);
    on('pointerup', this.onUp);
    on('pointercancel', this.onCancel);
    // Only the record's own loss: a touch is first held by the word it came down on, and taking it over makes that word lose it.
    on('lostpointercapture', (event) => {
      if (event.target === root) this.onCancel(event);
    });
    on('click', this.onClick, { capture: true });
    this.top = watchTop(root);
    this.off.push(() => this.top.stop());
    this.off.push(keepFromBrowser(root, (x, y) => {
      const grip = this.grip;
      if (grip === null || grip.from === 'deck') return false;
      const box = root.getBoundingClientRect();
      const dx = x - box.left - grip.startX;
      const dy = y - box.top - grip.startY;
      // (A first hair of movement says nothing yet: kept from the browser, a swipe sideways or up would be lost to it whole.)
      return grip.doing === 'zoom' || (Math.hypot(dx, dy) >= 4 && isPullBack(dx, dy));
    }));
    const resize = new ResizeObserver(() => this.relayout());
    resize.observe(root);
    this.off.push(() => resize.disconnect());
    const lost = (event: Event) => {
      event.preventDefault();
      this.vinyl = null;
    };
    const back = () => {
      this.vinyl = Vinyl.on(canvas);
      this.sizeCanvas();
      this.wakeUp();
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    this.off.push(() => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', back);
    });
    this.wakeUp();
  }

  stop() {
    window.cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.vinyl?.release();
    this.off.forEach((each) => each());
    this.off = [];
  }

  // ------------------------------------------------------------------------------------------ what React hands over

  setNames(elements: HTMLElement[]) {
    this.names = elements;
    this.measureNames();
    this.wakeUp();
  }

  setHub(hub: HTMLElement, turning: HTMLElement, head: HTMLElement) {
    this.hub = hub;
    this.turning = turning;
    this.head = head;
    this.dirty = true;
    this.wakeUp();
  }

  /** A page printed on the record at a part's place; returns how to take it off. */
  addPage(element: HTMLElement, part: number): () => void {
    this.pages.set(element, part);
    this.dirty = true;
    this.wakeUp();
    return () => {
      this.pages.delete(element);
    };
  }

  setInks(inks: DiscInks) {
    this.inks = inks;
    this.sizeCanvas();
    this.wakeUp();
  }

  /** Another page lies open: whether it stands at its top is looked at afresh. */
  lookTop() {
    this.top.look();
  }

  setMusic(playing: boolean) {
    this.music = playing;
    this.wakeUp();
  }

  setStill(still: boolean) {
    this.still = still;
  }

  // ------------------------------------------------------------------------------------------ what can be asked of it

  /** The place whose notch is at the top, 0 to 7. */
  get place(): number {
    return ((this.ring.notch % RINGS) + RINGS) % RINGS;
  }

  /** Turns the whole record to a place, the short way round. */
  turnTo(place: number, at = false) {
    const from = this.ring.notch;
    const by = ((((place - from) % RINGS) + RINGS + RINGS / 2) % RINGS) - RINGS / 2;
    if (at || this.still) this.ring.set(from + by);
    else if (by !== 0 || this.ring.moving) this.ring.go(from + by);
    this.dirty = true;
    this.wakeUp();
  }

  turnBy(notches: number) {
    if (this.o > 0.5) this.turnPart(this.dial.notch + notches);
    else if (this.still) {
      this.ring.set(this.ring.notch + notches);
      this.dirty = true;
      this.wakeUp();
    } else {
      this.ring.go((this.ring.mode === 'caught' ? this.ring.target : this.ring.notch) + notches);
      this.wakeUp();
    }
  }

  setParts(count: number, part: number, at = false) {
    this.dial.ends = Math.max(1, count);
    if (at || this.still || this.o < 0.02) {
      this.dial.set(part);
      this.lastPart = part;
    } else if (this.dial.target !== part || this.dial.mode === 'held') {
      this.dial.go(part);
      this.lastPart = part;
    }
    this.dirty = true;
    this.wakeUp();
  }

  turnPart(part: number) {
    if (part < 0 || part >= (this.dial.ends ?? 1)) return;
    if (this.still) this.dial.set(part);
    else this.dial.go(part);
    this.dirty = true;
    this.wakeUp();
  }

  open(at = false) {
    this.zoomTo(1, at);
  }

  close(at = false) {
    this.zoomTo(0, at);
  }

  private zoomTo(to: 0 | 1, at: boolean) {
    this.oTo = to;
    if (at || this.still) {
      this.o = to;
      this.oSpeed = 0;
    }
    this.dirty = true;
    this.wakeUp();
  }

  /** Shows that it turns: a small push and back, without a sound. */
  nudge() {
    if (this.still || this.o > 0 || this.grip !== null) return;
    this.ring.nudge(-3.4);
    this.wakeUp();
  }

  /** Inside a place: its head dips once and comes back, to show that it can be pulled. */
  dip() {
    if (this.still || this.o !== 1 || this.oTo !== 1 || this.grip !== null || this.root.querySelector('[data-disc-top]') === null) return;
    this.oTo = DIP;
    this.wakeUp();
    const back = window.setTimeout(() => {
      // (Unless a hand has taken it meanwhile, or it was sent somewhere.)
      if (this.oTo === DIP && this.grip?.doing !== 'zoom') this.open();
    }, DIP_MS);
    this.off.push(() => window.clearTimeout(back));
  }

  /** Turns the record over. */
  turnOver() {
    if (this.flip > 0) return;
    this.flipped = false;
    if (this.still) {
      this.calls.onEdge();
      return;
    }
    this.flip = 0.0001;
    this.wakeUp();
  }

  // ------------------------------------------------------------------------------------------ the hand

  private fingerAngle(grip: Grip): number {
    const now = Math.atan2(grip.y - grip.pivotY, grip.x - grip.pivotX);
    grip.angle += shortTurn(grip.lastAngle, now);
    grip.lastAngle = now;
    return grip.angle;
  }

  private onDown = (event: PointerEvent) => {
    // A finger's drag ends without a click: what was to swallow one must not wait for the next press.
    this.swallowClick = false;
    if (this.grip !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target === null || target.closest('[data-disc-free]') !== null) return;
    // Showing itself to somebody new: whoever touches the page meanwhile means the page.
    if (this.oTo === DIP) this.open(true);
    // The last hair of coming near or settling is over the moment a finger comes down.
    if (Math.abs(this.o - this.oTo) < 0.06) {
      this.o = this.oTo;
      this.oSpeed = 0;
    }
    this.ring.settle();
    this.dial.settle();
    this.dirty = true;
    this.wakeUp();
    const near = this.o > 0.5;
    // On its way, the record is anybody's to catch; at rest inside a place, only its head and a page at its top.
    const from = !near ? 'deck' : this.o !== this.oTo ? 'head' : pullFrom(target, event.pointerType);
    if (from === null) return;
    this.calls.wake();
    const box = this.root.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const stopped = !near && this.ring.moving && !(this.alive && this.onRecord(x, y));
    this.grip = { id: event.pointerId, startX: x, startY: y, startAt: event.timeStamp, x, y, doing: 'waiting', pivotX: 0, pivotY: 0, lastAngle: 0, angle: 0, zoomFrom: this.o, zoomY: y, from, trail: [], stopped, hand: null, under: 0 };
    // A hand laid on a turning record stops it there and then.
    if (stopped) this.take(event.timeStamp);
    else if (this.o !== this.oTo) this.takeZoom(event.timeStamp);
  };

  get alive(): boolean {
    return this.calls.hand !== undefined;
  }

  private onRecord(x: number, y: number): boolean {
    const at = discAt(this.layout, this.o);
    return Math.hypot(x - at.x, y - at.y) <= this.layout.R * at.z;
  }

  private take(now: number) {
    if (this.alive) this.takeCrate(now);
    else this.takeTurn(now);
  }

  /** The words: the records go by under the finger, as in a crate. */
  private takeCrate(now: number) {
    const grip = this.grip;
    if (grip === null) return;
    grip.doing = 'crate';
    this.ring.hold(0, now);
    this.keep(grip.id);
  }

  /** The record: what is playing is in the hand. */
  private takePlay(now: number) {
    const grip = this.grip;
    if (grip === null) return;
    this.pivot(grip);
    grip.doing = 'play';
    grip.hand = new Hand(grip.angle, now);
    grip.under = this.record - grip.angle;
    this.calls.hand?.down(grip.angle, now);
    this.keep(grip.id);
  }

  /** From one record to the next, in CSS pixels: never two in sight at once whole, and the label just out of it halfway. */
  private get apart(): number {
    const { w, h, hub, R, sideways } = this.layout;
    return Math.max((sideways ? h : w) + hub * 2, R * 2.04);
  }

  /** Taken hold of where the finger came down, not where it has got to: on a busy phone the first move may be a long one. */
  private takeTurn(now: number) {
    const grip = this.grip;
    if (grip === null) return;
    this.pivot(grip);
    grip.doing = 'turn';
    this.ring.hold(grip.angle, now);
    this.keep(grip.id);
  }

  private pivot(grip: Grip) {
    const { startX, startY } = grip;
    const at = discAt(this.layout, this.o);
    const radius = this.layout.R * at.z;
    grip.pivotX = at.x;
    grip.pivotY = at.y;
    // Near the middle a hair's move would be half a turn: there the hand turns it as if it held the rim.
    if (Math.hypot(startX - at.x, startY - at.y) < radius * 0.45) {
      grip.pivotX -= Math.cos(this.layout.up) * radius * 0.75;
      grip.pivotY -= Math.sin(this.layout.up) * radius * 0.75;
    }
    grip.lastAngle = Math.atan2(startY - grip.pivotY, startX - grip.pivotX);
    grip.angle = grip.lastAngle;
  }

  private takeZoom(now: number) {
    const grip = this.grip;
    if (grip === null) return;
    grip.doing = 'zoom';
    grip.zoomFrom = this.o;
    grip.zoomY = grip.startY;
    grip.trail = [{ at: now, o: this.o }];
    this.oSpeed = 0;
    this.keep(grip.id);
  }

  private keep(id: number) {
    try {
      this.root.setPointerCapture(id);
    } catch {
      // A pointer already gone: its up was heard.
    }
  }

  private onMove = (event: PointerEvent) => {
    const grip = this.grip;
    if (grip === null || event.pointerId !== grip.id) return;
    const box = this.root.getBoundingClientRect();
    grip.x = event.clientX - box.left;
    grip.y = event.clientY - box.top;
    if (grip.doing === 'waiting') {
      const dx = grip.x - grip.startX;
      const dy = grip.y - grip.startY;
      if (Math.hypot(dx, dy) < SLOP) return;
      if (grip.from !== 'deck') {
        // Anything but down is the page's own, or the row of parts'.
        if (!isPullBack(dx, dy)) {
          this.grip = null;
          return;
        }
        this.takeZoom(grip.startAt);
      } else if (this.isPull(grip, dx, dy)) this.takeZoom(grip.startAt);
      else if (this.alive && this.onRecord(grip.startX, grip.startY)) this.takePlay(grip.startAt);
      else if (this.alive) {
        // (Up over the words is the sky's, `sky-run.ts`; down is nobody's.)
        if (Math.abs(dx) < Math.abs(dy)) {
          this.grip = null;
          this.swallowClick = true;
          return;
        }
        this.takeCrate(grip.startAt);
      }
      else this.takeTurn(grip.startAt);
      this.swallowClick = true;
    } else if (Math.hypot(grip.x - grip.startX, grip.y - grip.startY) >= SLOP) this.swallowClick = true;
    if (grip.doing === 'turn') this.ring.move(this.fingerAngle(grip), event.timeStamp);
    if (grip.doing === 'crate') this.ring.move(((grip.x - grip.startX) / this.apart) * MODULE_STEP, event.timeStamp);
    if (grip.hand !== null) {
      const was = grip.angle;
      const angle = this.fingerAngle(grip);
      this.handed += angle - was;
      grip.hand.move(angle, event.timeStamp);
      this.record = grip.under + angle;
      this.calls.hand?.move(angle, event.timeStamp);
    }
    if (grip.doing === 'zoom') {
      const travel = (grip.from === 'deck' ? zoomTravel : pullTravel)(this.layout, grip.zoomFrom, grip.zoomY);
      let o = grip.zoomFrom + (grip.y - grip.zoomY) / travel;
      if (o < 0) o /= 4;
      if (o > 1) o = 1;
      this.o = Math.max(-0.05, o);
      this.oTo = this.o;
      grip.trail.push({ at: event.timeStamp, o: this.o });
      while (grip.trail.length > 2 && event.timeStamp - grip.trail[0].at > 80) grip.trail.shift();
    }
    this.dirty = true;
    this.wakeUp();
  };

  /** Across the rim near the chosen notch, or from the label: a pull. Along it, or out at the sides: a turn. */
  private isPull(grip: Grip, dx: number, dy: number): boolean {
    const at = discAt(this.layout, this.o);
    const px = grip.startX - at.x;
    const py = grip.startY - at.y;
    const far = Math.hypot(px, py);
    const label = this.layout.hub * 1.15 * at.z;
    if (far < label) return Math.abs(dy) > Math.abs(dx);
    if (this.alive) return false;
    const off = Math.abs(shortTurn(this.layout.up, Math.atan2(py, px)));
    if (off > 1.05) return false;
    const across = Math.abs((dx * px + dy * py) / far);
    const along = Math.abs((dx * py - dy * px) / far);
    return across > along * 1.25;
  }

  private onUp = (event: PointerEvent) => {
    const grip = this.grip;
    if (grip === null || event.pointerId !== grip.id) return;
    this.grip = null;
    if (grip.stopped) this.swallowClick = true;
    if (grip.doing === 'turn') this.ring.release(event.timeStamp, this.still);
    if (grip.doing === 'crate') this.ring.releaseOne(event.timeStamp, this.still);
    this.endPlay(grip, event.timeStamp, true);
    if (grip.doing === 'zoom') {
      const first = grip.trail[0];
      const last = grip.trail[grip.trail.length - 1];
      const ms = last.at - first.at;
      const speed = ms < 8 || event.timeStamp - last.at > 80 ? 0 : ((last.o - first.o) / ms) * 1000;
      const inside = this.told === 'open';
      const on = inside ? bringsRecord(grip.from, this.o, speed) : (this.o > 0.2 && speed > -0.9) || speed > 0.9;
      // Only caught and let go again: it goes on to where it was going.
      const go = (on && grip.y !== grip.startY) === inside ? 0 : 1;
      this.oSpeed = this.still ? 0 : speed;
      this.zoomTo(go as 0 | 1, false);
    }
    this.dirty = true;
    this.wakeUp();
  };

  /** The record runs on as the hand left it, until the platter has it again. */
  private endPlay(grip: Grip, now: number, lifted: boolean) {
    const { hand } = grip;
    if (hand === null) return;
    hand.lift(now, grip.x - grip.startX, grip.y - grip.startY);
    this.recordSpeed = this.still ? 0 : Math.max(-FASTEST, Math.min(FASTEST, hand.speed));
    this.calls.hand?.up(now, lifted ? hand.flick : 0);
  }

  private onCancel = (event: PointerEvent) => {
    const grip = this.grip;
    if (grip === null || event.pointerId !== grip.id) return;
    this.grip = null;
    if (grip.doing === 'turn') this.ring.release(event.timeStamp + 1000, this.still);
    if (grip.doing === 'crate') this.ring.releaseOne(event.timeStamp + 1000, this.still);
    this.endPlay(grip, event.timeStamp, false);
    if (grip.doing === 'zoom') this.zoomTo(this.told === 'open' ? 1 : 0, false);
    this.wakeUp();
  };

  /** The click a browser makes at the end of a drag is not a press. */
  private onClick = (event: MouseEvent) => {
    if (!this.swallowClick || event.detail === 0) return;
    this.swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // ------------------------------------------------------------------------------------------ time

  private wakeUp() {
    if (this.frame === 0) {
      this.lastTime = 0;
      this.frame = window.requestAnimationFrame(this.step);
    }
  }

  private step = (now: number) => {
    const seconds = this.lastTime === 0 ? 1 / 60 : Math.min(0.3, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.odd = !this.odd;

    const wasMoving = this.ring.moving || this.dial.moving;
    this.ring.pass(seconds, this.calls.feel);
    this.dial.pass(seconds, this.calls.feel);

    const zooming = this.grip?.doing !== 'zoom' && this.o !== this.oTo;
    if (zooming) {
      let left = seconds;
      while (left > 0) {
        const dt = Math.min(1 / 240, left);
        left -= dt;
        this.oSpeed += (-ZOOM_SPRING * ZOOM_SPRING * (this.o - this.oTo) - 2 * ZOOM_SPRING * this.oSpeed) * dt;
        this.o += this.oSpeed * dt;
      }
      if (Math.abs(this.o - this.oTo) < 0.004 && Math.abs(this.oSpeed) < 0.12) {
        this.o = this.oTo;
        this.oSpeed = 0;
        this.top.look();
      }
    }

    if (this.flip > 0) {
      this.flip = Math.min(1, this.flip + (seconds * 1000) / FLIP_MS);
      if (this.flip >= 0.5 && !this.flipped) {
        this.flipped = true;
        this.calls.onEdge();
      }
      if (this.flip >= 1) {
        this.flip = 0;
        this.sharpen();
      }
      this.dirty = true;
    }

    // The platter takes a moment to come up to speed and to stop, as a platter does.
    const wanted = this.music && !this.still ? RECORD_SPEED : 0;
    // (A hand on the record holds the platter: nothing of it moves but with the hand.)
    if (this.grip?.doing === 'play') this.recordSpeed = 0;
    else this.recordSpeed += (wanted - this.recordSpeed) * Math.min(1, seconds * 3.2);
    if (wanted === 0 && Math.abs(this.recordSpeed) < 0.02) this.recordSpeed = 0;
    this.record = (this.record + this.recordSpeed * seconds) % (Math.PI * 2);
    this.handed += (this.recordSpeed - Math.min(RECORD_SPEED, Math.max(0, this.recordSpeed))) * seconds;

    const moved = this.dirty || wasMoving || zooming || this.ring.moving || this.dial.moving;
    if (moved || (this.recordSpeed !== 0 && (this.odd || Math.abs(this.recordSpeed) > RECORD_SPEED * 1.2))) this.paint(moved);
    this.dirty = false;
    this.tell();

    const more = this.ring.moving || this.dial.moving || this.o !== this.oTo || this.flip > 0 || this.recordSpeed !== 0 || wanted > 0;
    this.frame = more ? window.requestAnimationFrame(this.step) : 0;
  };

  /**
   * The browser keeps the letters as it drew them while the record was nearly edge on, and they stay blurred. Taken out of their own
   * layers for a moment, they are drawn afresh at their true size.
   */
  private sharpen() {
    const all = [...this.names, ...(this.hub === null ? [] : [this.hub])];
    all.forEach((each) => {
      each.style.willChange = 'auto';
    });
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() =>
        all.forEach((each) => {
          each.style.willChange = '';
        }),
      ),
    );
  }

  private tell() {
    // Told at the drop into the notch, not when the last hair of wobble is over: the news and the page are there as it lands.
    const moving = this.ring.underWay;
    if (this.place !== this.lastPlace || moving !== this.lastMoving) {
      this.lastPlace = this.place;
      this.lastMoving = moving;
      this.calls.onPlace(this.place, moving);
    }
    if (!this.dial.underWay && this.dial.notch !== this.lastPart) {
      this.lastPart = this.dial.notch;
      this.calls.onPart(this.dial.notch);
    }
    if (this.grip?.doing !== 'zoom') {
      // Told as soon as the way is decided and most of it done, so the address never lags behind the eye.
      if (this.oTo === 1 && this.told !== 'open') {
        this.told = 'open';
        this.calls.onOpened();
      } else if (this.oTo === 0 && this.told !== 'deck') {
        this.told = 'deck';
        this.calls.onClosed();
      }
    }
  }

  // ------------------------------------------------------------------------------------------ the picture

  private measure(): DiscLayout {
    const box = this.root.getBoundingClientRect();
    const read = window.getComputedStyle(this.root);
    return discLayout(Math.max(200, box.width), Math.max(200, box.height), parseFloat(read.paddingTop) || 0, parseFloat(read.paddingBottom) || 0);
  }

  private relayout() {
    const next = this.measure();
    if (next.w === this.layout.w && next.h === this.layout.h && next.safeTop === this.layout.safeTop && next.safeBottom === this.layout.safeBottom) return;
    this.layout = next;
    this.sizeCanvas();
    this.measureNames();
    this.dirty = true;
    this.wakeUp();
  }

  /** What the stylesheet needs to know of the shape. */
  private sizeCanvas() {
    const { layout, root } = this;
    if (this.inks !== null) this.vinyl?.size(layout.w, layout.h, 2, this.inks.vinyl, this.inks.hot);
    const px = (name: string, value: number) => root.style.setProperty(name, `${Math.round(value * 10) / 10}px`);
    px('--disc-dial', layout.dial);
    px('--disc-head', layout.head + layout.safeTop);
    px('--disc-far', layout.R * layout.near);
    px('--disc-over', layout.R * layout.near - layout.oy);
    px('--disc-rim-top', layout.sideways ? layout.h : layout.cy - layout.R);
    px('--disc-name', layout.nameHeight);
    px('--disc-left', layout.sideways ? layout.cx - layout.R : layout.w);
    px('--disc-hub-x', layout.cx);
    px('--disc-hub-y', layout.cy);
    root.toggleAttribute('data-sideways', layout.sideways);
    this.dirty = true;
  }

  private measureNames() {
    const { layout } = this;
    this.nameSize = this.names.map((each) => {
      const letters = Math.max(3, (each.textContent ?? '').length);
      return Math.min(layout.nameHeight, layout.nameWidth / (letters * 0.565));
    });
    this.names.forEach((each, i) => {
      each.style.fontSize = `${this.nameSize[i]}px`;
    });
    this.nameWidth = this.names.map((each) => each.offsetWidth);
    this.dirty = true;
  }

  private paint(moved: boolean) {
    const { layout, o } = this;
    const at = discAt(layout, o);
    const near = clamp01(o);
    const face = this.flip > 0 ? Math.abs(Math.cos(Math.PI * this.flip)) : 1;
    const turned = this.alive ? this.record : this.ring.angle + this.record;

    if (moved) {
      this.paintNames(at, near, face);
      this.paintDial(at, near, face);
      this.root.dataset.near = near > 0.98 ? 'open' : near < 0.02 ? 'deck' : 'between';
    }
    if (this.turning !== null) this.turning.style.transform = `rotate(${turned}rad)`;

    if (this.vinyl !== null && this.inks !== null && (near < 1 || moved)) {
      const along = -this.ring.angle / MODULE_STEP;
      const whole = Math.floor(along);
      const part = along - whole;
      const places = this.inks.places;
      const a = places[((whole % RINGS) + RINGS) % RINGS];
      const b = places[(((whole + 1) % RINGS) + RINGS) % RINGS];
      const gone = this.beside(-part, at.z);
      const next = this.beside(1, at.z);
      this.vinyl.draw({
        x: at.x + gone.x,
        y: at.y + gone.y,
        ...(this.alive ? { next } : {}),
        radius: layout.R * at.z,
        rim: this.alive ? turned : this.ring.angle,
        record: turned,
        fieldA: a.field,
        fieldB: b.field,
        lightA: a.light,
        lightB: b.light,
        mix: clamp01((part - 0.14) / 0.72),
        paper: this.inks.paper,
        page: ease(clamp01((near - WHOLE) / 0.36)),
        face,
        rush: clamp01(Math.abs(this.alive ? this.recordSpeed : this.ring.speed) / 14),
      });
    }
  }

  /** How far from the middle the records in sight lie, the nearest first. (For the sky.) */
  get records(): { x: number; y: number }[] {
    const { z } = discAt(this.layout, this.o);
    const along = -this.ring.angle / MODULE_STEP;
    const part = along - Math.floor(along);
    if (!this.alive || part < 1e-4 || part > 1 - 1e-4) return [{ x: 0, y: 0 }];
    const both = [this.beside(-part, z), this.beside(1 - part, z)];
    return part > 0.5 ? both.reverse() : both;
  }

  /** How far a record `along` notches from the chosen place lies from the middle: nowhere, unless each place is a record of its own. */
  private beside(along: number, z: number): { x: number; y: number } {
    if (!this.alive) return { x: 0, y: 0 };
    const far = along * this.apart * z;
    return this.layout.sideways ? { x: 0, y: far } : { x: far, y: 0 };
  }

  /** Where a name stands that is `along` notches from the chosen place: large over its record, or small at the screen's edge beside it. */
  private nameBeside(i: number, along: number): { x: number; y: number; s: number; up: number } {
    const { layout } = this;
    const size = this.nameSize[i] ?? BESIDE_TEXT;
    const small = BESIDE_TEXT / size;
    const half = ((this.nameWidth[i] ?? 0) * small) / 2;
    const room = layout.sideways ? layout.cx - layout.R : layout.w;
    const edge = Math.max(1, room / 2 - BESIDE_EDGE - half);
    // (The two cross halfway, each half its size: a swipe never leaves the words' place empty.)
    const gone = clamp01(Math.abs(along));
    const top = layout.sideways ? layout.cy : layout.cy - layout.R;
    return {
      x: room / 2 + Math.sign(along) * (gone * edge + Math.max(0, Math.abs(along) - 1) * this.apart),
      y: mixOf(layout.sideways ? top : top - size * 0.4 - 16, layout.sideways ? top + size * 0.5 + 34 : top + 2, ease(gone)),
      s: mixOf(small, 1, (1 - gone) ** 1.8),
      up: 1 - gone,
    };
  }

  private paintNames(at: { x: number; y: number; z: number }, near: number, face: number) {
    const { layout } = this;
    const chosen = this.place;
    const turn = layout.sideways ? near * (Math.PI / 2) : 0;
    this.names.forEach((each, i) => {
      const a = shortTurn(0, i * MODULE_STEP + this.ring.angle);
      const size = this.nameSize[i] ?? RIM_TEXT;
      if (Math.abs(a) > (this.alive ? MODULE_STEP * 1.9 : 1.95) || (near > 0.6 && i !== chosen)) {
        each.style.visibility = 'hidden';
        return;
      }
      const up = ease(clamp01(1 - Math.abs(a) / MODULE_STEP));
      // A long name is a little smaller on the rim, or its last letters would lie off the screen.
      const rimScale = Math.min(RIM_TEXT, (RIM_TEXT * 7) / (each.textContent ?? '').length) / size;
      const scale = mixOf(rimScale, 1, up ** 1.25);
      const beside = layout.sideways ? (this.nameWidth[i] ?? 0) / 2 + 14 : size * 0.4 + 16;
      const onRim = layout.sideways ? layout.R * RIM_AT - 14 : layout.R * RIM_AT;
      // Off the rim first, then large: a word never lies half on the vinyl and half beside it for long.
      const out = mixOf(onRim, layout.R + beside, up ** 0.55);
      const angle = layout.up + a + turn;
      let x = at.x + Math.cos(angle) * out * at.z * face;
      let y = at.y + Math.sin(angle) * out * at.z;
      let s = scale * (i === chosen ? 1 : at.z);
      let spin = a;
      let high = up;
      const own = this.alive ? this.nameBeside(i, a / MODULE_STEP) : null;
      if (own !== null) {
        x = at.x + (own.x - layout.cx) * at.z * face;
        y = at.y + (own.y - layout.cy) * at.z;
        s = own.s * (i === chosen ? 1 : at.z);
        spin = 0;
        high = own.up;
      }
      if (i === chosen && near > 0) {
        // The chosen name comes along as the page's title.
        const t = ease(clamp01(near / WHOLE));
        const end = TITLE_TEXT / size;
        // It lies on the place's head, which is a piece of the record and moves as the record does.
        const nearer = at.z / layout.near;
        const startX = own?.x ?? layout.cx + Math.cos(layout.up + a) * out * face;
        const startY = own?.y ?? layout.cy + Math.sin(layout.up + a) * out;
        x = mixOf(startX, at.x + (16 + ((this.nameWidth[i] ?? 0) * end) / 2 - layout.ox) * nearer, t);
        y = mixOf(startY, at.y + (layout.safeTop + layout.head / 2 - layout.oy) * nearer, t);
        s = mixOf(own?.s ?? scale, end * nearer, t);
        spin = own === null ? a * (1 - t) : 0;
      }
      each.style.visibility = 'visible';
      each.style.opacity = i === chosen || near === 0 ? '1' : String(Math.round(clamp01(1 - near * 3) * 4) / 4);
      each.style.transform = `translate(-50%, -50%) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${spin.toFixed(4)}rad) scale(${(s * (face < 1 ? Math.max(0.05, face) : 1)).toFixed(4)}, ${s.toFixed(4)})`;
      const pose = near > 0 && i === chosen && Math.hypot(x - at.x, y - at.y) < layout.R * at.z ? 'page' : high > 0.3 ? 'up' : 'rim';
      if (each.dataset.pose !== pose) each.dataset.pose = pose;
    });
  }

  private paintDial(at: { x: number; y: number; z: number }, near: number, face: number) {
    const { layout, hub } = this;
    if (hub !== null) {
      const s = at.z / layout.near;
      // (Halfway between two records the label is off the screen: there it changes sides, and its colour.)
      const on = this.beside(shortTurn(0, this.place * MODULE_STEP + this.ring.angle) / MODULE_STEP, at.z);
      hub.style.transform = `translate(${(at.x + on.x - layout.dial).toFixed(2)}px, ${(at.y + on.y - layout.dial).toFixed(2)}px) scale(${(s * Math.max(0.02, face)).toFixed(4)}, ${s.toFixed(4)})`;
    }
    const turned = this.dial.angle;

    const scale = at.z / layout.near;
    const shown = clamp01((near - GONE) / (WHOLE - GONE));
    if (this.head !== null) {
      // A place's head is the record's rim seen from inside: it goes where the record goes.
      const { style } = this.head;
      style.visibility = near < GONE ? 'hidden' : 'visible';
      style.willChange = near === 1 ? '' : 'transform';
      style.opacity = near === 1 ? '' : String(Math.round(shown * 8) / 8);
      style.transformOrigin = `${layout.ox}px ${layout.oy}px`;
      style.transform = near === 1 ? '' : `translate(${(at.x - layout.ox).toFixed(2)}px, ${(at.y - layout.oy).toFixed(2)}px) scale(${scale.toFixed(5)})`;
    }
    // Two pages at most are in sight while the dial turns. They meet at a seam that runs out from the middle of the record
    // and sweeps across faster than the pages themselves turn, so at either end the page that stays is whole.
    const along = Math.min((this.dial.ends ?? 1) - 1, Math.max(0, -turned / PART_STEP));
    const under = Math.floor(along + 0.0001);
    const seam = SEAM * (1 - 2 * (along - under));
    for (const [page, part] of this.pages) {
      const a = part * PART_STEP + turned;
      const resting = near === 1 && Math.abs(a) < 0.0005;
      if (near < 0.05 || (part !== under && part !== under + 1) || (part === under + 1 && Math.abs(a) >= PART_STEP - 0.0005)) {
        page.style.visibility = 'hidden';
        // Off to the side, not taken away: a room on it plays on, and a card's video sees its card is gone and takes its tile.
        page.style.transform = 'translateX(-300%)';
        continue;
      }
      page.style.visibility = 'visible';
      page.style.opacity = resting ? '' : String(Math.round(shown * 8) / 8);
      // At rest a page lies as a page does, with no transform: what it pins to the screen (a sheet) is pinned to the screen.
      if (resting) {
        page.style.transform = '';
        page.style.willChange = '';
        page.style.clipPath = '';
        page.style.zIndex = '';
      } else {
        page.style.willChange = 'transform';
        page.style.transformOrigin = `${layout.ox}px ${layout.oy}px`;
        page.style.transform = `translate(${(at.x - layout.ox).toFixed(2)}px, ${(at.y - layout.oy).toFixed(2)}px) rotate(${a.toFixed(5)}rad) scale(${scale.toFixed(5)})`;
        page.style.clipPath = part === under + 1 ? this.seamClip(seam - a) : '';
        page.style.zIndex = part === under + 1 ? '1' : '';
      }
    }
  }

  /** Everything to the right of a line from the record's middle at `angle` from straight up, in the page's own frame. */
  private seamClip(angle: number): string {
    const { ox, oy, h, w } = this.layout;
    const far = (h + w) * 2;
    const point = (x: number, y: number) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    return `polygon(${point(ox, oy)}, ${point(ox + Math.sin(angle) * far, oy - Math.cos(angle) * far)}, ${point(ox + far, oy - far)}, ${point(ox + far, oy)})`;
  }
}
