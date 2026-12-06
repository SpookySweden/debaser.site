/**
 * LEAGUEBOT BUILDS' words for Claude Haiku 5.5 (SPEC-leaguebot-builds.md, "The tagging pipeline", push 3): the tag-list
 * draft (`vocab`), the eight passes' instructions and answer shapes, and the checks every answer meets before it is kept.
 * Only public game text goes out: champion, item and rune names and Riot's own short descriptions from Data Dragon,
 * Riot's change lines, U.GG's champion-wide numbers. Never a person's name, never Luke's data.
 *
 * Passes (P3 is the merge into builds and P8's input, done in code, no model):
 *   P1 champion   tags for the champion, one plain sentence on what Riot changed (no numbers), example questions
 *   P2 build      tags for one champion in one lane, from its core, runes, skills and spells; a short line on what it is for
 *   P4 items      tags for ten items a request
 *   P5 runes      tags for ten runes a request
 *   P6 slang      other words players use for twenty-five tags a request (for ASK, push 4)
 *   P7 niche      deep cuts: up to six more tags for a champion that P1 is likely to miss, each with a reason
 *   P8 look       a second look at everything a champion was given: the tags that are wrong or doubtful are dropped
 */

export const MODEL = 'claude-haiku-5-5';
/** List prices per million tokens (claude-api skill, 2026-12); a batch is half. */
export const PRICE = { input: 0.1, output: 0.5 };

export const FAMILY_MEANS = {
  role: 'what the champion or build does for the team (carry, peel, frontline, split-push...)',
  damage: 'the kind and shape of its damage (burst, poke, sustained, true damage, magic, physical...)',
  style: 'how it plays from moment to moment (roams, kites, dives, zones, picks off...)',
  defence: 'how it stays alive (tanky, shields, healing, escapes, untargetable...)',
  counters: 'what it is good or bad against (vs tanks, vs healers, vs dashes, vs poke...)',
  phase: 'when in a game it is strong (early, mid game, scales late, level six spike...)',
  difficulty: 'how hard it is to learn and play well',
  economy: 'gold and items (item-reliant, low-gold, stacks, needs farm...)',
  rank: 'how it does at different skill levels and in coordinated play',
  fun: 'what it feels like to play (flashy, cosy, high-risk, outplay potential...)',
};

const NO_DIGITS = /\d/;
const tagIdList = (vocabulary) => vocabulary.tags.map((t) => `${t.id} | ${t.word} | ${t.family} | ${t.means}`).join('\n');

// ---------- the tag-list draft ----------

export const VOCAB_SYSTEM = [
  'You write the tag list for a League of Legends build site. Players press a tag on a build card to find every build that shares it, so a tag must be a plain, widely understood idea that is true of many champions or builds, never of one alone.',
  'Write about 250 tags spread over these families:',
  ...Object.entries(FAMILY_MEANS).map(([f, m]) => `- ${f}: ${m}`),
  'Each tag: id (lower-case words joined by dashes, like "vs-tanks"), word (the label on the key, capital letters, at most 24 characters, like "VS TANKS"), family (one of the families above), means (one plain sentence of 8 to 120 characters a newcomer understands, no digits).',
  'No champion, item, rune or player names in any tag. No numbers. No two tags meaning the same thing. Cover niche ideas too (lane-swap friendly, anti-dive, objective control, wave clear, scaling with stacks), not only the obvious ones.',
].join('\n');

export const VOCAB_SCHEMA = {
  type: 'object',
  properties: {
    tags: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, word: { type: 'string' }, family: { type: 'string' }, means: { type: 'string' } },
        required: ['id', 'word', 'family', 'means'],
        additionalProperties: false,
      },
    },
  },
  required: ['tags'],
  additionalProperties: false,
};

// ---------- the passes ----------

/** The system blocks every pass shares: the tag list (cache point 1), then the pass's own instructions (cache point 2). */
export function systemBlocks(vocabulary, pass) {
  return [
    { type: 'text', text: `TAG LIST (id | word | family | meaning). Every tag you give must be an id from this list, written exactly.\n${tagIdList(vocabulary)}`, cache_control: { type: 'ephemeral', ttl: '1h' } },
    { type: 'text', text: PASSES[pass].instructions, cache_control: { type: 'ephemeral', ttl: '1h' } },
  ];
}

const strings = { type: 'array', items: { type: 'string' } };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

const COMMON = 'You tag League of Legends champions and builds for a build site. Answer only from the game text given and what is widely known about the game. Use tag ids from the TAG LIST only, written exactly; give fewer tags rather than doubtful ones, never more than a pass asks for, the truest first. Never write a digit in a sentence you write. Never name a player.';

export const PASSES = {
  P1: {
    maxTokens: 1200,
    outGuess: 450,
    instructions: `${COMMON}\nPASS P1, THE CHAMPION. Given one champion's classes, abilities and this patch's change lines: give 6 to 14 tags true of the champion in general; "changed": one plain sentence (at most 160 characters, no digits) saying what Riot's change lines do to the champion in everyday words, or null when there are no change lines; "questions": 2 to 4 short questions a player might type that this champion answers (no names of players).`,
    schema: obj({ tags: strings, changed: { type: ['string', 'null'] }, questions: strings }),
  },
  P2: {
    maxTokens: 900,
    outGuess: 300,
    instructions: `${COMMON}\nPASS P2, ONE BUILD. Given a champion, its lane and its most played build there (core items, keystone and runes, skill order, spells): give 3 to 10 tags true of this build in this lane (not of the champion in general); "forWhat": one short line (at most 120 characters, no digits) saying what the build is for.`,
    schema: obj({ tags: strings, forWhat: { type: 'string' } }),
  },
  P4: {
    maxTokens: 2000,
    outGuess: 700,
    instructions: `${COMMON}\nPASS P4, ITEMS. Given up to ten items with Riot's short descriptions: for each item, by its id, give 1 to 6 tags true of what it does for the champion who buys it.`,
    schema: obj({ items: { type: 'array', items: obj({ id: { type: 'integer' }, tags: strings }) } }),
  },
  P5: {
    maxTokens: 2000,
    outGuess: 700,
    instructions: `${COMMON}\nPASS P5, RUNES. Given up to ten runes with Riot's short descriptions: for each rune, by its id, give 1 to 6 tags true of what it does for the champion who takes it.`,
    schema: obj({ runes: { type: 'array', items: obj({ id: { type: 'integer' }, tags: strings }) } }),
  },
  P6: {
    maxTokens: 3000,
    outGuess: 1200,
    instructions: `${COMMON}\nPASS P6, OTHER WORDS. Given up to twenty-five tags from the list: for each, by its id, give 2 to 6 other words or short phrases players type for the same idea (slang included, lower case, no digits, no names).`,
    schema: obj({ tags: { type: 'array', items: obj({ id: { type: 'string' }, also: strings }) } }),
  },
  P7: {
    maxTokens: 900,
    outGuess: 300,
    instructions: `${COMMON}\nPASS P7, DEEP CUTS. Given one champion's classes and abilities and the tags it already has: give up to 6 more tags from the list that are true of it but easy to miss (niche strengths, matchups, situations), each with a short reason (at most 100 characters, no digits). Never repeat a tag it already has.`,
    schema: obj({ niche: { type: 'array', items: obj({ tag: { type: 'string' }, why: { type: 'string' } }) } }),
  },
  P8: {
    maxTokens: 600,
    outGuess: 120,
    instructions: `${COMMON}\nPASS P8, A SECOND LOOK. Given one champion, its abilities and every tag it was given (for the champion and for its builds): list the tags that are wrong or doubtful for this champion; an empty list when all hold.`,
    schema: obj({ drop: strings }),
  },
};

/** One batch request's params (no `stream`: a batch can't). */
export function paramsOf(vocabulary, pass, text) {
  const p = PASSES[pass];
  return {
    model: MODEL,
    max_tokens: p.maxTokens,
    thinking: { type: 'disabled' },
    system: systemBlocks(vocabulary, pass),
    messages: [{ role: 'user', content: [{ type: 'text', text }] }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: p.schema } },
  };
}

// ---------- the request texts (public game text only) ----------

const plain = (html) =>
  String(html ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const short = (text, most) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);
const changeLine = (c) => `- ${c.part}${c.stat ? ` ${c.stat}` : ''}: ${c.before ?? '?'} -> ${c.after ?? '?'}${c.way ? ` (${c.way})` : ''}`;

/** A champion as Data Dragon's championFull describes it: classes, passive and four abilities, cut short. */
export function championText(c) {
  const spells = (c.spells ?? []).map((s, i) => `${'QWER'[i]} ${s.name}: ${short(plain(s.description), 300)}`);
  return [`CHAMPION ${c.name}`, `CLASSES ${(c.tags ?? []).join(', ') || 'none'}`, `PASSIVE ${c.passive?.name ?? ''}: ${short(plain(c.passive?.description), 300)}`, ...spells].join('\n');
}

export function p1Text(champion, changes) {
  return `${championText(champion)}\nCHANGE LINES THIS PATCH\n${changes?.length ? changes.map(changeLine).join('\n') : '(none)'}`;
}

export function p2Text(champion, lane, build, names) {
  return [
    `CHAMPION ${champion.name} (${(champion.tags ?? []).join(', ')})`,
    `LANE ${lane}`,
    `CORE ${build.core.items.map(names.item).join(', ')}`,
    `KEYSTONE AND RUNES ${build.runes.perks.map(names.rune).join(', ')}`,
    `SKILLS max ${build.skills.max.join(' > ')}`,
    `SPELLS ${build.spells.ids.map(names.spell).join(', ')}`,
  ].join('\n');
}

export const listText = (heading, things) => `${heading}\n${things.map((t) => `${t.id} ${t.name}: ${short(plain(t.description), 240)}`).join('\n')}`;

export function p7Text(champion, has) {
  return `${championText(champion)}\nTAGS IT ALREADY HAS ${has.join(', ') || '(none)'}`;
}

export function p8Text(champion, given) {
  return `${championText(champion)}\nTAGS GIVEN\n${given.map((g) => `- ${g.tag} (${g.where})`).join('\n')}`;
}

// ---------- the checks ----------

/** The most tags a pass keeps per list (P1 champion, P2 build, P4/P5 per item or rune, P7 niche). */
const MOST_TAGS = { P1: 14, P2: 10, P4: 6, P5: 6, P7: 6 };
const FOR_WHAT_MOST = 120;
const NICHE_WHY_MOST = 100;

/**
 * Tidies one answer before it is checked, so one stray word doesn't cost the whole answer (the pilot, 2026-12-06: 11 of
 * 23 refused, nearly all for a list a few tags too long or one tag not on the list): tags not on the list are dropped,
 * repeats removed, a list cut to the pass's most (the prompt asks for the truest first), and P6's other words with a
 * digit dropped. Sentences are never touched: a sentence with a problem is still refused. Returns the answer (a copy)
 * and how many things were dropped.
 */
export function tidyAnswer(pass, answer, known) {
  if (!answer || typeof answer !== 'object') return { answer, dropped: 0 };
  let dropped = 0;
  const tidy = (list, most) => {
    if (!Array.isArray(list)) return list;
    const out = [];
    for (const t of list) if (known.has(t) && !out.includes(t)) out.push(t);
    const cut = most === undefined ? out : out.slice(0, most);
    dropped += list.length - cut.length;
    return cut;
  };
  const a = structuredClone(answer);
  if (pass === 'P1' || pass === 'P2') a.tags = tidy(a.tags, MOST_TAGS[pass]);
  // P2's line is kept for ASK only (never on the card): a bad one is dropped, not the build's tags with it (the pilot
  // lost Garen's top build to a line over the length). P1's IN SHORT is on the card, so it is still refused.
  if (pass === 'P2' && typeof a.forWhat === 'string' && (NO_DIGITS.test(a.forWhat) || a.forWhat.length > FOR_WHAT_MOST || a.forWhat.trim() === '')) {
    a.forWhat = null;
    dropped += 1;
  }
  else if ((pass === 'P4' || pass === 'P5') && Array.isArray(a[pass === 'P4' ? 'items' : 'runes'])) {
    for (const each of a[pass === 'P4' ? 'items' : 'runes']) if (each && typeof each === 'object') each.tags = tidy(each.tags, MOST_TAGS[pass]);
  } else if (pass === 'P6' && Array.isArray(a.tags)) {
    for (const each of a.tags) {
      if (!each || !Array.isArray(each.also)) continue;
      const words = each.also.filter((w) => typeof w === 'string' && w.trim() !== '' && !NO_DIGITS.test(w));
      dropped += each.also.length - words.length;
      each.also = words;
    }
  } else if (pass === 'P7' && Array.isArray(a.niche)) {
    // A deep cut's reason is never shown (P8 reads it), but a deep cut without a sound reason isn't trusted: the full run
    // (2026-12-06) refused 68 of 173 for reasons over the length, so that one tag goes with its reason, not the answer.
    const seen = new Set();
    const sound = (why) => typeof why === 'string' && why.trim() !== '' && why.length <= NICHE_WHY_MOST && !NO_DIGITS.test(why);
    const kept = a.niche.filter((n) => n && known.has(n.tag) && sound(n.why) && !seen.has(n.tag) && seen.add(n.tag)).slice(0, MOST_TAGS.P7);
    dropped += a.niche.length - kept.length;
    a.niche = kept;
  } else if (pass === 'P8') a.drop = tidy(a.drop);
  return { answer: a, dropped };
}

/**
 * The model's answers as the index reads them (`tags.json` to `buildIndex`'s `model`). The second look (P8) judges only
 * the deep cuts (P7): a deep cut counts as the champion's own tag once P8 has looked at that champion and kept it, and
 * P8 never takes a tag from the champion pass (P1) or a build (P2). The full run (2026-12-06) showed why: P8 dropped
 * every tag of 32 champions (Garen kept none, not even TANKY) and 1,598 build tags P1 never gave, so as a judge of
 * everything it was erratic; on the deep cuts it kept 89 of 929.
 */
export function modelForIndex(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const looked = raw.dropped && typeof raw.dropped === 'object' ? raw.dropped : {};
  const champions = {};
  for (const [id, c] of Object.entries(raw.champions ?? {})) {
    const doubted = Object.prototype.hasOwnProperty.call(looked, id) && Array.isArray(looked[id]) ? new Set(looked[id]) : null;
    const deep = doubted ? (c.niche ?? []).map((n) => n.tag).filter((tag) => !doubted.has(tag)) : [];
    champions[id] = { ...c, tags: [...(c.tags ?? []), ...deep.filter((tag) => !(c.tags ?? []).includes(tag))] };
  }
  return { ...raw, champions, dropped: {} };
}

/**
 * What is wrong with one answer, in words; empty when it can be kept. `known` is the set of the tag list's ids;
 * `asked` the ids a list pass was given (items, runes, tags), so an answer about something not asked is refused.
 */
export function answerProblems(pass, answer, known, asked = null) {
  const out = [];
  if (!answer || typeof answer !== 'object') return ['not an answer'];
  const tagsOk = (list, where, least, most) => {
    if (!Array.isArray(list)) return out.push(`${where}: no tag list`);
    for (const t of list) if (!known.has(t)) out.push(`${where}: made-up tag ${JSON.stringify(t)}`);
    if (new Set(list).size !== list.length) out.push(`${where}: a tag twice`);
    if (list.length < least || list.length > most) out.push(`${where}: ${list.length} tags, wanted ${least} to ${most}`);
  };
  const sentence = (text, where, most) => {
    if (typeof text !== 'string' || text.trim() === '') return out.push(`${where}: empty`);
    if (NO_DIGITS.test(text)) out.push(`${where}: a number in the sentence`);
    if (text.length > most) out.push(`${where}: longer than ${most}`);
  };
  const askedOnly = (ids, where) => {
    if (!asked) return;
    for (const id of ids) if (!asked.has(id)) out.push(`${where}: ${id} was not asked about`);
    for (const id of asked) if (!ids.includes(id)) out.push(`${where}: ${id} is missing`);
  };
  if (pass === 'P1') {
    tagsOk(answer.tags, 'tags', 4, 14);
    if (answer.changed !== null) sentence(answer.changed, 'changed', 160);
    if (!Array.isArray(answer.questions) || answer.questions.length > 4) out.push('questions: wanted up to four');
  } else if (pass === 'P2') {
    tagsOk(answer.tags, 'tags', 2, 10);
    if (answer.forWhat !== null) sentence(answer.forWhat, 'forWhat', FOR_WHAT_MOST);
  } else if (pass === 'P4' || pass === 'P5') {
    const list = pass === 'P4' ? answer.items : answer.runes;
    if (!Array.isArray(list)) return ['no list'];
    for (const each of list) tagsOk(each.tags, `${each.id}`, 1, 6);
    askedOnly(list.map((e) => e.id), pass === 'P4' ? 'items' : 'runes');
  } else if (pass === 'P6') {
    if (!Array.isArray(answer.tags)) return ['no list'];
    for (const each of answer.tags) {
      if (!known.has(each.id)) out.push(`made-up tag ${JSON.stringify(each.id)}`);
      if (!Array.isArray(each.also) || each.also.some((w) => typeof w !== 'string' || NO_DIGITS.test(w))) out.push(`${each.id}: other words must be words`);
    }
    askedOnly(answer.tags.map((e) => e.id), 'tags');
  } else if (pass === 'P7') {
    if (!Array.isArray(answer.niche) || answer.niche.length > 6) return ['niche: wanted up to six'];
    tagsOk(answer.niche.map((n) => n.tag), 'niche', 0, 6);
    for (const n of answer.niche) sentence(n.why, `niche ${n.tag}`, NICHE_WHY_MOST);
  } else if (pass === 'P8') {
    if (!Array.isArray(answer.drop)) return ['no drop list'];
    for (const t of answer.drop) if (!known.has(t)) out.push(`drop: made-up tag ${JSON.stringify(t)}`);
  } else out.push(`no pass ${pass}`);
  return out;
}

/** A batch's cost from its usage: cache writes at 1h cost twice the input price, reads a tenth; batches half. */
export function costOf(usage, { batch = true } = {}) {
  const input = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) * 2 + (usage.cache_read_input_tokens ?? 0) * 0.1;
  const dollars = (input * PRICE.input + (usage.output_tokens ?? 0) * PRICE.output) / 1e6;
  return batch ? dollars / 2 : dollars;
}

/** The caps (Luke's, SPEC-leaguebot-builds.md): $5 a run and $15 a calendar month, counted in `_batches.json`. */
export const RUN_CAP = 5;
export const MONTH_CAP = 15;
export function capProblem(estimate, state, month) {
  const spent = (state.months?.[month] ?? 0);
  if (estimate > RUN_CAP) return `this run would cost about $${estimate.toFixed(2)}: over the $${RUN_CAP} a run cap`;
  if (spent + estimate > MONTH_CAP) return `$${spent.toFixed(2)} already spent in ${month}; this run's $${estimate.toFixed(2)} would pass the $${MONTH_CAP} a month cap`;
  return null;
}
