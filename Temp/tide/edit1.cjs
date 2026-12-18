const fs = require('fs');
const p = 'app/lib/backdrops/cyclical/tide.ts';
let t = fs.readFileSync(p, 'utf8');
const rep = (a, b) => {
  const n = t.split(a).length - 1;
  if (n !== 1) throw new Error('count ' + n + ' for ' + a.slice(0, 60));
  t = t.split(a).join(b);
};

// ---- header comment pieces
rep(`stepped once by leapfrog and kept as keyframes. A pure module`, `stepped once by leapfrog and kept as keyframes (GL7b: at uneven moments, up to \`reliable\` and no further). A pure module`);
rep(`(\`TIDE.span\` radii over 32767, so 0.54 of a unit on a spiral; a star thrown past 14 radii is held at 14). 1,536 stars x 3 x 2
 * bytes x 40 keys = 369 kB a disc, 737 kB a pair: under the 1 MB. Beside it,`, `(\`TIDE.span\` radii over 32767, so 0.54 of a unit on a spiral; a star thrown past 14 radii is held at 14). 1,536 stars x 3 x 2
 * bytes x 40 keys = 369 kB a disc, 737 kB a pair (56 keys, 1.03 MB: the limit an event is 1.5 MB). Beside it,`);
rep(`remnant is made by the stars pulling back, which a test star never does). \`swingPath\` says when that begins (\`moments.reliable\`,
 * the moment the hearts come within a mean disc radius after the last pass); read the tide up to there and the merger rule's own
 * remnant after it. The visitor's pull is softened wider than the own well (\`TIDE.reach\`, a galaxy is not a point).`, `remnant is made by the stars pulling back, which a test star never does). \`swingPath\` says when that begins (\`moments.reliable\`,
 * the moment the hearts come within a mean disc radius after the last pass). THE MAKE STOPS THERE: no steps and no keys after it,
 * and \`tideAt\` and \`riderAt\` past it hold the last key; what happens after is THE FOLD's (\`foldStart\` hands over). The softening
 * rule is \`TIDE.ownSoft\` / \`TIDE.visitorSoft\` below.
 *
 * THE KEYS. Not even: \`keyPlan\` puts them where a thrown star's path bends. Round each pass, from half an outer turn before to
 * half after, one every twelfth of an outer turn; three for the approach; the rest between the passes and from the last pass to
 * \`reliable\` (the last key IS \`reliable\`). The tide carries its key moments (\`tide.f\`, shares of the event).`);
rep(`STEPS. Each ring takes its own step (stars never feel each other, so nothing ties them): \`TIDE.perOrbit\` steps to one of its
 * own turns, rounded up to a whole number a key interval can share (a multiple of 74, so a run with twice the keys has the
 * same steps and the same bytes at the shared keys). Inner rings turn about 9.5 times as fast as the outer.`, `STEPS. Each ring takes its own step size, per stretch between two keys (stars never feel each other, so nothing ties them):
 * \`TIDE.perOrbit\` steps to one of its own turns, at least \`TIDE.least\` over the event and \`TIDE.leastBetween\` a stretch, and an even
 * number a stretch (so a run with twice the keys, \`refinePlan\`, halves each stretch and has the same steps and the same bytes at
 * the shared keys). Inner rings turn about 9.5 times as fast as the outer.`);

// ---- constants
rep(`  /** The fewest steps any ring takes (the pass lasts only about a sixth of an outer turn, and must be stepped finely). */
  least: 780,
  /** Keyframes, both ends included. */
  keys: 38,
  /** The softening, as a share of a disc's own radius (7.1 gives none; this is an estimate). */
  soft: 0.1,
  /** The softening of a heavy point as a VISITOR, as a share of its disc's radius: a galaxy's pull on a star it passes through is not
   * a point's (a point of 0.1 R flings every star of a disc it sinks into out to 8 radii); the own well (\`soft\`) stays 0.1. */
  reach: 0.5,`, `  /** The fewest steps a ring takes over a whole event (the pass lasts only about a sixth of an outer turn, and must be stepped
   * finely); a stretch of the make takes its share of it. */
  least: 780,
  /** The fewest steps a ring takes between two keys (even: a run with twice the keys halves it). */
  leastBetween: 8,
  /** THE SOFTENING RULE (GALAXY-LIFE 20.2): a heavy point pulls the OTHER disc's stars softened by half its own radius
   * (\`visitorSoft\`: a galaxy is not a point, and a point of 0.1 R sunk into a disc flings every star out to 8 radii) and its OWN
   * stars by a tenth of it (\`ownSoft\`: what keeps the outer stars slow and easy to draw out, which is Toomre's look). Shares of
   * a disc's own radius; a hole (radius 0) takes the partner disc's radius. */
  ownSoft: 0.1,
  visitorSoft: 0.5,
  /** Keys round a pass: this many to an outer turn. */
  keyPerTurn: 12,
  /** Keys for the approach (the first at 0), keys strictly between the passes' windows, and keys after the last window before the end key. */
  approachKeys: 3,
  betweenKeys: 6,
  afterKeys: 4,`);

// ---- types
rep(`export type Tide = {
  length: number;
  keys: number;`, `export type Tide = {
  length: number;
  keys: number;
  /** The key moments (shares of the event, rising from 0); the last is \`end\`, the moment \`reliable\`. */
  f: Float64Array;
  end: number;`);
rep(`const STEP_UNIT = 74; // twice 37 key intervals: a run at 75 keys shares every step (and a key interval is a whole number of 2-step angle checks).
`, ``);
rep(`function soften(self: TideDisc, other: TideDisc, share: number = TIDE.soft)`, `function soften(self: TideDisc, other: TideDisc, share: number = TIDE.ownSoft)`);
rep(`/** Steps for a track whose orbit turns at horizontal radius \`h\` in the well of mass \`m\`, softened by \`eps\`, over \`length\`. */
function stepsFor(m: number, h: number, eps: number, length: number): number {
  const omega = Math.sqrt((TIDE.G * m) / Math.pow(h * h + eps * eps, 1.5));
  const raw = Math.max(TIDE.least, (length * omega * TIDE.perOrbit) / TAU);
  return STEP_UNIT * Math.max(1, Math.ceil(raw / STEP_UNIT));
}`, `/** Steps for a track whose orbit turns at horizontal radius \`h\` in the well of mass \`m\`, softened by \`eps\`, over a stretch of \`share\` of
 * an event of \`length\`: an even number (a run with twice the keys halves it). */
function stepsFor(m: number, h: number, eps: number, length: number, share: number): number {
  const omega = Math.sqrt((TIDE.G * m) / Math.pow(h * h + eps * eps, 1.5));
  const raw = Math.max(TIDE.leastBetween, TIDE.least * share, (length * share * omega * TIDE.perOrbit) / TAU);
  return 2 * Math.max(1, Math.ceil(raw / 2));
}

/** The key moments of a make. \`base\` is the keys as \`keyPlan\` set them; \`sub\` is 1, or 2 for the same plan with a key halfway
 * between each two (\`refinePlan\`, the finer run that the blend is judged against); \`f\` is every key's moment, rising from 0 to \`end\`. */
export type TidePlan = { base: number[]; sub: 1 | 2; f: number[]; end: number };

/** One outer ring's turn of disc \`d\`, in time (the disc's own well, softened). */
export function outerTurn(d: TideDisc): number {
  const h = d.radius;
  const e = TIDE.ownSoft * d.radius;
  return TAU / Math.sqrt((TIDE.G * d.mass) / Math.pow(h * h + e * e, 1.5));
}

/**
 * The key moments (GL7b): from 0 to \`reliable\`, \`approachKeys\` through the approach, then round each pass (half an outer turn of \`a\`
 * before to half after, \`keyPerTurn\` to a turn), \`betweenKeys\` between the two windows, \`afterKeys\` from the last window to
 * \`reliable\`, and \`reliable\` itself: 3 + 13 + 6 + 13 + 4 + 1 = 40 keys for a long event; a short one (one pass) has 3 + 13 + 4 + 1.
 * Options scale each part (a different count of keys is the way to more precision).
 */
export function keyPlan(swing: Swing, a: TideDisc, opts: { perTurn?: number; approach?: number; between?: number; after?: number } = {}): TidePlan {
  const per = Math.max(1, Math.round(opts.perTurn ?? TIDE.keyPerTurn));
  const approach = Math.max(1, Math.round(opts.approach ?? TIDE.approachKeys));
  const between = Math.max(0, Math.round(opts.between ?? TIDE.betweenKeys));
  const after = Math.max(0, Math.round(opts.after ?? TIDE.afterKeys));
  const end = swing.moments.reliable;
  const half = (0.5 * outerTurn(a)) / swing.length;
  const passes = swing.moments.pass2 > swing.moments.pass1 ? [swing.moments.pass1, swing.moments.pass2] : [swing.moments.pass1];
  const f: number[] = [];
  const win = passes.map((p) => [Math.max(0, p - half), Math.min(end, p + half)]);
  for (let i = 0; i < approach; i += 1) f.push((win[0][0] * i) / approach);
  win.forEach(([w0, w1], wi) => {
    if (wi > 0) {
      const g0 = win[wi - 1][1];
      for (let i = 1; i <= between; i += 1) f.push(g0 + ((w0 - g0) * i) / (between + 1));
    }
    for (let j = 0; j <= per; j += 1) f.push(w0 + ((w1 - w0) * j) / per);
  });
  const last = win[win.length - 1][1];
  for (let i = 1; i <= after; i += 1) f.push(last + ((end - last) * i) / (after + 1));
  f.push(end);
  return { base: f, sub: 1, f, end };
}

/** The same keys with one more halfway between each two: a run with twice the keys (same steps at the shared ones). */
export function refinePlan(plan: TidePlan): TidePlan {
  const f: number[] = [];
  for (let i = 0; i < plan.base.length - 1; i += 1) f.push(plan.base[i], (plan.base[i] + plan.base[i + 1]) / 2);
  f.push(plan.base[plan.base.length - 1]);
  return { base: plan.base, sub: 2, f, end: plan.end };
}`);

// ---- makeTide signature and top
rep(` * stars. \`length\` is the event's length in the discs' own time.
 */
export function* makeTide(
  a: TideDisc,
  b: TideDisc,
  path: TidePath,
  length: number,
  perSlice: number,
  riders: readonly TideRider[] = [],
): Generator<number, Tide, void> {
  const K = TIDE.keys;`, ` * stars. \`length\` is the event's length in the discs' own time. \`plan\` (from \`keyPlan\`) gives the key moments; the make runs from 0 to
 * \`plan.end\` and no further.
 */
export function* makeTide(
  a: TideDisc,
  b: TideDisc,
  path: TidePath,
  length: number,
  plan: TidePlan,
  perSlice: number,
  riders: readonly TideRider[] = [],
): Generator<number, Tide, void> {
  const K = plan.f.length;
  const keyF = Float64Array.from(plan.f);`);
rep(`    const epsOther = soften(other, self, TIDE.reach);`, `    const epsOther = soften(other, self, TIDE.visitorSoft);`);
rep(`      const steps = stepsFor(mSelf, h0, epsSelf, length);
      const perKey = steps / (K - 1);
      const dt = length / steps;
      const hdt = 0.5 * dt;
`, `      // the steps of each stretch between two BASE keys; a finer plan splits a stretch in \`sub\` pieces with the same size of step
      const segSteps: number[] = [];
      for (let s = 0; s < plan.base.length - 1; s += 1) segSteps.push(stepsFor(mSelf, h0, epsSelf, length, plan.base[s + 1] - plan.base[s]));
      const dt0 = (length * (keyF[1] - keyF[0])) / (segSteps[0] / plan.sub);
`);
rep(`      const vc = (h0 * Math.sin(2 * Math.asin(Math.min(1, (omega * dt) / 2)))) / dt;`, `      const dt0 = (length * (keyF[1] - keyF[0])) / (segSteps[0] / plan.sub);
      const vc = (h0 * Math.sin(2 * Math.asin(Math.min(1, (omega * dt0) / 2)))) / dt0;`);
fs.writeFileSync(p, t);
console.log('ok');
