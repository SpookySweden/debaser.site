/**
 * HEARTH's five ways to see what a galaxy IS (the key I; `hearth-ways.ts` colours them, `hearth-live.ts` keeps their maps), on OMEGA's picture. From outside the whole picture is
 * theirs, and no light is worked out under them (as WEIGHT, `../seeing/weigh.ts`); nearer, today's picture in the layer beside it (`LENS_UNDER`) comes in its place, evenly,
 * by as much as HEARTH itself gives way to today's body.
 */
import type { Values } from '../knobs';
import { SEEING, type LensId } from '../seeing/layers';
import { formIn } from '../cyclical/form-look';
import { glowIn } from '../cyclical/glow';
import { END } from '../cyclical/sun-fate';
import { unitOf } from '../cyclical/hearth-map';
import type { AddBodies } from './draw-added';
import { drawnBy, drawnLast, scratch } from './draw-lists';
import { shareOf } from './draw-marks';
import { HEARTH } from './hearth';
import { drawLens, lensShare, nothingIn } from './hearth-live';
import type { Seeing, Sealed } from './hearth-ways';
import { gasOnly, waveOf } from './portrait';
import { coreOf } from './skydial';
import { num, type StarState } from './state';
import { sunHere } from './sun-now';
import { MOST_HOLES } from './universe';
import { galaxyCameraOf } from './whereabouts';

type Kind = 'dwarf' | 'spiral' | 'giant';
const kindOf = (portrait: StarState['portrait']): Kind | undefined => (portrait?.field as { readonly kind?: Kind } | undefined)?.kind;
/** The age at which its suns are as old as they get (`draw-behind.ts`). */
const RED_AGE = 0.85;
/** How much of a galaxy is seen whole from here, 0 to 1 (0 too where HEARTH has none to show: off, STARFIELDPLUS's own, before its first suns). */
export function wholeFrom(state: StarState, values: Values): number {
  const { portrait } = state;
  const kind = kindOf(portrait);
  if (!HEARTH.on || !state.features.omega || portrait === null || kind === undefined || state.rushing || values.starless === true) return 0;
  const wave = waveOf(state.outer.p);
  if (wave < 1e-6 || gasOnly(Math.round(num(values, 'systems')), coreOf(state.systems), state.age)) return 0;
  return lensShare(kind, galaxyCameraOf(state), portrait.radius, wave);
}
/** The holes there are, the great one first: as many as BLACK HOLES lets be seen. */
function holesOf(state: StarState, values: Values): Sealed[] {
  const portrait = state.portrait;
  if (portrait === null || Math.round(num(values, 'holes')) <= 0) return [];
  const unit = unitOf(kindOf(portrait) ?? 'spiral', portrait.radius);
  const great = state.holes.find((hole) => hole.giant === true);
  const others = state.holes.filter((hole) => hole.giant !== true).slice(0, Math.round((MOST_HOLES * num(values, 'holes')) / 100));
  // (What a hole weighs goes as its own radius does.)
  const most = great?.r ?? Math.max(1e-6, ...others.map((hole) => hole.r));
  return [...(great === undefined ? [] : [great]), ...others].map((hole) => ({ x: hole.x / unit, y: hole.y / unit, z: hole.z / unit, weight: hole.r / most, great: hole === great }));
}
/** The suns that went dark whole, each where it stood: a hole too small for a ring. */
function shutOf(state: StarState): Sealed[] {
  const portrait = state.portrait;
  if (portrait === null) return [];
  const unit = unitOf(kindOf(portrait) ?? 'spiral', portrait.radius);
  const out: Sealed[] = [];
  for (let k = 0; k < state.systems.length; k += 1) {
    const now = sunHere(state, k);
    if (now === null || now.state !== 'gone' || now.end !== END.dark) continue;
    const { x, y, z } = state.systems[k];
    out.push({ x: x / unit, y: y / unit, z: z / unit, weight: 0, great: false });
  }
  return out;
}
/** The way a galaxy is seen in has nothing to show of this one. */
export const seesNothing = (state: StarState, values: Values, way: Seeing): boolean => nothingIn(way, kindOf(state.portrait) ?? 'spiral', glowIn(values)?.gas ?? shareOf(values, 'gasShare'), shareOf(values, 'youngShare'), way === 'sealed' ? holesOf(state, values).length : 1);

/** `k` parts of 256 of `b`, the rest of `a`. */
const blend = (a: number, b: number, k: number): number => (0xff000000 | ((((a & 0xff00ff) * (256 - k) + (b & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((a & 0xff00) * (256 - k) + (b & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
let own = new Uint32Array(0);
/** The lens over the picture so far, `by` of it (1: nothing is left of what is under). */
export function lensOver(f: AddBodies, lens: LensId, by: number): void {
  const { state, values, pixels, w, h, gcam, palette, farGround, still } = f;
  const { portrait } = state;
  if (portrait === null) return;
  if (own.length !== w * h) own = new Uint32Array(w * h);
  const at = by >= 1 ? pixels : own;
  drawLens(state, portrait, gcam, at, w, h, { wave: 1, palette, still, ground: farGround, age: (state.age ?? 0) / RED_AGE, gas: shareOf(values, 'gasShare'), young: shareOf(values, 'youngShare'), way: lens, mist: glowIn(values), form: formIn(values) }, by, lens === 'sealed' ? holesOf(state, values) : [], lens === 'sealed' ? shutOf(state) : []);
  if (by >= 1) {
    // (The hover, the clicks and the meters read what was listed, whatever it is seen through.)
    drawnBy.is = state;
    drawnLast.is = f.drawn;
    state.systemsInView = f.systemsInView;
    state.bodiesInView = f.bodiesInView;
    return;
  }
  // (A hole lets no light by, in any way of seeing: over its dark the lens comes last.)
  for (let n = 0; n < f.drawn; n += 1) {
    if (scratch.kind[n] < 3) continue;
    const [X, Y, r] = [scratch.sx[n], scratch.sy[n], scratch.rad[n]];
    if (r < 1) continue;
    const late = Math.round(256 * by * by * by);
    for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Y + r); y += 1) for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, X + r); x += 1) {
      if ((x + 0.5 - X) * (x + 0.5 - X) + (y + 0.5 - Y) * (y + 0.5 - Y) > r * r) continue;
      const i = y * w + x;
      own[i] = blend(pixels[i] || farGround, own[i] || farGround, Math.min(256, Math.round((256 * late) / Math.max(1, 256 * by))));
    }
  }
  const k = Math.round(256 * by);
  for (let i = 0; i < pixels.length; i += 1) {
    if (pixels[i] === own[i]) continue;
    pixels[i] = blend(pixels[i] || farGround, own[i] || farGround, k);
  }
}
/** The lens this picture is drawn in and how much of it there is; from outside no light is worked out for the rest. (`SEEING.layer` is put back by `sim.ts`.) */
export function lensNow(state: StarState, values: Values): { readonly lens: LensId; readonly by: number } | null {
  const { lens } = SEEING;
  if (lens === null) return null;
  const by = wholeFrom(state, values);
  return by > 0 ? { lens, by } : null;
}
