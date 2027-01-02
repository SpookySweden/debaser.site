import { approach } from '../core/sim/brainMath';
import { exp, log, sin } from '../core/sim/steady';
import { childValues, startValues, type Values } from '../core/sim/Values';
import { seeded } from '../where';
import { think, regard, prize } from './choose';
import { BEFORE, CENTURIES, FOOD, GOODS, GROUND, GROW, HEART, KNOW, ONE, PART, ROOM, SICK, SWING, TEMPER, TIME, WAKE, WAR, WORKS } from './laws';
import { across, DARK, realmOf, type GalaxyFacts } from './realm';
import {
  arms, because, begin, clamp01, deed, end, endFront, endWar, goodsOf, HARD, hungerOf, layWaste, leaveWithin, makeWar, meet, opinion, reachOf, remember, setHolder, setLight, shareOf, swingAt, VALUES, type Campaign, type Folk, type State,
} from './state';
import type { CauseKind, Light, PeoplesHistory } from './facts';

/**
 * THE HISTORY OF ONE GALAXY'S PEOPLES, from causes: who woke where, where they went along the lanes, whom they met, what they traded,
 * fought over, built and left behind. Pure: a galaxy, a year to begin and a number of years in, the whole history out; the same twice
 * over and in every browser (every throw from a seed, every curved sum from `steady.ts`). No war is ever set down to happen: each is a
 * people's choice (`choose.ts`), made by the characters' own sums, and says why.
 */
export type Ask = { from?: number; years?: number; /** Wakes worlds sooner or later: `WAKE.mean` unless asked. */ wake?: number; /** For the bench: called every step with the state, which it may only read. */ look?: (s: State) => void; picked?: State['picked'] };

const VALUE_ORDER = ['LIFE', 'SHARING', 'LOYALTY', 'STRENGTH'] as const;

/** A newcomer's four values: the characters' own spread, and the temper its world gives it; old works near by lean it toward their makers'. */
function temper(s: State, sun: number, seed: string): { values: Values; by: number } {
  const p = s.realm.places[sun];
  const values = startValues(VALUES, seed, '', false);
  const lean = (t: readonly number[]): void => VALUE_ORDER.forEach((v, i) => (values[v] += t[i]));
  if (p.light < 0.5) lean(TEMPER.cold);
  if (p.sea > 0 && p.sea < 0.55 && p.light > 1.1) lean(TEMPER.dry);
  if (p.sea > 0.8) lean(TEMPER.sea);
  if (p.twin) lean(TEMPER.twin);
  lean(p.mooned ? TEMPER.mooned : TEMPER.moonless);
  const by = relicBy(s, sun);
  if (by >= 0) {
    const makers = s.out.peoples[s.out.works[by].people].values;
    VALUE_ORDER.forEach((v, i) => (values[v] += (makers[i] - values[v]) * WORKS.lean));
  }
  for (const v of VALUE_ORDER) values[v] = Math.round(Math.min(100, Math.max(-100, values[v])));
  return { values, by };
}
/** A work its makers have left, at a sun or one way from it (-1: none). */
function relicBy(s: State, sun: number): number {
  const dark = (k: number): number => s.works[k].find((w) => s.out.works[w].dark !== Infinity && s.year - s.out.works[w].dark < WORKS.lasts) ?? -1;
  if (dark(sun) >= 0) return dark(sun);
  for (const w of s.realm.near[sun]) if (dark(across(s.realm.ways[w], sun)) >= 0) return dark(across(s.realm.ways[w], sun));
  return -1;
}
/** How long a world must ripen before somebody wakes on it, in turns of the mean wait: some soon, a few very late. */
const patience = (s: State, sun: number, turn: number): number => -log(1 - seeded(s.realm.places[sun].seed, 60 + turn) * 0.999);

/* ------------------------------------------------------------------ a step's parts */

function skies(s: State): void {
  for (let k = 0; k < s.swing.length; k += 1) if (s.realm.places[k].green > 0) s.swing[k] = swingAt(s, k, s.year, sin);
}

function wakings(s: State, mean: number, turns: Int32Array): void {
  s.passes.fill(0);
  for (const b of s.bonds) {
    const goods = goodsOf(s, b);
    for (const k of s.out.bonds[b].way) s.passes[k] += goods;
  }
  for (let k = 0; k < s.owner.length; k += 1) {
    const p = s.realm.places[k];
    if (p.green <= 0 || s.youngAt[k] >= 0 || s.burnt[k] >= 0) continue;
    const holder = s.owner[k] < 0 ? null : s.folk[s.owner[k]];
    // (Where somebody lives who woke there, another wakes only if the world has room for more than one way of living.)
    const beside = holder !== null && holder.home === k;
    if (beside && p.variety < 0.5) continue;
    const relic = relicBy(s, k);
    const sooner = (relic >= 0 ? WAKE.works : 1) * (s.passes[k] > 0 ? WAKE.traffic : 1) * (beside ? WAKE.beside : holder !== null ? WAKE.held : 1);
    s.ripe[k] += (WAKE.every / mean) * p.ready * p.time * sooner;
    if (s.ripe[k] < s.wants[k]) continue;
    s.ripe[k] = 0;
    turns[k] += 1;
    s.wants[k] = patience(s, k, turns[k]);
    const { values, by } = temper(s, k, `${s.realm.seed}|${k}|${turns[k]}`);
    const kind: CauseKind = relic >= 0 ? 'woke-by-works' : s.passes[k] > 0 ? 'woke-by-traffic' : 'woke';
    const cause = because(s, kind, { sun: k, whom: by >= 0 ? s.out.works[by].people : -1, much: 1, because: by >= 0 ? s.out.works[by].cause : -1 });
    const f = begin(s, k, values, KNOW.start, -1, cause);
    s.out.causes[cause].who = f.id;
    f.seat = k;
    f.young = WAKE.numbers;
    f.next = s.year + 500;
    if (holder === null) setHolder(s, k, f, cause, 0);
    else {
      meet(s, holder, f, cause);
      regard(s, holder, f, k);
    }
  }
}

const roomAt = (s: State, f: Folk, k: number): number => {
  let room = s.realm.bare[k] * f.know;
  if (s.realm.green[k] > 0) room += s.realm.green[k] * (1 + ROOM.built * f.know) * shareOf(s, k);
  for (const w of s.works[k]) room += s.out.works[w].kind === 'ring' ? WORKS.ring.room * f.know : s.out.works[w].kind === 'swarm' ? WORKS.swarm.room * f.know : 0;
  return Math.max(0.02, room);
};
const bears = (s: State, k: number, know: number): number => s.realm.green[k] * s.swing[k] * s.ground[k] * (FOOD.bare + FOOD.known * know);

/** What everybody has, eats and becomes in a step. */
function living(s: State): void {
  for (const f of s.live) {
    f.numbers = 0;
    f.room = 0;
    f.food = 0;
  }
  for (let k = 0; k < s.owner.length; k += 1) {
    const o = s.owner[k];
    const y = s.youngAt[k];
    if (y >= 0) {
      const t = s.folk[y];
      const part = 1 - shareOf(s, k);
      t.numbers = t.young;
      t.room = s.realm.green[k] * part;
      t.food = bears(s, k, t.know) * part;
    }
    if (o < 0) {
      // (Left alone the ground heals.)
      if (s.ground[k] < 1) s.ground[k] = Math.min(1, s.ground[k] + GROUND.heals * CENTURIES);
      continue;
    }
    const f = s.folk[o];
    const room = roomAt(s, f, k);
    f.numbers += s.numbers[k];
    f.room += room;
    const green = bears(s, k, f.know) * shareOf(s, k);
    s.room[k] = room;
    f.food += green + s.realm.bare[k] * f.know * FOOD.domes - (s.realm.green[k] > 0 ? 0 : s.numbers[k] * FOOD.carried + FOOD.keep * (1 + Math.min(3, reachOf(s, f).years[k] / WAR.supply)));
    for (const w of s.works[k]) if (s.out.works[w].kind !== 'mark') f.food += f.know * (s.out.works[w].kind === 'ring' ? WORKS.ring.food : WORKS.swarm.food);
    const load = (s.numbers[k] + (y >= 0 ? s.folk[y].young : 0)) / Math.max(0.05, s.realm.green[k] + s.realm.bare[k] * f.know);
    s.ground[k] = load > GROUND.easy ? Math.max(GROUND.least, s.ground[k] - CENTURIES * GROUND.tires * (load - GROUND.easy)) : Math.min(1, s.ground[k] + CENTURIES * GROUND.heals * (1 - load / GROUND.easy));
  }
  for (const f of s.live) {
    for (const r of f.bonds) {
      const bond = s.out.bonds[r];
      if (bond.kind !== 'trade') continue;
      const o = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
      const goods = Math.min(goodsOf(s, r), f.numbers * GOODS.share);
      f.food += goods;
      if (bond.sides[0] === f.id) {
        let last = -1;
        for (const k of bond.way) {
          const h = s.owner[k];
          if (h >= 0 && h !== last && !bond.sides.includes(h)) s.folk[h].food += goods * GOODS.toll;
          last = h;
        }
      }
    }
    for (let i = f.raid.length - 1; i >= 0; i -= 1) {
      if (f.raid[i].to <= s.year) f.raid.splice(i, 1);
      else f.food -= f.raid[i].takes;
    }
    f.food *= 1 - WAR.eats * Math.min(2, f.wars.length);
    f.wont += (f.wont === 0 ? 1 : 0.05 * CENTURIES) * (f.food - f.wont);
  }
}

function growing(s: State): void {
  for (const f of s.live) {
    const fed = f.numbers > 0 ? f.food / f.numbers : 1;
    f.heart = approach(f.heart, clamp01((fed - HEART.from) / (1 - HEART.from)), HEART.up * CENTURIES, HEART.down * CENTURIES);
    if (f.heart < HARD.below && f.hunger < 0) f.hunger = hungerOf(s, f);
    else if (f.heart > HARD.below + 0.15) f.hunger = -1;
    f.weary = f.wars.length > 0 ? f.weary : Math.max(0, f.weary - WAR.rests * CENTURIES);
    f.one = clamp01(f.one + CENTURIES * ONE.binds * f.danger * (1 - f.one) - CENTURIES * ONE.loosens * (1 - f.ahead) * (1 - f.danger) * (1 - f.values.LOYALTY / ONE.loyal));
    const births = CENTURIES * GROW.most * clamp01((fed - GROW.from) / (1 - GROW.from)) * (GROW.listless + (1 - GROW.listless) * f.ahead) * Math.min(1, f.one * 2);
    const deaths = CENTURIES * ((fed < GROW.from ? GROW.starve * (1 - fed / GROW.from) : 0) + ONE.fades * (1 - f.ahead) * (1 - f.one));
    if (f.within >= 0) {
      f.young = Math.max(0, f.young * (1 + births * (1 - f.young / Math.max(0.02, f.room)) - deaths));
    } else {
      // (Where time goes slower, all of it goes slower.)
      for (const k of f.suns) s.numbers[k] = Math.max(0, s.numbers[k] * (1 + s.realm.places[k].time * (births * (1 - s.numbers[k] / s.room[k]) - deaths)));
    }
    // KNOWING: many heads, and full ones; those one deals with; those who teach.
    const gain = s.realm.places[f.seat >= 0 ? f.seat : f.home].time * CENTURIES * KNOW.gain * (0.4 + 0.6 * Math.min(1, f.numbers)) * (f.heart > HARD.below ? 1 : 0.2);
    const taught = f.within >= 0 && s.out.within[f.within].stance === 'teach' ? KNOW.taught : f.within >= 0 && s.out.within[f.within].stance === 'use' ? 0.5 : 1;
    f.know = Math.min(1, f.know + gain * taught);
    for (const r of f.bonds) {
      const bond = s.out.bonds[r];
      const o = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
      if (o.know > f.know) f.know += (o.know - f.know) * KNOW.learn * CENTURIES;
    }
    // What few heads, or none to learn from, cannot keep is forgotten.
    const keeps = Math.min(1, KNOW.bare + KNOW.heads * Math.min(1, f.numbers / 3) + KNOW.others * Math.min(1, (f.bonds.length + f.suns.length / 6) / 2));
    if (f.know > keeps) {
      const was = f.know;
      f.know -= CENTURIES * KNOW.forgets * (f.know - keeps);
      // (Told once; again only if they had learnt it all anew in between.)
      if (was >= KNOW.most && f.know < KNOW.most && f.within < 0 && !f.forgot) f.forgot = because(s, 'forgot', { who: f.id, sun: f.home, much: 1 - keeps, because: f.lostGoods?.cause ?? f.lostSuns?.cause ?? -1 }) >= 0;
    } else if (f.know > 0.9) f.forgot = false;
    if (f.heart < 0.3) f.know = Math.max(KNOW.start, f.know * (1 - (1 - KNOW.lost) * CENTURIES));
  }
}

/** Sickness, every so many years: where it breaks out, whom it takes, and where the goods and a people's own ships carry it. */
function sickness(s: State): void {
  const next = new Map<number, number>();
  for (const [k, cause] of s.sick) {
    const f = s.owner[k] < 0 ? null : s.folk[s.owner[k]];
    if (f === null) continue;
    for (const w of s.realm.near[k]) {
      const way = s.realm.ways[w];
      const c = across(way, k);
      if (s.owner[c] < 0 || s.spared[c] > s.year || s.sick.has(c) || next.has(c)) continue;
      // (It goes where one goes: among their own, and with goods; an enemy's border is shut to both.)
      const own = s.owner[c] === f.id;
      if (!own && !(s.passes[k] > 0 && s.passes[c] > 0)) continue;
      if (seeded(s.realm.seed + k * 7907, s.year / SICK.every + c) >= SICK.goes) continue;
      const t = s.folk[s.owner[c]];
      next.set(c, own ? cause : because(s, 'sickness', { who: t.id, whom: f.id, sun: c, ...{ a: way.a, b: way.b }, much: SICK.dies, because: cause }));
    }
  }
  for (const f of s.live) {
    for (const k of f.suns) {
      if (s.spared[k] > s.year || next.has(k) || s.sick.has(k) || s.passes[k] <= 0 || s.ground[k] > SICK.worn) continue;
      const load = s.numbers[k] / Math.max(0.05, s.realm.green[k] + s.realm.bare[k] * f.know);
      if (load < SICK.crowd || seeded(s.realm.seed + 104_729, s.year / SICK.every + k * 4096) >= SICK.breaks * load * (1.5 - s.ground[k])) continue;
      next.set(k, because(s, 'sickness', { who: f.id, sun: k, much: SICK.dies, because: hungerOf(s, f) }));
    }
  }
  // Whom it takes: lives, and with them hearts, what was known, and what held them together.
  const struck = new Map<number, number>();
  for (const [k, cause] of next) {
    s.spared[k] = s.year + SICK.spared;
    const f = s.folk[s.owner[k]];
    f.blow = { cause, year: s.year };
    struck.set(f.id, (struck.get(f.id) ?? 0) + s.numbers[k] / Math.max(0.01, f.numbers));
    s.numbers[k] *= 1 - SICK.dies;
    if (s.youngAt[k] >= 0) s.folk[s.youngAt[k]].young *= 1 - SICK.dies;
  }
  for (const [id, part_] of struck) {
    const f = s.folk[id];
    const part = Math.min(1, part_);
    f.heart = Math.max(0, f.heart - SICK.heart * part);
    f.one = Math.max(0, f.one - SICK.one * part);
    f.know = Math.max(KNOW.start, f.know - SICK.know * part);
  }
  s.sick = next;
}

function arrivals(s: State): void {
  for (let i = s.parties.length - 1; i >= 0; i -= 1) {
    const p = s.parties[i];
    if (p.at > s.year) continue;
    s.parties.splice(i, 1);
    const f = s.folk[p.who];
    if (!f.alive) continue;
    if (s.owner[p.sun] >= 0) {
      const o = s.folk[s.owner[p.sun]];
      if (o === f) continue;
      meet(s, f, o);
      remember(s, f, o, 'gotThereFirst', because(s, 'beaten-to-it', { who: o.id, whom: f.id, sun: p.sun, much: 0.4, because: p.cause }));
      // (They turn back to where they came from, if that is still theirs.)
      if (s.owner[p.from] === f.id) s.numbers[p.from] += p.numbers * 0.8;
      continue;
    }
    setHolder(s, p.sun, f, p.cause, p.numbers);
    // (Who had lost every sun is at home where they come to land.)
    if (s.owner[f.home] !== f.id) f.home = p.sun;
    // Somebody may hold the suns next to it.
    for (const w of s.realm.near[p.sun]) {
      const way = s.realm.ways[w];
      const o = s.owner[across(way, p.sun)];
      if (o >= 0 && o !== f.id && (way.kind !== DARK || f.know >= 0.5)) meet(s, f, s.folk[o]);
    }
  }
}

/* ------------------------------------------------------------------ wars */

/** Which of the other's suns each side presses on: those worth most, over the ways between them. */
function press(s: State, c: Campaign): void {
  const [a, d] = [s.folk[c.sides[0]], s.folk[c.sides[1]]];
  for (let i = c.fronts.length - 1; i >= 0; i -= 1) {
    const way = s.realm.ways[c.fronts[i].way];
    const [oa, ob] = [s.owner[way.a], s.owner[way.b]];
    if (!((oa === a.id && ob === d.id) || (oa === d.id && ob === a.id))) endFront(s, c, i);
  }
  if (c.fronts.length >= WAR.fronts) return;
  const open: { way: number; n: number }[] = [];
  for (const k of a.suns) {
    for (const w of s.realm.near[k]) {
      const way = s.realm.ways[w];
      const o = across(way, k);
      if (s.owner[o] !== d.id || c.fronts.some((f) => f.way === w) || (way.kind === DARK && Math.max(a.know, d.know) < 0.5)) continue;
      open.push({ way: w, n: Math.max(prize(s, a, o), prize(s, d, k)) + (o === c.aim ? 5 : 0) });
    }
  }
  open.sort((p, q) => q.n - p.n || p.way - q.way);
  for (const { way } of open.slice(0, WAR.fronts - c.fronts.length)) {
    const fronts = s.out.wars[c.row].fronts;
    // (Out in the dark there is no lane to draw a front on: that fight is told by the suns that fall.)
    const dark = s.realm.ways[way].kind === DARK;
    c.fronts.push({ way, tide: 0, open: dark ? -1 : fronts.length });
    if (!dark) fronts.push({ from: s.year, to: Infinity, a: s.realm.ways[way].a, b: s.realm.ways[way].b });
  }
}

function lose(s: State, c: Campaign, sun: number, to: Folk, from: Folk): void {
  const side = c.sides[0] === to.id ? 0 : 1;
  c.taken[side] += 1;
  c.last = s.year;
  const war = s.out.wars[c.row];
  const hates = to.values.LIFE < WAR.burnBelow && opinion(to, from) <= WAR.burnHate && s.realm.places[sun].green > 0;
  const ev = because(s, hates ? 'burnt' : 'taken', { who: to.id, whom: from.id, sun, value: hates ? 'LIFE' : null, much: hates ? -opinion(to, from) / 10 : 0.5, because: war.cause });
  const lived = s.numbers[sun];
  const wasHome = from.home === sun;
  from.lostSuns = { cause: ev, year: s.year, much: lived / Math.max(0.05, from.numbers) };
  from.weary = Math.min(1, from.weary + WAR.perSun);
  remember(s, from, to, wasHome ? 'tookMyHome' : 'tookMySun', ev);
  if (wasHome) from.know = Math.max(KNOW.start, from.know - 0.08);
  // Some of those who lived there get away to their own.
  const safe = from.suns.filter((k) => k !== sun);
  if (safe.length > 0) s.numbers[safe.reduce((a, b) => (s.numbers[b] > s.numbers[a] ? b : a))] += lived * 0.2;
  setHolder(s, sun, to, ev, Math.max(0.03, lived * (hates ? 0.02 : 1 - WAR.taken)));
  if (hates) {
    layWaste(s, sun, ev);
    remember(s, from, to, 'burntMyWorld', ev);
    deed(s, 'burn', to, from, ev);
  }
  const y = s.youngAt[sun];
  if (y >= 0) {
    if (hates) end(s, s.folk[y], because(s, 'laid-waste', { who: y, whom: to.id, sun, much: 1, because: ev }));
    else {
      meet(s, to, s.folk[y], ev);
      regard(s, to, s.folk[y], sun);
    }
  }
}

function fighting(s: State): void {
  for (let w = s.campaigns.length - 1; w >= 0; w -= 1) {
    const c = s.campaigns[w];
    if (c.done) continue;
    const [a, d] = [s.folk[c.sides[0]], s.folk[c.sides[1]]];
    press(s, c);
    if (c.fronts.length === 0) {
      if (s.year - c.last > WAR.noFront) endWar(s, w, because(s, 'no-front', { who: a.id, whom: d.id, much: 0.3, because: s.out.wars[w].cause }));
      continue;
    }
    c.last = s.year;
    const all = (f: Folk): number => f.wars.reduce((n, x) => n + Math.max(1, s.campaigns[x].fronts.length), 0);
    const [fa, fd] = [arms(a) / all(a), arms(d) / all(d)];
    for (const [i, f] of [...c.fronts.entries()]) {
      // (A sun that fell a moment ago may have ended this front with it.)
      if (!c.fronts.includes(f)) continue;
      const way = s.realm.ways[f.way];
      const [mine, theirs] = s.owner[way.a] === a.id ? [way.a, way.b] : [way.b, way.a];
      const supply = (who: Folk, k: number): number => {
        const years = reachOf(s, who).years[k];
        return 1 / (1 + (Number.isFinite(years) ? years : 2_000) / WAR.supply);
      };
      // Who comes out of the dark is not seen coming.
      const sudden = way.kind === DARK ? WAR.surprise : 1;
      const pa = fa * supply(a, mine) * sudden * (f.tide < 0 ? WAR.home : 1);
      const pd = fd * supply(d, theirs) * (f.tide >= 0 ? WAR.home : 1);
      const luck = (seeded(s.realm.seed + w * 7919, s.year / TIME.step + i * 131) - 0.5) * 2 * WAR.chance;
      f.tide += CENTURIES * WAR.tide * Math.max(-1.5, Math.min(1.5, log(Math.max(1e-4, pa) / Math.max(1e-4, pd)))) + luck;
      s.numbers[mine] *= 1 - WAR.dies * CENTURIES;
      s.numbers[theirs] *= 1 - WAR.dies * CENTURIES;
      if (f.tide >= 1 || f.tide <= -1) {
        const [to, from, sun] = f.tide >= 1 ? [a, d, theirs] : [d, a, mine];
        lose(s, c, sun, to, from);
        if (c.done) break;
        press(s, c);
      }
    }
    for (const f of [a, d]) f.weary = Math.min(1, f.weary + CENTURIES * WAR.weary * (1 - 0.3 * clamp01(f.values.STRENGTH / 100)));
  }
}

/* ------------------------------------------------------------------ what comes of it */

/** Far suns that have lived their own life long enough part from their people, by the characters' rule for a child's values. */
function partings(s: State): void {
  for (const f of [...s.live]) {
    if (f.suns.length < 3) continue;
    const reach = reachOf(s, f);
    // Grown loose: what lies farthest goes first, however near it is.
    const loose = f.one < ONE.apart && f.suns.length >= ONE.suns ? f.suns.filter((k) => k !== f.home && s.numbers[k] >= PART.numbers / 2).reduce((a, k) => (a < 0 || reach.years[k] > reach.years[a] ? k : a), -1) : -1;
    if (loose >= 0) {
      const cause = because(s, 'came-apart', { whom: f.id, sun: loose, much: 1 - f.one, because: f.blow !== null && s.year - f.blow.year < 8_000 ? f.blow.cause : f.hunger });
      part(s, f, loose, cause, f.know * ONE.keeps);
      f.know *= ONE.keeps;
      f.one = ONE.after;
      continue;
    }
    for (const k of [...f.suns]) {
      if (k === f.home || s.owner[k] !== f.id || s.numbers[k] < PART.numbers) continue;
      const years = Number.isFinite(reach.years[k]) ? reach.years[k] : 4_000;
      const strain = (years / PART.far) * (1 - f.values.LOYALTY / PART.loyal) * (1.35 - 0.6 * f.heart);
      if (strain < 1) {
        f.strain.delete(k);
        continue;
      }
      const since = f.strain.get(k) ?? s.year;
      f.strain.set(k, since);
      if (s.year - since < PART.after) continue;
      const cut = !Number.isFinite(reach.years[k]);
      const cause = because(s, cut ? 'no-way-home' : 'far-from-home', { whom: f.id, sun: k, much: clamp01(strain / 2), because: cut && f.lostSuns !== null ? f.lostSuns.cause : f.hunger });
      part(s, f, k, cause, f.know);
      break;
    }
  }
}
/** The suns nearer to `k` than to the old home go their own way with it. */
function part(s: State, f: Folk, k: number, cause: number, know: number): void {
      const t = begin(s, k, childValues(VALUES, [f.values, f.values], `${s.realm.seed}|${f.id}|${k}|${s.year}`), know, f.id, cause);
      s.out.causes[cause].who = t.id;
      const own = new Set(f.suns);
      const theirs = f.suns.filter((c) => c !== f.home && (c === k || nearer(s, c, k, f.home, own)));
      for (const c of theirs) setHolder(s, c, t, cause, s.numbers[c]);
      meet(s, t, f, cause);
      for (const [x, y] of [[t, f], [f, t]] as const) remember(s, x, y, 'kin');
      remember(s, f, t, 'leftUs', cause);
      for (const o of s.live) if (o !== f && o !== t && f.known.includes(o.id) && theirs.some((c) => s.realm.near[c].some((w) => s.owner[across(s.realm.ways[w], c)] === o.id))) meet(s, t, o);
      t.next = s.year + 300;
}
function nearer(s: State, c: number, to: number, than: number, own: ReadonlySet<number>): boolean {
  if (!own.has(c)) return false;
  const [p, q, h] = [s.realm.places[c], s.realm.places[to], s.realm.places[than]];
  const d = (u: typeof p, v: typeof p): number => (u.x - v.x) ** 2 + (u.y - v.y) ** 2 + (u.z - v.z) ** 2;
  return d(p, q) * 1.7 < d(p, h);
}

function endings(s: State): void {
  for (const f of [...s.live]) {
    for (const k of [...f.suns]) {
      if (s.numbers[k] >= (s.realm.green[k] > 0 ? 0.004 : FOOD.fewest) || f.seat === k) continue;
      setHolder(s, k, null, because(s, f.hunger >= 0 ? 'starved' : 'faded', { who: f.id, sun: k, because: f.hunger }));
    }
    const some = f.within >= 0 ? f.young : f.suns.reduce((n, k) => n + s.numbers[k], 0);
    if (some >= 0.008 || s.parties.some((p) => p.who === f.id)) continue;
    const lost = f.lostSuns !== null && s.year - f.lostSuns.year < 4_000;
    end(s, f, because(s, lost ? 'overrun' : f.hunger >= 0 ? 'starved' : 'faded', { who: f.id, whom: lost ? s.out.causes[f.lostSuns!.cause].who : -1, sun: f.home, much: 1, because: lost ? f.lostSuns!.cause : f.hunger }));
  }
}

function works(s: State): void {
  for (const f of s.live) {
    const b = f.builds;
    if (b === null || b.done > s.year) continue;
    f.builds = null;
    if (s.owner[b.sun] !== f.id) continue;
    s.works[b.sun].push(s.out.works.length);
    s.out.works.push({ from: s.year, to: Infinity, kind: b.kind, sun: b.sun, people: f.id, cause: b.cause, end: -1, dark: Infinity, dims: b.kind === 'swarm' ? WORKS.swarm.dims : 0 });
  }
}

function lights(s: State): void {
  for (let k = 0; k < s.owner.length; k += 1) {
    if (s.burnt[k] >= 0 && s.ground[k] >= GROUND.bears) {
      s.out.burnt[s.burnt[k]].to = s.year;
      s.burnt[k] = -1;
    }
    const o = s.owner[k];
    const y = s.youngAt[k];
    const n = (o < 0 ? 0 : s.numbers[k]) + (y < 0 ? 0 : s.folk[y].young);
    const row = s.light[k] < 0 ? null : s.out.lights[s.light[k]];
    if (o < 0) {
      if (row !== null && row.level !== 0) setLight(s, k, row.people, 0, s.out.holds.findLast((h) => h.sun === k)?.end ?? -1);
      continue;
    }
    const was = row !== null && row.people === o ? row.level : 0;
    // (A level is left a little later than it is reached, so that nobody's lights flicker on a line.)
    const level: Light['level'] = n >= (was >= 3 ? 0.6 : 0.75) ? 3 : n >= (was >= 2 ? 0.15 : 0.22) ? 2 : 1;
    setLight(s, k, o, level, s.out.holds[s.hold[k]].cause);
  }
}

/* ------------------------------------------------------------------ the run */

export function historyOf(galaxy: GalaxyFacts, ask: Ask = {}): PeoplesHistory {
  const from = ask.from ?? TIME.from;
  const years = ask.years ?? TIME.years;
  const mean = ask.wake ?? WAKE.mean;
  const realm = realmOf(galaxy, from);
  const n = realm.places.length;
  const s: State = {
    realm, from, year: 0,
    out: { seed: galaxy.seed, from, years, peoples: [], holds: [], ways: [], wars: [], lights: [], within: [], bonds: [], closed: [], works: [], burnt: [], causes: [] },
    folk: [], live: [], owner: new Int16Array(n).fill(-1), numbers: new Float64Array(n), room: new Float64Array(n).fill(0.02), ground: new Float64Array(n).fill(1), swing: new Float64Array(n).fill(1), youngAt: new Int16Array(n).fill(-1),
    hold: new Int32Array(n).fill(-1), light: new Int32Array(n).fill(-1), burnt: new Int32Array(n).fill(-1), way: new Int32Array(realm.ways.length).fill(-1), works: realm.places.map(() => []),
    ripe: new Float64Array(n), wants: new Float64Array(n).fill(Infinity), passes: new Float64Array(n), parties: [], bonds: new Set(), passing: null, campaigns: [], sick: new Map(), spared: new Float64Array(n).fill(-Infinity), met: new Map(), closed: new Map(), ground_: 0, names: new Map(), picked: ask.picked,
  };
  const turns = new Int32Array(n);
  const were: { k: number; late: number }[] = [];
  for (let k = 0; k < n; k += 1) {
    const p = realm.places[k];
    if (p.green <= 0) continue;
    s.wants[k] = patience(s, k, 0);
    // (Had somebody woken here before one looks? The same chance, over all its green years.)
    if (p.long > 0 && seeded(p.seed, 31) < 1 - exp((-(p.ready / p.long) * p.greenFor) / mean)) were.push({ k, late: seeded(p.seed, 32) });
  }
  // Of many, those whose own numbers come first; each wakes in its own year.
  were.sort((a, b) => a.late - b.late || a.k - b.k);
  were.slice(0, BEFORE.most).forEach(({ k }, i) => (s.ripe[k] = s.wants[k] - (((i / BEFORE.most) * BEFORE.apart) / mean) * realm.places[k].ready));
  const from_ = were.length > 0 ? -BEFORE.years : 0;
  const steps = Math.floor((years - from_) / TIME.step);
  for (let i = 0; i < steps; i += 1) {
    s.year = from_ + i * TIME.step;
    if (s.year % SWING.every === 0) skies(s);
    if (s.year % WAKE.every === 0) wakings(s, mean, turns);
    if (s.year % SICK.every === 0) sickness(s);
    living(s);
    growing(s);
    arrivals(s);
    fighting(s);
    for (let f = 0; f < s.live.length; f += 1) if (s.live[f].next <= s.year) think(s, s.live[f]);
    works(s);
    if (s.year % PART.every === 0) {
      partings(s);
      endings(s);
      lights(s);
    }
    ask.look?.(s);
  }
  return told(s.out);
}

/** What only happened in somebody's head, and led to nothing, is let go: the causes that no row and no other cause points at, but for those that are deeds themselves. */
const DEEDS: ReadonlySet<CauseKind> = new Set<CauseKind>(['gift', 'refused', 'raid', 'word-broken', 'opened', 'taken', 'burnt', 'refuge', 'beaten-to-it', 'shut-out', 'lost-goods', 'cooled', 'sickness', 'forgot']);
function told(all: PeoplesHistory): PeoplesHistory {
  // (A row that ended in the year it began held for nobody; what was over before year 0 is not told, but for who they were and what they built.)
  const lasted = <T extends { from: number; to: number }>(list: T[]): T[] => list.filter((r) => r.to > r.from && r.to > 0);
  const h: PeoplesHistory = {
    ...all, holds: lasted(all.holds), ways: lasted(all.ways), lights: lasted(all.lights), within: lasted(all.within), bonds: lasted(all.bonds), closed: lasted(all.closed), works: all.works, burnt: lasted(all.burnt),
    wars: lasted(all.wars).map((w) => ({ ...w, fronts: lasted(w.fronts) })),
  };
  const keep = h.causes.map((c) => c.year >= 0 && DEEDS.has(c.kind));
  const rows = [h.peoples, h.holds, h.ways, h.wars, h.lights, h.within, h.bonds, h.closed, h.works, h.burnt] as { cause: number; end?: number }[][];
  for (const list of rows) for (const r of list) {
    if (r.cause >= 0) keep[r.cause] = true;
    if (r.end !== undefined && r.end >= 0) keep[r.end] = true;
  }
  for (let k = h.causes.length - 1; k >= 0; k -= 1) if (keep[k] && h.causes[k].because >= 0) keep[h.causes[k].because] = true;
  let n = 0;
  const now = keep.map((k) => (k ? n++ : -1));
  for (const list of rows) for (const r of list) {
    if (r.cause >= 0) r.cause = now[r.cause];
    if (r.end !== undefined && r.end >= 0) r.end = now[r.end];
  }
  const causes = h.causes.filter((_, k) => keep[k]);
  for (const c of causes) if (c.because >= 0) c.because = now[c.because];
  return { ...h, causes };
}

