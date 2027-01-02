import { at, holdsAt, type People, type PeoplesHistory, type War } from './facts';
import { peopleName, sunName, temperOf, whyLine, worldOf, type Names } from './words';

/**
 * THE CHRONICLE: a history told in some thirty lines one can follow. A million years of fifty peoples cannot be told whole, so it follows a
 * few who had to do with each other: the one with most history, and those it touched most. Every line is a row of the history; nothing
 * is added. Each says why, and why that.
 */
export type Line = { year: number; text: string; weight: number; who: number[] };

const many = (n: number, one: string): string => `${n.toLocaleString('en-GB')} ${n === 1 ? one : `${one}s`}`;
/** Years as one says them. */
export const yearsWord = (n: number): string => `${(n >= 20_000 ? Math.round(n / 1_000) * 1_000 : Math.round(n / 100) * 100).toLocaleString('en-GB')} years`;
const cap = (t: string): string => t[0].toUpperCase() + t.slice(1);

/** The peoples a telling follows: the one most happened to, then those most bound up with those already in it. */
export function castOf(h: PeoplesHistory, most = 6): number[] {
  const n = h.peoples.length;
  const own = new Float64Array(n);
  const tie = new Map<number, number>();
  const bind = (a: number, b: number, w: number): void => {
    if (a < 0 || b < 0 || a === b) return;
    const key = a < b ? a * 65536 + b : b * 65536 + a;
    tie.set(key, (tie.get(key) ?? 0) + w);
    own[a] += w;
    own[b] += w;
  };
  for (const w of h.wars) bind(w.sides[0], w.sides[1], 2);
  for (const w of h.within) bind(w.people, w.under, 4);
  for (const b of h.bonds) bind(b.sides[0], b.sides[1], 1);
  for (const c of h.closed) bind(c.people, c.whom, 0.5);
  h.peoples.forEach((p, i) => bind(i, p.parent, 3));
  const suns = new Float64Array(n);
  for (const x of h.holds) suns[x.people] += (Math.min(x.to, h.years) - x.from) / h.years;
  const first = h.peoples.map((_, i) => i).sort((a, b) => own[b] * (1 + suns[b]) - own[a] * (1 + suns[a]) || a - b)[0];
  if (first === undefined) return [];
  const cast = [first];
  while (cast.length < Math.min(most, n)) {
    let [best, top] = [-1, 0];
    for (let i = 0; i < n; i += 1) {
      if (cast.includes(i)) continue;
      const w = cast.reduce((a, c, k) => a + (tie.get(i < c ? i * 65536 + c : c * 65536 + i) ?? 0) / (1 + k * 0.5), 0) * (1 + Math.min(1, suns[i]));
      if (w > top) [best, top] = [i, w];
    }
    if (best < 0) break;
    cast.push(best);
  }
  return cast;
}

const sunsAt = (h: PeoplesHistory, people: number, year: number): number => h.holds.reduce((a, r) => a + (r.people === people && holdsAt(r, year) ? 1 : 0), 0);

function warLine(n: Names, w: War): string {
  const h = n.history;
  const [a, d] = w.sides;
  const taken = (by: number, from: number): number[] => h.causes.filter((c) => (c.kind === 'taken' || c.kind === 'burnt') && c.who === by && c.whom === from && c.year >= w.from && c.year <= w.to).map((c) => c.sun);
  const [won, lost] = [taken(a, d), taken(d, a)];
  const long = w.to === Infinity ? 'It is still going on.' : `It lasts ${yearsWord(w.to - w.from)}`;
  const named = (l: number[]): string => (l.length <= 2 ? l.map((k) => sunName(n, k)).join(' and ') : many(l.length, 'sun'));
  const gains = [won.length > 0 ? `they take ${named(won)}` : '', lost.length > 0 ? `they lose ${named(lost)}` : ''].filter(Boolean).join(' and ');
  const over = w.to === Infinity ? '' : gains !== '' ? `; ${gains}.` : ', and nobody gains a sun.';
  return `${cap(peopleName(n, a))} go to war with ${peopleName(n, d)}, ${whyLine(n, w.cause, a)}. ${long}${over}`;
}

/** Every line there is about these peoples, by year, each with its weight. */
export function linesOf(n: Names, cast: readonly number[]): Line[] {
  const h = n.history;
  const of = new Set(cast);
  const out: Line[] = [];
  const add = (year: number, weight: number, text: string, ...who: number[]): void => void out.push({ year, weight, text: text.replace(/,? ?\bbecause \./, '.').replace(/ ,/g, ','), who });
  const size = (p: number, y: number): number => sunsAt(h, p, y);
  cast.forEach((id) => {
    const p: People = h.peoples[id];
    const inside = h.within.find((w) => w.people === id && w.from === p.from);
    if (p.from < 0) {
      if (p.to > 0) add(0, 9.5, `${cap(peopleName(n, id))} have been here for ${yearsWord(-p.from)} already: ${many(size(id, 0), 'sun')} ${size(id, 0) === 1 ? 'is' : 'are'} theirs. A people who ${temperOf(p)}.`, id);
    } else if (p.parent >= 0) {
      const with_ = size(id, p.from);
      add(p.from, 9, `${with_ > 1 ? `${with_} suns round` : ''} ${sunName(n, p.home)} ${with_ > 1 ? 'part' : 'parts'} from ${peopleName(n, p.parent)}, ${whyLine(n, p.cause, id)}. From now on they are ${peopleName(n, id)}: a people who ${temperOf(p)}.`.trim(), id, p.parent);
    } else if (inside === undefined) add(p.from, 9, `${cap(peopleName(n, id))} wake at ${sunName(n, p.home)}, on ${worldOf(n, p.home)}${h.causes[p.cause].kind === 'woke' ? '' : `, ${whyLine(n, p.cause, id, 1)}`}. A people who ${temperOf(p)}.`, id);
    else add(p.from, 10, `In the ground of ${peopleName(n, inside.under)}, at ${sunName(n, p.home)}, on ${worldOf(n, p.home)}, somebody new wakes${h.causes[p.cause].kind === 'woke' ? '' : `, ${whyLine(n, p.cause, id, 1)}`}: ${peopleName(n, id)}, a people who ${temperOf(p)}. ${cap(stanceLine(n, inside.stance, inside.under))}.`, id, inside.under);
    if (p.to !== Infinity) {
      const c = h.causes[p.end];
      const fell = c.kind === 'overrun' && c.because >= 0 ? h.causes[c.because] : null;
      if (fell === null) add(p.to, 9, `That is the end of ${peopleName(n, id)}, after ${yearsWord(p.to - p.from)}, ${whyLine(n, p.end, id, 2)}.`, id);
      else add(p.to, 9.5, `${cap(peopleName(n, fell.who))} take ${sunName(n, fell.sun)}, the last sun of ${peopleName(n, id)}, ${whyLine(n, fell.because, fell.who, 2)}. That is the end of ${peopleName(n, id)}, after ${yearsWord(p.to - p.from)}.`, id, fell.who);
    }
    // The height of it.
    let [best, year] = [0, 0];
    for (const r of h.holds) if (r.people === id) {
      const k = size(id, r.from);
      if (k > best) [best, year] = [k, r.from];
    }
    if (best >= 8) add(year, 6 + best / 12, `${cap(peopleName(n, id))} stand at their height: ${best} suns are theirs.`, id);
  });
  for (const w of h.within) {
    if (!of.has(w.people) || w.end < 0) continue;
    const c = h.causes[w.end];
    if (c.kind === 'let-go') add(w.to, 8, `${cap(peopleName(n, w.people))} have grown up. ${w.under === h.within.find((x) => x.people === w.people)?.under ? `The sun of ${sunName(n, w.sun)} belongs to ${peopleName(n, w.under)}, who` : `The sun of ${sunName(n, w.sun)} belongs to ${peopleName(n, w.under)} by now, who`} give it to them, and go.`, w.people, w.under);
  }
  for (const w of h.wars) {
    if (!of.has(w.sides[0]) || !of.has(w.sides[1])) continue;
    const kind = h.causes[w.cause].kind;
    const moved = h.causes.filter((c) => (c.kind === 'taken' || c.kind === 'burnt') && c.year >= w.from && c.year <= w.to && w.sides.includes(c.who) && w.sides.includes(c.whom));
    add(w.from, 5 + Math.min(4, moved.length) + (kind === 'freedom' || kind === 'choke' || kind === 'word-kept' ? 3 : kind === 'rich-lane' || kind === 'old-wrong' ? 1.5 : 0) + (moved.some((c) => c.kind === 'burnt') ? 3 : 0), warLine(n, w), ...w.sides);
  }
  for (const w of h.works) if (of.has(w.people)) {
    const what = w.kind === 'swarm' ? `hang a swarm of mirrors round the sun of ${sunName(n, w.sun)}; it shines little more than half as bright from then on` : w.kind === 'ring' ? `build a ring to live on round the sun of ${sunName(n, w.sun)}` : `raise a great mark at ${sunName(n, w.sun)}`;
    add(w.from, w.kind === 'mark' ? 4 : 6.5, `${cap(peopleName(n, w.people))} ${what}, ${whyLine(n, w.cause, w.people, 1)}.${w.dark === Infinity ? '' : ` It stands dark from the year ${w.dark.toLocaleString('en-GB')}.`}`, w.people);
  }
  const told = new Set<number>();
  for (const c of h.closed) if (of.has(c.people) && of.has(c.whom) && !told.has(c.cause)) {
    told.add(c.cause);
    const why = h.causes[c.cause].because;
    add(c.from, 7, `${cap(peopleName(n, c.people))} shut the lane at ${sunName(n, h.causes[c.cause].sun)} to the goods of ${peopleName(n, c.whom)}${why >= 0 ? `, ${whyLine(n, why, c.people, 2, true)}` : ', out of plain dislike'}.`, c.people, c.whom);
  }
  h.causes.forEach((c) => {
    if (!of.has(c.who) || !of.has(c.whom)) return;
    if (c.kind === 'word-broken') add(c.year, 6, `${cap(peopleName(n, c.who))} do not come when ${peopleName(n, c.whom)}, their ally, are attacked.`, c.who, c.whom);
    if (c.kind === 'gift' && c.much > 0) add(c.year, 5, `${cap(peopleName(n, c.who))} feed ${peopleName(n, c.whom)} in a hungry time.`, c.who, c.whom);
  });
  for (const b of h.bonds) if (b.kind === 'ally' && of.has(b.sides[0]) && of.has(b.sides[1])) add(b.from, 4.5, `${cap(peopleName(n, b.sides[0]))} and ${peopleName(n, b.sides[1])} give each other their word, ${whyLine(n, b.cause, -1, 1)}.`, ...b.sides);
  return out.filter((l) => l.year >= 0).sort((a, b) => a.year - b.year || b.weight - a.weight);
}
function stanceLine(n: Names, stance: string, under: number): string {
  const who = peopleName(n, under);
  return stance === 'shield' ? `${who} keep everybody away from that world, and wait` : stance === 'teach' ? `${who} go down and teach them` : stance === 'use' ? `${who} put them to work` : `${who} take no notice`;
}

/** The chronicle: the weightiest lines about the cast, thinned where they crowd, with the state of the galaxy told four times. */
export function chronicleOf(n: Names, lines = 30, cast = castOf(n.history)): Line[] {
  const h = n.history;
  const all = linesOf(n, cast);
  const chosen: Line[] = [];
  const left = [...all];
  // (A kind of line told often weighs less each time, and so does one that falls close to another: a story needs its turns and its pauses.)
  const shape = (l: Line): string => l.text.replace(/[Tt]he [A-Z]\w*( [A-Z]\w*)*/g, '').trim().slice(0, 9);
  const same_ = (a: Line, b: Line): boolean => a.who.length === b.who.length && a.who.every((w) => b.who.includes(w));
  while (chosen.length < lines && left.length > 0) {
    let [best, top] = [0, -Infinity];
    left.forEach((l, i) => {
      const same = chosen.reduce((a, c) => a + (shape(c) === shape(l) ? (same_(c, l) ? 1.6 : 0.5) : 0) + (Math.abs(c.year - l.year) < h.years / (lines * 3) ? 1 : 0), 0);
      if (l.weight - same > top) [best, top] = [i, l.weight - same];
    });
    chosen.push(left[best]);
    left.splice(best, 1);
  }
  for (const part of [0.25, 0.5, 0.75, 1]) {
    const year = part === 1 ? h.years - 1 : h.years * part;
    const held = at(h.holds, year).length;
    chosen.push({ year, weight: 0, who: [], text: `${at(h.peoples, year).length} peoples live by ${held} of the galaxy's ${n.suns.length} suns; ${at(h.wars, year).length === 0 ? 'nobody is at war' : `${many(at(h.wars, year).length, 'war')} ${at(h.wars, year).length === 1 ? 'is' : 'are'} being fought`}; ${many(at(h.lights, year).filter((l) => l.level === 0).length, 'sun')} once lit ${at(h.lights, year).filter((l) => l.level === 0).length === 1 ? 'is' : 'are'} dark.` });
  }
  return chosen.sort((a, b) => a.year - b.year);
}
