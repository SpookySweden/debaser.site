/**
 * THE PATCH BRAIN's total, the plain way (built and proved on 1 January 2027; LEAGUEBOT's first line uses it). It knows
 * nothing of any game: a row is (place, grade, a, b, games, wins of a) with a < b, and it answers "how often does a beat
 * b, and how sure". Pure: no files, no clock.
 *
 * - Every strength is a guess with a width. Games narrow the width; a new patch widens it a little, more when the thing
 *   was changed, and a strengthened thing starts the patch a little higher. So old games keep counting by as much as they
 *   still hold, and never count for more than a fixed number of new ones.
 * - Three rungs: the thing (S), what this grade adds (R), what this pair adds beyond the two alone (D). A rung with few
 *   games leans on the one below it.
 * - Each rung is a weighted average of rates. Nothing is solved together, nothing is fitted or trained (the counts it reads
 *   may only be averaged and weighed).
 */

export type Rows = {
  len: number;
  place: ArrayLike<number>;
  grade: ArrayLike<number>;
  /** Places of the two things in the brain, a < b. */
  a: ArrayLike<number>;
  b: ArrayLike<number>;
  /** Games, and how many of them `a` won. */
  n: ArrayLike<number>;
  w: ArrayLike<number>;
};

/** The starting widths, how they grow between patches, and where a changed thing is expected to move (all in logits). */
export type Weights = {
  S0: number;
  Sq: number;
  Sc: number;
  up: number;
  down: number;
  R0: number;
  Rq: number;
  D0: number;
  Dq: number;
  Dc: number;
  season: number;
};

export type Said = { x: number; v: number; p: number };

const sig = (x: number) => 1 / (1 + Math.exp(-x));
const logit = (x: number) => Math.log(x / (1 - x));

/** A guess `i` takes in one more reading `x` of variance `v`. */
function mix(mean: Float64Array, width: Float64Array, i: number, x: number, v: number): void {
  const g = width[i] / (width[i] + v);
  mean[i] += g * (x - mean[i]);
  width[i] *= 1 - g;
}

export class Plain {
  readonly things: number;
  readonly places: number;
  readonly grades: number;
  readonly weights: Weights;
  readonly S: Float64Array;
  readonly Sv: Float64Array;
  readonly R: Float64Array;
  readonly Rv: Float64Array;
  readonly D: Float64Array;
  readonly Dv: Float64Array;

  constructor(things: number, places: number, grades: number, weights: Weights) {
    this.things = things;
    this.places = places;
    this.grades = grades;
    this.weights = weights;
    this.S = new Float64Array(places * things);
    this.Sv = new Float64Array(places * things).fill(weights.S0);
    this.R = new Float64Array(places * things * grades);
    this.Rv = new Float64Array(places * things * grades).fill(weights.R0);
    this.D = new Float64Array(places * things * things);
    this.Dv = new Float64Array(places * things * things).fill(weights.D0);
  }

  /** A new patch begins. `change`: thing -> way (+1 stronger, -1 weaker, 0 changed either way). */
  turn(change: ReadonlyMap<number, number> = new Map(), season = false): void {
    const p = this.weights;
    const C = this.things;
    const f = season ? p.season : 1;
    for (let r = 0; r < this.places; r++) {
      for (let a = 0; a < C; a++) {
        const i = r * C + a;
        const c = change.get(a);
        this.Sv[i] = Math.min(p.S0, this.Sv[i] + f * p.Sq + (c !== undefined ? p.Sc : 0));
        if (c !== undefined && c > 0) this.S[i] += p.up * c;
        else if (c !== undefined && c < 0) this.S[i] += p.down * -c;
      }
    }
    for (let i = 0; i < this.Rv.length; i++) this.Rv[i] = Math.min(p.R0, this.Rv[i] + f * p.Rq);
    for (let r = 0; r < this.places; r++) {
      for (let a = 0; a < C; a++) {
        for (let b = a + 1; b < C; b++) {
          const i = (r * C + a) * C + b;
          const changed = (change.has(a) ? 1 : 0) + (change.has(b) ? 1 : 0);
          this.Dv[i] = Math.min(p.D0, this.Dv[i] + f * p.Dq + changed * p.Dc);
        }
      }
    }
  }

  /** Takes in the games of the patch that is running: a thing's own average, then its grade's part, then the pair's. */
  learn(rows: Rows): void {
    const C = this.things;
    const G = this.grades;
    const { place, grade, a, b, n, w, len } = rows;
    const { S, Sv, R, Rv, D, Dv } = this;
    const nR = new Float64Array(R.length);
    const wR = new Float64Array(R.length);
    for (let k = 0; k < len; k++) {
      if (!n[k]) continue;
      const x = (place[k] * C + a[k]) * G + grade[k];
      const y = (place[k] * C + b[k]) * G + grade[k];
      nR[x] += n[k];
      wR[x] += w[k];
      nR[y] += n[k];
      wR[y] += n[k] - w[k];
    }
    for (let i = 0; i < S.length; i++) {
      let N = 0;
      let W = 0;
      for (let g = 0; g < G; g++) {
        N += nR[i * G + g];
        W += wR[i * G + g];
      }
      if (!N) continue;
      const q = (W + 1) / (N + 2);
      mix(S, Sv, i, logit(q), 1 / ((N + 2) * q * (1 - q)));
      for (let g = 0; g < G; g++) {
        const j = i * G + g;
        if (!nR[j]) continue;
        const r = (wR[j] + 1) / (nR[j] + 2);
        mix(R, Rv, j, logit(r) - S[i], 1 / ((nR[j] + 2) * r * (1 - r)));
      }
    }
    // What is left of each pair once the two things and their grades have spoken.
    const left = new Map<number, [number, number]>();
    for (let k = 0; k < len; k++) {
      if (!n[k]) continue;
      const x = place[k] * C + a[k];
      const y = place[k] * C + b[k];
      const d = x * C + b[k];
      const q = sig(S[x] + R[x * G + grade[k]] - S[y] - R[y * G + grade[k]] + D[d]);
      let h = left.get(d);
      if (!h) left.set(d, (h = [0, 0]));
      h[0] += n[k] * q * (1 - q);
      h[1] += w[k] - n[k] * q;
    }
    for (const [d, [h, e]] of left) mix(D, Dv, d, D[d] + e / h, 1 / h);
  }

  /** How often `a` beats `b` at one place and grade, with the width of the guess. `a` may be greater than `b`. */
  say(place: number, grade: number, a: number, b: number): Said {
    const flipped = a > b;
    if (flipped) [a, b] = [b, a];
    const C = this.things;
    const G = this.grades;
    const ia = place * C + a;
    const ib = place * C + b;
    const d = ia * C + b;
    const x = this.S[ia] + this.R[ia * G + grade] - this.S[ib] - this.R[ib * G + grade] + this.D[d];
    const v = this.Sv[ia] + this.Sv[ib] + this.Rv[ia * G + grade] + this.Rv[ib * G + grade] + this.Dv[d];
    return { x: flipped ? -x : x, v, p: sig(flipped ? -x : x) };
  }
}
