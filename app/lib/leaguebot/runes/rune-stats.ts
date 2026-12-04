/**
 * Runes counted in the stats (R1201-38; SPEC-leaguebot-20.md, "Runes in the stats"): a rune page, with the steps the
 * visitor set by hand, the game minute and the level, turned into marked rows ("+18 AD · CONQUEROR") and the amounts
 * the stat panel adds as one more layer (`statPanel`'s `runes`). Never mixed in unmarked: every amount carries its
 * rune's name, a number that is not a stat is listed rather than added, and a rune with no number says NOT COUNTED.
 * Pure: no fetching, no React, nothing remembered.
 */

import type { RuneAdds } from '../champion-stats';
import { RUNE_LINES, SHARD_NUMBERS, type Amount, type Gain, type RuneLine } from './rune-numbers';
import type { RunePage } from './rune-page';

/** What the runes add to the panel: flat amounts, and `hpPct` / `armorPct` / `mrPct` as per cent of the whole. */
export type PanelAdds = RuneAdds;
export type PanelAddKey = keyof RuneAdds;

export type RuneSettings = {
  level: number;
  minute: number;
  /** The steps set by hand, by rune id; a rune not here is at NONE. */
  steps: Readonly<Record<number, number>>;
  ranged: boolean;
  /** Adaptive Force goes to AP (true) or to AD at 0.6 each (false): see `adaptiveIsAp`. */
  adaptiveAp: boolean;
};

export type RuneRow = { id: number; rune: string; key: PanelAddKey; amount: number; text: string };
export type VaryingRune = { id: number; rune: string; step: number; max: number; said: string; beyond?: string };
export type TimedRune = { id: number; rune: string; at: { minute: number; text: string }[]; note?: string };
export type ListedRune = { id: number; rune: string; text: string };
export type UncountedRune = { id: number; rune: string; why: string };
export type RuneLayer = { adds: PanelAdds; rows: RuneRow[]; varying: VaryingRune[]; timed: TimedRune[]; listed: ListedRune[]; uncounted: UncountedRune[] };

/** Which rune amounts land in which stat panel row, so a row the runes changed is marked with * (BUILD and TIME). */
export const RUNE_KEYS: Readonly<Record<string, readonly PanelAddKey[]>> = { ad: ['ad'], ap: ['ap'], hp: ['hp', 'hpPct'], armor: ['armor', 'armorPct'], mr: ['mr', 'mrPct'], as: ['asPct'], ms: ['msFlat', 'msPct'], haste: ['haste'], mana: ['mana'] };

/** True when the runes moved this panel row. */
export const runesMoved = (rowKey: string, adds: PanelAdds) => (RUNE_KEYS[rowKey] ?? []).some((key) => (adds[key] ?? 0) !== 0);

/** The minutes the time-based runes' small table is set out at (Luke's answer: "with a small table at minutes 10, 20, 30 and 40"). */
export const TABLE_MINUTES = [10, 20, 30, 40] as const;

const LABEL: Record<PanelAddKey, [string, string]> = {
  ad: ['', 'AD'],
  ap: ['', 'AP'],
  hp: ['', 'HEALTH'],
  hpPct: ['%', 'HEALTH'],
  armor: ['', 'ARMOUR'],
  mr: ['', 'MAGIC RESIST'],
  armorPct: ['%', 'ARMOUR'],
  mrPct: ['%', 'MAGIC RESIST'],
  asPct: ['%', 'ATTACK SPEED'],
  msFlat: ['', 'MOVE SPEED'],
  msPct: ['%', 'MOVE SPEED'],
  haste: ['', 'ABILITY HASTE'],
  mana: ['', 'MANA'],
};

const round1 = (value: number) => Math.round(value * 10) / 10;
const clampLevel = (level: number) => Math.min(18, Math.max(1, Math.round(level)));

/** An amount at a level: flat, or on the straight line from level 1 to level 18. */
export function amountAt(amount: Amount, level: number): number {
  if ('flat' in amount) return amount.flat;
  const [a, b] = amount.level;
  return a + ((b - a) * (clampLevel(level) - 1)) / 17;
}

/** The game's rule for Adaptive Force: whichever of bonus AD or AP is higher from items; a tie goes the champion's way. */
export function adaptiveIsAp(itemsAd: number, itemsAp: number, championLeansAp: boolean): boolean {
  if (itemsAp > itemsAd) return true;
  if (itemsAd > itemsAp) return false;
  return championLeansAp;
}

/** A step after a press, never past its ends. */
export function stepAfter(step: number, max: number, press: 'less' | 'more' | 'none' | 'full'): number {
  if (press === 'none') return 0;
  if (press === 'full') return max;
  return Math.min(max, Math.max(0, step + (press === 'more' ? 1 : -1)));
}

/** Steps read back through one door (this browser's storage): whole numbers from 0 up, by rune id; the rest is dropped. */
export function cleanSteps(value: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (typeof value !== 'object' || value === null) return out;
  for (const [key, step] of Object.entries(value as Record<string, unknown>)) {
    const id = Number(key);
    if (Number.isInteger(id) && id > 0 && typeof step === 'number' && Number.isInteger(step) && step > 0) out[id] = Math.min(99, step);
  }
  return out;
}

/** The rune ids of a page in the order the game shows them: keystone, the first path's three, the second path's two. */
export function pageRunes(page: RunePage): number[] {
  return [page.keystone, ...page.minors, ...page.second];
}

type Named = ReadonlyMap<number, { name: string }>;

/** A gain as panel amounts: Adaptive Force turned to AP, or AD at 0.6 each. */
function addsOf(gain: Gain, times: number, settings: RuneSettings): [PanelAddKey, number][] {
  const amount = amountAt(settings.ranged && gain.ranged ? gain.ranged : gain.amount, settings.level) * times;
  if (amount === 0) return [];
  if (gain.stat === 'adaptive') return settings.adaptiveAp ? [['ap', amount]] : [['ad', amount * 0.6]];
  return [[gain.stat, amount]];
}

const textOf = (key: PanelAddKey, amount: number) => `+${round1(amount)}${LABEL[key][0]} ${LABEL[key][1]}`;

/** The gains at a minute for a time-based line: Gathering Storm's own table, or what a "from minute N" line gives. */
function minuteGains(line: RuneLine, minute: number, settings: RuneSettings): [PanelAddKey, number][] {
  const timed = line.minute;
  if (!timed) return [];
  if ('table' in timed) {
    const reached = timed.table.filter(([at]) => minute >= at).pop();
    if (!reached) return [];
    return settings.adaptiveAp ? [['ap', reached[1]]] : [['ad', reached[2]]];
  }
  return minute >= timed.from ? timed.gives.flatMap((gain) => addsOf(gain, 1, settings)) : [];
}

/** `[a-b]` in a listed line, worked out at the level. */
export function listedAt(text: string, level: number): string {
  return text.replace(/\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\]/g, (_, a: string, b: string) => String(Math.round(amountAt({ level: [Number(a), Number(b)] }, level))));
}

/**
 * The layer for one page. `names` is Riot's id-to-name map (Data Dragon), so a rune shows the name the patch uses; a
 * shard shows its own. A page from an older patch with a rune Riot has since removed says so as NOT COUNTED.
 */
export function runeLayer(page: RunePage, settings: RuneSettings, names: Named): RuneLayer {
  const layer: RuneLayer = { adds: {}, rows: [], varying: [], timed: [], listed: [], uncounted: [] };
  const take = (id: number, rune: string, pairs: [PanelAddKey, number][]) => {
    for (const [key, amount] of pairs) {
      layer.adds[key] = (layer.adds[key] ?? 0) + amount;
      layer.rows.push({ id, rune, key, amount: round1(amount), text: `${textOf(key, amount)} · ${rune.toUpperCase()}` });
    }
  };
  const count = (id: number, line: Omit<RuneLine, 'id'>, rune: string) => {
    for (const gain of line.gives ?? []) take(id, rune, addsOf(gain, 1, settings));
    if (line.levels) {
      const reached = line.levels.filter((at) => settings.level >= at.level).pop();
      if (reached) for (const gain of reached.gives) take(id, rune, addsOf(gain, 1, settings));
    }
    if (line.steps) {
      const { max, word, states, each, at, beyond } = line.steps;
      const step = Math.min(max, Math.max(0, settings.steps[id] ?? 0));
      const said = states ? `${rune.toUpperCase()}: ${states[step]}` : `${rune.toUpperCase()} ${word} ${step} OF ${max}`;
      layer.varying.push({ id, rune, step, max, said, ...(beyond ? { beyond } : {}) });
      for (const gain of each) take(id, rune, addsOf(gain, step, settings));
      const reached = (at ?? []).filter((mark) => step >= mark.step).pop();
      if (reached) for (const gain of reached.gives) take(id, rune, addsOf(gain, 1, settings));
    }
    if (line.minute) {
      take(id, rune, minuteGains(line as RuneLine, settings.minute, settings));
      layer.timed.push({
        id,
        rune,
        at: TABLE_MINUTES.map((minute) => {
          const pairs = minuteGains(line as RuneLine, minute, settings);
          return { minute, text: pairs.length ? pairs.map(([key, amount]) => textOf(key, amount)).join(', ') : 'NOTHING YET' };
        }),
        ...('from' in line.minute && line.minute.note ? { note: line.minute.note } : {}),
      });
    }
    if (line.listed) layer.listed.push({ id, rune, text: listedAt(line.listed, settings.level) });
    if (line.none) layer.uncounted.push({ id, rune, why: line.none });
  };
  for (const id of pageRunes(page)) {
    const line = RUNE_LINES.get(id);
    const rune = names.get(id)?.name ?? line?.name ?? `rune ${id}`;
    if (!line) {
      layer.uncounted.push({ id, rune, why: names.has(id) ? 'not in the table yet' : 'no longer in the game this patch' });
      continue;
    }
    count(id, line, rune);
  }
  page.shards.forEach((id) => {
    const line = SHARD_NUMBERS.get(id);
    if (!line) {
      layer.uncounted.push({ id, rune: `shard ${id}`, why: 'not a shard this table knows' });
      return;
    }
    count(id, line, `${line.name} shard`);
  });
  return layer;
}
