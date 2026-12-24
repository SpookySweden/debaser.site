/**
 * GL2b, how a galaxy meeting plays (GALAXY-LIFE sections 4.2 and 6.4; `thinkers/OMEGA-STRUCTURE/GALAXY-LIFE.md`).
 *
 * `stageAt(meeting, f, sep)`: which stage a meeting is in at share `f` of the cycle, and where its two hearts stand relative to
 * their rails. Pure geometry: nothing is drawn, kept or random, and inputs are never changed.
 *
 * THE FORMS. Before the turn (f 0.6, `WIDTH.turn`) a meeting is the 8-minute form of a 60-minute cycle; one that BEGINS at or
 * after the turn is the 4-minute form (section 6.4: nothing has time to swing apart and come back when all of it is falling
 * together). The form is chosen by `start`, as the count (Temp/cyclical/gl2/count.cjs, `fits`) chooses it.
 *   8 min: APPROACH 1:40, FIRST PASS 0:40, TAILS 1:40, SECOND PASS 0:30, ONE GALAXY 3:30 (section 4.2's coalescence 1:00, the
 *          hearts meet 0:50 and settling 1:40 are the one stage ONE GALAXY, whose inner steps belong to the drawing).
 *   4 min: APPROACH 1:00, FIRST PASS 0:30 (section 6.4's ONE PASS), ONE GALAXY 2:30. No TAILS and no SECOND PASS.
 * (CHOICE beyond the head: the 4-minute form's split is mine; the document gives only its stage names.)
 *
 * THE HEARTS. Both hearts lie on the line between their two rail positions. `sep` is the vector from heart i's rail position to
 * heart j's NOW (the caller reads it off the rails at `f`, default {x:1,y:0}); the hearts are drawn at
 *   heart i = rail i + offI,  offI = sep * pullI      heart j = rail j + offJ,  offJ = -sep * pullJ
 * where `closed = pullI + pullJ` is how much of the gap the hearts have closed: 0 on the rails, 1 on one point, over 1 when they
 * have swung past each other. The larger heart does the smaller share of the moving: half in a major meeting, a tenth in a minor
 * one (so the larger heart stays within 0.2 of its rail, in fractions of `sep`). From the end of the form `closed` is exactly
 * 1, so the two hearts are one point (and stay so while the rails keep the pair within reach).
 *
 * Where the code today differs from the document: a minor merger here has the same stages and times as a major one (the document
 * says half as long, no second pass); the count's `fits` rule gives a meeting only 8 or 4 minutes, so that is what is built.
 */
import { WIDTH } from './cosmology';

/** The minimal shape of a meeting; great.ts is being built beside this and may carry more. `larger` is which heart is the
 * bigger galaxy (0 = i, 1 = j), only read for a minor meeting; default 0. */
export type Meeting = { i: number; j: number; start: number; end: number; major: boolean; larger?: 0 | 1 };

export type StageName = 'APPROACH' | 'FIRST PASS' | 'TAILS' | 'SECOND PASS' | 'ONE GALAXY';
export type Vec = { x: number; y: number };

export const LONG_FORM = 8 / 60;
export const SHORT_FORM = 4 / 60;
/** How far the larger heart moves, as a share of the gap: half in a major meeting, a tenth in a minor. */
export const LARGER_SHARE = { major: 0.5, minor: 0.1 };

type Keyed = { name: StageName; length: number; /** `closed` at the end of the stage */ closed: number };
// Minutes of the form, then how far the hearts have closed their gap by each stage's end.
const LONG_STAGES: readonly Keyed[] = [
  { name: 'APPROACH', length: 100, closed: 0.55 },
  { name: 'FIRST PASS', length: 40, closed: 1.05 },
  { name: 'TAILS', length: 100, closed: 0.6 },
  { name: 'SECOND PASS', length: 30, closed: 1.04 },
  { name: 'ONE GALAXY', length: 210, closed: 1 },
];
const SHORT_STAGES: readonly Keyed[] = [
  { name: 'APPROACH', length: 60, closed: 0.6 },
  { name: 'FIRST PASS', length: 30, closed: 1.03 },
  { name: 'ONE GALAXY', length: 150, closed: 1 },
];

/** The form of a meeting: the 4-minute one when it begins at or after the turn. */
export function isShortForm(m: Pick<Meeting, 'start'>): boolean {
  return m.start >= WIDTH.turn;
}
/** The form's length in shares of the cycle. */
export function formLength(m: Pick<Meeting, 'start'>): number {
  return isShortForm(m) ? SHORT_FORM : LONG_FORM;
}
/** The stages in order with their lengths in shares of the cycle; the lengths add up to `formLength`. */
export function stageLengths(m: Pick<Meeting, 'start'>): { name: StageName; length: number }[] {
  const stages = isShortForm(m) ? SHORT_STAGES : LONG_STAGES;
  const total = stages.reduce((s, k) => s + k.length, 0);
  const form = formLength(m);
  return stages.map((k) => ({ name: k.name, length: (k.length / total) * form }));
}

export type StageNow = {
  /** null before the meeting begins. */
  stage: StageName | null;
  /** 0 to 1 through the stage (0 before the start, 1 from the form's end). */
  u: number;
  /** 0 to 1 through the whole form. */
  progress: number;
  /** How much of the gap between the rails the hearts have closed (0 on the rails, 1 one point, over 1 past each other). */
  closed: number;
  /** Heart i's offset from its rail position, and heart j's: pure geometry in the units of `sep`. */
  offI: Vec;
  offJ: Vec;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

/** The meeting at share `f` of the cycle. `sep`: heart i's rail position to heart j's at `f` (default one unit along x). */
export function stageAt(meeting: Meeting, f: number, sep: Vec = { x: 1, y: 0 }): StageNow {
  const sx = Number.isFinite(sep.x) ? sep.x : 0;
  const sy = Number.isFinite(sep.y) ? sep.y : 0;
  const at = (stage: StageName | null, u: number, progress: number, closed: number): StageNow => {
    const smaller = 1 - LARGER_SHARE[meeting.major ? 'major' : 'minor'];
    const largerIsJ = !meeting.major && meeting.larger === 1;
    const pullI = largerIsJ ? closed * smaller : closed * (1 - smaller);
    const pullJ = closed - pullI;
    return { stage, u, progress, closed, offI: { x: sx * pullI, y: sy * pullI }, offJ: { x: -sx * pullJ, y: -sy * pullJ } };
  };
  if (!Number.isFinite(f) || !(f > meeting.start)) return at(null, 0, 0, 0);
  const stages = isShortForm(meeting) ? SHORT_STAGES : LONG_STAGES;
  const total = stages.reduce((s, k) => s + k.length, 0);
  const t = Math.min(1, (f - meeting.start) / formLength(meeting)) * total;
  let from = 0;
  let closedFrom = 0;
  for (let k = 0; k < stages.length; k += 1) {
    const st = stages[k];
    const last = k === stages.length - 1;
    if (t < from + st.length || last) {
      const u = Math.min(1, Math.max(0, (t - from) / st.length));
      return at(st.name, u, t / total, closedFrom + (st.closed - closedFrom) * smooth(u));
    }
    from += st.length;
    closedFrom = st.closed;
  }
  return at('ONE GALAXY', 1, 1, 1);
}
