/**
 * A DEAD SUN'S LIGHT ON THE CLOUDS NEAR IT. A sun like ours ends as a bare, very hot heart, and while the shell it let go of is there to be lit, that heart lights the cloud it stands in or beside: its dust, and the gas that
 * is already torn there. (One ring in five stands so, some six in a galaxy's life: `Temp/SHELL-LIGHT/near.cjs`, 2026-12-25.) It is one more lamp of the cloud's, a guest: it eats no gas, and it goes again.
 *
 * HOW BRIGHT, from the book alone. A bare heart shines by its weight (Paczynski 1970: 59,250 Suns for each Sun of ember over 0.522), and `emberOf` has that weight. The clouds' own lamps give 0.076 for a sun like ours and 1.14
 * for one of 8.4, the hottest there is, whose light is some 1,700 Suns (`nebula-hookup.ts` lampOf, `sun-now.ts` bornAs): so a lamp gives 0.076 times its light to the power 0.364, and so does this one.
 * WHEN: it is laid bare and lights all it let go of over `lights` steps, as its own shell is lit (`sun-now.ts`); then its fire goes out and it fades to a hundredth, and it is gone as its shell is.
 *
 * NOT YET: the hollow its shell pushes into the cloud, its gas mixed in, a blast's flash.
 * PURE: a formula of the moment, the same for everyone, backwards as forwards.
 */
import type { Lamp } from '../starfieldplus/nebula/volume';
import { SUN_NOW } from '../starfieldplus/sun-now';
import { STEPS, emberOf, type Book } from './book';
import { END } from './sun-fate';

/** THE SWITCH. `reach`: how far from a cloud's middle one still lights it (in halves of its block; it is one itself). */
export const DEAD_LAMPS = { on: false as boolean, reach: 1.6 };

const smooth = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** The light of a bare heart of so many Suns' weight, in Suns. (Under the law's own foot the lightest still give a thousand: they burn on longer, and as bright.) */
export const heartLight = (ember: number): number => Math.max(1000, 59_250 * (ember - 0.522));
/** What a lamp of so many Suns gives in a cloud. */
export const lampOfLight = (suns: number): number => 0.076 * suns ** 0.364;

/** How long it shines on a cloud, in steps of the book. */
export const SHINES = SUN_NOW.shell * STEPS;
/** How much of its lamp sun `k` has at the moment `f` (0: not dead yet, or long dead, or it ends another way), before the cloud's own size. */
export function heartNow(book: Book, k: number, f: number): number {
  const end = book.end[k];
  if (end !== END.ring && end !== END.bared) return 0;
  const since = f * STEPS - book.dies[k];
  if (!(since > 0) || since >= SHINES) return 0;
  const rises = smooth((since - SUN_NOW.sheds * 0.5) / SUN_NOW.lights);
  const spent = Math.max(0, (since - SUN_NOW.lights) / (SHINES - SUN_NOW.lights));
  return lampOfLight(heartLight(emberOf(book.mass[k] / 1000)) * 10 ** (-2 * spent)) * rises * (1 - smooth((since / SHINES - 0.8) / 0.2));
}

type Place = { readonly x: number; readonly y: number; readonly z: number };
/** The suns that will ever light a cloud so: those that end in a ring in it or beside it, while it stands (`from`, `to`: shares of the cycle). */
export const guestsOf = (book: Book, suns: readonly Place[], cloud: Place & { readonly size: number }, from: number, to: number): number[] =>
  suns.map((_, k) => k).filter((k) => {
    if (book.end[k] !== END.ring && book.end[k] !== END.bared) return false;
    const dies = book.dies[k] / STEPS;
    return dies < to && dies + SHINES / STEPS > from && Math.hypot(suns[k].x - cloud.x, suns[k].y - cloud.y, suns[k].z - cloud.z) < DEAD_LAMPS.reach * cloud.size;
  });
/** One of them as a lamp, where it stands in the cloud's block. `wide`: how much more a lamp gives in a cloud of this size (`lampOf`). */
export const guestLamp = (sun: Place, cloud: Place & { readonly size: number }, power: number): Lamp => ({ x: (sun.x - cloud.x) / cloud.size, y: (sun.y - cloud.y) / cloud.size, z: (sun.z - cloud.z) / cloud.size, heat: 1, power });
