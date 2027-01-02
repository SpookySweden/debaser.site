/**
 * GALAXIES THAT LIVE: what a shape is said in (`form.ts` works it out), the steps it is drawn in, and the lumps a galaxy begins as. It imports nothing, so whoever draws can ask it.
 */
/** `size`: against its full one. `rag`: how much of it is lumps. `arms`: how much its arms stand out. `round`: how much of its disc has become a swarm. Each 0 to 1. */
export type Form = { size: number; rag: number; arms: number; round: number };
/** How its heart lives (`heart-life.ts`): how much it feeds, how much of that is a blaze, and how much of its middle the blaze has blown clear. Each 0 to 1. */
export type HeartLife = { readonly feeds: number; readonly blaze: number; readonly clear: number };
export const QUIET_HEART: HeartLife = { feeds: 0, blaze: 0, clear: 0 };
export const WHOLE: Readonly<Form> = { size: 1, rag: 0, arms: 1, round: 0 };
export const newForm = (): Form => ({ ...WHOLE });

/**
 * HOW THICK IT IS. A young one's gas is stirred up and stands as high as it is wide by `THICK` while it is lumps, and lies down as a disc as they go. A round body pressed to q of its width looks, from an angle i over its
 * plane, sqrt(sin^2 i + q^2 cos^2 i) as high as wide (any pressed ball's outline): `leansTo`, of the sine of that angle.
 */
const THICK = 0.62;
export const thickOf = (spiral: boolean, form: Form | null | undefined): number => (!spiral || form === null || form === undefined ? 0 : THICK * form.rag);
export const leansTo = (high: number, thick: number): number => Math.sqrt(Math.min(1, high * high + thick * thick * (1 - high * high)));

/** A form's numbers as a galaxy's values carry them to its drawing (as `glowValues` its dust's; not knobs), and read back: null where there are none. */
export const formValues = ({ size, rag, arms, round }: Form): { formSize: number; formRag: number; formArms: number; formRound: number } => ({ formSize: size, formRag: rag, formArms: arms, formRound: round });
export function formIn(values: Readonly<Record<string, unknown>>): Form | null {
  const { formSize: size, formRag: rag, formArms: arms, formRound: round } = values;
  return typeof size === 'number' && typeof rag === 'number' && typeof arms === 'number' && typeof round === 'number' ? { size, rag, arms, round } : null;
}

/** Its heart's numbers, carried and read back the same way (none: a quiet one). */
export const heartValues = ({ feeds, blaze, clear }: HeartLife): { heartFeeds: number; heartBlaze: number; heartClear: number } => ({ heartFeeds: feeds, heartBlaze: blaze, heartClear: clear });
export function heartIn(values: Readonly<Record<string, unknown>>): HeartLife {
  const { heartFeeds: feeds, heartBlaze: blaze, heartClear: clear } = values;
  return typeof feeds === 'number' && typeof blaze === 'number' && typeof clear === 'number' ? { feeds, blaze, clear } : QUIET_HEART;
}

/** A form in the steps its picture is made anew at: so many of each. `codeOf` names a step, `stepOf` is the form it stands for. */
const STEPS = { rag: 8, arms: 5, round: 5 } as const;
export const codeOf = ({ rag, arms, round }: Form): number => (Math.round(rag * STEPS.rag) * (STEPS.arms + 1) + Math.round(arms * STEPS.arms)) * (STEPS.round + 1) + Math.round(round * STEPS.round);
export const CODE_WHOLE = codeOf(WHOLE);
export function stepOf(code: number): Form {
  const round = code % (STEPS.round + 1);
  const rest = (code - round) / (STEPS.round + 1);
  const arms = rest % (STEPS.arms + 1);
  return { size: 1, rag: (rest - arms) / (STEPS.arms + 1) / STEPS.rag, arms: arms / STEPS.arms, round: round / STEPS.round };
}

/**
 * A living spiral's maps have so many places a side, twice HEARTH's own: what the bench's sheets were drawn from. On 256 a cloud of a young one was a smooth stroke ten cells wide, for a knot can be no finer than the
 * squares it falls together on. And at so many young ages its gas is run (`hearth-gas.ts`).
 */
export const LIVE_SIDE = 512;
export const YOUNG_MAPS = 3;
/**
 * Where its suns stand at a young age, as a table (`hearth-gas.ts` lieOf; read by `../starfieldplus/hearth-suns.ts`). Of each sort (newborn, older), for so many rings from its middle out: what share of them stands so
 * far in, and then within the ring what share stands so far round.
 */
export const LIE = { rings: 64, round: 256, sorts: 2 } as const;
export const LIE_ROW = LIE.round + 1;

/** The lumps galaxy `seed` begins as: where (in its disc, its full radius 1), how wide, how thick. They sink and turn on as `rag` goes from 1 to 0. */
export type Lump = { readonly x: number; readonly y: number; readonly wide: number; readonly much: number };
const lot = (seed: number, n: number): number => {
  let a = Math.imul((seed ^ 0x1b873593) + Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b);
  a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
};
/** ...as they begin: how far out (by `sqrt` alone) and how far round (in turns), for whoever works out their places by sums of his own (`hearth-gas.ts`: the same in every browser). */
export function lumpsBegin(seed: number): { readonly out: number; readonly turns: number; readonly wide: number; readonly much: number }[] {
  // (Many small ones over all its width, as the bench begins: a few great ones near the middle ran together into one tight ring.)
  const many = 11;
  // (Uneven round the middle, or they would stand as a flower.)
  return Array.from({ length: many }, (_, k) => ({ out: 0.12 + 0.8 * Math.sqrt(lot(seed, 3 * k + 2)), turns: lot(seed, 1) + (k + 1.6 * (lot(seed, 3 * k + 3) - 0.5)) / many, wide: 0.055 + 0.11 * lot(seed, 3 * k + 4) ** 1.5, much: 0.6 + lot(seed, 3 * k + 40) }));
}
export function lumpsOf(seed: number, rag: number): Lump[] {
  return lumpsBegin(seed).map(({ out: far, turns, wide, much }) => {
    const out = far * (0.35 + 0.65 * rag);
    const turn = turns * 2 * Math.PI + (1 - rag) * (1.2 / (0.3 + out));
    // (Drawn a little wider than the gas begins: by the time it shines each has spread.)
    return { x: out * Math.cos(turn), y: out * Math.sin(turn), wide: 0.05 + wide, much: 0.5 * much };
  });
}
