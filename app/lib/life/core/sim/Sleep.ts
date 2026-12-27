import { hypot } from './steady';
import type { Life } from '../life/Life';
import { DayClock, SleepData, hourBetween } from './DayClock';
import { worldRandom } from './worldRandom';
import { pick } from './maths';

// A character that sleeps: the player's character, or another one (Npc has these too).
export interface Sleeper {
  asleep: boolean;
  readonly busy: boolean; // doing something on purpose (getting food...): it goes to bed once it's done
  readonly life: Life;
  napUntil?: number; // game time: told to sleep during the day (the SLEEP order), it sleeps until then
  readonly held?: boolean; // kept where it is (chatting with your character, or one of yours told to stay or follow): it sleeps there
}

// Where a sleeper lives, so it can walk home to sleep (sleep.home in time.json).
export interface Homing {
  readonly home: { x: number; y: number } | null; // where it sleeps, a spot it can reach (null = wherever it is)
  readonly pos: { x: number; y: number }; // where it is now
  readonly walking: boolean; // walking somewhere: it finishes that walk first
  readonly waiting?: boolean; // not going to bed yet (one of yours following you: it lies down when you do)
  walkTo(x: number, y: number): void;
}

// Everyone sleeps at night (see sleep in time.json): at bedtime a character that isn't busy walks home (sleep.home:
// once it has finished the walk it's on), then lies down there, and gets up in the morning. Each has its own bedtime,
// a little earlier or later than the others. One that's held where it is (one of yours told to stay, or chatting
// with your character) lies down where it is. A very hungry one gets up to look for food (and, if it's still night,
// walks home and goes back to bed after). `say` = the character says a line going to bed or getting up.
export class Sleep {
  private offsets = new Map<Sleeper, number>(); // hours: how much later than bedHour / wakeHour this one goes
  private homeward = new Set<Sleeper>(); // on its way home to sleep (the hover box says GOING HOME)

  // Someone has gone (died or left): its bedtime and walk home are forgotten.
  forget(who: Sleeper): void {
    this.offsets.delete(who);
    this.homeward.delete(who);
  }
  // Whether the brain lets it sleep now (Brain.may: null = no say, the old way; false = it chose something else, so
  // it doesn't go to bed, and gets up if it's lying down; a nap you ordered isn't cut short). Set by the HUD.
  may: ((who: Sleeper) => boolean | null) | null = null;

  constructor(
    readonly data: SleepData,
    private clock: DayClock,
  ) {}

  // Is it this one's bedtime?
  bedtime(who: Sleeper): boolean {
    return hourBetween(this.ownHour(who), this.data.bedHour, this.data.wakeHour);
  }

  // Less than an hour before it gets up: not worth going (back) to bed.
  private nearlyMorning(who: Sleeper): boolean {
    return hourBetween(this.ownHour(who), (this.data.wakeHour + 23) % 24, this.data.wakeHour);
  }

  // The hour on the clock, as this one's own bedtime sees it (earlier or later than the others).
  private ownHour(who: Sleeper): number {
    let offset = this.offsets.get(who);
    if (offset === undefined) this.offsets.set(who, (offset = ((worldRandom() * 2 - 1) * this.data.jitterMinutes) / 60));
    return (this.clock.hour - offset + 24) % 24;
  }

  // Too hungry to sleep.
  starving(who: Sleeper): boolean {
    return who.life.value < who.life.max * this.data.wakeIfBelow;
  }

  // Is it walking home to go to bed (`walking` = it's walking right now)?
  goingHome(who: Sleeper, walking: boolean): boolean {
    return walking && this.homeward.has(who);
  }

  // Is it at its home (within home.radius px; no home = wherever it is)?
  atHome(homing: Homing): boolean {
    const h = homing.home;
    return !h || hypot(homing.pos.x - h.x, homing.pos.y - h.y) <= this.data.home.radius;
  }

  // Call every frame for each character. `say` gets a line when it goes to bed or gets up
  // (`always` = the player's character, which always says it; the others only sometimes). `homing` = where it lives
  // (without it, or with home.walk off, it lies down where it is).
  update(who: Sleeper, say?: (line: string) => void, always = false, homing?: Homing): void {
    const line = (lines: string[]) => {
      if (say && lines.length && (always || worldRandom() < this.data.lineChance)) say(pick(lines));
    };
    const may = this.may?.(who) ?? null;
    if (who.asleep) {
      this.homeward.delete(who);
      const napping = (who.napUntil ?? 0) > this.clock.elapsed;
      if ((!napping && (!this.bedtime(who) || may === false)) || this.starving(who)) {
        who.asleep = false;
        who.napUntil = undefined;
        line(this.data.lines.wake);
      }
    } else if (this.bedtime(who) && !this.nearlyMorning(who) && !who.busy && !this.starving(who) && !homing?.waiting && may !== false) {
      // Not home yet: it walks there (once it has finished the walk it's on), and lies down when it gets there.
      if (homing && this.data.home.walk && !who.held && !this.atHome(homing)) {
        if (!homing.walking) {
          homing.walkTo(homing.home!.x, homing.home!.y);
          this.homeward.add(who);
        }
        return;
      }
      this.homeward.delete(who);
      who.asleep = true;
      line(this.data.lines.sleep);
    } else this.homeward.delete(who);
  }
}
