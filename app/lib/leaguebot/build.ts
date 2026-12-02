/**
 * LEAGUEBOT's BUILD tab (SPEC-leaguebot-20.md, push 2): a build is a champion, a level and up to six items. Everything
 * here is worked out from Riot's own numbers for the patch (Data Dragon, through `static-data.ts`) with the stat panel
 * TIME already has (`champion-stats.ts`): the planner's panel and gold (feature 5), the minute each item would be
 * finished on a gold curve (6), two builds stat by stat (7), and what an item's stats are worth in gold (8).
 * Pure: no fetching, no React, nothing remembered (that is `build-store.ts`).
 */

import { PANEL_NOTE, statPanel, sumItemStats, type ItemStatKey, type RuneAdds, type StatRow } from './champion-stats';
import type { ItemEntry, StaticData } from './static-data';
import type { ReviewFrame } from './review-types';
import { BAG, median } from './timescale';
import { MINUTE_MAX, START_MINUTE } from './usual-minute';
import type { RunePage } from './runes/rune-page';
import { adaptiveIsAp, cleanSteps, runeLayer, type RuneLayer, type RuneSettings } from './runes/rune-stats';

/**
 * `minute` is the planner's GAME MINUTE (R1202-01); a build kept before it had one reads as START_MINUTE. `runePage`,
 * `runesOn` and `runeSteps` are R1201-38's RUNES IN THE STATS: the saved rune page counted, whether it is counted, and
 * the steps set by hand for the runes that vary (none set is NONE).
 */
export type Build = { name: string; championId: number; level: number; items: number[]; minute?: number; runePage?: string; runesOn?: boolean; runeSteps?: Record<number, number> };

export const BUILD_NAME_MAX = 30;
export const LEVEL_MAX = 18;

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');
const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** A build read back through one door (this browser's storage): anything that isn't a whole build is nothing. */
export function cleanBuild(value: unknown): Build | null {
  if (typeof value !== 'object' || value === null) return null;
  const { name, championId, level, items, minute, runePage, runesOn, runeSteps } = value as Record<string, unknown>;
  if (typeof name !== 'string' || !whole(championId) || championId <= 0 || !whole(level) || !Array.isArray(items)) return null;
  const clean: number[] = [];
  for (const id of items) if (whole(id) && id > 0 && !clean.includes(id) && clean.length < BAG) clean.push(id);
  const build: Build = { name: name.replace(/\s+/g, ' ').trim().slice(0, BUILD_NAME_MAX), championId, level: Math.min(LEVEL_MAX, Math.max(1, level)), items: clean };
  // GAME MINUTE (R1202-01): kept when it is a whole minute; anything else is left off, and reads as the start minute.
  if (whole(minute)) build.minute = Math.min(MINUTE_MAX, Math.max(0, minute));
  // RUNES IN THE STATS (R1201-38): a page id is a short string; the steps are whole numbers by rune id.
  if (typeof runePage === 'string' && runePage.length > 0 && runePage.length <= 64) build.runePage = runePage;
  if (typeof runesOn === 'boolean') build.runesOn = runesOn;
  const steps = cleanSteps(runeSteps);
  if (Object.keys(steps).length > 0) build.runeSteps = steps;
  return build;
}

/**
 * RUNES IN THE STATS (R1201-38): the layer for the page the build counts, or null when none is counted (no page picked,
 * RUNES COUNTED: OFF, or the page was since removed). Adaptive Force follows the items, and the champion's lean on a tie.
 */
export function buildRunes(build: Build, data: StaticData, pages: RunePage[]): { page: RunePage; layer: RuneLayer } | null {
  if (!build.runesOn || !build.runePage) return null;
  const page = pages.find((p) => p.id === build.runePage);
  if (!page) return null;
  const champion = data.champions.get(build.championId);
  const items = sumItemStats(build.items.map((id) => data.items.get(id)?.stats ?? {}));
  const settings: RuneSettings = {
    level: build.level,
    minute: build.minute ?? START_MINUTE,
    steps: build.runeSteps ?? {},
    ranged: champion?.ranged ?? false,
    adaptiveAp: adaptiveIsAp(items.ad ?? 0, items.ap ?? 0, champion?.leansAp ?? false),
  };
  return { page, layer: runeLayer(page, settings, data.runes) };
}

/**
 * The build with only the items this patch still has: one Riot has since removed drops out of a build kept from an
 * older patch, rather than sitting in a place as a number worth nothing.
 */
export function knownBuild(build: Build, data: StaticData): Build {
  const items = build.items.filter((id) => data.items.has(id));
  return items.length === build.items.length ? build : { ...build, items };
}

/** Why an item can't go into the build, in words, or null when it can. */
export function refusal(build: Build, id: number, data: StaticData): string | null {
  const item = data.items.get(id);
  if (!item) return 'That item is not in this patch.';
  if (!item.shop) return `${item.name} is not in the Summoner's Rift shop.`;
  // By name too: Data Dragon lists a few items under two numbers.
  if (build.items.some((held) => held === id || data.items.get(held)?.name === item.name)) return `${item.name} is already in the build.`;
  if (build.items.length >= BAG) return `A build holds ${BAG} items: take one out first.`;
  if (item.boots && build.items.some((held) => data.items.get(held)?.boots)) return 'The build already has boots: take them out first.';
  return null;
}

/**
 * The Summoner's Rift shop, one entry a name (Data Dragon lists a few items twice; the lower id is kept), without
 * potions, wards and trinkets, by name.
 */
export function shopItems(data: StaticData): { id: number; item: ItemEntry }[] {
  const byName = new Map<string, { id: number; item: ItemEntry }>();
  for (const [id, item] of data.items) {
    if (!item.shop || item.consumable || item.gold <= 0) continue;
    const held = byName.get(item.name);
    if (!held || id < held.id) byName.set(item.name, { id, item });
  }
  return [...byName.values()].sort((a, b) => a.item.name.localeCompare(b.item.name, 'en') || a.id - b.id);
}

/**
 * The shop narrowed by what was typed (every word must be in the name, any case) and by a stat when one is picked.
 * With nothing typed and no stat it lists finished items only, so the list opens short. A stat puts the cheapest first.
 */
export function findItems(data: StaticData, typed: string, stat: ItemStatKey | null = null): { id: number; item: ItemEntry }[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  const found = shopItems(data).filter(({ item }) => {
    if (stat !== null && !item.stats[stat]) return false;
    if (words.length === 0) return stat !== null || item.completed || item.boots;
    const name = item.name.toLowerCase();
    return words.every((word) => name.includes(word));
  });
  return stat === null ? found : found.sort((a, b) => a.item.gold - b.item.gold || a.item.name.localeCompare(b.item.name, 'en'));
}

/** What the build's items cost in the shop, in full. */
export function buildGold(items: number[], data: StaticData): number {
  return items.reduce((sum, id) => sum + (data.items.get(id)?.gold ?? 0), 0);
}

/** The stat panel of a build, or null when Riot's file has no base stats for the champion. */
export function buildPanel(build: Build, data: StaticData, runes: RuneAdds = {}): StatRow[] | null {
  const champion = data.champions.get(build.championId);
  if (!champion?.stats) return null;
  return statPanel(
    champion.stats,
    build.level,
    build.items.map((id) => data.items.get(id)?.stats ?? {}),
    champion.usesMana,
    runes,
  );
}

const itemsWord = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

/** BUILD's one sentence. */
export function buildHeadline(build: Build, data: StaticData): string {
  const champion = data.champions.get(build.championId)?.name ?? 'This champion';
  if (build.items.length === 0) return `${champion} at level ${build.level} with no items yet: pick up to ${BAG}.`;
  return `${champion} at level ${build.level} with ${itemsWord(build.items.length)}: ${thousands(buildGold(build.items, data))} gold.`;
}

/** A build as plain text, to carry to another device or paste to a friend. */
export function buildText(build: Build, data: StaticData): string {
  const champion = data.champions.get(build.championId)?.name ?? `Champion ${build.championId}`;
  const lines = [`${build.name ? `${build.name}: ` : ''}${champion}, level ${build.level}, ${itemsWord(build.items.length)}, ${thousands(buildGold(build.items, data))} gold`];
  build.items.forEach((id, i) => {
    const item = data.items.get(id);
    lines.push(`${i + 1}. ${item ? `${item.name} (${thousands(item.gold)})` : `item ${id}`}`);
  });
  const panel = buildPanel(build, data);
  if (panel) lines.push(panel.map((row) => `${row.label} ${row.text}`).join(' · '), PANEL_NOTE);
  lines.push(`Patch ${data.patch}`);
  return lines.join('\n');
}

// --- 6. SPIKES BY MINUTE ---

/** A gold curve: `curve[m]` is the gold earned in total by minute m, or null where nothing is known. */
export type GoldCurve = (number | null)[];

/** Your gold, minute by minute, in one game. */
export function curveOfGame(frames: ReviewFrame[]): GoldCurve {
  const curve: GoldCurve = [];
  for (const frame of frames) curve[frame.minute] = frame.gold[0];
  for (let m = 0; m < curve.length; m += 1) curve[m] ??= null;
  return curve;
}

/** Your usual gold at each minute across several games: the middle one of the games still going at that minute. */
export function usualCurve(games: { frames: ReviewFrame[] }[]): GoldCurve {
  const curves = games.map((game) => curveOfGame(game.frames));
  const longest = Math.max(0, ...curves.map((curve) => curve.length));
  const out: GoldCurve = [];
  for (let m = 0; m < longest; m += 1) out.push(median(curves.map((curve) => curve[m]).filter((gold): gold is number => typeof gold === 'number')));
  return out;
}

export type Finish = { id: number; gold: number; total: number; minute: number | null };

/**
 * The minute each item of a build would be finished on a gold curve: the first minute the gold earned covers that item
 * and every one before it. About: it puts every coin into the build, in order, and nothing into wards, potions or a
 * starting item, so a real game runs a little later. `minute` is null when the curve never gets there.
 */
export function finishMinutes(items: number[], curve: GoldCurve, data: StaticData): Finish[] {
  const out: Finish[] = [];
  let total = 0;
  for (const id of items) {
    const gold = data.items.get(id)?.gold ?? 0;
    total += gold;
    const need = total;
    const minute = curve.findIndex((earned) => earned !== null && earned >= need);
    out.push({ id, gold, total, minute: minute < 0 ? null : minute });
  }
  return out;
}

/** SPIKES' one sentence. `whose` names the curve: `your usual gold on Ahri`, `your gold in that game`. */
export function spikesHeadline(finishes: Finish[], whose: string, data: StaticData): string {
  if (finishes.length === 0) return 'Put an item in the build to see when it would be finished.';
  const reached = finishes.filter((f) => f.minute !== null);
  const first = finishes[0];
  const name = (id: number) => data.items.get(id)?.name ?? `item ${id}`;
  if (first.minute === null) return `On ${whose}, ${name(first.id)} (${thousands(first.gold)} gold) would not be finished before the game ended.`;
  const rest = reached.length === finishes.length ? `all ${itemsWord(finishes.length)} by about ${reached[reached.length - 1].minute}:00` : `${reached.length} of the ${itemsWord(finishes.length)} before the game ended`;
  return finishes.length === 1
    ? `On ${whose}, ${name(first.id)} would be finished at about ${first.minute}:00.`
    : `On ${whose}, ${name(first.id)} would be finished at about ${first.minute}:00, and ${rest}.`;
}

// --- 7. TWO BUILDS SIDE BY SIDE ---

export type StatDiff = { key: string; label: string; a: string; b: string; diff: number; change: string };

/** Magic pen's text is flat, per cent or both (`18`, `40%`, `18 + 40%`): the two are different things, never added. */
function penParts(text: string | undefined): { flat: number; pct: number } {
  let flat = 0;
  let pct = 0;
  for (const part of (text ?? '').split('+')) {
    const n = parseFloat(part);
    if (!Number.isFinite(n)) continue;
    if (part.includes('%')) pct = n;
    else flat = n;
  }
  return { flat, pct };
}

/** Magic pen, B against A: flat against flat and per cent against per cent. `diff` 0 with a `≠` is "more one way, less the other". */
function penDiff(a: string | undefined, b: string | undefined): { diff: number; change: string } {
  const left = penParts(a);
  const right = penParts(b);
  const flat = right.flat - left.flat;
  const pct = right.pct - left.pct;
  if (flat === 0 && pct === 0) return { diff: 0, change: '= SAME' };
  if (flat * pct < 0) return { diff: 0, change: `≠ ${Math.abs(flat)} ${flat > 0 ? 'MORE' : 'LESS'}, ${Math.abs(pct)}% ${pct > 0 ? 'MORE' : 'LESS'}` };
  const up = (flat || pct) > 0;
  const size = [flat ? String(Math.abs(flat)) : '', pct ? `${Math.abs(pct)}%` : ''].filter(Boolean).join(' + ');
  return { diff: (up ? 1 : -1) * (Math.abs(flat) + Math.abs(pct)), change: up ? `▲ ${size} MORE` : `▼ ${size} LESS` };
}

/**
 * Two panels row by row, B against A. A stat only one build has (crit, lethality) reads 0 on the other. `change` is in
 * signs and words, never colour: `▲ 40 MORE`, `▼ 12 LESS`, `= SAME`.
 */
export function comparePanels(a: StatRow[], b: StatRow[]): StatDiff[] {
  const keys = [...a.map((row) => row.key), ...b.map((row) => row.key).filter((key) => !a.some((row) => row.key === key))];
  return keys.map((key) => {
    const left = a.find((row) => row.key === key);
    const right = b.find((row) => row.key === key);
    if (key === 'magicPen') return { key, label: (left ?? right)!.label, a: left?.text ?? '0', b: right?.text ?? '0', ...penDiff(left?.text, right?.text) };
    const places = key === 'as' ? 2 : 0;
    const diff = Number(((right?.value ?? 0) - (left?.value ?? 0)).toFixed(places));
    const size = Math.abs(diff).toFixed(places);
    return {
      key,
      label: (left ?? right)!.label,
      a: left?.text ?? '0',
      b: right?.text ?? '0',
      diff,
      change: diff === 0 ? '= SAME' : diff > 0 ? `▲ ${size} MORE` : `▼ ${size} LESS`,
    };
  });
}

/** SIDE BY SIDE's one sentence: the gold between them, and how many stats each has more of. */
export function compareHeadline(nameA: string, goldA: number, nameB: string, goldB: number, diffs: StatDiff[]): string {
  const more = diffs.filter((d) => d.diff > 0).length;
  const less = diffs.filter((d) => d.diff < 0).length;
  const gold = goldB === goldA ? `${nameB} costs the same as ${nameA}` : `${nameB} costs ${thousands(Math.abs(goldB - goldA))} gold ${goldB > goldA ? 'more' : 'less'} than ${nameA}`;
  const split = diffs.filter((d) => d.diff === 0 && d.change !== '= SAME').length;
  if (more === 0 && less === 0 && split === 0) return `${gold} and gives the same stats.`;
  const stats = (n: number) => `${n} ${n === 1 ? 'stat' : 'stats'}`;
  // Only what there is: never "less of 0 stats".
  const parts = [more > 0 ? `more of ${stats(more)}` : '', less > 0 ? `less of ${stats(less)}` : '', split > 0 ? `${stats(split)} more one way and less the other` : ''].filter(Boolean);
  return `${gold} and has ${parts.join(', ')}.`;
}

// --- 8. WHAT AN ITEM IS WORTH ---

/** Each item stat's name as the stat panel says it (so it takes the same icon), and its unit. */
export const STAT_NAMES: Record<ItemStatKey, { label: string; unit: '' | '%' }> = {
  ad: { label: 'Attack damage', unit: '' },
  ap: { label: 'Ability power', unit: '' },
  hp: { label: 'Health', unit: '' },
  mana: { label: 'Mana', unit: '' },
  armor: { label: 'Armour', unit: '' },
  mr: { label: 'Magic resist', unit: '' },
  asPct: { label: 'Attack speed', unit: '%' },
  msFlat: { label: 'Move speed', unit: '' },
  msPct: { label: 'Move speed', unit: '%' },
  haste: { label: 'Ability haste', unit: '' },
  critPct: { label: 'Crit chance', unit: '%' },
  lethality: { label: 'Lethality', unit: '' },
  magicPen: { label: 'Magic pen', unit: '' },
  magicPenPct: { label: 'Magic pen', unit: '%' },
  armorPenPct: { label: 'Armour pen', unit: '%' },
};

export const STAT_KEYS = Object.keys(STAT_NAMES) as ItemStatKey[];

export type StatRate = { key: ItemStatKey; perPoint: number; itemId: number };

/**
 * What one point of a stat costs: from the cheapest shop item with no recipe that gives that stat and nothing else (a
 * Long Sword for attack damage, a Ruby Crystal for health). A stat no such item gives alone has no price.
 */
export function statRates(data: StaticData): Map<ItemStatKey, StatRate> {
  const cheapest = new Map<ItemStatKey, { id: number; item: ItemEntry }>();
  for (const entry of shopItems(data)) {
    const stats = Object.entries(entry.item.stats) as [ItemStatKey, number][];
    if (entry.item.from.length > 0 || stats.length !== 1 || stats[0][1] <= 0) continue;
    const key = stats[0][0];
    const held = cheapest.get(key);
    if (!held || entry.item.gold < held.item.gold || (entry.item.gold === held.item.gold && entry.id < held.id)) cheapest.set(key, entry);
  }
  const rates = new Map<ItemStatKey, StatRate>();
  for (const [key, { id, item }] of cheapest) rates.set(key, { key, perPoint: item.gold / (item.stats[key] ?? 1), itemId: id });
  return rates;
}

export type Worth = {
  price: number;
  /** The gold its priced stats add up to. */
  worth: number;
  parts: { key: ItemStatKey; amount: number; gold: number; itemId: number }[];
  /** Stats it gives that no basic item prices. */
  unpriced: ItemStatKey[];
};

/** An item's stats priced one by one. Passives, actives and the stats the panel doesn't read are not counted. */
export function itemWorth(item: ItemEntry, rates: Map<ItemStatKey, StatRate>): Worth {
  const parts: Worth['parts'] = [];
  const unpriced: ItemStatKey[] = [];
  for (const key of STAT_KEYS) {
    const amount = item.stats[key];
    if (!amount) continue;
    const rate = rates.get(key);
    if (rate) parts.push({ key, amount, gold: amount * rate.perPoint, itemId: rate.itemId });
    else unpriced.push(key);
  }
  return { price: item.gold, worth: parts.reduce((sum, part) => sum + part.gold, 0), parts, unpriced };
}

/** WORTH's one sentence. */
export function worthHeadline(name: string, worth: Worth): string {
  const left = worth.unpriced.length > 0 ? ` ${worth.unpriced.map((key) => `${STAT_NAMES[key].label}${STAT_NAMES[key].unit ? ' %' : ''}`).join(' and ')} could not be priced.` : '';
  if (worth.parts.length === 0) return `${name} costs ${thousands(worth.price)} gold and none of its stats can be priced from a basic item: what you pay for is what it does.${left}`;
  if (worth.price <= 0) return `${name}'s stats alone are worth ${thousands(worth.worth)} gold.${left}`;
  const percent = Math.round((worth.worth / worth.price) * 100);
  const verdict = worth.worth >= worth.price ? 'its stats alone pay for it, before anything else it does' : 'the rest of the price is what else it does';
  return `${name} costs ${thousands(worth.price)} gold and its stats alone are worth ${thousands(worth.worth)} (${percent}%): ${verdict}.${left}`;
}
