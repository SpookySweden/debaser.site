import { hypot } from './steady';
import type { ItemDef } from '../shapes';
import type { Stage as MainScene } from '../Stage';
import type { Npc } from '../world/Npc';
import type { Site, SettlementsData } from '../world/Sites';
import { can, isBaby } from './ages';
import type { Causes } from './Causes';
import type { Crowding } from './Crowding';
import { DAY_MS, type DayClock } from './DayClock';
import type { Spot, SurvivalData } from './Needs';
import type { Population } from './Population';
import type { SocialEvent } from './Social';

// A character on its way to another settlement (Crowding.leave): where from and to (settlement ids), the spot it's
// heading for, whether it left to find food, the `leaving` decision in the event log, when it set off, when it next
// looks for food on the road, and where it left (it may still turn back from nearby).
export interface Journey {
  from: string;
  to: string;
  x: number;
  y: number;
  hungry: boolean;
  why: string;
  ev: number | null;
  began: number;
  asks?: string[]; // it shut its door to look for people: it asks at each door it comes to, and these it has been to (or lived at)
  with?: string; // ...going with this one (an id), who asks for them all
  nextLook: number;
}

// One settlement site with what the rules need of it: who lives there now (worked out from their homes), the food spots
// that are its own, its crowding, and where it is as measured. `site` null = the homes off every site, together.
export class Place {
  people: Npc[] = [];
  body = false; // your main character lives here (Dev Tools' OLD PLAYER BODY)
  spots: Spot[] = [];
  crowding!: Crowding;
  x: number;
  y: number;

  constructor(
    readonly id: string,
    readonly name: string,
    readonly site: Site | null,
    private homes: number, // px: how far from the middle its people make their homes
  ) {
    this.x = site?.x ?? 0;
    this.y = site?.y ?? 0;
  }

  // Where someone settling here makes its home. The field: all of it, as ever. (Up and down less than sideways, as
  // everywhere.)
  area(main: MainScene): { left: number; right: number; top: number; bottom: number } {
    if (this.site?.field) {
      const { top, bottom } = main.walkArea;
      return { left: 16, right: main.stageWidth - 16, top, bottom };
    }
    const r = this.homes;
    return { left: (this.site?.x ?? this.x) - r, right: (this.site?.x ?? this.x) + r, top: (this.site?.y ?? this.y) - r * 0.6, bottom: (this.site?.y ?? this.y) + r * 0.6 };
  }
}

// A settlement as measured: where homes cluster. At a site, one per site; off every site, each cluster of its own (they
// share the `elsewhere` place's crowding: no food is real out there, so they're never long for it).
export interface Measured {
  id: string;
  name: string;
  x: number;
  y: number;
  people: Npc[];
  place: Place;
}

// What settlements need from the rest of the game (HudScene makes it).
export interface SettlementHooks {
  fighting(npc: Npc): boolean;
  yourHome(): { x: number; y: number };
  // Those who shut their door ask at another (Farming.ts): are they let in?
  asks?(npc: Npc, others: Npc[], at: { x: number; y: number }): boolean;
  fromSack?(npc: Npc): ItemDef | null; // one out of what they carry
  nowhere?(npcs: Npc[]): void; // every door was shut to them: they go out of this world
  note(text: string, who: string[]): void;
}

// People live in settlements, measured from where their homes are (docs/MASTER_PLAN.md step 33; `settlements` in
// generation.json). The world is generated with sites far apart (Sites.ts), and each site's food and crowding are its
// own. Who belongs where is worked out from their homes whenever a home changes, never kept: a settlement is where homes
// are. Those who leave walk to another one (a long way: journeys take hours or days), and it's on arrival that they
// live there (a `moved` fact). With Dev Tools' OLD RULE: OUT IN THE WORLD (or OLD TRAVEL) there's one place, holding
// everyone, and those who leave walk off out of the world, as before.
export class Settlements {
  readonly places: Place[]; // one per site, then `elsewhere`
  readonly elsewhere: Place;
  measured: Measured[] = [];
  population: Population | null = null;
  causes: Causes | null = null;
  tierOf: ((id: string) => number) | null = null; // a settlement's simulation tier (Tiers.ts; set by the HUD)
  private sig = NaN; // the homes the last reckoning went by
  readonly stats = { setOff: 0, arrived: 0, turnedBack: 0, roadMeals: 0 };

  constructor(
    readonly data: SettlementsData,
    private survival: SurvivalData,
    private items: Map<string, ItemDef>,
    private clock: DayClock,
    private main: MainScene,
    readonly oldWay: boolean,
    private hooks: SettlementHooks,
    private text: { reached: string; reachedHungry: string },
    private looksFood: (x: number, y: number, tiles: number) => string | null, // a food feature near there, if any (Plane.foodNear)
  ) {
    this.places = main.sites.map((s) => new Place(s.id, s.name, s, data.homes));
    for (const p of this.places) if (p.site?.field) p.spots = main.foodSpots.filter((s) => !main.sites.some((o) => o.food.some((f) => f.x === s.x && f.y === s.y)));
    for (const p of this.places) if (p.site && !p.site.field) p.spots = main.foodSpots.filter((s) => p.site!.food.some((f) => f.x === s.x && f.y === s.y));
    this.elsewhere = new Place('elsewhere', '', null, data.homes);
    this.places.push(this.elsewhere);
    // (Someone gone isn't counted a moment longer: a generation later in the same step mustn't find it among the living.)
    main.worldEvents.on('npc-removed', () => this.refresh());
    main.worldEvents.on('npc-added', () => this.refresh());
  }

  get field(): Place {
    return this.places[0];
  }

  // The places people can live and be counted at: where there's a site (not the homes off every site).
  get sited(): Place[] {
    return this.places.filter((p) => p.site);
  }

  private placeById(id: string | null): Place | null {
    return id === null ? null : (this.places.find((p) => p.id === id) ?? null);
  }

  // The place a home belongs to.
  private atHome(x: number, y: number): Place {
    if (this.oldWay) return this.field;
    return this.places.find((p) => p.site && hypot(x - p.site.x, y - p.site.y) <= p.site.radius) ?? this.elsewhere;
  }

  // Whose rules `npc` lives by: its settlement's; one on the road, the one it left.
  placeOf(npc: Npc): Place {
    return this.placeById(npc.settlement) ?? this.placeById(npc.journey?.from ?? null) ?? this.atHome(npc.data.x, npc.data.y);
  }

  crowdingOf(npc: Npc): Crowding {
    return this.placeOf(npc).crowding;
  }

  // The place a spot in the world belongs to (your stash; what the world window is looking at).
  placeAt(x: number, y: number): Place {
    return this.atHome(x, y);
  }

  // The place nearest a spot: what the world window should say it's looking at.
  nearest(x: number, y: number): Place {
    let best = this.field;
    let d = Infinity;
    for (const p of this.sited) {
      const e = hypot(p.x - x, p.y - y);
      if (e < d) [best, d] = [p, e];
    }
    return best;
  }

  // Who lives where, worked out again whenever someone's home has changed (or someone came or went, or set off). No
  // rolls, so it can be done at any moment.
  refresh(force = false): void {
    const main = this.main;
    let sig = main.everyone.length + (main.embodied ? 0.5 : 0);
    for (const n of main.everyone) sig = (sig * 31 + n.data.x * 7 + n.data.y * 13 + (n.journey ? 1 : 0)) % 2147483647;
    if (main.embodied) {
      const h = this.hooks.yourHome();
      sig = (sig * 31 + h.x * 7 + h.y * 13) % 2147483647;
    }
    if (!force && sig === this.sig) return;
    this.sig = sig;
    for (const p of this.places) {
      p.people = [];
      p.body = false;
    }
    for (const n of main.everyone) {
      n.settlement = null;
      if (!n.journey && !(isBaby(n) && n.carer?.journey)) this.atHome(n.data.x, n.data.y).people.push(n);
    }
    if (main.embodied) {
      const h = this.hooks.yourHome();
      this.atHome(h.x, h.y).body = true;
    }
    const measured: Measured[] = [];
    for (const p of this.sited) {
      if (!p.people.length) {
        p.x = p.site!.x;
        p.y = p.site!.y;
        continue;
      }
      Object.assign(p, middleOf(p.people));
      measured.push({ id: p.id, name: p.name, x: p.x, y: p.y, people: p.people, place: p });
    }
    for (const c of clusters(this.elsewhere.people, this.data.link, this.data.fieldRadius)) {
      const at = middleOf(c);
      const r = main.stageAt(at.x, at.y);
      measured.push({ id: `place-${Math.floor(at.x / 512)}_${Math.floor(at.y / 512)}`, name: r.name, ...at, people: c, place: this.elsewhere });
    }
    // (Two clusters off the sites in the same chunk would share an id: the first keeps it, the next gets a number.)
    const ids = new Set<string>();
    for (const m of measured) {
      let id = m.id;
      for (let k = 2; ids.has(id); k++) id = `${m.id}-${k}`;
      m.id = id;
      ids.add(id);
      for (const n of m.people) n.settlement = id;
    }
    this.measured = measured;
  }

  // Each place's count now and then, and those leaving (as before: after the characters' needs).
  update(): void {
    this.refresh();
    for (const p of this.places) p.crowding.update();
  }

  // The Social log's food shared and refused goes to the crowding of whoever asked.
  heard(e: SocialEvent): void {
    const named = (name?: string) => (name ? this.main.everyone.find((n) => n.data.name === name) : undefined);
    const who = named(e.b) ?? named(e.a);
    (who ? this.crowdingOf(who) : this.field.crowding).heard(e);
  }

  // They shut the door behind them and set off for the nearest place where people live. False = there's none in this world.
  // (A baby is carried: no journey of its own.)
  goToPeople(goers: readonly Npc[], ev: number | null): boolean {
    const [first] = goers;
    const from = this.placeOf(first);
    const been = first.journey?.asks ?? [from.id];
    const to = this.sited
      .filter((p) => p.people.length && !been.includes(p.id) && p !== from)
      .reduce<Place | null>((a, p) => (!a || hypot(p.x - first.x, p.y - first.y) < hypot(a.x - first.x, a.y - first.y) ? p : a), null);
    if (!to) return false;
    for (const n of goers) {
      const ago = n.journey;
      this.setOff(n, from, to, false, 'TO PEOPLE', ev);
      if (!n.journey) continue;
      if (ago) [n.journey.from, n.journey.began] = [ago.from, ago.began];
      if (n === first) n.journey.asks = been;
      else n.journey.with = first.id;
    }
    return true;
  }

  // At the door. True = they may live here (or there was nobody left to ask); else they're on their way again.
  private letIn(npc: Npc, j: Journey): boolean {
    if (j.with) {
      // (Whoever they go with speaks for them all: they wait for them. With that one dead on the way, they speak for themselves.)
      if (this.main.everyone.some((n) => n.id === j.with)) return false;
      j.with = undefined;
      j.asks ??= [j.from];
    }
    if (!j.asks) return true;
    const others = this.main.everyone.filter((n) => n.journey?.with === npc.id || (isBaby(n) && n.carer && (n.carer === npc || n.carer.journey?.with === npc.id)));
    if (this.hooks.asks?.(npc, others, { x: j.x, y: j.y }) ?? true) {
      for (const n of others) if (n.journey) n.journey.with = undefined;
      return true;
    }
    j.asks = [...j.asks, j.to];
    if (!this.goToPeople([npc, ...others], j.ev)) this.hooks.nowhere?.([npc, ...others]);
    return false;
  }

  activity(npc: Npc): 'leave' | null {
    return npc.journey ? 'leave' : this.crowdingOf(npc).activity(npc);
  }

  // The people on the road, and how many are heading for a place.
  get onTheRoad(): Npc[] {
    return this.main.everyone.filter((n) => n.journey);
  }

  private headedFor(p: Place): number {
    return this.main.everyone.reduce((a, n) => a + (n.journey?.to === p.id ? 1 : 0), 0);
  }

  // How the whole world is doing: everyone, against the room of all its settlements together.
  get overall(): { level: number; capacity: number; word: string | null } {
    let capacity = 0;
    for (const p of this.places) capacity += p.crowding.count?.capacity ?? 0;
    const people = this.main.everyone.length + (this.main.embodied ? 1 : 0);
    return { level: capacity > 0.01 ? people / capacity : Infinity, capacity, word: null };
  }

  // Where someone leaving `from` goes: the settlement with the most room for it (crowding, with it and those already on
  // the way counted, under leave.roomBelow, and nobody there starving). With none and starving: wherever there's most
  // food for each one, if that's better than here. Otherwise nowhere: it stays. (A site nobody lives at counts: its food
  // is there for whoever comes.)
  destination(from: Place, hungry: boolean): Place | null {
    const roomBelow = from.crowding.data.effects.leave.roomBelow;
    let best: Place | null = null;
    let most = -Infinity;
    for (const p of this.sited) {
      if (p === from) continue;
      const c = p.crowding.count;
      if (!c || c.capacity < 0.01) continue;
      const coming = c.people + this.headedFor(p) + 1;
      if (coming / c.capacity >= roomBelow || p.crowding.hungry.length) continue;
      const room = c.capacity - coming;
      if (room > most) [best, most] = [p, room];
    }
    if (best || !hungry) return best;
    const feeds = (p: Place, extra: number) => {
      const c = p.crowding.count;
      return c ? (c.onGround + c.growsBack) / (c.people + extra) : 0;
    };
    let share = feeds(from, 0);
    for (const p of this.sited) {
      if (p === from) continue;
      const f = feeds(p, this.headedFor(p) + 1);
      if (f > share) [best, share] = [p, f];
    }
    return best;
  }

  // `npc` sets off for `to` (the decision is logged by Crowding). Its home stays where it was until it gets there.
  // (A baby has no journey of its own: it's carried, so it goes where its carer goes, or stays with them.)
  setOff(npc: Npc, from: Place, to: Place, hungry: boolean, why: string, ev: number | null): void {
    if (isBaby(npc)) return;
    const a = to.area(this.main);
    // (`from`: the settlement as measured, its id on the lists, even if it's one off every site.)
    npc.journey = { from: npc.settlement ?? from.id, to: to.id, x: Math.round((a.left + a.right) / 2), y: Math.round((a.top + a.bottom) / 2), hungry, why, ev, began: this.clock.now, nextLook: this.clock.elapsed + this.data.road.everyMs };
    this.stats.setOff++;
  }

  // Those on a journey walk on, last in the step so nothing else turns them round (a fight comes first; asleep, they
  // set off in the morning). Hunger still runs: every road.everyMs one that's hungry eats from its pouch, or what grows
  // within road.tiles of it (nothing is kept of it: it's only worth a meal to someone passing).
  // (One nobody's watching walks the same road at the same speed: its record moves in a straight line, and it gets there
  // when it would: Tiers.ts.)
  travelOn(delta: number): void {
    const main = this.main;
    for (const npc of [...main.everyone]) {
      const j = npc.journey;
      if (!j || !main.everyone.includes(npc)) continue; // (turned away with whoever they went with, a moment ago)
      npc.busy = true;
      if (!npc.coarse && (npc.asleep || this.hooks.fighting(npc))) continue;
      if (this.clock.elapsed >= j.nextLook) {
        j.nextLook = this.clock.elapsed + this.data.road.everyMs;
        this.roadMeal(npc);
      }
      // Left to find food, and not gone far: food in reach again (it grew back, someone...), so it stays after all.
      if (j.hungry && hypot(npc.x - npc.data.x, npc.y - npc.data.y) <= this.data.road.turnBack && this.crowdingOf(npc).foodInReach(npc)) {
        npc.journey = null;
        npc.busy = false;
        npc.stop();
        this.stats.turnedBack++;
        continue;
      }
      const left = hypot(npc.x - j.x, npc.y - j.y);
      if (left <= 4) {
        if (this.letIn(npc, j)) this.arrive(npc, j);
        else if (npc.walking) npc.stop();
      }
      else if (npc.coarse) {
        const share = Math.min(1, (npc.speed * delta) / 1000 / left);
        npc.place(npc.x + (j.x - npc.x) * share, npc.y + (j.y - npc.y) * share);
      } else if (npc.goal?.x !== j.x || npc.goal?.y !== j.y) npc.walkTo(j.x, j.y);
    }
    this.refresh();
  }

  private roadMeal(npc: Npc): void {
    if (npc.life.value >= npc.life.max * this.survival.hunger.eatBelow) return;
    const carried = npc.pouch?.takeFood() ?? this.hooks.fromSack?.(npc);
    const texture = carried || !can(npc, 'forage') ? null : this.looksFood(npc.x, npc.y, this.data.road.tiles);
    const source = texture ? this.survival.food.sources[texture] : null;
    const item = carried ?? (source ? this.items.get(source.item) : undefined);
    if (!item) return;
    if (item.heal) npc.life.change(item.heal);
    this.stats.roadMeals++;
  }

  // It got there: it lives here now. (Its partner and young children set off with it, each at its own pace.)
  private arrive(npc: Npc, j: Journey): void {
    const to = this.placeById(j.to) ?? this.field;
    const home = this.population?.settleSpot(undefined, to) ?? { x: j.x, y: j.y };
    npc.data.x = Math.round(home.x);
    npc.data.y = Math.round(home.y);
    npc.journey = null;
    npc.busy = false;
    npc.stop();
    if (npc.coarse) {
      npc.place(npc.data.x, npc.data.y); // (nobody walks here, so it's at its new home at once)
      this.main.noteStanding(npc);
    }
    this.stats.arrived++;
    if (this.population) {
      this.population.stats.left++;
      if (j.hungry) this.population.stats.hungry++;
    }
    this.causes?.event('moved', npc.id, j.why, {
      causedBy: j.ev,
      detail: { from: j.from, to: j.to, hungry: j.hungry, name: npc.data.name, days: Math.round(((this.clock.now - j.began) / DAY_MS) * 100) / 100 },
    });
    const text = j.hungry ? this.text.reachedHungry : this.text.reached;
    if (text) this.hooks.note(text.replace('{name}', npc.data.name).replace('{place}', to.name), [npc.data.name]);
  }

  // Everyone's place, as `world -- inspect` lists it (.conductor/CONTRACTS.md step 33).
  view(): { id: string; name: string; tier: number; x: number; y: number; people: string[]; room: number; crowding: number }[] {
    this.refresh();
    return this.measured.map((m) => {
      const c = m.place.crowding.count;
      return {
        id: m.id,
        name: m.name,
        tier: this.tierOf?.(m.id) ?? 0, // (step 34)

        x: Math.round(m.x),
        y: Math.round(m.y),
        people: m.people.map((n) => n.id),
        room: Math.round((c?.capacity ?? 0) * 10) / 10,
        crowding: c && Number.isFinite(c.level) ? Math.round(c.level * 100) : 999,
      };
    });
  }
}

// The middle of the box its homes fit in: nobody is further from it than half the box's diagonal.
function middleOf(people: readonly Npc[]): { x: number; y: number } {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const n of people) {
    x0 = Math.min(x0, n.data.x);
    x1 = Math.max(x1, n.data.x);
    y0 = Math.min(y0, n.data.y);
    y1 = Math.max(y1, n.data.y);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

// Homes off every site, split into clusters: a group splits at its widest gap (along its longer side) while that gap
// is over `link` px, or the group is too wide to fit within `radius` px of its middle.
function clusters(people: readonly Npc[], link: number, radius: number): Npc[][] {
  if (people.length < 2) return people.length ? [[...people]] : [];
  const xs = people.map((n) => n.data.x);
  const ys = people.map((n) => n.data.y);
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const along = (n: Npc) => (w >= h ? n.data.x : n.data.y);
  const sorted = [...people].sort((a, b) => along(a) - along(b) || (a.id < b.id ? -1 : 1));
  let gap = -1;
  let cut = 0;
  for (let i = 1; i < sorted.length; i++) {
    const d = along(sorted[i]) - along(sorted[i - 1]);
    if (d > gap) [gap, cut] = [d, i];
  }
  if (gap <= link && hypot(w, h) / 2 <= radius) return [[...people]];
  if (gap <= 0) return [[...people]];
  return [...clusters(sorted.slice(0, cut), link, radius), ...clusters(sorted.slice(cut), link, radius)];
}
