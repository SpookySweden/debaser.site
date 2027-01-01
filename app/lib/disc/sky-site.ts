import { pixel, type Box, type Engine, type EngineEnv, type Palette } from '../backdrops/engine';
import { FLUID_DEF } from '../backdrops/fluid/def';
import { fluidEngine, splat } from '../backdrops/fluid/sim';
import type { Values } from '../backdrops/knobs';
import { MYSTIFY_DEF } from '../backdrops/mystify/def';
import { mystifyEngine } from '../backdrops/mystify/sim';
import { STARFIELD_DEF } from '../backdrops/starfield/def';
import { starfieldEngine } from '../backdrops/starfield/sim';
import type { Heard } from './sky-ear';
import { grain, luma, type Scene, type SkyView } from './sky-scene';

/**
 * Three of the site's own backgrounds on a phone (docs/disc.md, "The sky"): STARFIELD, MYSTIFY and FLUID as they are
 * (`app/lib/backdrops/`), their knobs turned by the song and by the hand on the record instead of by a settings window. The record is
 * solid to them: lines bounce off it, water goes round it, stars come out of its middle.
 */
type Part<State> = {
  engine: Engine<State>;
  base: Values;
  cell: number;
  /** How many steps of theirs one picture may be at most. */
  knobs(view: SkyView, heard: Heard, base: Values): Values;
  /** What the hand and the beat do to its world, before a step. */
  stir?(state: State, view: SkyView, heard: Heard, turned: number, seconds: number, cell: number): void;
};

/** The record as the boxes these worlds know: strips two cells high, a cell inside its edge. */
function discBoxes(view: SkyView, cell: number, w: number, h: number): Box[] {
  const [x, y, R] = [view.x / cell, view.y / cell, view.R / cell - 1];
  const boxes: Box[] = [];
  for (let y0 = Math.max(0, Math.floor(y - R)); y0 < Math.min(h, y + R); y0 += 2) {
    const off = Math.min(Math.abs(y0 - y), Math.abs(y0 + 2 - y));
    const half = Math.sqrt(Math.max(0, R * R - off * off));
    const box = { x0: Math.max(0, Math.floor(x - half)), y0, x1: Math.min(w, Math.ceil(x + half)), y1: Math.min(h, y0 + 2) };
    if (box.x1 > box.x0) boxes.push(box);
  }
  return boxes;
}

/** In light the sky is drawn in black alone, over the place's own colour: how bright a cell is says whether the dither lets it through. */
const BLACK = pixel(0, 0, 0);

class SiteScene<State> implements Scene {
  readonly cell: number;
  readonly settles: number;
  private state: State | null = null;
  private size = '';
  private env: EngineEnv = { w: 1, h: 1, pointer: null, solids: [], random: Math.random };
  private lay = '';
  private turned: number | null = null;
  private dyes: { from: Palette; ink: number; palette: Palette } | null = null;

  constructor(private part: Part<State>) {
    this.cell = part.cell;
    this.settles = part.engine.stillSteps / 30;
  }

  draw(pixels: Uint32Array, w: number, h: number, view: SkyView, heard: Heard, seconds: number): void {
    const { part, env, cell } = this;
    // (Where the record lies changes only while it sinks: these worlds tell a move by a new list.)
    const lay = [view.x, view.y, view.R].map((each) => Math.round(each / cell)).join();
    if (lay !== this.lay) {
      this.lay = lay;
      env.solids = discBoxes(view, cell, w, h);
    }
    const values = part.knobs(view, heard, part.base);
    if (this.state === null || this.size !== `${w}x${h}`) {
      this.size = `${w}x${h}`;
      [env.w, env.h] = [w, h];
      this.state = part.engine.init(env, values);
    }
    const turned = this.turned === null ? 0 : view.turn - this.turned;
    this.turned = view.turn;
    if (seconds > 0) {
      part.stir?.(this.state, view, heard, Math.max(-0.5, Math.min(0.5, turned)), seconds, cell);
      // Their step is a thirtieth of a second, stretched: one a picture, however many pictures there are.
      part.engine.step(this.state, { ...values, time: Math.min(3, seconds * 30) }, env);
    }
    part.engine.render(this.state, values, pixels, this.palette(view), env);
    this.finish(pixels, w, h, view);
  }

  /** The site's dyes with the place's own colour among them. */
  private palette(view: SkyView): Palette {
    if (this.dyes === null || this.dyes.from !== view.palette || this.dyes.ink !== view.ink)
      this.dyes = { from: view.palette, ink: view.ink, palette: { ...view.palette, daffodil: view.ink, 'brilliant-pink': view.ink } };
    return this.dyes.palette;
  }

  private finish(pixels: Uint32Array, w: number, h: number, view: SkyView): void {
    const { cell } = this;
    const words = view.words === null || view.look >= 1 ? null : { x0: view.words.x0 / cell, x1: view.words.x1 / cell, y0: view.words.y0 / cell, y1: view.words.y1 / cell, name: view.words.name / cell, small: view.words.small / cell };
    const calm = 0.7 * (1 - view.look);
    // In light the words and the sky are both black: nothing of it behind the small ones, little behind the name.
    const [clear, little] = [1 - view.look, 0.86 * (1 - view.look)];
    // The record is not painted over: a cell it has any part of is left out. (Worked out row by row; a clip path would have the whole screen painted anew.)
    const R = view.R / cell;
    for (let y = 0; y < h; y += 1) {
      for (const each of view.records) {
        const off = Math.max(0, Math.abs(y + 0.5 - each.y / cell) - 0.5);
        const half = off < R ? Math.sqrt(R * R - off * off) : -1;
        const [from, to] = [Math.max(0, Math.floor(each.x / cell - half)), Math.min(w, Math.ceil(each.x / cell + half))];
        if (half > 0 && to > from) pixels.fill(0, y * w + from, y * w + to);
      }
      // (Softly out of it: a line across the sky would be seen.)
      const inWords = words === null ? 0 : Math.min(1, (y - words.y0) * 0.12 + 1, Math.max(0, (words.y1 + 4 - y) / 8));
      for (let x = 0; x < w; x += 1) {
        const n = y * w + x;
        const was = pixels[n];
        if (was === 0) continue;
        const read = words !== null && x >= words.x0 && x < words.x1 ? inWords * (view.light ? (y < words.name || y >= words.small ? clear : little) : calm) : 0;
        if (view.light) pixels[n] = luma(was) * (1 - read) > 0.05 + grain(x, y) * 0.5 ? BLACK : 0;
        else if (read > 0) {
          const k = 1 - read;
          pixels[n] = pixel(Math.round((was & 255) * k), Math.round(((was >>> 8) & 255) * k), Math.round(((was >>> 16) & 255) * k));
        }
      }
    }
  }
}

const STARS: Part<ReturnType<typeof starfieldEngine.init>> = {
  engine: starfieldEngine,
  base: { ...STARFIELD_DEF.defaults, touch: 'off', twinkle: 10, spread: 100, colours: 'dyes' },
  cell: 3,
  knobs: (view, heard, base) => ({
    ...base,
    stars: Math.round(260 * view.share),
    speed: 9 + 44 * heard.loud + 26 * heard.beat,
    warp: Math.round(6 + 60 * heard.loud * heard.loud + 24 * heard.beat),
    size: 2 + (heard.bass > 0.55 ? 1 : 0),
    // The sky goes round with the record under the hand.
    spin: Math.max(-320, Math.min(320, (view.speed / 1.2) * 55)) + 4,
    originX: (view.x / view.w) * 200 - 100,
    originY: (Math.min(view.y, view.h * 1.05) / view.h) * 200 - 100,
  }),
};

const LINES: Part<ReturnType<typeof mystifyEngine.init>> = {
  engine: mystifyEngine,
  base: { ...MYSTIFY_DEF.defaults, solid: true, gap: 2 },
  cell: 3,
  knobs: (view, heard, base) => ({
    ...base,
    shapes: view.share > 0.6 ? 3 : 2,
    trails: Math.round((6 + 8 * heard.loud) * view.share),
    speed: 12 + 62 * heard.loud + 30 * heard.beat,
    line: heard.beat > 0.55 ? 3 : heard.bass > 0.5 ? 2 : 1,
    cycle: 20 + 70 * heard.loud,
  }),
  stir: (state, view, _heard, turned, _seconds, cell) => {
    if (turned === 0) return;
    // Dragged round with the record, the less the farther off.
    const [hx, hy, R] = [view.x / cell, view.y / cell, view.R / cell];
    for (const shape of state.shapes)
      for (let n = 0; n < shape.x.length; n += 1) {
        const [dx, dy] = [shape.x[n] - hx, shape.y[n] - hy];
        const by = turned * 0.8 * Math.min(1, R / Math.max(1, Math.hypot(dx, dy)));
        const [c, s] = [Math.cos(by), Math.sin(by)];
        [shape.x[n], shape.y[n]] = [hx + dx * c - dy * s, hy + dx * s + dy * c];
        [shape.vx[n], shape.vy[n]] = [shape.vx[n] * c - shape.vy[n] * s, shape.vx[n] * s + shape.vy[n] * c];
      }
  },
};

const INK: Part<ReturnType<typeof fluidEngine.init>> = {
  engine: fluidEngine,
  base: { ...FLUID_DEF.defaults, pointer: 'ignore', walls: true, splat: 4, cell: 7, fade: 94, dither: 70, steps: 4, thickness: 10 },
  cell: 7,
  knobs: (_view, heard, base) => ({ ...base, auto: heard.hears ? 26 : 45, push: 40 + 40 * heard.loud, swirl: 30 + 40 * heard.loud }),
  stir: (state, view, heard, turned, _seconds, cell) => {
    const [hx, hy, R] = [view.x / cell, view.y / cell, view.R / cell];
    const at = (angle: number, out: number) => [hx + Math.cos(angle) * (R + out), hy + Math.sin(angle) * (R + out)] as const;
    if (heard.struck) {
      // A drop off the record's edge, thrown outward as hard as the beat.
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const [x, y] = at(angle, 3);
      const force = 26 + 50 * heard.bass;
      state.turn = (state.turn + 1) % 3;
      splat(state, x, y, Math.cos(angle) * force, Math.sin(angle) * force, 3.4 + 3.6 * heard.bass, 1.1, state.turn);
    }
    if (Math.abs(turned) > 0.004)
      // The record's edge takes the water along.
      for (let k = -2; k <= 2; k += 1) {
        const angle = -Math.PI / 2 + k * 0.33;
        const [x, y] = at(angle, 2);
        splat(state, x, y, -Math.sin(angle) * turned * 90, Math.cos(angle) * turned * 90, 2.4, Math.min(0.12, Math.abs(turned) * 0.5), state.turn);
      }
  },
};

export const starsScene = (): Scene => new SiteScene(STARS);
export const linesScene = (): Scene => new SiteScene(LINES);
export const inkScene = (): Scene => new SiteScene(INK);
