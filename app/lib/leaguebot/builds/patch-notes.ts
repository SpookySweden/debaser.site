/**
 * WHAT CHANGED and PATCH NOTES (SPEC-leaguebot-builds.md, push 2; "The notes, all noted"). Pure, and with no runtime
 * import, so the per-patch script on SERVER (`scripts/leaguebot-builds.mjs notes`), the route and the check run this very
 * file. Three kinds of change, each saying where it came from:
 *
 * 1. RIOT CHANGED: Riot's patch-notes page. Only the Summoner's Rift sections (CHAMPIONS, ITEMS, RUNES, SUMMONER SPELLS);
 *    each `<li>` line kept as THING, PART, STAT, OLD → NEW. Riot's context paragraphs are prose and are never copied; a
 *    line with no numbers keeps only its bold label. The direction comes from the numbers (`wayOf`), not from a model.
 * 2. NOT IN THE NOTES: this patch's Data Dragon files against last patch's (champion base stats, ability cooldowns, costs,
 *    ranges and the numbers in their text; items' stats, cost and the numbers in their text; runes' numbers). A change
 *    Riot wrote up for the same ability, item or rune is not shown twice.
 * 3. THE BUILD SHIFTED: this patch's most played build against last patch's, from the two builds the route already has
 *    (`buildShift`), written by a template.
 */

import type { BuildsAnswer, FoundBuild } from './ugg-overview';

export type ChangeWay = 'buff' | 'nerf' | 'changed';
/** One change. `part`: the ability or section ("R - SUMMON: TIBBERS", "BASE STATS"), or '' for none. */
export type Change = { from: 'riot' | 'files'; part: string; stat: string; before: string | null; after: string | null; way: ChangeWay };
/** A thing Riot changed that no champion, item or rune name matched (a summoner spell, a renamed item): kept, not lost. */
export type Unplaced = { name: string; changes: Change[] };

/** What `notes` writes to `<ugg patch>\notes.json`. Keys are champion, item and rune numbers as strings. */
export type PatchNotes = {
  ugg: string;
  riot: string;
  url: string;
  read: string;
  /** Whether Riot's page was read ('missing': not published yet or moved; the files' changes still stand). */
  page: 'read' | 'missing';
  champions: Record<string, Change[]>;
  items: Record<string, Change[]>;
  runes: Record<string, Change[]>;
  unplaced: Unplaced[];
};

/** The slice of the notes one build card shows: the champion, and each of the build's items and runes Riot or the files touched. */
export type CardNotes = {
  riot: string;
  url: string;
  page: 'read' | 'missing';
  champion: Change[];
  items: { id: number; changes: Change[] }[];
  runes: { id: number; changes: Change[] }[];
};

/** Riot's page for a patch named the Riot way ("26.23"). The shorter address without "league-of-legends-" is a 404. */
export function riotNotesUrl(riot: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})$/.exec(riot);
  return m ? `https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-${m[1]}-${m[2]}-notes/` : null;
}

// ---------- reading Riot's page ----------

const ENTITIES: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: '-', mdash: '-', hellip: '...' };

/** Tags out, entities decoded, white space folded. */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
      if (name[0] === '#') {
        const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
      }
      return ENTITIES[name.toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** A name as names are matched: lower case, letters and digits only ("Vel'Koz" and "velkoz" meet). */
export const nameKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The page's article body: the `body` string inside Next's page data that holds the change blocks. */
export function riotBody(page: string): string | null {
  const m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(page);
  if (!m) return page.includes('patch-change-block') ? page : null;
  let found: string | null = null;
  const walk = (value: unknown, depth: number) => {
    if (found !== null || depth > 16 || !value || typeof value !== 'object') return;
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'body' && typeof inner === 'string' && inner.includes('patch-change-block')) {
        found = inner;
        return;
      }
      walk(inner, depth + 1);
    }
  };
  try {
    walk(JSON.parse(m[1]), 0);
  } catch {
    return null;
  }
  return found;
}

/** Stats where a smaller number is the better one. */
export function lowerIsBetter(stat: string): boolean {
  return /(cooldown|cost|cast time|recharge|delay|windup|wind-up)/i.test(stat) && !/(refund|reduction|reduced)/i.test(stat);
}

/** Every number in a piece of text, in order ("8 / 12 / 16 (+4% AP)" gives 8, 12, 16, 4). */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

/**
 * The direction of a change, from its numbers: the numbers both sides have, compared in order; all moved the same way
 * (at least one strictly) gives higher or lower, which the stat turns into a buff or a nerf. Anything else, or no
 * numbers, is CHANGED: a word, never a guess.
 */
export function wayOf(stat: string, before: string | null, after: string | null): ChangeWay {
  if (before === null || after === null) return 'changed';
  const a = numbersIn(before);
  const b = numbersIn(after);
  const n = Math.min(a.length, b.length);
  if (n === 0) return 'changed';
  let up = 0;
  let down = 0;
  for (let i = 0; i < n; i += 1) {
    if (b[i] > a[i]) up += 1;
    else if (b[i] < a[i]) down += 1;
  }
  if ((up > 0 && down > 0) || (up === 0 && down === 0)) return 'changed';
  const higher = up > 0;
  return higher !== lowerIsBetter(stat) ? 'buff' : 'nerf';
}

/** One `<li>` as a change: "<strong>Stat</strong>: old ⇒ <strong>new</strong>"; a line with no arrow keeps its bold label only. */
export function riotLine(html: string, part: string): Change {
  const text = plainText(html);
  const arrow = text.indexOf('⇒');
  if (arrow < 0) {
    const label = /<strong>([\s\S]*?)<\/strong>/.exec(html);
    const stat = label ? plainText(label[1]) : '';
    return { from: 'riot', part, stat: stat || 'A CHANGE WITHOUT NUMBERS', before: null, after: null, way: 'changed' };
  }
  const left = text.slice(0, arrow).trim();
  const colon = left.indexOf(':');
  const stat = colon >= 0 ? left.slice(0, colon).trim() : left;
  const before = colon >= 0 ? left.slice(colon + 1).trim() : null;
  // The new value is Riot's bold part after the arrow; any sentence after it is Riot's prose and is not kept.
  const rest = html.slice(html.indexOf('⇒') + 1);
  const bold = /<strong>([\s\S]*?)<\/strong>/.exec(rest);
  const after = (bold ? plainText(bold[1]) : text.slice(arrow + 1).trim()) || null;
  return { from: 'riot', part, stat, before, after, way: wayOf(stat, before, after) };
}

/** The Summoner's Rift sections, and which kind of thing each block in them names. */
const RIFT_SECTIONS: Record<string, 'champion' | 'item' | 'rune' | 'spell'> = { champions: 'champion', items: 'item', runes: 'rune', summonerspells: 'spell' };

export type NameBook = { champions: Map<string, number>; items: Map<string, number>; runes: Map<string, number> };
export type RiotChanges = { champions: Map<number, Change[]>; items: Map<number, Change[]>; runes: Map<number, Change[]>; unplaced: Unplaced[] };

/**
 * The page body's Summoner's Rift changes, each block placed on its champion, item or rune by name (`names`, keyed by
 * `nameKey`). Sections for other modes (ARAM, Arena, Classic) and the news around them are left out.
 */
export function parseRiotBody(body: string, names: NameBook): RiotChanges {
  const out: RiotChanges = { champions: new Map(), items: new Map(), runes: new Map(), unplaced: [] };
  const sections = body.split(/<h2[^>]*>/).slice(1);
  for (const section of sections) {
    const kind = RIFT_SECTIONS[nameKey(plainText(section.slice(0, section.indexOf('</h2>'))))];
    if (!kind) continue;
    const blocks = section.split(/<h3[^>]*>/).slice(1);
    for (const block of blocks) {
      const name = plainText(block.slice(0, block.indexOf('</h3>')));
      if (!name) continue;
      const changes: Change[] = [];
      let part = '';
      for (const m of block.matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>|<li>([\s\S]*?)<\/li>/g)) {
        if (m[1] !== undefined) part = plainText(m[1]);
        else if (m[2] !== undefined) changes.push(riotLine(m[2], part));
      }
      if (changes.length === 0) continue;
      const key = nameKey(name);
      const id = kind === 'champion' ? names.champions.get(key) : kind === 'item' ? names.items.get(key) : kind === 'rune' ? names.runes.get(key) : undefined;
      const into = kind === 'champion' ? out.champions : kind === 'item' ? out.items : kind === 'rune' ? out.runes : null;
      if (id !== undefined && into) into.set(id, [...(into.get(id) ?? []), ...changes]);
      else out.unplaced.push({ name, changes });
    }
  }
  return out;
}

// ---------- the files: Data Dragon, this patch against last ----------

const CHAMPION_STATS: Record<string, string> = {
  hp: 'Base Health',
  hpperlevel: 'Health per Level',
  mp: 'Base Mana',
  mpperlevel: 'Mana per Level',
  movespeed: 'Move Speed',
  armor: 'Base Armor',
  armorperlevel: 'Armor per Level',
  spellblock: 'Base Magic Resist',
  spellblockperlevel: 'Magic Resist per Level',
  attackrange: 'Attack Range',
  hpregen: 'Base Health Regen',
  hpregenperlevel: 'Health Regen per Level',
  mpregen: 'Base Mana Regen',
  mpregenperlevel: 'Mana Regen per Level',
  attackdamage: 'Base Attack Damage',
  attackdamageperlevel: 'Attack Damage per Level',
  attackspeed: 'Base Attack Speed',
  attackspeedperlevel: 'Attack Speed per Level',
};

const ITEM_STATS: Record<string, string> = {
  FlatPhysicalDamageMod: 'Attack Damage',
  FlatMagicDamageMod: 'Ability Power',
  FlatHPPoolMod: 'Health',
  FlatMPPoolMod: 'Mana',
  FlatArmorMod: 'Armor',
  FlatSpellBlockMod: 'Magic Resist',
  PercentAttackSpeedMod: 'Attack Speed',
  FlatCritChanceMod: 'Critical Strike Chance',
  FlatMovementSpeedMod: 'Move Speed',
  PercentMovementSpeedMod: 'Move Speed (%)',
  PercentLifeStealMod: 'Life Steal',
  FlatHPRegenMod: 'Health Regen',
  PercentHPRegenMod: 'Health Regen (%)',
  FlatMPRegenMod: 'Mana Regen',
};

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const shown = (v: unknown): string => (typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : str(v));

/** The numbers written in an ability's or item's text, placeholders ("{{ e1 }}") and tags left out. */
export function textNumbers(text: string): string {
  return numbersIn(plainText(text.replace(/\{\{[^}]*\}\}/g, ' '))).join(' / ');
}

/** The label of a change read only from the numbers in a text: what each number means isn't known, so never a direction. */
const TEXT_NUMBERS = 'Numbers in its text';

function fileChange(part: string, stat: string, before: string, after: string): Change {
  return { from: 'files', part, stat, before, after, way: stat === TEXT_NUMBERS ? 'changed' : wayOf(stat, before, after) };
}

/** Which ability a part names: Q, W, E, R, PASSIVE or BASE (Riot writes "R - Summon: Tibbers", "Base Stats", "Passive - ..."). */
export function partKey(part: string): string {
  const p = part.trim().toUpperCase();
  if (p.startsWith('BASE')) return 'BASE';
  if (p.startsWith('PASSIVE')) return 'PASSIVE';
  const m = /^([QWER])\b/.exec(p);
  return m ? m[1] : p;
}

/** One champion's changes in Data Dragon's championFull entries (`a` last patch, `b` this one). */
export function diffChampion(a: unknown, b: unknown): Change[] {
  const out: Change[] = [];
  const sa = rec(rec(a).stats);
  const sb = rec(rec(b).stats);
  for (const [key, label] of Object.entries(CHAMPION_STATS)) if (key in sa && key in sb && sa[key] !== sb[key]) out.push(fileChange('BASE STATS', label, shown(sa[key]), shown(sb[key])));
  const spellsA = Array.isArray(rec(a).spells) ? (rec(a).spells as unknown[]) : [];
  const spellsB = Array.isArray(rec(b).spells) ? (rec(b).spells as unknown[]) : [];
  spellsB.forEach((spell, i) => {
    const before = rec(spellsA[i]);
    const now = rec(spell);
    if (!spellsA[i]) return;
    const part = `${'QWER'[i] ?? '?'} - ${str(now.name)}`;
    for (const [field, label] of [['cooldownBurn', 'Cooldown'], ['costBurn', 'Cost'], ['rangeBurn', 'Range']] as const) if (str(before[field]) !== str(now[field]) && str(before[field]) && str(now[field])) out.push(fileChange(part, label, str(before[field]), str(now[field])));
    const ta = textNumbers(str(before.tooltip));
    const tb = textNumbers(str(now.tooltip));
    if (ta !== tb && ta && tb) out.push(fileChange(part, 'Numbers in its text', ta, tb));
  });
  const pa = textNumbers(str(rec(rec(a).passive).description));
  const pb = textNumbers(str(rec(rec(b).passive).description));
  if (pa !== pb && pa && pb) out.push(fileChange(`PASSIVE - ${str(rec(rec(b).passive).name)}`, 'Numbers in its text', pa, pb));
  return out;
}

/** One item's changes in Data Dragon's item.json entries. */
export function diffItem(a: unknown, b: unknown): Change[] {
  const out: Change[] = [];
  const sa = rec(rec(a).stats);
  const sb = rec(rec(b).stats);
  for (const key of new Set([...Object.keys(sa), ...Object.keys(sb)])) if (sa[key] !== sb[key]) out.push(fileChange('', ITEM_STATS[key] ?? key, shown(sa[key] ?? 0), shown(sb[key] ?? 0)));
  const ga = rec(rec(a).gold).total;
  const gb = rec(rec(b).gold).total;
  if (typeof ga === 'number' && typeof gb === 'number' && ga !== gb) out.push(fileChange('', 'Cost', String(ga), String(gb)));
  const ta = textNumbers(str(rec(a).description));
  const tb = textNumbers(str(rec(b).description));
  if (ta !== tb && ta && tb) out.push(fileChange('', 'Numbers in its text', ta, tb));
  return out;
}

/** Every rune in runesReforged.json, by number: its name and its long text. */
export function runeBook(runesReforged: unknown): Map<number, { name: string; text: string }> {
  const out = new Map<number, { name: string; text: string }>();
  for (const path of Array.isArray(runesReforged) ? runesReforged : []) for (const slot of Array.isArray(rec(path).slots) ? (rec(path).slots as unknown[]) : []) for (const rune of Array.isArray(rec(slot).runes) ? (rec(slot).runes as unknown[]) : []) {
    const r = rec(rune);
    if (typeof r.id === 'number') out.set(r.id, { name: str(r.name), text: str(r.longDesc) });
  }
  return out;
}

/** Whether an item is sold on Summoner's Rift (map 11) and is one of the normal numbers (Arena's copies are 6 digits). */
export function riftItem(id: string, item: unknown): boolean {
  return /^\d{4}$/.test(id) && rec(rec(item).maps)['11'] === true;
}

/**
 * The whole notes file: Riot's changes (or none when the page wasn't read) and the files' changes, the latter dropped
 * where Riot wrote up the same ability (Q, W, E, R, PASSIVE, BASE STATS), item or rune.
 */
export function buildNotes(o: {
  ugg: string;
  riot: string;
  read: string;
  page: string | null;
  champions: { before: Rec; now: Rec };
  items: { before: Rec; now: Rec };
  runes: { before: unknown; now: unknown };
}): PatchNotes {
  const championIds = new Map<string, number>();
  for (const champ of Object.values(o.champions.now)) {
    const c = rec(champ);
    const id = Number(c.key);
    if (Number.isInteger(id) && id > 0) championIds.set(nameKey(str(c.name)), id);
  }
  const itemIds = new Map<string, number>();
  for (const [id, item] of Object.entries(o.items.now)) if (riftItem(id, item)) itemIds.set(nameKey(str(rec(item).name)), Number(id));
  const runesNow = runeBook(o.runes.now);
  const runesBefore = runeBook(o.runes.before);
  const runeIds = new Map<string, number>();
  for (const [id, rune] of runesNow) runeIds.set(nameKey(rune.name), id);

  const body = o.page === null ? null : riotBody(o.page);
  const riot = body === null ? { champions: new Map(), items: new Map(), runes: new Map(), unplaced: [] } : parseRiotBody(body, { champions: championIds, items: itemIds, runes: runeIds });
  const out: PatchNotes = { ugg: o.ugg, riot: o.riot, url: riotNotesUrl(o.riot) ?? '', read: o.read, page: body === null ? 'missing' : 'read', champions: {}, items: {}, runes: {}, unplaced: riot.unplaced };
  const put = (into: Record<string, Change[]>, id: number, riotOnes: Change[] | undefined, files: Change[], keep: (c: Change) => boolean) => {
    const all = [...(riotOnes ?? []), ...files.filter(keep)];
    if (all.length > 0) into[String(id)] = all;
  };

  for (const champ of Object.values(o.champions.now)) {
    const id = Number(rec(champ).key);
    if (!Number.isInteger(id) || id <= 0) continue;
    const before = Object.values(o.champions.before).find((c) => Number(rec(c).key) === id);
    const riotOnes = riot.champions.get(id) as Change[] | undefined;
    const written = new Set((riotOnes ?? []).map((c) => partKey(c.part)));
    put(out.champions, id, riotOnes, before ? diffChampion(before, champ) : [], (c) => !written.has(partKey(c.part)));
  }
  for (const [key, item] of Object.entries(o.items.now)) {
    if (!riftItem(key, item)) continue;
    const id = Number(key);
    const riotOnes = riot.items.get(id) as Change[] | undefined;
    put(out.items, id, riotOnes, o.items.before[key] ? diffItem(o.items.before[key], item) : [], () => !riotOnes);
  }
  for (const [id, rune] of runesNow) {
    const riotOnes = riot.runes.get(id) as Change[] | undefined;
    const was = runesBefore.get(id);
    const ta = was ? textNumbers(was.text) : '';
    const tb = textNumbers(rune.text);
    const files = was && ta !== tb && ta && tb ? [fileChange('', 'Numbers in its text', ta, tb)] : [];
    put(out.runes, id, riotOnes, files, () => !riotOnes);
  }
  return out;
}

/** Whether a notes file read from disk has the shape the route serves (anything else is treated as no notes). */
export function isPatchNotes(value: unknown): value is PatchNotes {
  const v = rec(value);
  return typeof v.ugg === 'string' && typeof v.riot === 'string' && typeof v.url === 'string' && (v.page === 'read' || v.page === 'missing') && !!v.champions && typeof v.champions === 'object' && !!v.items && typeof v.items === 'object' && !!v.runes && typeof v.runes === 'object' && Array.isArray(v.unplaced);
}

/** The items a card shows for a build (start, core, the three most played choices of each later slot) and its runes. */
export function buildIds(build: FoundBuild | null): { items: number[]; runes: number[] } {
  const items: number[] = [];
  if (build) for (const id of [...build.start.items, ...build.core.items, ...build.later.flatMap((slot) => slot.slice(0, 3).map((c) => c.item))]) if (id > 0 && !items.includes(id)) items.push(id);
  const runes = build ? build.runes.perks.filter((id, i, all) => id > 0 && all.indexOf(id) === i) : [];
  return { items, runes };
}

/**
 * A card's slice: the champion's changes, and those of the items and runes in the build or builds given (the route
 * gives both patches' builds, as the card can show either; `forBuild` narrows it to the one on screen).
 */
export function notesFor(notes: PatchNotes | null, championId: number, build: FoundBuild | null | (FoundBuild | null)[]): CardNotes | null {
  if (!notes) return null;
  const ids = (Array.isArray(build) ? build : [build]).map(buildIds);
  const itemIds = [...new Set(ids.flatMap((i) => i.items))];
  const runeIds = [...new Set(ids.flatMap((i) => i.runes))];
  return {
    riot: notes.riot,
    url: notes.url,
    page: notes.page,
    champion: notes.champions[String(championId)] ?? [],
    items: itemIds.flatMap((id) => (notes.items[String(id)] ? [{ id, changes: notes.items[String(id)] }] : [])),
    runes: runeIds.flatMap((id) => (notes.runes[String(id)] ? [{ id, changes: notes.runes[String(id)] }] : [])),
  };
}

/** The slice narrowed to the build the card shows, so the items and runes listed are the ones on screen. */
export function forBuild(card: CardNotes | null, build: FoundBuild | null): CardNotes | null {
  if (!card) return null;
  const ids = buildIds(build);
  return { ...card, items: card.items.filter((i) => ids.items.includes(i.id)), runes: card.runes.filter((r) => ids.runes.includes(r.id)) };
}

/** A found build with its card's slice of this patch's notes, for both patches' builds (null when not yet read). */
export function withNotes(answer: BuildsAnswer, notes: PatchNotes | null): BuildsAnswer {
  if (answer.kind !== 'found') return answer;
  return { ...answer, notes: notesFor(notes, answer.championId, [answer.current.build, answer.previous?.build ?? null]) };
}

/** What `/api/leaguebot/builds?notes=all` answers: the whole patch's notes for PATCH NOTES, or none before they are read. */
export type PatchNotesAnswer = { kind: 'notes'; notes: PatchNotes } | { kind: 'none' };

/** Whether this patch touched the card's champion or anything in its build (WHAT CHANGED then opens by itself). */
export function touched(card: CardNotes | null): boolean {
  return !!card && (card.champion.length > 0 || card.items.length > 0 || card.runes.length > 0);
}

/** "THING: STAT OLD → NEW", the Deadlock-terse line (rule 12); a line with no numbers is just its label. */
export function changeLine(c: Change): string {
  const head = c.part ? `${c.part}: ${c.stat}` : c.stat;
  return (c.before !== null && c.after !== null ? `${head} ${c.before} → ${c.after}` : head).toUpperCase();
}

export const WAY_WORD: Record<ChangeWay, string> = { buff: '▲ BUFF', nerf: '▼ NERF', changed: '◆ CHANGED' };

// ---------- THE BUILD SHIFTED ----------

export type ShiftNames = { item: (id: number) => string; rune: (id: number) => string; path: (id: number) => string; spell: (id: number) => string };

const pct = (part: number, whole: number): number => (whole > 0 ? (part / whole) * 100 : 0);
const one = (n: number): string => n.toFixed(1);
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

/** The least move of a share, in points, that is worth a line (SPEC defaults: "build shifts of 5 points or more"). */
export const SHIFT_POINTS = 5;

/**
 * How the most played build moved from last patch to this one, in plain lines, best first: the core, new items in it,
 * its share of games, the keystone and second path, the skill order, the spells, the start, the 4th item, and the win
 * rate. Empty when either patch has no build.
 */
export function buildShift(now: FoundBuild | null, before: FoundBuild | null, names: ShiftNames): string[] {
  if (!now || !before) return [];
  const out: string[] = [];
  const list = (ids: readonly number[], name: (id: number) => string) => ids.map((id) => name(id).toUpperCase()).join(', ');
  if (!same(now.core.items, before.core.items)) {
    out.push(`CORE: ${list(before.core.items, names.item)} → ${list(now.core.items, names.item)}`);
    for (const id of now.core.items) if (!before.core.items.includes(id)) out.push(`NEW IN THE CORE: ${names.item(id).toUpperCase()} (${one(pct(now.core.games, now.games))}% OF GAMES)`);
  } else {
    const a = pct(before.core.games, before.games);
    const b = pct(now.core.games, now.games);
    if (Math.abs(b - a) >= SHIFT_POINTS) out.push(`CORE ${list(now.core.items, names.item)}: ${one(a)}% → ${one(b)}% OF GAMES`);
  }
  if (now.runes.perks[0] !== before.runes.perks[0] && now.runes.perks[0] && before.runes.perks[0]) out.push(`KEYSTONE: ${names.rune(now.runes.perks[0]).toUpperCase()} OVERTOOK ${names.rune(before.runes.perks[0]).toUpperCase()}`);
  if (now.runes.secondary !== before.runes.secondary) out.push(`SECOND PATH: ${names.path(before.runes.secondary).toUpperCase()} → ${names.path(now.runes.secondary).toUpperCase()}`);
  if (now.skills.max.join('') !== before.skills.max.join('') && now.skills.max.length > 0 && before.skills.max.length > 0) out.push(`SKILL ORDER: MAX ${before.skills.max.join(' > ')} → MAX ${now.skills.max.join(' > ')}`);
  if (!same([...now.spells.ids].sort(), [...before.spells.ids].sort())) out.push(`SPELLS: ${list(before.spells.ids, names.spell)} → ${list(now.spells.ids, names.spell)}`);
  if (!same(now.start.items, before.start.items)) out.push(`START: ${list(before.start.items, names.item)} → ${list(now.start.items, names.item)}`);
  const fourthNow = now.later[0]?.[0]?.item;
  const fourthBefore = before.later[0]?.[0]?.item;
  if (fourthNow && fourthBefore && fourthNow !== fourthBefore) out.push(`4TH ITEM: ${names.item(fourthBefore).toUpperCase()} → ${names.item(fourthNow).toUpperCase()}`);
  out.push(`WIN RATE ${one(pct(before.wins, before.games))}% → ${one(pct(now.wins, now.games))}%`);
  return out;
}
