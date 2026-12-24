import { pow } from './steady';
// Ink's sums and its ledger (docs/design/ink-and-control.md section 4; the conductor's step 24). No game imports, so
// `npm test` checks them (tools/check-ink.ts). The local ledger stands in for step 43's Ink ledger, under the same
// rules: double entry, nothing below zero but the mint account, every entry keyed so nothing is paid twice, and nothing
// ever refunded. Its denominations are the seven hues and `starter`.

export const STARTER = 'starter';
export const MINT = 'mint';
export const SPENT = 'spent'; // where spent Ink goes (it never comes back: there are no refunds)

export interface LedgerEntry {
  key: string;
  from_account: string;
  to_account: string;
  hue: string; // one of the seven, or `starter`
  amount: number;
  fact: string | null; // the fact that paid it (mints only)
}

export const accountOf = (user: string) => `user:${user}`;

// A spend the shared world made against the pots handed in (the server pays it through ink.spend: step 44).
export interface OutsideSpend {
  user: string;
  request: string;
  hues: Record<string, number>;
}

export class InkLedger {
  entries: LedgerEntry[] = [];
  balances: Record<string, Record<string, number>> = {};
  private keys: Record<string, true> = {};
  // A shared world's Ink is the database ledger's (step 44): each user's pot as it was when this move began, less what
  // the move has spent, and the spends for the server to pay. A private field, so it's never in the saved state.
  #outside: { pots: Record<string, Record<string, number>>; spends: OutsideSpend[] } | null = null;

  // The ledger is outside the world from now on (a shared world): `pots` = each user's balances, by denomination.
  outside(pots: Record<string, Record<string, number>>): void {
    this.#outside = { pots: JSON.parse(JSON.stringify(pots)) as Record<string, Record<string, number>>, spends: this.#outside?.spends ?? [] };
  }

  get isOutside(): boolean {
    return this.#outside !== null;
  }

  // The spends made since last asked, for the server (and forgets them).
  takeSpends(): OutsideSpend[] {
    const out = this.#outside?.spends ?? [];
    if (this.#outside) this.#outside.spends = [];
    return out;
  }

  has(key: string): boolean {
    return key in this.keys;
  }

  balance(account: string, denom: string): number {
    if (this.#outside && account.startsWith('user:')) return this.#outside.pots[account.slice(5)]?.[denom] ?? 0;
    return this.balances[account]?.[denom] ?? 0;
  }

  // All of a user's Ink, every denomination together.
  totalOf(user: string): number {
    if (this.#outside) return Object.values(this.#outside.pots[user] ?? {}).reduce((s, n) => s + n, 0);
    return Object.values(this.balances[accountOf(user)] ?? {}).reduce((s, n) => s + n, 0);
  }

  // Moves `amount` from one account to another, once for each key. False (and nothing moved) if the key was used
  // before, the amount isn't above zero, or an account other than the mint would go below zero. Outside (a shared
  // world), nothing: the database's ledger grants, mints and pays passive Ink.
  transfer(key: string, from: string, to: string, denom: string, amount: number, fact: string | null = null): boolean {
    if (this.#outside) return false;
    if (this.has(key) || !(amount > 0)) return false;
    if (from !== MINT && this.balance(from, denom) < amount) return false;
    this.keys[key] = true;
    this.entries.push({ key, from_account: from, to_account: to, hue: denom, amount, fact });
    this.move(from, denom, -amount);
    this.move(to, denom, amount);
    return true;
  }

  // The hue it lacks to pay this price (null = it can). Changes nothing.
  lacks(user: string, price: Record<string, number>): string | null {
    const account = accountOf(user);
    let starter = this.balance(account, STARTER);
    for (const [hue, amount] of Object.entries(price)) {
      if (!(amount > 0)) continue;
      const rest = amount - Math.min(amount, this.balance(account, hue));
      if (rest > starter) return hue;
      starter -= rest;
    }
    return null;
  }

  // Pays a price for `user`: each hue from its own pot as far as it goes, the rest from starter Ink (no other hue pays:
  // seven pots, no swapping). Null if paid; if it can't all be paid, nothing is charged and the hue it lacks is named.
  pay(user: string, request: string, price: Record<string, number>): { lacks: string } | null {
    const account = accountOf(user);
    let starter = this.balance(account, STARTER);
    const parts: { hue: string; own: number; fromStarter: number }[] = [];
    for (const [hue, amount] of Object.entries(price)) {
      if (!(amount > 0)) continue;
      const own = Math.min(amount, this.balance(account, hue));
      const fromStarter = amount - own;
      if (fromStarter > starter) return { lacks: hue };
      starter -= fromStarter;
      parts.push({ hue, own, fromStarter });
    }
    const out = this.#outside;
    if (out) {
      // (taken off the pots for the rest of this move; the server pays it, with the request id, when the move is kept)
      const pot = (out.pots[user] ??= {});
      const hues: Record<string, number> = {};
      for (const p of parts) {
        pot[p.hue] = (pot[p.hue] ?? 0) - p.own;
        pot[STARTER] = (pot[STARTER] ?? 0) - p.fromStarter;
        hues[p.hue] = p.own + p.fromStarter;
      }
      if (parts.length) out.spends.push({ user, request, hues });
      return null;
    }
    for (const p of parts) {
      this.transfer(`spend:${user}:${request}:${p.hue}`, account, SPENT, p.hue, p.own);
      this.transfer(`starter:${user}:${request}:${p.hue}`, account, SPENT, STARTER, p.fromStarter);
    }
    return null;
  }

  // The entries it holds (a ledger read back from where it was kept): balances and keys are worked out again from them.
  load(entries: LedgerEntry[]): void {
    this.entries = entries;
    this.balances = {};
    this.keys = {};
    for (const e of entries) {
      this.keys[e.key] = true;
      this.move(e.from_account, e.hue, -e.amount);
      this.move(e.to_account, e.hue, e.amount);
    }
  }

  private move(account: string, denom: string, by: number): void {
    const b = (this.balances[account] ??= {});
    b[denom] = (b[denom] ?? 0) + by;
  }
}

// `total` whole units split by `shares` (hue -> any weight), largest remainders first, so they add up. `order` breaks
// ties (the seven hues in their order): the same shares always split the same way. Hues with nothing are left out.
export function splitWhole(total: number, shares: Record<string, number>, order: readonly string[]): Record<string, number> {
  const sum = order.reduce((a, h) => a + (shares[h] ?? 0), 0);
  const out: Record<string, number> = {};
  if (!(total > 0) || !(sum > 0)) return out;
  const exact = order.map((h) => ({ h, n: (total * (shares[h] ?? 0)) / sum }));
  let left = total;
  for (const x of exact) {
    const whole = Math.floor(x.n + 1e-9);
    if (whole) out[x.h] = whole;
    left -= whole;
  }
  const byRemainder = [...exact].sort((a, b) => b.n - Math.floor(b.n + 1e-9) - (a.n - Math.floor(a.n + 1e-9)) || order.indexOf(a.h) - order.indexOf(b.h));
  for (let i = 0; i < left; i++) out[byRemainder[i].h] = (out[byRemainder[i].h] ?? 0) + 1;
  return out;
}

// What a fact mints: its score x its satiation, rounded to the nearest whole unit (halves up), and nothing else.
export const satiationOf = (repeat: number) => pow(0.5, repeat);
export const mintedBy = (score: number, satiation: number) => Math.floor(score * satiation + 0.5 + 1e-9);

// How many earlier facts of a pattern count against this one: those that paid this user since `from`, or, when others
// are credited too, the larger of that and those that paid it and any one of them together. (Older ones are let go.)
export function repeatsSince(from: number, own: number[] | undefined, pairs: (number[] | undefined)[]): number {
  const within = (list: number[] | undefined) => {
    if (!list) return 0;
    while (list.length && list[0] < from) list.shift();
    return list.length;
  };
  return pairs.reduce((most, list) => Math.max(most, within(list)), within(own));
}

// A witness's reading of a fact: the first whose `if` fits its values (a number below 0: at or below it; else at or
// above it; no `if`: anyone), else the last.
export function readingFor<R extends { if?: Record<string, number> }>(readings: R[], values: Record<string, number>): R {
  return readings.find((x) => !x.if || Object.entries(x.if).every(([v, at]) => (at < 0 ? (values[v] ?? 0) <= at : (values[v] ?? 0) >= at))) ?? readings[readings.length - 1];
}

// How much more it counts that more people saw it (0 witnesses: nothing).
export function seenFactor(witnesses: number, perExtra: number, most: number): number {
  return witnesses > 0 ? Math.min(most, 1 + perExtra * (witnesses - 1)) : 0;
}

// How novel a pattern still is, by how often the whole world has seen it lately.
export function noveltyOf(seen: number, perSeen: number, least: number): number {
  return Math.max(least, 1 / (1 + perSeen * seen));
}

// A count faded by half every `halfLifeMs` over `ms`.
export function faded(count: number, ms: number, halfLifeMs: number): number {
  return ms > 0 ? count * pow(0.5, (ms / halfLifeMs)) : count;
}
