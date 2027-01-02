/**
 * GALAXIES THAT LIVE: HOW A SPIRAL LIES, in one place: `lieOfSeed`, from the galaxy to the sine of its angle to the eye. Whoever draws one asks by way of its trait (`sim.ts` lieOf), which holds the step dealt here, so its
 * source can be changed in this one spot.
 *
 * Till now every spiral had one lie, nearly side-on. Seen from one place, things that turn any way at all lie so that the sine of their angle is spread evenly: so each has its own. DEALT from its seed: the matter of the web
 * has no turn of its own yet. None is dealt nearer to its edge than `FROM`, where a galaxy seen whole is still only grey dots (`hearth-live.ts` HANDS.flat): an edge of its own is still to be made.
 * It imports nothing: a galaxy that is no dot of the map has its lie by its seed too.
 */
const FROM = 0.22;
/** So many lies there are: what five bits of a trait hold, none of them nought (nought: the one lie there was). */
const STEPS = 31;
export const lieStep = (seed: number): number => {
  let n = Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
  return 1 + (((n ^ (n >>> 13)) >>> 0) % STEPS);
};
/** The sine of a step's angle; 0 for none. */
export const lieOfStep = (step: number): number => (step > 0 ? FROM + ((1 - FROM) * (step - 0.5)) / STEPS : 0);
export const lieOfSeed = (seed: number): number => lieOfStep(lieStep(seed));
