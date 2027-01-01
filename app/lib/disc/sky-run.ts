import { DYES, pixelFromHex, type Palette } from '../backdrops/engine';
import { goesByHand, SkyEar } from './sky-ear';
import type { Scene, SkyView } from './sky-scene';
import { recordAt, SKIES, sinkOf, skyAt, skyBeside, skyMove, type SkyAsk, type SkyKey } from './sky';

/**
 * The sky in motion (docs/disc.md, "The sky"), outside React as the record's engine is: its pictures, the hand that goes up into it,
 * and when it rests. It stands still with reduced motion (one settled picture), with the page out of sight, inside a place, and on a
 * battery that is nearly empty. A phone that cannot follow gets fewer pictures a second, then less in each.
 */
export type SkyCalls = {
  /** Went up (`true`) or came back down; told once it is on its way there. */
  onLook(up: boolean): void;
  onSky(key: SkyKey): void;
  /** Somebody went up while it was off. */
  onWanted(): void;
  /** Whether it hears the song now. */
  onHears(hears: boolean): void;
};
export type SkyPlayer = { element: HTMLMediaElement | null; playing: boolean };

const SLOP = 7;
/** A finger's way from the record into the sky, of the screen's height; and sideways, how far is far enough. */
const RISE = 0.34;
const FAR = 0.24;
const QUICK = 0.45;
/** Pictures a second: what it aims at, and what it goes down to where its own work takes longer than `DEAR` ms of each. */
const RATES = [30, 24, 15] as const;
const DEAR = 11;
const LOW_BATTERY = 0.2;
/** How far down from the record's highest point its neighbours' names are kept clear, CSS pixels. */
export const SMALL_NAMES = 46;

type Shown = { key: SkyKey; canvas: HTMLCanvasElement; scene: Scene | null; image: ImageData | null; pixels: Uint32Array; w: number; h: number; drawn: boolean };
type Grip = { id: number; x0: number; y0: number; x: number; y: number; from: number; over: boolean; doing: 'waiting' | 'raise' | 'lower' | 'side' | 'record'; trail: { at: number; v: number }[] };

const load = async (key: SkyKey): Promise<Scene> => {
  if (key === 'omega') return (await import('./sky-omega')).omegaScene();
  const site = await import('./sky-site');
  return key === 'starfield' ? site.starsScene() : key === 'mystify' ? site.linesScene() : site.inkScene();
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export class SkyRun {
  private ear = new SkyEar();
  private shown = new Map<SkyKey, Shown>();
  private key: SkyKey;
  private on: boolean;
  /** 0 on the record, 1 up in the sky; where it is going; sideways, in screens (-1: the next one is whole). */
  private look = 0;
  private lookTo = 0;
  private side = 0;
  private sideTo = 0;
  private grip: Grip | null = null;
  private frame = 0;
  /** Put away: whatever still comes in (a sky's code, the battery) wakes nothing. */
  private over = false;
  private last = 0;
  private drawnAt = 0;
  private palette: Palette = {};
  private ink = 0;
  private light = false;
  private lowBattery = false;
  private took = 0;
  private level = 0;
  private settledFor = 0;
  private beats = 0;
  private dirty = true;
  private told = false;
  private hears = false;
  private swallow = false;
  private passing = false;
  /** How fast a hand turns the record, where that is only seen from how far it has turned. */
  private pace = { turn: NaN, speed: 0 };
  /** While records go by it draws after the record's own engine, or it would be a picture behind it. */
  private after = false;
  private count = { from: 0, n: 0 };
  private off: (() => void)[] = [];

  constructor(
    private layer: HTMLElement,
    private root: HTMLElement,
    private ask: SkyAsk,
    private player: () => SkyPlayer,
    private calls: SkyCalls,
    private still: boolean,
    start: { key: SkyKey; on: boolean },
  ) {
    this.key = start.key;
    this.on = start.on;
    const hear = <K extends keyof HTMLElementEventMap>(name: K, heard: (event: HTMLElementEventMap[K]) => void) => {
      root.addEventListener(name, heard, { capture: true });
      this.off.push(() => root.removeEventListener(name, heard, { capture: true }));
    };
    hear('pointerdown', this.onDown);
    hear('pointermove', this.onMove);
    hear('pointerup', this.onUp);
    hear('pointercancel', this.onUp);
    hear('click', (event) => {
      if (!this.swallow || event.detail === 0) return;
      this.swallow = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    });
    const seen = () => {
      this.last = 0;
      this.wake();
    };
    document.addEventListener('visibilitychange', seen);
    this.off.push(() => document.removeEventListener('visibilitychange', seen));
    const size = new ResizeObserver(() => this.touch());
    size.observe(root);
    this.off.push(() => size.disconnect());
    void this.watchBattery();
    this.inks();
    this.write();
  }

  stop(): void {
    this.over = true;
    window.cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.off.forEach((each) => each());
    this.off = [];
    this.ear.stop();
    this.shown.forEach((each) => each.canvas.remove());
    this.shown.clear();
    delete this.root.dataset.sky;
    delete this.root.dataset.skyLook;
    this.root.style.removeProperty('--sky-look');
    this.root.style.removeProperty('--sky-sink');
  }

  // ------------------------------------------------------------------------------------------ what can be asked of it

  setSky(key: SkyKey, on: boolean): void {
    if (key === this.key && on === this.on) return;
    this.key = key;
    this.on = on;
    if (!on) this.lower();
    this.touch();
  }
  setStill(still: boolean): void {
    this.still = still;
    this.touch();
  }
  raise(): void {
    this.lookTo = 1;
    this.touch();
  }
  lower(): void {
    this.lookTo = 0;
    this.touch();
  }
  /** Sideways to the next one or the one before, as a finger would. */
  go(by: 1 | -1): void {
    if (this.sideTo !== 0) this.arrive();
    this.sideTo = -by;
    this.touch();
  }
  /** The colours are others now. */
  inks(): void {
    const read = window.getComputedStyle(this.root);
    const of = (name: string) => pixelFromHex(read.getPropertyValue(name));
    this.palette = Object.fromEntries(DYES.flatMap((name) => { const own = of(`--dye-${name}`); return own === null ? [] : [[name, own]]; }));
    this.light = document.documentElement.dataset.scheme === 'light';
    this.ink = of('--disc-dye') ?? this.palette.white ?? 0xffffffff;
    this.touch();
  }

  private touch(): void {
    this.dirty = true;
    this.wake();
  }

  // ------------------------------------------------------------------------------------------ the hand

  private sink(): number {
    const own = (key: SkyKey) => (SKIES[skyAt(key)].hole ? 0 : 1);
    const to = this.side === 0 ? this.key : skyBeside(this.key, this.side < 0 ? 1 : -1);
    const part = Math.abs(this.side);
    return sinkOf(this.ask.layout) * this.look * (own(this.key) * (1 - part) + own(to) * part);
  }

  private onDown = (event: PointerEvent) => {
    if (!event.isTrusted) return;
    this.swallow = false;
    if (this.grip !== null || this.ask.near > 0.02 || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (!(event.target instanceof Element) || event.target.closest('[data-disc-free]') !== null) return;
    const box = this.root.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    const { layout } = this.ask;
    const over = Math.hypot(x - layout.cx, y - layout.cy - this.sink()) <= layout.R;
    const up = this.lookTo === 1;
    // On the record it is the record's own; and where the record is the sky's hole it lies as it always does.
    if (over && (!up || SKIES[skyAt(this.key)].hole)) return;
    if (up) event.stopImmediatePropagation();
    if (this.sideTo !== 0) this.arrive();
    this.grip = { id: event.pointerId, x0: x, y0: y, x, y, from: this.look, over, doing: 'waiting', trail: [{ at: event.timeStamp, v: 0 }] };
  };

  private onMove = (event: PointerEvent) => {
    const { grip } = this;
    if (this.slides()) this.touch();
    if (!event.isTrusted || grip === null || event.pointerId !== grip.id) return;
    const box = this.root.getBoundingClientRect();
    [grip.x, grip.y] = [event.clientX - box.left, event.clientY - box.top];
    const [dx, dy] = [grip.x - grip.x0, grip.y - grip.y0];
    const up = this.lookTo === 1;
    if (up || grip.doing !== 'waiting') event.stopImmediatePropagation();
    if (grip.doing === 'waiting') {
      if (Math.hypot(dx, dy) < SLOP) return;
      const means = skyMove(up, grip.over, dx, dy);
      if (means === null) {
        this.grip = null;
        return;
      }
      grip.doing = means;
      this.swallow = true;
      if (means === 'raise') {
        // The record had taken hold of this finger too: it lets go.
        event.stopImmediatePropagation();
        this.root.dispatchEvent(new PointerEvent('pointercancel', { pointerId: grip.id, pointerType: event.pointerType }));
        if (!this.on) this.calls.onWanted();
      }
      if (means === 'record') this.pass('pointerdown', event, grip.x0 + box.left, grip.y0 + box.top);
      try {
        this.root.setPointerCapture(grip.id);
      } catch {
        // Already gone: its up was heard.
      }
    }
    const { h, w } = this.ask.layout;
    if (grip.doing === 'record') {
      this.pass('pointermove', event, event.clientX, event.clientY);
      return;
    }
    if (grip.doing === 'raise') this.look = clamp01(grip.from - dy / (h * RISE));
    if (grip.doing === 'lower') this.look = clamp01(grip.from - (grip.over ? Math.abs(dy) : Math.max(0, dy)) / (h * RISE));
    if (grip.doing === 'side') this.side = Math.min(1, Math.max(-1, dx / w));
    grip.trail.push({ at: event.timeStamp, v: grip.doing === 'side' ? this.side : this.look });
    while (grip.trail.length > 2 && event.timeStamp - grip.trail[0].at > 90) grip.trail.shift();
    this.touch();
  };

  private onUp = (event: PointerEvent) => {
    const { grip } = this;
    if (!event.isTrusted || grip === null || event.pointerId !== grip.id) return;
    this.grip = null;
    if (this.lookTo === 1 || grip.doing !== 'waiting') event.stopImmediatePropagation();
    const [first, last] = [grip.trail[0], grip.trail[grip.trail.length - 1]];
    const speed = event.type === 'pointercancel' || last.at - first.at < 8 || event.timeStamp - last.at > 90 ? 0 : ((last.v - first.v) / (last.at - first.at)) * 1000;
    if (grip.doing === 'record') this.pass(event.type === 'pointercancel' ? 'pointercancel' : 'pointerup', event, event.clientX, event.clientY);
    else if (grip.doing === 'side') this.sideTo = this.side < -FAR || speed < -QUICK * 2 ? -1 : this.side > FAR || speed > QUICK * 2 ? 1 : 0;
    else if (grip.doing === 'raise') this.lookTo = this.look > 0.3 || speed > QUICK * 2 ? 1 : 0;
    else if (grip.doing === 'lower') this.lookTo = this.look < 0.7 || speed < -QUICK * 2 ? 0 : 1;
    // A tap on the edge that looks out at the foot: the record again.
    else if (this.lookTo === 1 && grip.over && event.type !== 'pointercancel') this.lookTo = 0;
    this.touch();
  };

  /** A finger on the sunk record's edge, handed to the record where it would be if it had not sunk. */
  private pass(type: string, event: PointerEvent, clientX: number, clientY: number): void {
    this.passing = type === 'pointerdown' || type === 'pointermove';
    this.root.dispatchEvent(new PointerEvent(type, { pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary, button: 0, buttons: event.buttons, clientX, clientY: clientY - this.sink() }));
  }

  // ------------------------------------------------------------------------------------------ time

  private wake(): void {
    if (this.frame === 0 && !this.over) {
      this.last = 0;
      this.frame = window.requestAnimationFrame(this.step);
    }
  }

  private step = (now: number) => {
    this.frame = 0;
    const seconds = this.last === 0 ? 1 / 60 : Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const { near } = this.ask;
    const held = this.grip !== null && this.grip.doing !== 'waiting' && this.grip.doing !== 'record';
    if (!held) {
      const ease = this.still ? 1 : 1 - Math.exp(-seconds * 13);
      this.look += (this.lookTo - this.look) * ease;
      if (Math.abs(this.lookTo - this.look) < 0.004) this.look = this.lookTo;
      this.side += (this.sideTo - this.side) * ease;
      if (this.sideTo !== 0 && Math.abs(this.sideTo - this.side) < 0.01) this.arrive();
      else if (Math.abs(this.side - this.sideTo) < 0.002) this.side = this.sideTo;
    }
    // Inside a place the record is gone, and the sky with it: coming back, one comes back to the record.
    if (near > 0.98 && this.lookTo === 1 && !held) this.look = this.lookTo = 0;
    if (this.told !== (this.lookTo === 1)) {
      this.told = this.lookTo === 1;
      this.calls.onLook(this.told);
    }
    const slides = this.slides();
    const moving = held || slides || this.look !== this.lookTo || this.side !== this.sideTo;
    const { turn } = this.ask;
    const quick = Number.isNaN(this.pace.turn) ? 0 : (turn - this.pace.turn) / seconds;
    this.pace = { turn, speed: this.pace.speed + (quick - this.pace.speed) * Math.min(1, seconds * 22) };
    this.write();

    const rests = !this.on || document.hidden || near > 0.98;
    const idle = this.still || this.lowBattery;
    const between = near > 0.001 && near < 0.98;
    if (!rests) {
      const rate = RATES[this.level];
      const due = this.drawnAt === 0 || now - this.drawnAt >= 1000 / rate - 5;
      // (While a hand or the way in moves it, every picture counts.)
      if (idle ? this.dirty || moving || between || this.waits() : due || between || moving) {
        const since = this.drawnAt === 0 ? 1 / 30 : Math.min(0.1, (now - this.drawnAt) / 1000);
        this.drawnAt = now;
        this.paint(since, idle);
        this.dirty = false;
      }
    } else this.drawnAt = 0;
    this.layer.hidden = !this.on || near > 0.98;
    // Off or at rest it asks for no frames of its own, but it has to see the record come back from a place.
    if (this.over || this.frame !== 0) return;
    if (slides && !this.after) {
      // (Asked for once the engine has asked for its own: from here on it comes second.)
      this.after = true;
      this.frame = -1;
      window.setTimeout(() => {
        if (!this.over) this.frame = window.requestAnimationFrame(this.step);
      }, 0);
      return;
    }
    this.after = slides;
    if (moving || (this.on && !document.hidden && (!idle || between || this.waits()))) this.frame = window.requestAnimationFrame(this.step);
  };

  /** One place's record goes and the next comes. */
  private slides(): boolean {
    const { records } = this.ask;
    return records.length > 1 || records[0].x !== 0 || records[0].y !== 0;
  }

  /** A sky whose code is still on its way, or whose still picture has not been made. */
  private waits(): boolean {
    return !(this.shown.get(this.key)?.drawn ?? false);
  }

  /** The one that came in from the side is the one now. */
  private arrive(): void {
    if (this.sideTo === 0) return;
    this.key = skyBeside(this.key, this.sideTo < 0 ? 1 : -1);
    this.side = this.sideTo = 0;
    this.dirty = true;
    this.calls.onSky(this.key);
  }

  private write(): void {
    const { root } = this;
    const word = this.look === 0 ? 'down' : this.look === 1 ? 'up' : 'between';
    const key = this.on ? this.key : 'off';
    if (root.dataset.sky !== key) root.dataset.sky = key;
    if (root.dataset.skyLook !== word) root.dataset.skyLook = word;
    const set = (name: string, value: string) => {
      if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
    };
    set('--sky-look', this.look.toFixed(3));
    set('--sky-sink', `${this.sink().toFixed(1)}px`);
  }

  // ------------------------------------------------------------------------------------------ the picture

  private have(key: SkyKey): Shown {
    const had = this.shown.get(key);
    if (had !== undefined) return had;
    const canvas = document.createElement('canvas');
    this.layer.append(canvas);
    const made: Shown = { key, canvas, scene: null, image: null, pixels: new Uint32Array(0), w: 0, h: 0, drawn: false };
    this.shown.set(key, made);
    void load(key).then(
      (scene) => {
        made.scene = scene;
        this.touch();
      },
      () => this.shown.delete(key),
    );
    return made;
  }

  private paint(seconds: number, idle: boolean): void {
    const { layout } = this.ask;
    const began = performance.now();
    const { element, playing } = this.player();
    const speed = this.ask.speed ?? this.pace.speed;
    // (`scratch.ts` has the song, or the video: the record's picture says so.)
    const scratched = !idle && goesByHand(this.root.dataset.scratch, playing);
    const heard = scratched ? this.ear.byHand(speed, seconds) : this.ear.listen(idle ? null : element, playing && !idle, seconds);
    if (heard.struck) this.beats += 1;
    if (heard.hears !== this.hears) {
      this.hears = heard.hears;
      this.calls.onHears(heard.hears);
    }
    const beside = this.side === 0 ? null : skyBeside(this.key, this.side < 0 ? 1 : -1);
    for (const [key, each] of this.shown) if (key !== this.key && key !== beside) { each.canvas.remove(); this.shown.delete(key); }
    const sink = this.sink();
    const at = recordAt(this.ask);
    // (So far past the record's highest point the small names reach, and the sky is softly back below them.)
    const top = layout.cy - layout.R;
    const below = this.ask.beside ? SMALL_NAMES : 0;
    const records = this.ask.records.map((each) => ({ x: at.x + each.x, y: at.y + each.y + sink }));
    for (const key of beside === null ? [this.key] : [this.key, beside]) {
      const one = this.have(key);
      const across = this.side + (key === this.key ? 0 : this.side < 0 ? 1 : -1);
      one.canvas.style.transform = across === 0 ? '' : `translateX(${(across * layout.w).toFixed(1)}px)`;
      // (OMEGA's hole is OPEN itself and goes with it; the others' world stays, and the records go by before it.)
      const { x, y } = SKIES[skyAt(key)].hole ? records[0] : { x: at.x, y: at.y + sink };
      if (one.scene === null) continue;
      const cell = one.scene.cell;
      const [w, h] = [Math.ceil(layout.w / cell), Math.ceil(layout.h / cell)];
      if (one.w !== w || one.h !== h) {
        Object.assign(one.canvas, { width: w, height: h });
        Object.assign(one.canvas.style, { width: `${w * cell}px`, height: `${h * cell}px` });
        [one.w, one.h, one.drawn] = [w, h, false];
        one.image = new ImageData(w, h);
        one.pixels = new Uint32Array(one.image.data.buffer);
      }
      const view: SkyView = {
        w: layout.w, h: layout.h, x, y, R: at.R, hub: at.hub, records, deckR: layout.R, deckHub: layout.hub, look: this.look, near: clamp01(this.ask.near), turn: this.ask.turn, speed: this.passing || this.grip === null ? speed : 0,
        light: this.light, ink: this.ink, palette: this.palette, share: [1, 0.8, 0.5][this.level],
        words: layout.sideways ? { x0: 0, y0: 0, x1: layout.cx - layout.R, y1: layout.h, name: layout.h, small: layout.h } : { x0: 0, y0: 0, x1: layout.w, y1: top + below, name: top - layout.nameHeight - 8, small: below === 0 ? layout.h : top - 14 },
      };
      if (idle) {
        // One settled picture: what it does unseen first is done once.
        if (!one.drawn) for (let run = 0; run < Math.round(one.scene.settles * 30); run += 1) one.scene.draw(one.pixels, w, h, view, heard, 1 / 30);
        one.scene.draw(one.pixels, w, h, view, heard, 0);
      } else one.scene.draw(one.pixels, w, h, view, heard, seconds);
      if (one.image !== null) one.canvas.getContext('2d')?.putImageData(one.image, 0, 0);
      one.drawn = true;
    }
    this.measure(performance.now() - began, beside !== null || this.look !== this.lookTo || this.ask.near > 0, idle);
  }

  /** What a picture costs, and a step down where it costs too much. (Never back up: a phone that has grown warm stays so.) */
  private measure(ms: number, moving: boolean, idle: boolean): void {
    if (moving || idle) return;
    this.took = this.took === 0 ? ms : this.took * 0.94 + ms * 0.06;
    this.settledFor += 1;
    if (this.took > DEAR && this.settledFor > 45 && this.level < RATES.length - 1) {
      this.level += 1;
      this.took = this.settledFor = 0;
    }
    this.count.n += 1;
    const now = performance.now();
    if (now - this.count.from > 1000) {
      // (For the drives.)
      this.layer.dataset.skyMs = this.took.toFixed(2);
      this.layer.dataset.skyFps = String(Math.round((this.count.n * 1000) / (now - this.count.from)));
      this.layer.dataset.skyLevel = String(this.level);
      this.layer.dataset.skyBeats = String(this.beats);
      this.count = { from: now, n: 0 };
    }
  }

  private async watchBattery(): Promise<void> {
    type Battery = EventTarget & { level: number; charging: boolean };
    const ask = (navigator as Navigator & { getBattery?: () => Promise<Battery> }).getBattery;
    if (ask === undefined) return;
    try {
      const battery = await ask.call(navigator);
      if (this.over) return;
      const look = () => {
        this.lowBattery = battery.level <= LOW_BATTERY && !battery.charging;
        this.touch();
      };
      for (const name of ['levelchange', 'chargingchange']) {
        battery.addEventListener(name, look);
        this.off.push(() => battery.removeEventListener(name, look));
      }
      look();
    } catch {
      // It does not say: then it is not asked.
    }
  }

  /** The record moves, comes near or comes back: a sky at rest looks again. */
  nudge(): void {
    this.touch();
  }
}
