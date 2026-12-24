import { pow, hypot } from './steady';
import type { Npc } from '../world/Npc';
import { YOU } from './Memories';

// Skills grow by doing (docs/MASTER_PLAN.md step 21; docs/design/ink-and-control.md 6.2; public/data/skills.json):
// FORAGING, SMITHING, TALKING, FIGHTING, CARING, FINDING, for every character. Each thing it does that a skill lists
// among its reasons gives that reason's xp and is counted (so Info can say why it grew). The level comes from the xp
// (RuneScape's curve shape: each level about 10% more than the last), and xp is never taken away, so a level is never
// lost. A level makes the work its skill names a little quicker (`quicker`). No Phaser, no clock, no random rolls.

export interface SkillReason {
  xp: number; // gained each time
  text: string; // why it grew, {n} = how many times ("PICKED {n} BERRIES")
}
export interface SkillDef {
  quicker: string | null; // the work a level makes quicker (null = none yet)
  reasons: Record<string, SkillReason>;
}
export interface SkillsData {
  maxLevel: number;
  firstLevelXp: number;
  perLevel: number;
  quickerPerLevel: number;
  quickerMost: number;
  findCell: number;
  skills: Record<string, SkillDef>;
}

// One character's skills: for each skill, its xp and how many times it did each of the reasons. Plain data: saved
// with the character (SavedNpc.skills; your character's in WorldSave.player.skills). Missing = 0.
export type SkillRecord = Record<string, { xp: number; did: Record<string, number> }>;

export type Skilled = Npc | typeof YOU;

// ---------- the sums ----------

// The xp it takes to reach `level` from 0: the sum of firstLevelXp x perLevel^L for L below it.
export function xpFor(data: SkillsData, level: number): number {
  let t = 0;
  for (let l = 0; l < level; l++) t += data.firstLevelXp * pow(data.perLevel, l);
  return t;
}

// The level `xp` gives: the highest whose xp it has (0 to maxLevel, a whole number).
export function levelOf(data: SkillsData, xp: number): number {
  let level = 0;
  while (level < data.maxLevel && xp + 1e-9 >= xpFor(data, level + 1)) level++;
  return level;
}

// How much quicker a level makes the work: a share of the time it takes (1 = as before, 0.6 at most 40% quicker).
export function quickerAt(data: SkillsData, level: number): number {
  return 1 - Math.min(data.quickerMost, level * data.quickerPerLevel);
}

// ---------- the system ----------

export class Skills {
  player: SkillRecord; // your main character's (kept here: it has no record of its own like an Npc's)
  playerGround: Record<string, 1>; // the squares your character has seen (FINDING)
  readonly gained: Record<string, number> = {}; // xp gained since load, by skill (Dev Info)

  // (`player`, `ground`: your character's as saved, or carried in from another stage)
  constructor(readonly data: SkillsData, player?: unknown, ground?: string[]) {
    this.player = copySkills(player);
    this.playerGround = Object.fromEntries((ground ?? []).map((k) => [k, 1 as const]));
    for (const s of Object.keys(data.skills)) this.gained[s] = 0;
  }

  get names(): string[] {
    return Object.keys(this.data.skills).filter((s) => !s.startsWith('_'));
  }

  private recordOf(who: Skilled): SkillRecord {
    return who === YOU ? this.player : who.skills;
  }

  // `who` did `reason` (one of `skill`'s reasons) `n` times: the xp, and the count for why it grew.
  did(who: Skilled, skill: string, reason: string, n = 1): void {
    const def = this.data.skills[skill]?.reasons[reason];
    if (!def || n <= 0) return;
    const rec = this.recordOf(who);
    const s = (rec[skill] ??= { xp: 0, did: {} });
    s.xp = Math.round((s.xp + def.xp * n) * 1000) / 1000; // (rounded, so the sum is the same however it was added up)
    s.did[reason] = (s.did[reason] ?? 0) + n;
    this.gained[skill] = Math.round(((this.gained[skill] ?? 0) + def.xp * n) * 1000) / 1000;
  }

  xp(who: Skilled, skill: string): number {
    return this.recordOf(who)[skill]?.xp ?? 0;
  }

  level(who: Skilled, skill: string): number {
    return levelOf(this.data, this.xp(who, skill));
  }

  // The share of its usual time the work `skill` makes quicker takes `who` now (1 = as before).
  quicker(who: Skilled, skill: string): number {
    return quickerAt(this.data, this.level(who, skill));
  }

  // Why it grew, in plain words, the reason it did most first: ["PICKED 212 BERRIES", "CAUGHT 30 FISH"].
  why(who: Skilled, skill: string): string[] {
    const s = this.recordOf(who)[skill];
    const def = this.data.skills[skill];
    if (!s || !def) return [];
    return Object.entries(s.did)
      .filter(([r, n]) => n > 0 && def.reasons[r])
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .map(([r, n]) => def.reasons[r].text.replace('{n}', String(n)));
  }

  // FINDING: the squares (findCell px) along the path it walked this step (x, y pairs: where it started, each turn,
  // where it ended), in `stage`; each one it had never been in is new ground. Along the whole path, so a big step sees
  // what small ones would.
  walked(who: Skilled, stage: string, path: readonly number[], ground: Record<string, 1>): void {
    if (path.length < 2) return;
    const cell = this.data.findCell;
    let lastX = NaN;
    let lastY = NaN;
    let fresh = 0;
    const visit = (x: number, y: number) => {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      if (cx === lastX && cy === lastY) return;
      lastX = cx;
      lastY = cy;
      const key = `${stage}:${cx},${cy}`;
      if (ground[key]) return;
      ground[key] = 1;
      fresh++;
    };
    visit(path[0], path[1]);
    for (let i = 2; i + 1 < path.length; i += 2) {
      const [x0, y0, x1, y1] = [path[i - 2], path[i - 1], path[i], path[i + 1]];
      const d = hypot(x1 - x0, y1 - y0);
      const parts = Math.ceil(d / (cell / 2));
      for (let k = 1; k <= parts; k++) visit(x0 + ((x1 - x0) * k) / parts, y0 + ((y1 - y0) * k) / parts);
    }
    if (fresh) this.did(who, 'FINDING', 'ground', fresh);
  }

  // Every skill of `who` as data (the world command's inspect): level, xp, and why it grew.
  view(who: Skilled): Record<string, { level: number; xp: number; why: string[] }> {
    return Object.fromEntries(this.names.map((s) => [s, { level: this.level(who, s), xp: this.xp(who, s), why: this.why(who, s) }]));
  }
}

// A saved record, copied (missing or broken parts = 0).
export function copySkills(saved: unknown): SkillRecord {
  const out: SkillRecord = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const [k, v] of Object.entries(saved as Record<string, { xp?: unknown; did?: unknown }>)) {
    const xp = typeof v?.xp === 'number' && Number.isFinite(v.xp) ? Math.max(0, v.xp) : 0;
    const did: Record<string, number> = {};
    if (v?.did && typeof v.did === 'object') for (const [r, n] of Object.entries(v.did as Record<string, unknown>)) if (typeof n === 'number' && n > 0) did[r] = n;
    out[k] = { xp, did };
  }
  return out;
}
