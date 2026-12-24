/**
 * LEAGUEBOT's TIME tab (SPEC-leaguebot-timescale.md, step 1): the stat panel worked out the way the game does it, from the
 * champion's base stats and growth at a level (Riot's published formula, Data Dragon's numbers for the patch) plus the
 * stats of the items owned. Runes, shards, passives, stacks and buffs are not in the data, so every panel carries
 * `PANEL_NOTE`. Pure: no fetching, no React.
 */

/** Data Dragon's `stats` for one champion (champion.json). */
export type ChampionBaseStats = {
  hp: number;
  hpperlevel: number;
  mp: number;
  mpperlevel: number;
  movespeed: number;
  armor: number;
  armorperlevel: number;
  spellblock: number;
  spellblockperlevel: number;
  attackdamage: number;
  attackdamageperlevel: number;
  attackspeed: number;
  /** Per cent per level. */
  attackspeedperlevel: number;
};

/** What one item gives, read from the `<stats>` lines of its Data Dragon description. */
export type ItemStats = Partial<Record<ItemStatKey, number>>;

export type ItemStatKey =
  | 'ad'
  | 'ap'
  | 'hp'
  | 'mana'
  | 'armor'
  | 'mr'
  | 'asPct'
  | 'msFlat'
  | 'msPct'
  | 'haste'
  | 'critPct'
  | 'lethality'
  | 'magicPen'
  | 'magicPenPct'
  | 'armorPenPct';

export const PANEL_NOTE = 'Worked out from level and items. No runes or temporary effects.';
/** The note where runes are counted (R1201-38): the panel says the runes are in it, and they are marked FROM RUNES. */
export const PANEL_NOTE_RUNES = 'Worked out from level, items and the runes counted (each marked FROM RUNES). No temporary effects.';

/**
 * What runes add (R1201-38, `runes/rune-stats.ts`): flat amounts, and `hpPct` / `armorPct` / `mrPct` as per cent of the
 * whole. Kept here as a plain shape so the panel needs nothing from the runes' files; empty gives exactly the panel
 * without runes.
 */
export type RuneAdds = Partial<Record<'ad' | 'ap' | 'hp' | 'hpPct' | 'armor' | 'mr' | 'armorPct' | 'mrPct' | 'asPct' | 'msFlat' | 'msPct' | 'haste' | 'mana', number>>;

/** Riot's growth: what `perLevel` adds by level `level` (1 to 18). Level 1 adds nothing; level 18 adds 17 × perLevel. */
export function growth(perLevel: number, level: number): number {
  const n = Math.min(18, Math.max(1, level)) - 1;
  return perLevel * n * (0.7025 + 0.0175 * n);
}

/** The description's stat words, as Data Dragon writes them (en_GB), to a key; `%` picks the second key where there is one. */
const WORDS: Record<string, [ItemStatKey, ItemStatKey?]> = {
  'attack damage': ['ad'],
  'ability power': ['ap'],
  health: ['hp'],
  mana: ['mana'],
  armor: ['armor'],
  armour: ['armor'],
  'magic resist': ['mr'],
  'attack speed': ['asPct', 'asPct'],
  'move speed': ['msFlat', 'msPct'],
  'ability haste': ['haste'],
  'critical strike chance': ['critPct', 'critPct'],
  lethality: ['lethality'],
  'magic penetration': ['magicPen', 'magicPenPct'],
  'armor penetration': ['armorPenPct', 'armorPenPct'],
  'armour penetration': ['armorPenPct', 'armorPenPct'],
};

/**
 * Reads an item's `<stats>` block: `<attention>40</attention> Ability Power<br><attention>6%</attention> Move Speed`. Words
 * it doesn't know (life steal, tenacity, regeneration) are left out: the panel doesn't show them.
 */
export function parseItemStats(description: string): ItemStats {
  const block = /<stats>([\s\S]*?)<\/stats>/i.exec(description)?.[1] ?? '';
  const out: ItemStats = {};
  for (const line of block.split(/<br\s*\/?>/i)) {
    const text = line.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const match = /^([\d.]+)(%?)\s+(.+)$/.exec(text);
    if (!match) continue;
    const keys = WORDS[match[3].toLowerCase()];
    if (!keys) continue;
    const key = match[2] === '%' && keys[1] ? keys[1] : keys[0];
    out[key] = (out[key] ?? 0) + Number(match[1]);
  }
  return out;
}

export type StatRow = { key: string; label: string; value: number; text: string };

/** Adds up what the items give. */
export function sumItemStats(items: ItemStats[]): ItemStats {
  const total: ItemStats = {};
  for (const item of items) {
    for (const [key, value] of Object.entries(item) as [ItemStatKey, number][]) total[key] = (total[key] ?? 0) + value;
  }
  return total;
}

const round = (value: number, places = 0) => {
  const f = 10 ** places;
  return Math.round(value * f) / f;
};

/**
 * The panel at a level with these items: attack damage, ability power, health, armour, magic resist, attack speed, move
 * speed, ability haste, mana where the champion has it, and crit, lethality and penetration only when an item gives them.
 * Attack speed: base × (1 + (growth + items' bonus) / 100), with the base as the growth ratio (Data Dragon doesn't publish
 * the ratio). Move speed: (base + flat) × (1 + per cent); the game's slow-down above 415 isn't applied.
 */
export function statPanel(base: ChampionBaseStats, level: number, items: ItemStats[], usesMana: boolean, runes: RuneAdds = {}): StatRow[] {
  const it = sumItemStats(items);
  const ru = (key: keyof RuneAdds) => runes[key] ?? 0;
  const rows: StatRow[] = [];
  const add = (key: string, label: string, value: number, text: string) => rows.push({ key, label, value, text });
  const ad = base.attackdamage + growth(base.attackdamageperlevel, level) + (it.ad ?? 0) + ru('ad');
  add('ad', 'Attack damage', round(ad), String(round(ad)));
  const ap = (it.ap ?? 0) + ru('ap');
  add('ap', 'Ability power', round(ap), String(round(ap)));
  const hp = (base.hp + growth(base.hpperlevel, level) + (it.hp ?? 0) + ru('hp')) * (1 + ru('hpPct') / 100);
  add('hp', 'Health', round(hp), String(round(hp)));
  const armor = (base.armor + growth(base.armorperlevel, level) + (it.armor ?? 0) + ru('armor')) * (1 + ru('armorPct') / 100);
  add('armor', 'Armour', round(armor), String(round(armor)));
  const mr = (base.spellblock + growth(base.spellblockperlevel, level) + (it.mr ?? 0) + ru('mr')) * (1 + ru('mrPct') / 100);
  add('mr', 'Magic resist', round(mr), String(round(mr)));
  const as = base.attackspeed * (1 + (growth(base.attackspeedperlevel, level) + (it.asPct ?? 0) + ru('asPct')) / 100);
  add('as', 'Attack speed', round(as, 2), round(as, 2).toFixed(2));
  const ms = (base.movespeed + (it.msFlat ?? 0) + ru('msFlat')) * (1 + ((it.msPct ?? 0) + ru('msPct')) / 100);
  add('ms', 'Move speed', round(ms), String(round(ms)));
  const haste = (it.haste ?? 0) + ru('haste');
  add('haste', 'Ability haste', round(haste), String(round(haste)));
  if (usesMana) {
    const mana = base.mp + growth(base.mpperlevel, level) + (it.mana ?? 0) + ru('mana');
    add('mana', 'Mana', round(mana), String(round(mana)));
  }
  if (it.critPct) add('crit', 'Crit chance', round(it.critPct), `${round(it.critPct)}%`);
  if (it.lethality) add('lethality', 'Lethality', round(it.lethality), String(round(it.lethality)));
  if (it.magicPen || it.magicPenPct) {
    const parts = [it.magicPen ? String(round(it.magicPen)) : '', it.magicPenPct ? `${round(it.magicPenPct)}%` : ''].filter(Boolean);
    add('magicPen', 'Magic pen', round(it.magicPen ?? 0) + round(it.magicPenPct ?? 0), parts.join(' + '));
  }
  if (it.armorPenPct) add('armorPen', 'Armour pen', round(it.armorPenPct), `${round(it.armorPenPct)}%`);
  return rows;
}
