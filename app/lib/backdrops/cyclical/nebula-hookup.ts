/**
 * NEBULAE, joined to a galaxy: which star-birth and dark clouds stand in it now (`nebula-deal.ts`), as `starfieldplus/nebula/live.ts` draws
 * them. The helper thread works out once which it will ever have; from then on only which stand, and how old each is, is read from the
 * universe's clock: the same for everyone. (Dying suns' shells and blasts are not here yet: no sun goes out on the screen.)
 */
import { standNebulae, type Stood } from '../starfieldplus/nebula/live';
import type { Lamp, SkyLight } from '../starfieldplus/nebula/volume';
import { gone } from '../starfieldplus/loose';
import { DWARF } from '../starfieldplus/powers';
import type { StarState } from '../starfieldplus/state';
import { fieldFor, type Field } from './field';
import { STEPS, livesOf } from './book';
import { DEAD_LAMPS, guestLamp, guestsOf, heartNow } from './dead-lamps';
import type { Fate } from './fate';
import { standInGas, type Gas } from './gas-there';
import { BIRTH, standingAt, type Nebula, type Standing } from './nebula-deal';
import { gasByBook } from './purse';
import { kelvinOf } from './variety';
import { standInLives, type Lives } from './sun-lives';
import { SUNS_LIVE, livedBy } from '../starfieldplus/sun-now';
import type { StarSystem } from '../starfieldplus/universe';

/** HOME's own life in the cycle, as every other galaxy has its (`fate.ts`): it ages like the rest. */
const HOME_LIFE = { from: 0.25, lasts: 0.42 };
/** The kinds that are on. (`reflection`, the blue ones, works too, and waits: the sun that makes one always stands in it, and from there it is an even grey haze.) */
const ON: readonly string[] = ['birth', 'dark'];
/** How far on in the cycle before it is asked again which clouds stand (a cloud's age goes on every picture). */
const ASK_AGAIN = 0.0004;

/** How much more a lamp gives in a smaller block: it is nearer to all of it. */
export const wideOf = (n: Pick<Nebula, 'kind' | 'size'>): number => ((150 * (n.kind === 'birth' ? BIRTH.wide : 1)) / n.size) ** 1.2;
/** A sun as a lamp in a cloud: where it stands in the cloud's block, and its light by its heat (a bigger block has it farther off). */
export const lampOf = (s: { x: number; y: number; z: number; heat: number }, n: Pick<Nebula, 'kind' | 'x' | 'y' | 'z' | 'size'>): Lamp => ({ x: (s.x - n.x) / n.size, y: (s.y - n.y) / n.size, z: (s.z - n.z) / n.size, heat: s.heat, power: (0.04 + 1.1 * s.heat ** 3) * wideOf(n) });
/** The galaxy's own light on a cloud: of all its suns, each by its light and how far off it is (one in the cloud no nearer than its thick of it). */
export function skyLightOn(n: Pick<Nebula, 'x' | 'y' | 'z' | 'size'>, suns: readonly { x: number; y: number; z: number; heat: number }[], radius: number): SkyLight {
  let [x, y, z, much, hot, light] = [0, 0, 0, 0, 0, 0];
  for (const s of suns) {
    const [dx, dy, dz] = [s.x - n.x, s.y - n.y, s.z - n.z];
    const gives = 0.04 + 1.1 * s.heat ** 3;
    const far = dx * dx + dy * dy + dz * dz + (0.6 * n.size) ** 2;
    const falls = gives / far;
    x += (dx * falls) / Math.sqrt(far);
    y += (dy * falls) / Math.sqrt(far);
    z += (dz * falls) / Math.sqrt(far);
    much += falls;
    hot += falls * kelvinOf(s.heat);
    light += gives;
  }
  // (Against a place a third of the way out, with all of them about it.)
  return much <= 0 ? [0, 0, 0, 4000, 0.7] : [x / much, y / much, z / much, hot / much, Math.max(0.7, Math.min(1.5, Math.sqrt((much * (0.35 * radius) ** 2) / light)))];
}
/** A cloud's age as its front goes: lit, it has begun; and the last of it is let be. */
export const frontAt = (age: number): number => 0.03 + 0.92 * Math.max(0, Math.min(1, age));

type Joined = { fate: string; f: number };
const JOINED = new WeakMap<StarState, Joined>();

/**
 * Hands `sky` its clouds, at `hour` (a share) of the cycle. `life`: when the galaxy's first suns light and how long it makes suns (shares of the
 * cycle; null: HOME's, or one with no life of its own yet).
 */
export function joinNebulae(sky: StarState, hour: number, home: boolean, life: Fate | null): void {
  // (Past the end of its cycle a galaxy's hour is given as endless.)
  const f = Math.max(0, Math.min(1, hour));
  const { from, lasts } = home || life === null ? HOME_LIFE : { from: life.ignite, lasts: life.tau };
  // SUNS LIVE AND DIE: its clouds are its crowds' and its gas is what its suns have left, once its book is written (`suns-hookup.ts`); till then none is shown, and never the stand-in's.
  const lived = livedBy(sky);
  const waits = SUNS_LIVE.on && !home && life !== null && Number.isFinite(from) && lived === null;
  const fate = `${from}/${lasts}${lived === null ? '' : '/told'}${waits ? '/waits' : ''}`;
  const known = JOINED.get(sky);
  if (known !== undefined && known.fate === fate) {
    known.f = f;
    return;
  }
  const mine: Joined = { fate, f };
  JOINED.set(sky, mine);
  const map = sky.portrait?.field;
  if (map === undefined || !Number.isFinite(from) || !Number.isFinite(lasts)) return;
  if (waits) {
    standNebulae(sky, () => null);
    return;
  }
  // (The portrait knows it as a map and no more; it is a `Field`, `structure.ts` makes it.)
  const { kind, seed, radius } = map as unknown as Field;
  const field = fieldFor(kind, seed, radius, 'young');
  const { systems } = sky;
  const told = lived === null || life === null ? undefined : { book: lived.book, fate: life };
  const lives: Lives = told === undefined ? standInLives(systems, field, from, lasts) : livesOf(told.book);
  const gas: Gas = told === undefined ? standInGas(field, lives, systems.length) : gasByBook(told.book, systems, told.fate, field);
  // (What lights a cloud of the book's is the crowd born in it, where the sun of the list that stands for it is, and it shines whatever that one does.)
  const crowdAt = (n: Nebula, k: number): boolean => told !== undefined && n.kind === 'birth' && k === n.sun;
  let all: Standing[] | null = null;
  let asked = false;
  let stand: { n: Nebula; making: Stood['making']; made: string; name: string; per: number; dead: readonly number[] }[] = [];
  let at = Number.NaN;
  standNebulae(sky, (helper) => {
    if (all === null) {
      if (!asked) {
        asked = true;
        helper.deal({ field: { kind, seed, radius, stage: 'young' }, suns: systems.map(({ x, y, z, heat, mass }) => ({ x, y, z, heat, mass })), from: lives.from, to: lives.to, lives: systems.map((_, k) => lives.of(k)), seed, ...(told === undefined ? {} : { told }) }, (dealt) => {
          all = dealt.filter((s) => ON.includes(s.kind));
        });
      }
      return null;
    }
    if (!(Math.abs(mine.f - at) < ASK_AGAIN)) {
      at = mine.f;
      const known = new Map(stand.map((s) => [s.name, s]));
      stand = standingAt(all, systems, gas, at).map((n) => {
        const name = `${n.kind} ${n.seed}`;
        // (Its dust in eighths: it is made again as its galaxy's first suns die and fill it, and then no more.)
        const made = `${Math.round(n.dusty * 8)}`;
        const was = known.get(name);
        if (was !== undefined && was.made === made) return { ...was, n };
        const lasts = (all as Standing[]).find((s) => s.kind === n.kind && s.seed === n.seed)?.lasts ?? Infinity;
        // (DEAD LAMPS: those that will light it as they end, once and for all.)
        const its = (all as Standing[]).find((s) => s.kind === n.kind && s.seed === n.seed);
        const dead = !DEAD_LAMPS.on || told === undefined || its === undefined ? [] : guestsOf(told.book, systems, n, its.from, its.to);
        return { n, name, made, dead, per: 1 / lasts, making: { kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps: n.suns.map((k) => lampOf(crowdAt(n, k) ? { ...systems[k], heat: 1 } : systems[k], n)), sky: skyLightOn(n, n.kind === 'dark' ? systems : systems.filter((_, k) => !n.suns.includes(k)), radius) } };
      });
    }
    const { how } = sky.sb;
    /** Whether a sun's end is the book's own: nobody's hand has put it out or taken it away. */
    const itsOwn = (k: number): boolean => !gone(sky.sb, k) && (how[k] !== DWARF || sky.agedDwarf[k] === 1);
    /** The dead suns' part of a cloud: nothing where none is near (and with the switch off). */
    const deadOn = (n: Nebula, dead: readonly number[]): Pick<Stood, 'guestsAt' | 'guests'> => {
      if (told === undefined || dead.length === 0) return {};
      const now = dead.filter((k) => itsOwn(k) && heartNow(told.book, k, mine.f) > 0);
      return { guests: now.map((k) => `+${k}`).join(''), guestsAt: (f) => dead.filter(itsOwn).flatMap((k) => { const power = heartNow(told.book, k, f) * wideOf(n); return power > 0 ? [guestLamp(systems[k] as StarSystem, n, power)] : []; }) };
    };
    return { f: mine.f, clouds: stand.map(({ n, name, making, made, per, dead }) => ({ ...deadOn(n, dead), name, making, made, x: n.x, y: n.y, z: n.z, size: n.size, ageAt: (f) => frontAt(n.age + (f - at) * per), changes: (per > 0 && n.kind === 'birth') || (told !== undefined && dead.some((k) => heartNow(told.book, k, mine.f) > 0)), on: n.suns.map((k) => crowdAt(n, k) || (!gone(sky.sb, k) && how[k] !== DWARF && (told === undefined || (told.book.born[k] <= mine.f * STEPS && (!DEAD_LAMPS.on || told.book.dies[k] > mine.f * STEPS))))) })) };
  });
}
