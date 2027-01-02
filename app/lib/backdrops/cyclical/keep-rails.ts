import { G, HOLE, PLANET, SUN, type Free, type Sandbox } from '../starfieldplus/powers';
import type { Orbit } from '../starfieldplus/universe';
import { holdingMass } from '../starfieldplus/loose';
import { railMotion, refit, type EditBody } from './edit-model';

/**
 * EDITING ONE BODY FREES ONLY THAT BODY. An edit that no rail fits takes its system into the live sandbox (`edit-live.ts`'s `take`): every body of it a free body there. Only the one the edit set loose
 * flies as gravity has it; the others are kept on their own orbits (`Free.rail`) round what they go round, wherever that is now, at the system's own time, which goes on by every step of the sandbox.
 * They pull, and can be run into, as any other. One lets go for good, and flies on as it was moving, once something real has changed for it: it was taken in the hand, something of weight hit it (a grain caught is none: `HIT`), what it
 * goes round is gone, or something heavy (a sun, a hole, the well) has come near enough to matter. The moons of one that let go stay with it. Where what it goes round has grown (a sun swallows what
 * falls in), it goes on from where it is, as fast as it is, on the orbit that makes round the new mass; so near that none clears it, on the one it has (its own rails ran there too); going too fast for any, and it lets go.
 */
/** Let go where another's pull is more than this share of the pull of what it goes round. */
export const LETS_GO = 0.03;
/** ...and where it has grown by more than this share of itself at once. */
export const HIT = 0.1;

const at = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
const parents = new Map<number, Free>();

/** Free body `f` kept on `orbit` round `round` from now on (the system's time `time`). */
export function keepOn(f: Free, orbit: Orbit, time: number, round: Free): void {
  const { a, e, px, py, pz, qx, qy, qz, m0, n } = orbit;
  f.rail = { a, e, px, py, pz, qx, qy, qz, m0, n };
  f.railAt = time;
  f.railM = f.m;
  f.railBy = round.m;
  f.railOf = round.id;
}
export function letGo(f: Free): void {
  delete f.rail;
  delete f.railAt;
  delete f.railM;
  delete f.railBy;
  delete f.railOf;
}

const differs = (a: number, b: number): boolean => Math.abs(a - b) > 1e-9 * Math.abs(b);
/** Whether anything heavy that is no part of its own orbit pulls `f` by more than `LETS_GO` of what `round` does. */
function torn(sb: Sandbox, f: Free, round: Free): boolean {
  const pull = (x: number, y: number, z: number, m: number): number => m / Math.max(1e-9, (x - f.x) ** 2 + (y - f.y) ** 2 + (z - f.z) ** 2);
  const own = pull(round.x, round.y, round.z, round.kind === PLANET ? holdingMass(round) : round.m) * LETS_GO;
  if (sb.well !== null && pull(sb.well.x, sb.well.y, sb.well.z, 45) > own) return true;
  // (A moon goes with its world: what its world goes round pulls both.)
  for (const g of sb.free) if (g !== f && g !== round && g.alive && (g.kind === SUN || g.kind === HOLE) && (round.kind !== PLANET || (g.id !== round.railOf && !(f.part !== undefined && g.part?.k === f.part.k && g.part.p < 0))) && pull(g.x, g.y, g.z, g.m) > own) return true;
  return false;
}

/** After a step of `h` seconds: every kept body where its orbit has it now, worlds before moons. */
export function keepRails(sb: Sandbox, h: number): void {
  if (!sb.free.some((f) => f.rail !== undefined)) return;
  parents.clear();
  for (const f of sb.free) if (f.id !== undefined) parents.set(f.id, f);
  for (const moons of [false, true]) for (const f of sb.free) {
    if (f.rail === undefined) continue;
    const round = parents.get(f.railOf as number);
    // (Round a world: a moon, and after the worlds.)
    if ((round?.kind === PLANET) !== moons) continue;
    if (!f.alive || round === undefined || !round.alive || f.kind !== PLANET || Math.abs(f.m - (f.railM as number)) > HIT * (f.railM as number) || sb.grab?.body === f || torn(sb, f, round)) {
      letGo(f);
      continue;
    }
    f.railM = f.m;
    if (differs(round.m, f.railBy as number)) {
      // (Where its orbit had it before this step, for the sandbox's own step has moved it since.)
      railMotion(f.rail as Orbit, f.railAt as number, at);
      const now = { ...f, x: round.x + at.x, y: round.y + at.y, z: round.z + at.z, vx: round.vx + at.vx, vy: round.vy + at.vy, vz: round.vz + at.vz };
      // (By the pull its orbit was laid for, as much more as that one weighs more now: a sun grown old or dead weighs less than when its worlds were laid round it, and the rails never went by that.)
      const { a, n } = f.rail as Orbit;
      const mass = ((n * n * a ** 3) / G) * (round.m / (f.railBy as number));
      const orbit = refit(now as unknown as EditBody, round as unknown as EditBody, mass, f.railAt as number);
      if (orbit === null && (at.vx ** 2 + at.vy ** 2 + at.vz ** 2) / 2 >= (G * mass) / Math.hypot(at.x, at.y, at.z)) {
        letGo(f);
        continue;
      }
      keepOn(f, orbit ?? (f.rail as Orbit), f.railAt as number, round);
    }
    f.railAt = (f.railAt as number) + h;
    railMotion(f.rail as Orbit, f.railAt, at);
    f.x = round.x + at.x;
    f.y = round.y + at.y;
    f.z = round.z + at.z;
    f.vx = round.vx + at.vx;
    f.vy = round.vy + at.vy;
    f.vz = round.vz + at.vz;
  }
  parents.clear();
}
