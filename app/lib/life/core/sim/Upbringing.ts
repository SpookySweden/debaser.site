import { hypot } from './steady';
import type { Answer, Chat } from '../shapes';
import type { GoneCause } from '../shapes';
import type { Stage as MainScene } from '../Stage';
import type { Growth, Npc } from '../world/Npc';
import type { DayClock } from './DayClock';
import { VALUE_NAMES, type Act, type ValueName, type Values } from './Values';

// Shape of minds.json `growing` (MINDS.md step 4: growing up).
export interface UpbringingData {
  enabled: boolean;
  // Nurture: a child under untilYears (years of growing up) takes after those it spends time near. Every checkMs each
  // one awake within radius px adds `near` to how much it raised it, and each moment together `moment`; its values
  // move `pull` of the way (times how open it is: 1 - firmness) towards the mix of theirs, by those weights. Only the
  // `keep` biggest are kept.
  nurture: { untilYears: number; checkMs: number; radius: number; near: number; moment: number; pull: number; keep: number };
  // Learning from life: seeing someone it likes (likeFrom or more) do an act moves its values `step` towards
  // approving it; being on the wrong end of one (refused food, its partner eaten) moves them `hurt` against it; both
  // times how open it is (1 - firmness).
  learn: { step: number; likeFrom: number; hurt: number };
  anchor?: { pullPerDay: number }; // grown-ups' values drift back towards their base (Npc.valuesBase), this share of the way a day
  // A shock (its partner or its child died) makes it less firm by `partner` / `child`, fading over lastsMs.
  shock: { partner: number; child: number; lastsMs: number };
  moments: number[]; // the ages (years of growing up) of its growth moments
  tagFrom: number; // a value at least this far from 0 may harden into a tag at a growth moment
  tags: Record<ValueName, [string, string]>; // the tag for each value: [for a + value, for a - value]
  effects: { judge: number; firm: number }; // a tag: acts on its value judged x judge; firm more firmness on it
  choose: { base: number; perShare: number; most: number }; // your child: how many tags you're offered
  text: { moment: string; question: string; chosen: string };
}

// What Upbringing asks the rest of the game (set by the HUD).
export interface UpbringingHooks {
  values(npc: Npc): Values; // what it holds right or wrong (Social.valuesOf)
  playerValues(): Values;
  playerName: string;
  playerPos(): { x: number; y: number };
  firmness(npc: Npc, value?: ValueName): number; // how set in its ways it is (Social.firmness)
  // A growth moment happened (step 29: a growth-moment fact): the tag it hardened (null: no leaning strong enough), the
  // value it hardened from, its four values then, its tags before, and who picked it (always itself here).
  moment?(npc: Npc, d: { tag: string | null; value: ValueName | null; values: Values; had: string[]; by: 'itself' }): void;
}

// Growing up (MINDS.md Part 4.3): children take after those who raise them (nurture: RAISED BY), everyone learns
// from what it sees and what's done to it, a shock (a partner or a child dying) shakes how set in its ways one is,
// and at set ages a child's strongest leanings harden into a tag (GENEROUS, BRUTE...: a growth moment), which makes
// it judge acts on that value more strongly and holds the value firmer. Your own child's tag is yours to pick (a
// question in the chat): more to pick from the more time you spent with it.
export class Upbringing {
  // What came of it since the game was opened (Dev Info, the year simulator).
  readonly stats = { nurtured: 0, learned: 0, shocks: 0, moments: 0, tagged: 0, chosen: 0 };
  private next: number;
  private shocks = new Map<Npc, { at: number; by: number }>();

  constructor(
    readonly data: UpbringingData,
    private clock: DayClock,
    private main: MainScene,
    private chat: Chat,
    private hooks: UpbringingHooks,
  ) {
    this.next = clock.elapsed + data.nurture.checkMs;
    main.worldEvents.on('npc-removed', (gone: Npc, left: boolean, cause?: GoneCause) => {
      // Its own shock goes with it, however it went (died, left for out in the world or another stage): the shocks
      // are kept with the world's state, and a note of a shock on someone gone would keep a copy of it there for good.
      this.shocks.delete(gone);
      // A partner or a child dying is a shock (leaving isn't).
      if (left || cause === 'travelled' || cause === 'quest' || cause === 'dev') return;
      if (gone.partner && main.everyone.includes(gone.partner)) this.shake(gone.partner, data.shock.partner);
      for (const p of main.everyone) if (gone.parents.includes(p.data.name)) this.shake(p, data.shock.child);
    });
  }

  // Call every step.
  update(): void {
    if (!this.data.enabled) return;
    while (this.clock.elapsed >= this.next) {
      this.next += this.data.nurture.checkMs;
      this.anchor();
      this.forgetShocks();
      this.nurture();
      this.moments();
    }
  }

  // Shocks whose time is up, and any on someone no longer here, are forgotten (not only when someone asks about them:
  // the shocks are kept with the world's state, so nothing stale may stay in it).
  private forgetShocks(): void {
    for (const [npc, s] of this.shocks)
      if (this.clock.elapsed - s.at >= this.data.shock.lastsMs || !this.main.everyone.includes(npc)) this.shocks.delete(npc);
  }

  // How many shocks are noted now (Dev Info: none should outlast its two weeks).
  get shocked(): number {
    return this.shocks.size;
  }

  // Years of growing up (its age: children grow faster, see Population.ageChildren).
  years(npc: Npc): number | null {
    return npc.birth === null ? null : (this.clock.now - npc.birth) / (this.clock.yearDays * 86_400_000);
  }

  // Is it still being raised (nurture)?
  little(npc: Npc): boolean {
    const y = this.years(npc);
    return y !== null && y < this.data.nurture.untilYears;
  }

  // Its record of growing up (made the first time it's needed).
  growth(npc: Npc): Growth {
    return (npc.growth ??= { raised: {}, tags: [], moments: 0 });
  }

  // Who raised it most, as shares (most first), for Info's RAISED BY.
  raisedBy(npc: Npc): [string, number][] {
    const r = Object.entries(npc.growth?.raised ?? {});
    const all = r.reduce((a, [, w]) => a + w, 0);
    return all > 0 ? r.map(([n, w]) => [n, w / all] as [string, number]).sort((a, b) => b[1] - a[1]) : [];
  }

  // `a` spent a moment with `b` (Social's 'moment'): a child still being raised takes after them a little more.
  moment(a: Npc | 'you', b: Npc | 'you'): void {
    if (!this.data.enabled || a === 'you' || !this.little(a)) return;
    this.raise(a, b === 'you' ? this.hooks.playerName : b.data.name, this.data.nurture.moment);
  }

  // How much less firm a shock leaves it now (0 = none).
  shock(npc: Npc): number {
    const s = this.shocks.get(npc);
    if (!s) return 0;
    const age = this.clock.elapsed - s.at;
    if (age >= this.data.shock.lastsMs) {
      this.shocks.delete(npc);
      return 0;
    }
    return s.by * (1 - age / this.data.shock.lastsMs);
  }

  // The value a tag hardened (null = not a tag).
  tagValue(tag: string): ValueName | null {
    for (const v of VALUE_NAMES) if (this.data.tags[v]?.includes(tag)) return v;
    return null;
  }

  // Has it a tag on this value?
  tagged(npc: Npc, value: ValueName): boolean {
    return !!npc.growth?.tags.some((t) => this.tagValue(t) === value);
  }

  // How much more strongly it judges `act` (its tags on the values the act touches: effects.judge; else 1).
  judgeBy(npc: Npc, act: Act): number {
    return VALUE_NAMES.some((v) => act.values[v] && this.tagged(npc, v)) ? this.data.effects.judge : 1;
  }

  // Learning from life: `npc` saw someone it likes do `act` (sign +1: it comes to approve of it a little) or was on the
  // wrong end of it (sign -1, x learn.hurt: it turns against it).
  learn(npc: Npc, act: Act, sign: 1 | -1): void {
    if (!this.data.enabled) return;
    const l = this.data.learn;
    const v = this.hooks.values(npc);
    let moved = false;
    for (const name of VALUE_NAMES) {
      const w = act.values[name];
      if (!w) continue;
      const by = (sign > 0 ? l.step : -l.hurt) * Math.sign(w) * (1 - this.hooks.firmness(npc, name));
      const was = v[name];
      v[name] = Math.max(-100, Math.min(100, v[name] + by));
      moved ||= v[name] !== was;
    }
    if (moved) this.stats.learned++;
  }

  // Likes the doer enough to learn from what it does?
  likes(opinion: number): boolean {
    return opinion >= this.data.learn.likeFrom;
  }

  private shake(npc: Npc, by: number): void {
    if (by <= 0 || !this.data.enabled) return;
    this.shocks.set(npc, { at: this.clock.elapsed, by: Math.max(by, this.shock(npc)) });
    this.stats.shocks++;
  }

  private raise(child: Npc, by: string, weight: number): void {
    const g = this.growth(child);
    g.raised[by] = (g.raised[by] ?? 0) + weight;
    const keep = this.data.nurture.keep;
    const all = Object.entries(g.raised);
    if (all.length > keep) g.raised = Object.fromEntries(all.sort((a, b) => b[1] - a[1]).slice(0, keep));
  }

  // Nurture: every child still being raised counts who's near it, and takes after them, by how much each raised it.
  // A grown-up's values settle where they were when it stopped being raised (or, an older save, where they are now) and
  // are pulled back there a little every check: learning from life, persuasion and dreams still move them, both ways, but
  // thousands of small steps one way no longer add up to an extreme (a long test run: grown-ups' SHARING rose 30-50
  // points in three years, most to 90 or more, because everything seen pushed one way and nothing pulled back).
  private anchor(): void {
    const a = this.data.anchor;
    if (!a?.pullPerDay) return;
    const share = Math.min(1, (a.pullPerDay * this.data.nurture.checkMs) / 86_400_000);
    for (const npc of this.main.everyone) {
      if (this.little(npc) || !npc.values) continue;
      if (!npc.valuesBase) {
        npc.valuesBase = { ...npc.values };
        continue;
      }
      for (const k of VALUE_NAMES) npc.values[k] += (npc.valuesBase[k] - npc.values[k]) * share;
    }
  }

  private nurture(): void {
    const n = this.data.nurture;
    const me = this.hooks.playerPos();
    const near = (a: { x: number; y: number }, b: { x: number; y: number }) => hypot(a.x - b.x, a.y - b.y) <= n.radius;
    for (const child of this.main.everyone) {
      if (!this.little(child)) continue;
      const at = child;
      for (const o of this.main.everyone) if (o !== child && !o.asleep && near(at, o)) this.raise(child, o.data.name, n.near);
      if (near(at, me)) this.raise(child, this.hooks.playerName, n.near);
      // Its values move towards the mix of those who raised it (those still here, and you), by how much each did.
      const target = {} as Values;
      let all = 0;
      for (const [name, w] of Object.entries(child.growth?.raised ?? {})) {
        const v = name === this.hooks.playerName ? this.hooks.playerValues() : this.main.everyone.find((o) => o.data.name === name && o !== child);
        if (!v) continue;
        const vals = 'data' in v ? this.hooks.values(v as Npc) : (v as Values);
        for (const k of VALUE_NAMES) target[k] = (target[k] ?? 0) + vals[k] * w;
        all += w;
      }
      if (!all) continue;
      const mine = this.hooks.values(child);
      const open = 1 - this.hooks.firmness(child);
      for (const k of VALUE_NAMES) mine[k] += (target[k] / all - mine[k]) * n.pull * open; // (not rounded: the steps are small)
      this.stats.nurtured++;
    }
  }

  // Growth moments: a child born here (or one of yours) reaching one of `moments` hardens its strongest leaning that
  // isn't a tag yet into one (if it's strong enough: tagFrom). Your child: you're asked which (the strongest is given
  // at once, and your answer replaces it).
  private moments(): void {
    for (const npc of this.main.everyone) {
      const here = npc.yours || (!!npc.born && !npc.born.arrived);
      const y = this.years(npc);
      if (!here || y === null) continue;
      const passed = this.data.moments.filter((m) => y >= m).length;
      const g = this.growth(npc);
      while (g.moments < passed) {
        g.moments++;
        this.stats.moments++;
        this.growthMoment(npc, g);
      }
    }
  }

  private growthMoment(npc: Npc, g: Growth): void {
    const v = this.hooks.values(npc);
    const choices = VALUE_NAMES.filter((k) => !this.tagged(npc, k))
      .sort((a, b) => Math.abs(v[b]) - Math.abs(v[a]))
      .map((k) => this.data.tags[k][v[k] >= 0 ? 0 : 1]);
    const strongest = VALUE_NAMES.filter((k) => !this.tagged(npc, k) && Math.abs(v[k]) >= this.data.tagFrom).sort((a, b) => Math.abs(v[b]) - Math.abs(v[a]))[0];
    const given = strongest ? this.data.tags[strongest][v[strongest] >= 0 ? 0 : 1] : null;
    const had = [...g.tags];
    if (given) {
      g.tags.push(given);
      this.stats.tagged++;
    }
    // (it hardens by itself: nobody is asked, a creator character's user included: Q-K4, step 29)
    this.hooks.moment?.(npc, { tag: given, value: strongest ?? null, values: { LIFE: v.LIFE, SHARING: v.SHARING, LOYALTY: v.LOYALTY, STRENGTH: v.STRENGTH }, had, by: 'itself' });
    const t = this.data.text;
    if (given && t.moment) this.chat.note(t.moment.replace('{name}', npc.data.name).replace('{tag}', given), [npc.data.name], false);
    // Your own child: you pick (the more time you spent with it, the more to pick from).
    if (!npc.yours || !npc.parents.includes(this.hooks.playerName) || !t.question) return;
    const c = this.data.choose;
    const yours = this.raisedBy(npc).find(([n]) => n === this.hooks.playerName)?.[1] ?? 0;
    const offer = choices.slice(0, Math.max(1, Math.min(c.most, Math.round(c.base + yours * c.perShare))));
    if (offer.length < 2 && given) return; // nothing else to pick
    const answers: Answer[] = offer.map((tag) => ({
      label: tag,
      act: () => {
        const tags = this.growth(npc).tags;
        if (given) tags.splice(tags.indexOf(given), 1);
        if (!tags.includes(tag)) tags.push(tag);
        this.stats.chosen++;
        if (t.chosen) this.chat.note(t.chosen.replace('{name}', npc.data.name).replace('{tag}', tag), [npc.data.name], false);
      },
    }));
    this.chat.ask(t.question.replace('{name}', npc.data.name), answers);
  }
}
