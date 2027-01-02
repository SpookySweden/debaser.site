import { curve, hardScore, pickBest, score } from '../core/sim/brainMath';
import { approval, type Act, type ValueName } from '../core/sim/Values';
import { ACTS, CHOICE, CROWD, GOODS, KNOW, LIKES, NEIGHBOURS, RAID, WAR, WORKS, type ActName } from './laws';
import { across, DARK, trail, walk, yearsAlong } from './realm';
import {
  alongWay, arms, because, bind, bondWith, BRAIN, clamp01, closeTo, deed, desperate, endBond, endWar, goodsOf, grudge, HARD, hungerOf, isShort, layWaste, leaveWithin, makeWar, meet, openAgain, opinion, passingBy, reachOf, remember, roll, setHolder,
  takeIn, touches, TRIED, warWith, type Folk, type State,
} from './state';
import type { CauseKind, Stance } from './facts';

/**
 * WHAT A PEOPLE DOES NEXT. It weighs every choice it has by the characters' own sums (`brainMath.ts`) and picks among the best, as a
 * character does: what it needs, what it would gain, how likely that is, how far it is; less what its four values hold against the deed,
 * the less the more desperate it is. Each choice carries why: the cause it is done for, and the cause behind that one.
 * Nothing here knows the hour or says what should happen: where no choice is worth more than tending what one has, one tends it.
 */

export type Choice = { kind: string; on: number; score: number; do: () => void };

/** How its values tip a choice (`brain.json` values, by the characters' own rule). */
type Tip = 'repay' | 'share' | 'friend' | 'armour' | 'band';
function tip(f: Folk, as: Tip, value: ValueName = BRAIN.values.actions[as] as ValueName): number {
  const { base, per, baseFor, perFor } = BRAIN.values;
  return Math.min(1, Math.max(0.05, ((baseFor as Record<string, number>)[as] ?? base) + f.values[value] * ((perFor as Record<string, number>)[as] ?? per)));
}
/** What its own values hold against a deed; less if it is done to one it cannot stand, more to a friend. */
function guilt(f: Folk, name: ActName, to: Folk | null): number {
  const wrong = Math.max(0, -approval(ACTS[name] as unknown as Act, f.values)) * HARD.guilt;
  return wrong * (to === null ? 1 : 1 + opinion(f, to) / 20);
}
/** The value that speaks loudest for a deed in this people, for the telling. */
function loudest(f: Folk, name: ActName): ValueName | null {
  let [best, most]: [ValueName | null, number] = [null, 0.1];
  for (const [v, w] of Object.entries(ACTS[name].values) as [ValueName, number][]) if ((w * f.values[v]) / 100 > most) [best, most] = [v, (w * f.values[v]) / 100];
  return best;
}
const far = (years: number): number => curve(HARD.choices.search.distance as [number, number][], years);
const lately = (s: State, f: Folk, what: number, years: number): boolean => (f.tried.get(what) ?? -Infinity) > s.year - years;

/** What a people would gain by living at a sun: the room there, and the food of a green world. */
export function worth(s: State, f: Folk, k: number): number {
  const p = s.realm.places[k];
  const built = s.works[k].reduce((a, w) => a + (s.out.works[w].kind === 'ring' ? 0.5 : 0), 0);
  return p.green * (s.youngAt[k] >= 0 ? 0.3 : 1) * Math.min(1, s.ground[k] * 1.5) + p.bare * f.know + built;
}

/** ...and what it is worth to take: that, and the goods that pass there, which pay their way. */
export const prize = (s: State, f: Folk, k: number): number => worth(s, f, k) + Math.min(GOODS.most, s.passes[k] * GOODS.passing);

/** The lanes and the dark ways that lead from its ground to suns nobody holds. */
function frontier(s: State, f: Folk): { sun: number; way: number; years: number }[] {
  const out: { sun: number; way: number; years: number }[] = [];
  const home = reachOf(s, f);
  for (const k of f.suns) {
    if (!Number.isFinite(home.years[k])) continue;
    for (const w of s.realm.near[k]) {
      const way = s.realm.ways[w];
      const c = across(way, k);
      if (s.owner[c] >= 0 || s.parties.some((p) => p.who === f.id && p.sun === c) || lately(s, f, TRIED.left + c, CHOICE.back) || (way.kind === DARK && f.know < 0.5)) continue;
      const years = home.years[k] + yearsAlong(way, f.know);
      const known = out.find((o) => o.sun === c);
      if (known === undefined) out.push({ sun: c, way: w, years });
      else if (years < known.years) [known.way, known.years] = [w, years];
    }
  }
  return out;
}

/** Sends its choice of a sun among the options; gives back how many suns it never lived by are open to it, and how many of any worth. */
function goingOut(s: State, f: Folk, des: number, crowd: number, options: Choice[]): { fresh: number; good: number } {
  if (f.know < KNOW.leaves || f.suns.length === 0) return { fresh: 0, good: 1 };
  const open = frontier(s, f);
  // What is left to reach for: suns it has never lived by, each by what it would be worth to it.
  const fresh = open.reduce((a, o) => a + (f.been.has(o.sun) ? 0 : clamp01(worth(s, f, o.sun) / 0.3)), 0);
  const push = Math.max(clamp01((crowd - 0.6) / 0.5), des);
  const good = open.filter((o) => worth(s, f, o.sun) >= 0.3).length;
  const hungry = isShort(f);
  let best: Choice | null = null;
  for (const o of open) {
    const wonder = f.been.has(o.sun) ? 0 : 0.3 + 0.35 * f.know;
    const pull = Math.max(push, wonder * f.heart);
    // (Who has run short looks for what bears food, and a rock bears next to none.)
    const gain = clamp01(0.15 + (worth(s, f, o.sun) - (hungry ? s.realm.bare[o.sun] * f.know * 0.8 : 0)) * 0.8);
    const n = score(HARD.choices.search.weight, [pull, gain, far(o.years)]);
    if (best !== null && n <= best.score) continue;
    const kind: CauseKind = pull > push ? 'wonder' : des >= clamp01((crowd - 0.6) / 0.5) ? 'hunger' : 'room';
    best = {
      kind: 'settle', on: o.sun, score: n,
      do: () => {
        const from = across(s.realm.ways[o.way], o.sun);
        const cause = because(s, kind, { who: f.id, sun: o.sun, ...alongWay(s, o.way), much: pull, because: kind === 'hunger' ? f.hunger : -1 });
        const numbers = Math.min(0.06, f.numbers * 0.1);
        s.numbers[from] = Math.max(0.005, s.numbers[from] - numbers);
        s.parties.push({ who: f.id, sun: o.sun, from, way: o.way, at: s.year + Math.max(1, Math.round(yearsAlong(s.realm.ways[o.way], f.know))), numbers, know: f.know, cause });
      },
    };
  }
  if (best !== null) options.push(best);
  return { fresh, good };
}

/** The way goods would go between two homes: lanes only, never through the ground of one who is at war with either or has shut it. */
function wayOfGoods(s: State, a: Folk, b: Folk): { suns: number[]; years: number } | null {
  const shutTo = (o: number): boolean => s.closed.has(o * 4096 + a.id) || s.closed.has(o * 4096 + b.id) || warWith(s, a, o) >= 0 || warWith(s, b, o) >= 0;
  const w = walk(s.realm, a.home, Math.max(a.know, b.know), (k) => s.owner[k] < 0 || s.owner[k] === a.id || s.owner[k] === b.id || !shutTo(s.owner[k]), (way) => way.kind !== DARK, b.home);
  const suns = trail(s.realm, w, b.home);
  return suns.length === 0 ? null : { suns, years: w.years[b.home] };
}

function dealings(s: State, f: Folk, des: number, options: Choice[]): void {
  const fed = f.numbers > 0 ? f.food / f.numbers : 1;
  const home = reachOf(s, f).years;
  for (const id of f.known) {
    const o = s.folk[id];
    if (o.within >= 0 || o.suns.length === 0 || warWith(s, f, id) >= 0) continue;
    const like = opinion(f, o);
    const theirs = opinion(o, f);
    const near = far(home[o.home] === Infinity ? 600 : home[o.home]);
    // GOODS: the characters' trade: it takes two to agree, and a way between them.
    if (bondWith(s, f, o.id, 'trade') < 0 && like > LIKES.hate && !lately(s, f, TRIED.goods + o.id, GOODS.again) && f.know > KNOW.leaves && o.know > KNOW.leaves && f.bonds.length < 12) {
      const agree = clamp01(HARD.choices.trade.agree.base + HARD.choices.trade.agree.perImpression * theirs + 0.2);
      const want = clamp01(0.35 + 0.6 * clamp01(1.15 - fed));
      options.push({
        kind: 'goods', on: o.id, score: score(HARD.choices.trade.weight, [want, agree, near]) * tip(f, 'band', 'SHARING'),
        do: () => {
          f.tried.set(TRIED.goods + o.id, s.year);
          const way = theirs <= LIKES.hate || roll(s, f) >= agree ? null : wayOfGoods(s, f, o);
          if (way === null || way.years > 3_000) return;
          bind(s, 'trade', f, o, because(s, 'goods', { who: f.id, whom: o.id, sun: o.home, much: want, because: des > 0 ? f.hunger : -1 }), way.suns);
          for (const [x, y] of [[f, o], [o, f]]) remember(s, x, y, 'traded');
          // (Who lives along the way hears of both.)
          for (const k of way.suns) if (s.owner[k] >= 0) for (const x of [f, o]) meet(s, x, s.folk[s.owner[k]]);
        },
      });
    }
    // A GIFT to one who goes hungry, unasked (the characters' SHARE FOOD).
    if (fed > 1.05 && des === 0 && desperate(o) > 0.15 && like > LIKES.hate && !lately(s, f, TRIED.gift + o.id, GOODS.again)) {
      const need = desperate(o);
      options.push({
        kind: 'gift', on: o.id, score: score(BRAIN.actions.share.weight, [0.5 + need / 2, near]) * tip(f, 'share'),
        do: () => {
          f.tried.set(TRIED.gift + o.id, s.year);
          const ev = because(s, 'gift', { who: f.id, whom: o.id, sun: o.home, value: 'SHARING', much: need, because: o.hunger });
          o.raid.push({ to: s.year + RAID.years * 2, takes: -GOODS.gift * f.numbers });
          f.raid.push({ to: s.year + RAID.years * 2, takes: GOODS.gift * f.numbers });
          remember(s, o, f, 'fedMe', ev);
          deed(s, 'feed', f, o, ev);
        },
      });
    }
    // ...and ASKING for it (the characters' NEGOTIATE).
    if (des > 0 && o.food > o.numbers * 1.02 && !lately(s, f, TRIED.ask + o.id, GOODS.again)) {
      const agree = clamp01(HARD.choices.plead.agree.base + HARD.choices.plead.agree.perImpression * theirs + 0.3 * (o.values.SHARING / 100));
      options.push({
        kind: 'ask', on: o.id, score: hardScore(HARD.choices.plead.weight, [des, agree, near], 0, des),
        do: () => {
          f.tried.set(TRIED.ask + o.id, s.year);
          const yes = roll(s, f) < agree;
          const ev = because(s, yes ? 'gift' : 'refused', { who: o.id, whom: f.id, sun: f.home, value: yes ? 'SHARING' : null, much: des, because: f.hunger });
          remember(s, f, o, yes ? 'fedMe' : 'refusedMe', ev);
          deed(s, yes ? 'feed' : 'refuse', o, f, ev);
          if (!yes) return;
          f.raid.push({ to: s.year + RAID.years * 2, takes: -GOODS.gift * o.numbers });
          o.raid.push({ to: s.year + RAID.years * 2, takes: GOODS.gift * o.numbers });
        },
      });
    }
    // A PACT: one foe or one fear in common, or simply being alike.
    if (bondWith(s, f, o.id, 'ally') < 0 && like >= LIKES.like && theirs >= LIKES.like && !lately(s, f, TRIED.pact + o.id, GOODS.again)) {
      let [foe, most] = [-1, 0];
      for (const [q] of touches(s, f)) {
        const t = s.folk[q];
        const fear = q === o.id ? 0 : Math.max(warWith(s, f, q) >= 0 ? 0.9 : 0, clamp01((arms(t) / Math.max(0.01, arms(f)) - 0.8) / 1.5) * clamp01(0.4 - opinion(f, t) / 10));
        if (fear > most) [foe, most] = [q, fear];
      }
      const like_ = clamp01((like + theirs) / 16);
      options.push({
        kind: 'pact', on: o.id, score: score(HARD.choices.band.weight, [Math.max(most, like_), near]) * tip(f, 'band'),
        do: () => {
          f.tried.set(TRIED.pact + o.id, s.year);
          bind(s, 'ally', f, o, because(s, most > like_ ? 'common-foe' : 'likeness', { who: f.id, whom: o.id, sun: o.home, value: 'LOYALTY', much: Math.max(most, like_), because: foe >= 0 && most > like_ ? grudge(f, s.folk[foe]) : -1 }));
        },
      });
    }
  }
}

/** A lane shut to another whose goods pass through, or opened again. */
function gates(s: State, f: Folk, options: Choice[]): void {
  for (const key of s.closed.keys()) {
    if (Math.floor(key / 4096) !== f.id) continue;
    const o = s.folk[key % 4096];
    const like = opinion(f, o);
    if (like < 0 || warWith(s, f, o.id) >= 0) continue;
    options.push({ kind: 'open', on: o.id, score: score(CHOICE.open, [clamp01(0.5 + like / 10)]) * tip(f, 'friend', 'SHARING'), do: () => openAgain(s, f.id, o.id, because(s, 'opened', { who: f.id, whom: o.id })) });
  }
  const seen = new Map<number, number[]>();
  for (const i of passingBy(s, f)) {
    for (const id of s.out.bonds[i].sides) seen.set(id, [...(seen.get(id) ?? []), i]);
  }
  for (const [q, rows] of seen) {
    const o = s.folk[q];
    const like = opinion(f, o);
    if (like >= 0 || s.closed.has(f.id * 4096 + q)) continue;
    const spite = clamp01(-like / 8);
    const fear = touches(s, f).has(q) ? clamp01((arms(o) / Math.max(0.01, arms(f)) - 0.9) / 1.5) : 0;
    const hurts = clamp01(0.35 + rows.length * 0.25);
    options.push({
      kind: 'shut', on: q, score: hardScore(CHOICE.close, [Math.max(spite, fear * 0.8), hurts], guilt(f, 'close', o) * 0.6, desperate(f)),
      do: () => {
        const ev = because(s, 'shut-out', { who: f.id, whom: q, sun: s.out.bonds[rows[0]].way.find((k) => s.owner[k] === f.id) ?? -1, much: Math.max(spite, fear), because: grudge(f, o) });
        let lost = 0;
        for (const r of rows) {
          const bond = s.out.bonds[r];
          lost += goodsOf(s, r);
          closeTo(s, f, q, bond.way, ev);
          endBond(s, r, ev);
        }
        const much = clamp01(lost / Math.max(0.05, o.numbers * 0.25));
        o.shut.set(f.id, { cause: ev, much, year: s.year });
        o.lostGoods = { cause: ev, year: s.year, much: lost / Math.max(0.05, o.numbers) };
        remember(s, o, f, 'shutMeOut', ev);
        deed(s, 'close', f, o, ev);
      },
    });
  }
}

/** Taking what is another's: for a while (a raid), or for good (a war). */
function force(s: State, f: Folk, des: number, crowd: number, good: number, options: Choice[]): void {
  for (const [q, ways] of touches(s, f)) {
    const o = s.folk[q];
    if (!o.alive || warWith(s, f, q) >= 0 || bondWith(s, f, q, 'ally') >= 0) continue;
    const like = opinion(f, o);
    const odds = arms(f) / Math.max(0.01, arms(o) * WAR.home) / (1 + 0.5 * f.wars.length) * (1 + 0.35 * o.wars.length);
    const chance = odds / (1 + odds);
    const aim = ways.map((w) => (s.owner[s.realm.ways[w].a] === q ? s.realm.ways[w].a : s.realm.ways[w].b)).reduce((a, b) => (prize(s, f, b) > prize(s, f, a) ? b : a));
    const gain = clamp01(0.2 + prize(s, f, aim) * 0.6);
    if (!lately(s, f, TRIED.raid + q, RAID.again) && o.food > 0.05) {
      options.push({
        kind: 'raid', on: q, score: hardScore(HARD.choices.steal.weight, [Math.max(des, 0.15), chance, 0.9], guilt(f, 'raid', o), des) * tip(f, 'armour'),
        do: () => {
          f.tried.set(TRIED.raid + q, s.year);
          const ev = because(s, 'raid', { who: f.id, whom: q, sun: aim, ...alongWay(s, ways[0]), value: loudest(f, 'raid'), much: des, because: des > 0 ? f.hunger : grudge(f, o) });
          const takes = RAID.share * Math.min(o.food, f.numbers * 1.5) * chance * 1.5;
          f.raid.push({ to: s.year + RAID.years, takes: -takes });
          o.raid.push({ to: s.year + RAID.years, takes });
          s.numbers[aim] *= 1 - RAID.dies;
          remember(s, o, f, 'raidedMe', ev);
          deed(s, 'raid', f, o, ev);
        },
      });
    }
    if (lately(s, f, TRIED.war + q, WAR.again * (1 + (f.tried.get(TRIED.cost + q) ?? 0)) ** 2)) continue;
    const shut = f.shut.get(q);
    // (-2: the cause behind it is that they press on us; -3: what has made us hungry: told only if it comes to something.)
    const short = isShort(f);
    const reasons: [CauseKind, number, number][] = [
      ['rich-lane', clamp01((s.passes[aim] / Math.max(0.1, f.numbers)) * 4) * (0.85 - f.values.SHARING / 250), s.out.bonds[s.passes[aim] > 0 ? ([...s.bonds].find((b) => s.out.bonds[b].way.includes(aim)) ?? 0) : 0]?.cause ?? -1],
      ['hunger', Math.max(des * 1.2, short ? clamp01(0.25 + (crowd - CROWD.plain) / CROWD.full) * 1.1 : 0) * gain, -3],
      ['choke', shut === undefined ? 0 : shut.much * (s.year - shut.year < 12_000 ? 1 : 0.5), shut?.cause ?? -1],
      ['penned-in', good > 0 || short ? 0 : clamp01(0.25 + (crowd - CROWD.plain) / CROWD.full) * (crowd > CROWD.plain ? 1 : 0) * gain * 1.1, f.pressed.has(q) ? -2 : -1],
      ['old-wrong', like > LIKES.hate ? 0 : clamp01(-like / 8), grudge(f, o)],
      // (A neighbour that has grown past them: feared the more, the less it is liked, and not at all by friends.)
      ['fear', clamp01((arms(o) / Math.max(0.01, arms(f)) - 1) / 1.2) * clamp01(0.35 - like / 9), f.pressed.has(q) ? -2 : grudge(f, o)],
    ];
    for (const a of f.bonds) {
      const bond = s.out.bonds[a];
      if (bond.kind !== 'ally') continue;
      const friend = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
      const war = warWith(s, friend, q);
      if (war >= 0) reasons.push(['word-kept', clamp01(0.25 + tip(f, 'repay', 'LOYALTY') * 0.8), s.out.wars[war].cause]);
    }
    // The strongest reason names the war; the others lend it weight.
    const [kind, top, behind] = reasons.reduce((a, b) => (b[1] > a[1] ? b : a));
    if (top <= 0) continue;
    const much = clamp01(top + 0.3 * (reasons.reduce((a, r) => a + Math.max(0, r[1]), 0) - top));
    options.push({
      kind: 'war', on: q, score: hardScore(CHOICE.war, [much, chance, 1 - f.weary], guilt(f, 'war', o) * (kind === 'word-kept' ? 0.6 : 1), des) * tip(f, 'armour'),
      do: () => {
        const root = behind === -2 ? because(s, 'pressed', { who: q, whom: f.id, ...alongWay(s, ways[0]), much: f.pressed.get(q) ?? 0.5, because: isShort(o) ? hungerOf(s, o) : -1 }) : behind === -3 ? hungerOf(s, f) : behind;
        const cause = because(s, kind, { who: f.id, whom: q, sun: aim, ...alongWay(s, ways.find((w) => s.realm.ways[w].a === aim || s.realm.ways[w].b === aim) ?? ways[0]), value: kind === 'word-kept' ? 'LOYALTY' : loudest(f, 'war'), much, because: root });
        if (kind === 'word-kept') for (const a of f.bonds) {
          const bond = s.out.bonds[a];
          const friend = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
          if (bond.kind === 'ally' && warWith(s, friend, q) >= 0) remember(s, friend, f, 'stoodByMe', cause);
        }
        makeWar(s, f, o, cause, aim);
      },
    });
  }
}

function atWar(s: State, f: Folk, options: Choice[]): void {
  for (const w of f.wars) {
    const c = s.campaigns[w];
    const mine = c.sides[0] === f.id ? 0 : 1;
    const o = s.folk[c.sides[1 - mine]];
    const won = mine === 0 && s.owner[c.aim] === f.id;
    const losing = clamp01((c.taken[1 - mine] - c.taken[mine]) * 0.15);
    const enough = Math.max(f.weary, won ? 0.55 : 0, losing);
    options.push({
      kind: 'peace', on: o.id, score: score(CHOICE.peace, [clamp01(enough * 1.3), lately(s, f, TRIED.peace + o.id, 800) ? 0.2 : 1]),
      do: () => {
        f.tried.set(TRIED.peace + o.id, s.year);
        // (The other has to have had enough as well, or have got what it came for.)
        const theirs = Math.max(o.weary, mine === 1 && s.owner[c.aim] === o.id ? 0.6 : 0, clamp01((c.taken[mine] - c.taken[1 - mine]) * 0.2), (opinion(o, f) + 10) / 40);
        if (theirs < 0.28 + 0.1 * (o.values.STRENGTH / 100)) return;
        const ev = because(s, won || (mine === 1 && s.owner[c.aim] === o.id) ? 'won' : 'spent', { who: f.id, whom: o.id, sun: c.aim, much: enough, because: s.out.wars[w].cause });
        endWar(s, w, ev);
        for (const [x, y] of [[f, o], [o, f]]) remember(s, x, y, 'madePeace');
      },
    });
  }
}

/** Called on and not come: an ally attacked long since, and this one still at peace with the foe, though it could reach it. */
function keptFaith(s: State, f: Folk): void {
  for (const a of [...f.bonds]) {
    const bond = s.out.bonds[a];
    if (bond.kind !== 'ally') continue;
    const friend = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
    const call = friend.wars.find((w) => s.campaigns[w].sides[1] === friend.id && s.year - s.out.wars[w].from > 2_500 && touches(s, f).has(s.campaigns[w].sides[0]) && warWith(s, f, s.campaigns[w].sides[0]) < 0);
    if (call === undefined) {
      if (opinion(f, friend) < 0) endBond(s, a, because(s, 'cooled', { who: f.id, whom: friend.id, because: grudge(f, friend) }));
      continue;
    }
    const ev = because(s, 'word-broken', { who: f.id, whom: friend.id, much: 1 - tip(f, 'repay', 'LOYALTY'), because: s.out.wars[call].cause });
    endBond(s, a, ev);
    remember(s, friend, f, 'leftMeToIt', ev);
    deed(s, 'forsake', f, friend, ev);
  }
}

/** Drawing in, moving house, building. */
function atHome(s: State, f: Folk, des: number, crowd: number, options: Choice[]): void {
  if (f.suns.length > 1) {
    const home = reachOf(s, f);
    // (Only from the outside in: a sun the way home of others leads through is not given up.)
    const through = new Set(f.suns.filter((k) => home.via[k] >= 0).map((k) => across(s.realm.ways[home.via[k]], k)));
    const edge = f.suns.filter((k) => k !== f.home && !through.has(k) && s.numbers[k] < 0.6).reduce((a, b) => (a < 0 || worth(s, f, b) * 900 - home.years[b] < worth(s, f, a) * 900 - home.years[a] ? b : a), -1);
    if (edge >= 0) {
      // (Who is short of room gives up none.)
      const burden = isShort(f) && s.realm.green[edge] <= 0 ? 0.7 : 0;
      const idle = clamp01(1.15 - f.ahead * 1.6) * (1.2 - 0.5 * f.heart) * clamp01((CROWD.plain + 0.1 - crowd) / 0.15);
      options.push({
        kind: 'leave', on: edge, score: score(CHOICE.leave, [Math.max(idle, des * 0.8, burden), 1 - far(Math.min(2_400, home.years[edge])) * 0.5]),
        do: () => {
          const ev = because(s, Math.max(des * 0.8, burden) > idle ? 'drew-in' : 'nothing-left', { who: f.id, sun: edge, much: Math.max(idle, des, burden), because: Math.max(des * 0.8, burden) > idle ? hungerOf(s, f) : -1 });
          f.tried.set(TRIED.left + edge, s.year);
          s.numbers[f.home] += s.numbers[edge] * 0.5;
          setHolder(s, edge, null, ev);
        },
      });
    }
  }
  // MOVE HOUSE: few are left and the foe stands at the door; the dark beyond the lanes hides one.
  if (f.wars.length > 0 && f.suns.length <= 2 && f.suns.length > 0 && !lately(s, f, TRIED.flee, CHOICE.back)) {
    const foe = s.folk[s.campaigns[f.wars[0]].sides[s.campaigns[f.wars[0]].sides[0] === f.id ? 1 : 0]];
    const danger = clamp01(arms(foe) / Math.max(0.01, arms(f)) / 3);
    const w = walk(s.realm, f.home, f.know, (k) => s.owner[k] < 0, () => true);
    let [to, most] = [-1, 0];
    for (let k = 0; k < s.owner.length; k += 1) {
      if (s.owner[k] >= 0 || !Number.isFinite(w.years[k]) || w.via[k] < 0) continue;
      const hid = s.realm.near[k].every((x) => s.realm.ways[x].kind >= 2) ? 1.5 : 1;
      const n = (0.1 + worth(s, f, k)) * hid * far(w.years[k] * 0.5);
      if (n > most) [to, most] = [k, n];
    }
    if (to >= 0) {
      options.push({
        kind: 'flee', on: to, score: score(CHOICE.flee, [danger, clamp01(most * 1.5)]) * (1 - 0.3 * clamp01(f.values.STRENGTH / 100)),
        do: () => {
          f.tried.set(TRIED.flee, s.year);
          const ev = because(s, 'refuge', { who: f.id, whom: foe.id, sun: to, much: danger, because: s.out.wars[f.wars[0]].cause });
          s.parties.push({ who: f.id, sun: to, from: f.home, way: w.via[to], at: s.year + Math.max(1, Math.round(w.years[to])), numbers: f.numbers * 0.7, know: f.know, cause: ev });
          for (const k of f.suns) s.numbers[k] *= 0.3;
        },
      });
    }
  }
  if (f.builds === null && f.know >= WORKS.know && f.wars.length === 0 && !lately(s, f, TRIED.build, WORKS.again)) {
    const mine = f.suns.filter((k) => s.numbers[k] > 0.5 && s.works[k].length === 0).sort((a, b) => s.numbers[b] - s.numbers[a] || a - b)[0];
    const standing = f.suns.reduce((a, k) => a + s.works[k].length, 0);
    if (mine !== undefined && standing < WORKS.most) {
      const p = s.realm.places[mine];
      const lead = (['LIFE', 'SHARING', 'LOYALTY', 'STRENGTH'] as const).reduce((a, b) => (f.values[b] > f.values[a] ? b : a));
      const needs = clamp01((crowd - CROWD.plain + 0.05) / CROWD.full);
      const kind = needs > 0.3 && (p.light < WORKS.swarm.light || p.dim) ? 'swarm' : needs > 0.3 && f.values.SHARING > 15 ? 'ring' : 'mark';
      // (One mark is enough to be remembered by.)
      const why = kind === 'mark' ? (f.suns.some((k) => s.works[k].some((w) => s.out.works[w].kind === 'mark' && s.out.works[w].people === f.id)) ? 0 : clamp01((f.values[lead] - 10) / 70)) : needs;
      options.push({
        kind: 'build', on: mine, score: score(CHOICE.build, [why, clamp01((f.heart - 0.4) / 0.4), f.know]),
        do: () => {
          f.tried.set(TRIED.build, s.year);
          f.builds = { kind, sun: mine, done: s.year + WORKS.years, cause: because(s, kind, { who: f.id, sun: mine, value: kind === 'swarm' ? null : lead, much: why }) };
        },
      });
    }
  }
}

/** What an old people does about a young one that woke in its ground: of its own values, and its own hunger. */
export function regard(s: State, f: Folk, young: Folk, sun: number): void {
  const des = desperate(f);
  const like = opinion(f, young);
  const options: Choice[] = [];
  const as = (stance: Stance, n: number, value: ValueName | null): void => {
    options.push({
      kind: stance, on: young.id, score: n,
      do: () => {
        if (young.within >= 0 && s.out.within[young.within].stance === stance) return;
        const ev = because(s, stance, { who: f.id, whom: young.id, sun, value, much: n, because: stance === 'use' && des > 0 ? f.hunger : -1 });
        takeIn(s, young, sun, f, stance, ev);
        if (stance === 'shield') remember(s, young, f, 'shieldedMe', ev);
        if (stance === 'teach') [remember(s, young, f, 'taughtMe', ev), deed(s, 'teach', f, young, ev)];
        if (stance === 'use') [remember(s, young, f, 'usedMe', ev), deed(s, 'use', f, young, ev)];
      },
    });
  };
  as('shield', score(CHOICE.stance, [clamp01(0.3 + f.values.LIFE / 120)]), 'LIFE');
  as('teach', score(CHOICE.stance, [clamp01(0.3 + f.values.SHARING / 110 + like / 30), f.know]), 'SHARING');
  as('use', hardScore(CHOICE.stance, [clamp01(0.55 + des)], guilt(f, 'use', null), des), 'STRENGTH');
  as('overlook', CHOICE.stance * (0.45 + 0.25 * (1 - young.know) * clamp01(f.suns.length / 20)), null);
  pickBest(options, BRAIN.topWindow, BRAIN.topMost, roll(s, f))?.do();
}

/** Two peoples on one world, and it is the other's home: the grown one goes out to a sun of its own if there is one; if not, and it is ill used or ill liked, they fight for the world. */
function oneWorld(s: State, f: Folk, old: Folk, sun: number, like: number): void {
  const out = s.realm.near[sun].map((w) => ({ w, to: across(s.realm.ways[w], sun) })).filter(({ w, to }) => s.owner[to] < 0 && (s.realm.ways[w].kind !== DARK || f.know >= 0.5));
  if (out.length > 0) {
    const { w, to } = out.reduce((a, b) => (worth(s, f, b.to) > worth(s, f, a.to) ? b : a));
    const ev = because(s, 'outgrew', { who: f.id, whom: old.id, sun: to, ...alongWay(s, w), because: s.out.within[f.within].cause });
    leaveWithin(s, f, ev);
    s.parties.push({ who: f.id, sun: to, from: sun, way: w, at: s.year + Math.max(1, Math.round(yearsAlong(s.realm.ways[w], f.know))), numbers: Math.max(0.05, f.young * 0.6), know: f.know, cause: ev });
    s.numbers[sun] += f.young * 0.4;
    [f.young, f.seat] = [0, -1];
    return;
  }
  const used = s.out.within[f.within].stance === 'use';
  const odds = (arms(f) * 1.5) / Math.max(0.01, arms(old) / (1 + old.suns.length / 4) / (1 + old.wars.length));
  const n = hardScore(CHOICE.war, [clamp01((used ? 0.9 : 0.3) - like / 15), odds / (1 + odds)], guilt(f, 'war', old), Math.max(desperate(f), used ? 0.6 : 0));
  if (n < CHOICE.tend || lately(s, f, TRIED.war + old.id, WAR.again * 4)) return;
  f.tried.set(TRIED.war + old.id, s.year);
  const ev = because(s, 'freedom', { who: f.id, whom: old.id, sun, value: loudest(f, 'war'), much: n, because: s.out.within[f.within].cause });
  const wins = roll(s, f) < odds / (1 + odds);
  const [won, lost] = wins ? [f, old] : [old, f];
  const over = because(s, 'taken', { who: won.id, whom: lost.id, sun, much: 1, because: ev });
  s.out.causes[over].year = s.year + WAR.oneWorld;
  s.campaigns.push({ row: s.out.wars.length, sides: [f.id, old.id], fronts: [], last: s.year, aim: sun, taken: wins ? [1, 0] : [0, 1], done: true });
  s.out.wars.push({ from: s.year, to: s.year + WAR.oneWorld, sides: [f.id, old.id], cause: ev, end: over, fronts: [] });
  for (const [x, y] of [[f, old], [old, f]]) remember(s, x, y, 'madeWarOnMe', ev);
  f.young *= 0.6;
  s.numbers[sun] *= 0.6;
  if (!wins) return;
  remember(s, old, f, 'tookMyHome', over);
  old.lostSuns = { cause: over, year: s.year, much: 1 };
  leaveWithin(s, f, over);
  setHolder(s, sun, f, over, 0);
}

/** A young people on a world in another's ground has grown enough to hold its own sky: does the old one let it, or must it be taken? */
function comingOfAge(s: State, f: Folk): void {
  const row = s.out.within[f.within];
  const old = s.folk[row.under];
  const like = opinion(f, old);
  const kindly = row.stance === 'shield' || row.stance === 'teach';
  if (old.home === row.sun) {
    oneWorld(s, f, old, row.sun, like);
    return;
  }
  // The more the old one lives at that very sun, the harder to give up.
  const clings = clamp01(s.numbers[row.sun] / 0.5) * 0.6 + (old.home === row.sun ? 1 : 0);
  if (score(1, [clamp01((kindly ? 0.9 : 0.35) + old.values.LIFE / 300 - clings)]) > 0.35) {
    const ev = because(s, 'let-go', { who: old.id, whom: f.id, sun: row.sun, value: row.stance === 'teach' ? 'SHARING' : 'LIFE', because: row.cause });
    leaveWithin(s, f, ev);
    setHolder(s, row.sun, f, ev);
    remember(s, f, old, 'letMeGo', ev);
    remember(s, old, f, 'reared', ev);
    return;
  }
  const des = Math.max(desperate(f), row.stance === 'use' ? 0.6 : 0);
  const odds = (arms(f) * 2.2) / Math.max(0.01, arms(old) / (1 + old.suns.length / 6) / (1 + old.wars.length));
  const n = hardScore(CHOICE.war, [clamp01((row.stance === 'use' ? 0.95 : 0.35) - like / 20), odds / (1 + odds)], guilt(f, 'war', old), des);
  if (n < CHOICE.tend) return;
  const ev = because(s, 'freedom', { who: f.id, whom: old.id, sun: row.sun, value: loudest(f, 'war'), much: n, because: row.cause });
  leaveWithin(s, f, ev);
  setHolder(s, row.sun, f, ev);
  makeWar(s, f, old, ev, row.sun);
}

/** What it thinks of its neighbours just for being who and where they are. */
function neighbours(s: State, f: Folk, crowd: number): void {
  for (const [q, ways] of touches(s, f)) {
    const o = s.folk[q];
    meet(s, f, o);
    if (lately(s, f, TRIED.near + q, NEIGHBOURS.every)) continue;
    f.tried.set(TRIED.near + q, s.year);
    const apart = (['LIFE', 'SHARING', 'LOYALTY', 'STRENGTH'] as const).reduce((a, v) => a + Math.abs(f.values[v] - o.values[v]), 0) / 4;
    const like = Math.max(-1, Math.min(1, 1 - apart / NEIGHBOURS.alike)) * NEIGHBOURS.most;
    if (Math.abs(like) >= 0.5) remember(s, f, o, 'ways', -1, like);
    const theirs = o.food > 0 ? o.numbers / o.food : 1;
    if (theirs < NEIGHBOURS.pressed || crowd < CROWD.plain) {
      f.pressed.delete(q);
      continue;
    }
    f.pressed.set(q, clamp01(0.3 + (theirs - CROWD.plain) * 2));
    remember(s, f, o, 'pressesOnUs', -1, Math.min(NEIGHBOURS.lanes, ways.length));
  }
}

/** Goods go on while the way is open: a war across it, or ground shut to them, ends it, and those who lived by them go short. */
function goodsGoOn(s: State, f: Folk): void {
  for (const r of [...f.bonds]) {
    const bond = s.out.bonds[r];
    if (bond.kind !== 'trade') continue;
    const o = s.folk[bond.sides[0] === f.id ? bond.sides[1] : bond.sides[0]];
    const bar = bond.way.find((k) => s.owner[k] >= 0 && !bond.sides.includes(s.owner[k]) && (warWith(s, f, s.owner[k]) >= 0 || warWith(s, o, s.owner[k]) >= 0));
    if (bar !== undefined) {
      const by = s.owner[bar];
      const war = warWith(s, f, by) >= 0 ? warWith(s, f, by) : warWith(s, o, by);
      const ev = because(s, 'lost-goods', { who: by, whom: f.id, sun: bar, much: 0.5, because: s.out.wars[war].cause });
      const much = goodsOf(s, r);
      endBond(s, r, ev);
      for (const x of [f, o]) x.lostGoods = { cause: ev, year: s.year, much: much / Math.max(0.05, x.numbers) };
      continue;
    }
    if (opinion(f, o) <= LIKES.hate) {
      endBond(s, r, because(s, 'cooled', { who: f.id, whom: o.id, much: -opinion(f, o) / 10, because: grudge(f, o) }));
      continue;
    }
    if (lately(s, f, TRIED.dealt + o.id, 2_500)) continue;
    f.tried.set(TRIED.dealt + o.id, s.year);
    remember(s, f, o, 'traded');
  }
}

/** One people thinks. */
export function think(s: State, f: Folk): void {
  if (s.year - f.remembered >= 3_000) {
    f.mind.update(s.year);
    f.remembered = s.year;
  }
  if (f.within >= 0) {
    if (f.know >= KNOW.grown) comingOfAge(s, f);
    f.next = s.year + CHOICE.every * 2;
    return;
  }
  const des = desperate(f);
  // How full its table is: its numbers against what its ground bears in this age.
  const crowd = f.food > 0 ? f.numbers / f.food : 1;
  neighbours(s, f, crowd);
  f.danger = f.wars.length > 0 ? 1 : 0;
  for (const [q] of touches(s, f)) f.danger = Math.max(f.danger, clamp01((arms(s.folk[q]) / Math.max(0.01, arms(f)) - 0.5) / 1.5) * clamp01(0.25 - opinion(f, s.folk[q]) / 8));
  goodsGoOn(s, f);
  // (To go on as before is worth little to the hungry: the characters' own rule for eating where there is nothing.)
  const options: Choice[] = [{ kind: 'tend', on: -1, score: CHOICE.tend * (1 - des * (1 - HARD.eatWhenNoFood)), do: () => undefined }];
  const { fresh, good } = goingOut(s, f, des, crowd, options);
  f.ahead = clamp01(0.45 * (1 - f.know) + 0.55 * Math.min(1, fresh / 4));
  if (f.know > KNOW.leaves) {
    dealings(s, f, des, options);
    gates(s, f, options);
    force(s, f, des, crowd, good, options);
  }
  atWar(s, f, options);
  atHome(s, f, des, crowd, options);
  for (const o of options) if (o.on === f.last.on && o.kind === f.last.kind) o.score *= BRAIN.commitBonus;
  const pick = pickBest(options, BRAIN.topWindow, BRAIN.topMost, roll(s, f));
  if (pick !== null) {
    f.last = { kind: pick.kind, on: pick.on };
    s.picked?.(f, pick, options);
    pick.do();
  }
  keptFaith(s, f);
  for (const k of f.suns) {
    const y = s.youngAt[k];
    if (y >= 0 && s.out.within[s.folk[y].within].from < s.year - 5_000 && !lately(s, f, TRIED.regard + y, 5_000)) {
      f.tried.set(TRIED.regard + y, s.year);
      regard(s, f, s.folk[y], k);
    }
  }
  // (Many have more hands: a people of many suns chooses oftener.)
  f.next = s.year + (f.wars.length > 0 ? CHOICE.atWar : Math.max(CHOICE.least, Math.round(CHOICE.every / (1 + f.suns.length / 8) / 100) * 100));
}

