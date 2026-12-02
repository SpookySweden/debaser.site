/**
 * Riot's own public game data for LEAGUEBOT (SPEC-leaguebot.md): champion, item, summoner-spell and rune names, and the
 * addresses of their icons, read in the browser from Data Dragon (Riot's public files; it answers any site) and kept per
 * patch in this tab. The icons are Riot's art, loaded straight from Riot's servers and never copied into `assets/` (the
 * named exception in core.md's Asset Rules, Luke's 7A). Nothing here needs a key.
 */

export const DDRAGON_HOST = 'ddragon.leagueoflegends.com';
export const CDRAGON_HOST = 'raw.communitydragon.org';
const DDRAGON = `https://${DDRAGON_HOST}`;

import { parseItemStats, type ChampionBaseStats, type ItemStats } from './champion-stats';
import type { RunePath } from './runes/rune-page';
import type { ItemBook } from './timescale';

export type Named = { name: string; icon: string };

/** A champion: its Data Dragon alias, and its base stats and growth for TIME's stat panel (null when the file lacks them). */
export type ChampionFacts = Named & {
  alias: string;
  stats: ChampionBaseStats | null;
  usesMana: boolean;
  /** R1201-38: attacks from range (Riot's attack range over 300), for the runes that give a ranged champion less. */
  ranged?: boolean;
  /** R1201-38: Riot's own rating leans to magic over attack, which settles Adaptive Force when items give neither. */
  leansAp?: boolean;
};

/**
 * An item. `completed`: a finished item worth naming in a build (nothing builds from it, 900 gold or more, not a
 * consumable). `from`: its recipe's parts. `stats`: what its description's `<stats>` lines give (TIME's panel).
 */
export type ItemEntry = Named & {
  completed: boolean;
  boots: boolean;
  consumable: boolean;
  gold: number;
  from: number[];
  stats: ItemStats;
  /**
   * In the Summoner's Rift shop for anyone (BUILD's list): on that map, for sale, not hidden from the store, not tied to
   * one champion or ally, and not another game mode's copy of an item (those carry six-figure ids).
   */
  shop: boolean;
};

export type StaticData = {
  patch: string;
  champions: Map<number, ChampionFacts>;
  items: Map<number, ItemEntry>;
  spells: Map<number, Named>;
  runes: Map<number, Named>;
  /** The rune paths in Riot's own order and shape, for BUILD's rune pages: a path, its rows, the runes of each row. */
  runePaths: RunePath[];
};

const LANG = 'en_GB';

type Json = Record<string, unknown>;

async function getJson(url: string): Promise<Json | Json[]> {
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) throw new Error(`Data Dragon answered ${response.status}`);
  return (await response.json()) as Json | Json[];
}

/** Riot's patch list, newest first, kept as `16.22.1`. */
async function latestPatch(): Promise<string> {
  const versions = (await getJson(`${DDRAGON}/api/versions.json`)) as unknown as string[];
  const first = versions.find((v) => /^\d+\.\d+\.\d+$/.test(v));
  if (!first) throw new Error('no patch');
  return first;
}

/** Turns Data Dragon's four files into LEAGUEBOT's maps. Exported for the checks. */
export function buildStaticData(patch: string, champion: Json, item: Json, summoner: Json, runesReforged: Json[]): StaticData {
  const champions = new Map<number, ChampionFacts>();
  for (const entry of Object.values((champion.data ?? {}) as Record<string, Json>)) {
    const id = Number(entry.key);
    const image = (entry.image as Json | undefined)?.full;
    if (Number.isFinite(id) && typeof entry.name === 'string' && typeof image === 'string') {
      champions.set(id, {
        name: entry.name,
        alias: String(entry.id),
        icon: `${DDRAGON}/cdn/${patch}/img/champion/${image}`,
        stats: baseStats(entry.stats),
        usesMana: entry.partype === 'Mana',
        ranged: Number((entry.stats as Json | undefined)?.attackrange ?? 0) > 300,
        leansAp: Number((entry.info as Json | undefined)?.magic ?? 0) > Number((entry.info as Json | undefined)?.attack ?? 0),
      });
    }
  }
  const items = new Map<number, ItemEntry>();
  for (const [key, entry] of Object.entries((item.data ?? {}) as Record<string, Json>)) {
    const image = (entry.image as Json | undefined)?.full;
    if (typeof entry.name === 'string' && typeof image === 'string') {
      const tags = Array.isArray(entry.tags) ? (entry.tags as unknown[]) : [];
      const into = Array.isArray(entry.into) ? entry.into : [];
      const gold = Number((entry.gold as Json | undefined)?.total ?? 0);
      const completed = into.length === 0 && gold >= 900 && !tags.includes('Consumable') && !tags.includes('Trinket');
      items.set(Number(key), {
        name: entry.name,
        icon: `${DDRAGON}/cdn/${patch}/img/item/${image}`,
        completed,
        boots: tags.includes('Boots'),
        consumable: tags.includes('Consumable') || tags.includes('Trinket'),
        gold,
        from: Array.isArray(entry.from) ? (entry.from as unknown[]).map(Number).filter(Number.isFinite) : [],
        stats: parseItemStats(typeof entry.description === 'string' ? entry.description : ''),
        shop:
          Number(key) < 10000 &&
          (entry.maps as Json | undefined)?.['11'] === true &&
          (entry.gold as Json | undefined)?.purchasable === true &&
          entry.inStore !== false &&
          !entry.requiredChampion &&
          !entry.requiredAlly,
      });
    }
  }
  const spells = new Map<number, Named>();
  for (const entry of Object.values((summoner.data ?? {}) as Record<string, Json>)) {
    const image = (entry.image as Json | undefined)?.full;
    if (typeof entry.name === 'string' && typeof image === 'string') spells.set(Number(entry.key), { name: entry.name, icon: `${DDRAGON}/cdn/${patch}/img/spell/${image}` });
  }
  const runes = new Map<number, Named>();
  const runePaths: RunePath[] = [];
  for (const tree of runesReforged) {
    if (typeof tree.id === 'number' && typeof tree.name === 'string') runes.set(tree.id, { name: tree.name, icon: `${DDRAGON}/cdn/img/${String(tree.icon)}` });
    const rows: RunePath['rows'] = [];
    for (const slot of (tree.slots ?? []) as Json[]) {
      const row: RunePath['rows'][number] = [];
      for (const rune of (slot.runes ?? []) as Json[]) {
        if (typeof rune.id === 'number' && typeof rune.name === 'string') {
          const named = { name: rune.name, icon: `${DDRAGON}/cdn/img/${String(rune.icon)}` };
          runes.set(rune.id, named);
          row.push({ id: rune.id, ...named });
        }
      }
      rows.push(row);
    }
    // A path is only offered whole: its keystones and three rows below them, none of them empty.
    if (typeof tree.id === 'number' && typeof tree.name === 'string' && rows.length === 4 && rows.every((row) => row.length > 0)) {
      runePaths.push({ id: tree.id, name: tree.name, icon: `${DDRAGON}/cdn/img/${String(tree.icon)}`, rows });
    }
  }
  return { patch, champions, items, spells, runes, runePaths };
}

const BASE_KEYS = ['hp', 'hpperlevel', 'mp', 'mpperlevel', 'movespeed', 'armor', 'armorperlevel', 'spellblock', 'spellblockperlevel', 'attackdamage', 'attackdamageperlevel', 'attackspeed', 'attackspeedperlevel'] as const;

/** A champion's `stats` from champion.json, or null when any number is missing. */
function baseStats(raw: unknown): ChampionBaseStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const out: Partial<ChampionBaseStats> = {};
  for (const key of BASE_KEYS) {
    const value = (raw as Json)[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    out[key] = value;
  }
  return out as ChampionBaseStats;
}

/** TIME's view of the items: recipes, prices and which are finished, boots or consumables. */
export function itemBook(data: StaticData): ItemBook {
  const book: ItemBook = new Map();
  for (const [id, item] of data.items) book.set(id, { from: item.from, completed: item.completed, boots: item.boots, consumable: item.consumable, gold: item.gold });
  return book;
}

let loading: Promise<StaticData> | null = null;

/** The current patch's data, read once a tab. A failure is not kept, so the next call tries again. */
export function loadStaticData(): Promise<StaticData> {
  loading ??= (async () => {
    const patch = await latestPatch();
    const base = `${DDRAGON}/cdn/${patch}/data/${LANG}`;
    const [champion, item, summoner, runes] = await Promise.all([
      getJson(`${base}/champion.json`),
      getJson(`${base}/item.json`),
      getJson(`${base}/summoner.json`),
      getJson(`${base}/runesReforged.json`),
    ]);
    return buildStaticData(patch, champion as Json, item as Json, summoner as Json, runes as Json[]);
  })().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** A profile icon by Riot's number. */
export function profileIconUrl(patch: string, iconId: number): string {
  return `${DDRAGON}/cdn/${patch}/img/profileicon/${iconId}.png`;
}

/** A rank's emblem from Community Dragon (`emblem-gold.png`), or null while unranked. */
export function rankEmblemUrl(tier: string | null): string | null {
  if (tier === null) return null;
  return `https://${CDRAGON_HOST}/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/${tier.toLowerCase()}.png`;
}

/** A champion's name, or a plain stand-in when the data hasn't loaded (never a guess). */
export function championName(data: StaticData | null, id: number): string {
  return data?.champions.get(id)?.name ?? `CHAMPION ${id}`;
}
