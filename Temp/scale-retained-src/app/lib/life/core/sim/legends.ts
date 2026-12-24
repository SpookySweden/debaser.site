// Which facts of a world's pre-history are kept as legends (the conductor's step 35; public/data/genesis.json). No
// imports, clock or random numbers: the world command runs it in Node as it is, and `npm test` checks it
// (tools/check-legends.ts). It never touches the world: it only sorts through facts already handed out.

export interface LegendsData {
  perYear: number; // at most this many notable facts kept for each year of history
  notable: string[]; // the kinds of fact that are notable, most notable first
  notDeaths: string[]; // the ways of going that aren't dying
  causeSteps: number; // how many steps back a kept fact's causes are kept too
}

// As much of a fact as this needs (Causes.ts `Fact`).
export interface LegendFact {
  id: string;
  tick: number;
  type: string;
  details: Record<string, unknown>;
  caused_by: string | null;
}

// Is this fact someone dying? (A gone fact's `cause` is its GoneCause; leaving isn't dying.)
export function isDeath<F extends LegendFact>(fact: F, data: LegendsData): boolean {
  return fact.type === 'gone' && !data.notDeaths.includes(String(fact.details.cause));
}

// How notable a fact is: its place in `notable` (0 = most), null = not notable. A gone fact only if it's a death.
function rank<F extends LegendFact>(fact: F, data: LegendsData): number | null {
  if (fact.type === 'gone' && !isDeath(fact, data)) return null;
  const i = data.notable.indexOf(fact.type);
  return i < 0 ? null : i;
}

// The fact marked as a legend (a copy).
export function asLegend<F extends LegendFact>(fact: F): F {
  return { ...fact, details: { ...fact.details, legend: true } };
}

// Keeps a year of facts at a time, in the order they're given. `add(year)` picks that year's notable facts (at most
// `perYear`, one of each kind in turn) and the causes behind them, which may lie in that year or the one before it. `kept()` gives them all in the order they happened, each cause a kept fact or null where it was let go.
export class Legends<F extends LegendFact> {
  private years: Map<string, F>[] = [];
  private keep = new Set<string>();
  private data: LegendsData;

  constructor(data: LegendsData) {
    this.data = data;
  }

  add(facts: F[]): void {
    const year = new Map(facts.map((f) => [f.id, f]));
    const last = this.years[this.years.length - 1];
    // (one of each kind in turn, the most notable kind first and the earliest of each: a hard year's deaths don't crowd
    // out its births)
    const kinds: F[][] = this.data.notable.map(() => []);
    for (const fact of facts) {
      const r = rank(fact, this.data);
      if (r !== null) kinds[r].push(fact);
    }
    const chosen: F[] = [];
    for (let i = 0; chosen.length < this.data.perYear && kinds.some((k) => i < k.length); i++)
      for (const k of kinds) if (i < k.length && chosen.length < this.data.perYear) chosen.push(k[i]);
    for (const fact of chosen) {
      this.keep.add(fact.id);
      let cause = fact.caused_by;
      for (let step = 0; cause !== null && step < this.data.causeSteps; step++) {
        const c = year.get(cause) ?? last?.get(cause);
        if (!c) break;
        this.keep.add(c.id);
        cause = c.caused_by;
      }
    }
    // (only what's kept of the year before stays: the rest can't be anyone's cause any more)
    if (last) for (const id of [...last.keys()]) if (!this.keep.has(id)) last.delete(id);
    this.years.push(year);
  }

  kept(): F[] {
    const out: F[] = [];
    for (const year of this.years) for (const f of year.values()) if (this.keep.has(f.id)) out.push(f);
    return out.map((f) => asLegend(f.caused_by !== null && !this.keep.has(f.caused_by) ? { ...f, caused_by: null } : f));
  }
}
