/**
 * LEAGUEBOT BUILDS' tagging steps (SPEC-leaguebot-builds.md, "The tagging pipeline", push 3), run by
 * scripts/leaguebot-builds.mjs: `vocab`, `submit`, `collect` and `index`. Every step that spends money has `--dry`, which
 * prints the price and sends nothing; the caps ($5 a run, $15 a month) are counted in `<out>\_batches.json` and a run
 * over either is refused. The key is ANTHROPIC_API_KEY from `--env` (default SERVER's G:\DEBASER-HOST\site.env), read
 * the way leaguebot-advice-batch.mjs reads it: never printed, never copied, never in a log.
 *
 * Files, all in the builds folder: `vocabulary-draft.json` (the model's draft) and `vocabulary.json` (the reviewed list),
 * `<patch>\tags.json` (the model's answers that passed the checks, and what was refused), `also.json` (P6's other
 * words, per vocabulary version), `overrides.json` (Luke's hand corrections), `<patch>\index.json` (what the site reads).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as p from './prompt.mjs';

const LANES = ['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'];
const ITEMS_A_REQUEST = 10;
const TAGS_A_REQUEST = 25;
const CHARS_A_TOKEN = 3; // a cautious count: real text runs nearer four characters a token, so the dry price is high

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function apiKey(envFile) {
  if (!existsSync(envFile)) throw new Error(`no env file at ${envFile}: pass --env <file> holding ANTHROPIC_API_KEY`);
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*ANTHROPIC_API_KEY\s*=\s*(.*)\s*$/.exec(line);
    if (m) return m[1].replace(/^["']|["']$/g, '').trim();
  }
  throw new Error(`${envFile} has no ANTHROPIC_API_KEY`);
}

async function client(ctx) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  return new Anthropic({ apiKey: apiKey(ctx.envFile) });
}

const month = () => new Date().toISOString().slice(0, 7);
const money = (d) => `$${d.toFixed(4)}`;
const textOf = (message) => message.content.filter((b) => b.type === 'text').map((b) => b.text).join('');

function loadState(ctx) {
  const state = readJson(path.join(ctx.out, '_batches.json'), {});
  return { batches: state.batches ?? [], months: state.months ?? {}, retry: state.retry ?? [] };
}
const saveState = (ctx, state) => ctx.writeAtomic(path.join(ctx.out, '_batches.json'), JSON.stringify(state, null, 1) + '\n');

function spend(state, dollars) {
  const m = month();
  state.months[m] = Math.max(0, (state.months[m] ?? 0) + dollars);
}

// ---------- vocab ----------

export async function vocab(ctx) {
  const draft = path.join(ctx.out, 'vocabulary-draft.json');
  const kept = path.join(ctx.out, 'vocabulary.json');
  if (ctx.flag('--keep')) {
    const v = readJson(draft, null);
    if (!v || !ctx.v.isVocabulary(v)) throw new Error(`no readable draft at ${draft}`);
    const problems = ctx.v.vocabularyProblems(v);
    if (problems.length) throw new Error(`the draft still has ${problems.length} problems, first: ${problems[0]}`);
    ctx.writeAtomic(kept, JSON.stringify(v, null, 1) + '\n');
    console.log(`vocabulary.json kept: ${v.tags.length} tags, version ${v.version}`);
    return;
  }
  const maxTokens = 24000;
  const inTokens = Math.ceil(p.VOCAB_SYSTEM.length / CHARS_A_TOKEN) + 200;
  const worst = p.costOf({ input_tokens: inTokens, output_tokens: maxTokens }, { batch: false });
  const likely = p.costOf({ input_tokens: inTokens, output_tokens: 12000 }, { batch: false });
  console.log(`vocab: one call to ${p.MODEL}, about ${inTokens} tokens in; likely ${money(likely)}, at most ${money(worst)} (every output token used)`);
  const state = loadState(ctx);
  const cap = p.capProblem(worst, state, month());
  if (cap) throw new Error(cap);
  if (ctx.flag('--dry')) return;
  const anthropic = await client(ctx);
  const message = await anthropic.messages
    .stream({
      model: p.MODEL,
      max_tokens: maxTokens,
      thinking: { type: 'disabled' },
      system: p.VOCAB_SYSTEM,
      messages: [{ role: 'user', content: 'Write the tag list now.' }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: p.VOCAB_SCHEMA } },
    })
    .finalMessage();
  const cost = p.costOf(message.usage, { batch: false });
  spend(state, cost);
  saveState(ctx, state);
  console.log(`vocab: stop ${message.stop_reason}; ${message.usage.input_tokens} in, ${message.usage.output_tokens} out; cost ${money(cost)}`);
  const answer = JSON.parse(textOf(message));
  const v = { version: `${new Date().toISOString().slice(0, 10)}-draft`, tags: answer.tags };
  ctx.writeAtomic(draft, JSON.stringify(v, null, 1) + '\n');
  const problems = ctx.v.vocabularyProblems(v);
  console.log(`vocabulary-draft.json: ${v.tags.length} tags; ${problems.length} problems${problems.length ? `:\n  ${problems.slice(0, 40).join('\n  ')}` : ''}`);
  const families = {};
  for (const t of v.tags) families[t.family] = (families[t.family] ?? 0) + 1;
  console.log(`families: ${Object.entries(families).map(([f, c]) => `${f} ${c}`).join(', ')}`);
}

// ---------- what a patch's batch asks about ----------

async function patchFacts(ctx) {
  const latest = readJson(path.join(ctx.out, 'latest.json'), null);
  if (!latest) throw new Error(`no latest.json in ${ctx.out}: run fetch first`);
  const version = ctx.o.ddragonOfUgg(latest.current);
  if (!version) throw new Error(`patch name not readable: ${latest.current}`);
  const dd = (file) => ctx.getJson(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/${file}`);
  const [champions, items, runes, spells] = await Promise.all([dd('championFull.json'), dd('item.json'), dd('runesReforged.json'), dd('summoner.json')]);
  const champByKey = new Map(Object.values(champions.data).map((c) => [Number(c.key), c]));
  const runeById = new Map();
  for (const tree of runes) for (const slot of tree.slots) for (const r of slot.runes) runeById.set(r.id, r);
  const spellByKey = new Map(Object.values(spells.data).map((s) => [Number(s.key), s]));
  return { latest, version, champByKey, items: items.data, runeById, spellByKey };
}

function slicesOf(ctx, ugg, only) {
  const dir = path.join(ctx.out, ugg, 'builds');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^\d+\.json$/.test(f) && (!only || only.has(Number(f.slice(0, -5)))))
    .map((f) => readJson(path.join(dir, f), null))
    .filter(Boolean);
}

function chosenChampions(ctx, facts) {
  const raw = ctx.value('--champions');
  if (!raw) return null;
  const byName = new Map([...facts.champByKey].map(([key, c]) => [c.id.toLowerCase(), key]));
  const ids = raw.split(',').map((w) => w.trim().toLowerCase()).map((w) => (/^\d+$/.test(w) ? Number(w) : byName.get(w)));
  if (ids.some((id) => !id || !facts.champByKey.has(id))) throw new Error(`--champions: not every name or number is a champion (${raw})`);
  return new Set(ids);
}

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

/** Riot's own lines for a champion, or null: IN SHORT words only these (the card heads Riot's lines with it). */
const riotLines = (changes) => {
  const riot = (changes ?? []).filter((c) => c.from === 'riot');
  return riot.length ? riot : null;
};

/** One list request (P4 items, P5 runes, P6 tags) for exactly these ids. */
function listRequest(facts, vocabulary, pass, ids, id) {
  if (pass === 'P6') {
    const list = ids.map((t) => vocabulary.tags.find((v) => v.id === t)).filter(Boolean);
    return { id, pass, spec: { ids: list.map((t) => t.id) }, text: `TAGS\n${list.map((t) => `${t.id} | ${t.word} | ${t.means}`).join('\n')}` };
  }
  const list = ids
    .filter((x) => (pass === 'P4' ? facts.items[x] : facts.runeById.has(x)))
    .map((x) => (pass === 'P4' ? { id: x, name: facts.items[x].name, description: facts.items[x].description } : { id: x, name: facts.runeById.get(x).name, description: facts.runeById.get(x).shortDesc }));
  return { id, pass, spec: { ids: list.map((t) => t.id) }, text: p.listText(pass === 'P4' ? 'ITEMS' : 'RUNES', list) };
}

/** The requests of the asked passes: `{ id, pass, spec, text }`; spec says what was asked (kept in _batches.json). */
function requestsOf(ctx, facts, vocabulary, passes, only, tags) {
  const { latest } = facts;
  const slices = slicesOf(ctx, latest.current, only);
  const previous = new Map(slicesOf(ctx, latest.previous ?? '', only).map((s) => [s.championId, s]));
  const builds = ctx.t.indexBuilds(slices, previous);
  const notes = readJson(path.join(ctx.out, latest.current, 'notes.json'), null);
  const champs = [...new Set(builds.map((b) => b.championId))].filter((id) => facts.champByKey.has(id)).sort((a, b) => a - b);
  const names = {
    item: (id) => facts.items[id]?.name ?? `item ${id}`,
    rune: (id) => facts.runeById.get(id)?.name ?? `rune ${id}`,
    spell: (id) => facts.spellByKey.get(id)?.name ?? `spell ${id}`,
  };
  const out = [];
  const need = (pass, what) => {
    if (!tags) throw new Error(`${pass} needs ${what} collected first (no tags.json for ${latest.current})`);
  };
  for (const pass of passes) {
    if (pass === 'P1') for (const id of champs) out.push({ id: `P1-${id}`, pass, spec: { champion: id }, text: p.p1Text(facts.champByKey.get(id), riotLines(notes?.champions?.[String(id)])) });
    if (pass === 'P2') for (const b of builds) if (facts.champByKey.has(b.championId)) out.push({ id: `P2-${b.championId}-${b.lane}`, pass, spec: { champion: b.championId, lane: b.lane }, text: p.p2Text(facts.champByKey.get(b.championId), b.lane, b.build, names) });
    if (pass === 'P4' || pass === 'P5') {
      const ids = new Set();
      for (const b of builds) {
        if (pass === 'P4') for (const id of [...b.build.start.items, ...b.build.core.items, ...b.build.later.flat().map((c) => c.item)]) if (facts.items[id]) ids.add(id);
        if (pass === 'P5') for (const id of b.build.runes.perks) if (facts.runeById.has(id)) ids.add(id);
      }
      chunks([...ids].sort((a, b) => a - b), ITEMS_A_REQUEST).forEach((list, i) => out.push(listRequest(facts, vocabulary, pass, list, `${pass}-${i}`)));
    }
    if (pass === 'P6') {
      const also = readJson(path.join(ctx.out, 'also.json'), {});
      const left = vocabulary.tags.filter((t) => !(also.version === vocabulary.version && also.tags?.[t.id]));
      chunks(left.map((t) => t.id), TAGS_A_REQUEST).forEach((list, i) => out.push(listRequest(facts, vocabulary, pass, list, `P6-${i}`)));
    }
    if (pass === 'P7') {
      need('P7', 'P1');
      for (const id of champs) out.push({ id: `P7-${id}`, pass, spec: { champion: id }, text: p.p7Text(facts.champByKey.get(id), tags.champions?.[String(id)]?.tags ?? []) });
    }
    if (pass === 'P8') {
      need('P8', 'P1 and P2');
      for (const id of champs) {
        const c = tags.champions?.[String(id)];
        const given = [...(c?.tags ?? []).map((tag) => ({ tag, where: 'champion' })), ...(c?.niche ?? []).map((n) => ({ tag: n.tag, where: 'champion, deep cut' }))];
        for (const lane of LANES) for (const tag of tags.builds?.[`${id}:${lane}`]?.tags ?? []) given.push({ tag, where: `${lane.toLowerCase()} build` });
        if (given.length) out.push({ id: `P8-${id}`, pass, spec: { champion: id }, text: p.p8Text(facts.champByKey.get(id), given) });
      }
    }
  }
  return out;
}

function estimate(vocabulary, requests) {
  const perPass = {};
  let input = 0;
  let output = 0;
  for (const r of requests) {
    const params = p.paramsOf(vocabulary, r.pass, r.text);
    const chars = params.system.reduce((s, b) => s + b.text.length, 0) + r.text.length;
    const tin = Math.ceil(chars / CHARS_A_TOKEN);
    const tout = Math.ceil(p.PASSES[r.pass].outGuess * 1.5);
    input += tin;
    output += tout;
    const e = (perPass[r.pass] ??= { requests: 0, input: 0, output: 0 });
    e.requests += 1;
    e.input += tin;
    e.output += tout;
  }
  // No cache reads counted: the price below is the most it should be, not the likely one.
  return { perPass, input, output, dollars: p.costOf({ input_tokens: input, output_tokens: output }) };
}

// ---------- submit ----------

export async function submit(ctx) {
  const vocabulary = readJson(path.join(ctx.out, 'vocabulary.json'), null);
  if (!vocabulary || !ctx.v.isVocabulary(vocabulary)) throw new Error('no vocabulary.json: run "vocab", review the draft, then "vocab --keep"');
  const state = loadState(ctx);
  const facts = await patchFacts(ctx);
  const tagsFile = path.join(ctx.out, facts.latest.current, 'tags.json');
  const tags = readJson(tagsFile, null);
  let requests;
  let retry = false;
  if (ctx.flag('--retry')) {
    retry = true;
    // A list request is rebuilt from the ids it asked about (its number in a fresh split can point elsewhere: the
    // pilot's P6-3 vanished that way); a champion or build request from the champion it named.
    const wanted = state.retry.filter((r) => r.patch === facts.latest.current);
    const listed = wanted.filter((r) => Array.isArray(r.spec.ids));
    const named = wanted.filter((r) => !Array.isArray(r.spec.ids));
    const only = new Set(named.map((r) => r.spec.champion).filter(Boolean));
    const ids = new Set(named.map((r) => r.id));
    requests = [
      ...(named.length ? requestsOf(ctx, facts, vocabulary, [...new Set(named.map((r) => r.pass))], only, tags).filter((r) => ids.has(r.id)) : []),
      ...listed.map((r) => listRequest(facts, vocabulary, r.pass, r.spec.ids, r.id)),
    ];
    if (requests.length !== wanted.length) console.log(`  ${wanted.length - requests.length} of the ${wanted.length} waiting can't be asked again (no longer in this patch's builds)`);
  } else {
    const passes = (ctx.value('--pass') ?? 'P1,P2,P4,P5,P6').split(',').map((s) => s.trim().toUpperCase());
    for (const pass of passes) if (!p.PASSES[pass]) throw new Error(`no pass ${pass}`);
    requests = requestsOf(ctx, facts, vocabulary, passes, chosenChampions(ctx, facts), tags);
  }
  const e = estimate(vocabulary, requests);
  for (const [pass, x] of Object.entries(e.perPass)) console.log(`  ${pass}: ${x.requests} requests, about ${x.input} tokens in, ${x.output} out`);
  console.log(`submit ${facts.latest.current}${retry ? ' (asking again)' : ''}: ${requests.length} requests to ${p.MODEL}, batch price at most ${money(e.dollars)} (cautious: no cache counted, outputs at one and a half times the usual)`);
  if (requests.length === 0) return;
  const cap = p.capProblem(e.dollars, state, month());
  if (cap) throw new Error(cap);
  if (ctx.flag('--dry')) return;
  const anthropic = await client(ctx);
  const batch = await anthropic.messages.batches.create({ requests: requests.map((r) => ({ custom_id: r.id, params: p.paramsOf(vocabulary, r.pass, r.text) })) });
  if (retry) state.retry = state.retry.filter((r) => r.patch !== facts.latest.current);
  state.batches.push({ id: batch.id, patch: facts.latest.current, vocabulary: vocabulary.version, retry, estimate: e.dollars, submittedAt: new Date().toISOString(), requests: Object.fromEntries(requests.map((r) => [r.id, { pass: r.pass, spec: r.spec }])), collected: false });
  spend(state, e.dollars);
  saveState(ctx, state);
  console.log(`submitted batch ${batch.id}; "collect" gathers it once it ends (usually within the hour)`);
}

// ---------- collect ----------

export async function collect(ctx, { quiet = false } = {}) {
  const state = loadState(ctx);
  const open = state.batches.filter((b) => !b.collected);
  if (open.length === 0) {
    if (!quiet) console.log('collect: no batch waiting');
    return;
  }
  const vocabulary = readJson(path.join(ctx.out, 'vocabulary.json'), null);
  const known = new Set((vocabulary?.tags ?? []).map((t) => t.id));
  const anthropic = await client(ctx);
  for (const batch of open) {
    const info = await anthropic.messages.batches.retrieve(batch.id);
    if (info.processing_status !== 'ended') {
      console.log(`${batch.id}: ${info.processing_status}, ${info.request_counts.processing} still working`);
      continue;
    }
    const file = path.join(ctx.out, batch.patch, 'tags.json');
    const tags = readJson(file, { ugg: batch.patch, champions: {}, builds: {}, items: {}, runes: {}, dropped: {}, refused: [] });
    const alsoFile = path.join(ctx.out, 'also.json');
    const also = readJson(alsoFile, {});
    if (also.version !== batch.vocabulary) Object.assign(also, { version: batch.vocabulary, tags: {} });
    tags.vocabulary = batch.vocabulary;
    let cost = 0;
    const tally = { kept: 0, again: 0, dropped: 0, tidied: 0 };
    for await (const result of await anthropic.messages.batches.results(batch.id)) {
      const asked = batch.requests[result.custom_id];
      if (!asked) continue;
      let problems;
      let answer = null;
      if (result.result.type !== 'succeeded') problems = [result.result.type];
      else {
        const message = result.result.message;
        cost += p.costOf(message.usage);
        if (message.stop_reason !== 'end_turn') problems = [`stopped: ${message.stop_reason}`];
        else {
          try {
            answer = JSON.parse(textOf(message));
          } catch {
            answer = null;
          }
          const ids = asked.spec.ids ? new Set(asked.spec.ids) : null;
          const tidied = p.tidyAnswer(asked.pass, answer, known);
          answer = tidied.answer;
          tally.tidied += tidied.dropped;
          problems = p.answerProblems(asked.pass, answer, known, ids);
        }
      }
      if (problems.length === 0) {
        keep(tags, also, asked, answer);
        tally.kept += 1;
      } else if (!batch.retry) {
        state.retry.push({ id: result.custom_id, patch: batch.patch, pass: asked.pass, spec: asked.spec });
        tags.refused.push({ id: result.custom_id, problems: problems.slice(0, 5), final: false });
        tally.again += 1;
      } else {
        tags.refused.push({ id: result.custom_id, problems: problems.slice(0, 5), final: true });
        tally.dropped += 1;
      }
    }
    ctx.writeAtomic(file, JSON.stringify(tags) + '\n');
    ctx.writeAtomic(alsoFile, JSON.stringify(also) + '\n');
    batch.collected = true;
    batch.cost = cost;
    spend(state, cost - (batch.estimate ?? 0));
    saveState(ctx, state);
    console.log(`${batch.id}: ${tally.kept} kept, ${tally.again} refused and queued to ask again once ("submit --retry"), ${tally.dropped} refused twice and dropped; ${tally.tidied} stray or extra tags or words tidied away; cost ${money(cost)}; ${month()} so far ${money(state.months[month()] ?? 0)}`);
  }
}

function keep(tags, also, asked, a) {
  const id = String(asked.spec.champion ?? '');
  const champ = () => (tags.champions[id] ??= {});
  if (asked.pass === 'P1') Object.assign(champ(), { tags: a.tags, changed: a.changed, questions: a.questions });
  if (asked.pass === 'P2') tags.builds[`${id}:${asked.spec.lane}`] = { tags: a.tags, forWhat: a.forWhat };
  if (asked.pass === 'P4') for (const each of a.items) tags.items[each.id] = each.tags;
  if (asked.pass === 'P5') for (const each of a.runes) tags.runes[each.id] = each.tags;
  if (asked.pass === 'P6') for (const each of a.tags) also.tags[each.id] = each.also;
  if (asked.pass === 'P7') champ().niche = a.niche.filter((n) => !(champ().tags ?? []).includes(n.tag));
  if (asked.pass === 'P8') tags.dropped[id] = a.drop;
}

// ---------- index ----------

export async function index(ctx) {
  const facts = await patchFacts(ctx);
  const { latest } = facts;
  const slices = slicesOf(ctx, latest.current, null);
  if (slices.length === 0) throw new Error(`no builds for ${latest.current}`);
  const previous = new Map(slicesOf(ctx, latest.previous ?? '', null).map((s) => [s.championId, s]));
  const raw = readJson(path.join(ctx.out, latest.current, 'tags.json'), null);
  // The deep cuts (P7) count as the champion's own tags.
  const model = raw ? { ...raw, champions: Object.fromEntries(Object.entries(raw.champions ?? {}).map(([id, c]) => [id, { ...c, tags: [...(c.tags ?? []), ...(c.niche ?? []).map((n) => n.tag)] }])) } : null;
  const vocabulary = readJson(path.join(ctx.out, 'vocabulary.json'), null);
  const out = ctx.t.buildIndex({
    ugg: latest.current,
    built: new Date().toISOString(),
    slices,
    previous,
    notes: readJson(path.join(ctx.out, latest.current, 'notes.json'), null),
    model,
    vocabulary,
    overrides: readJson(path.join(ctx.out, 'overrides.json'), null),
    gold: (id) => facts.items[id]?.gold?.total ?? null,
    runeName: (id) => facts.runeById.get(id)?.name ?? null,
  });
  ctx.writeAtomic(path.join(ctx.out, latest.current, 'index.json'), JSON.stringify(out) + '\n');
  const counts = {};
  for (const b of out.builds) for (const t of b.tags) counts[t] = (counts[t] ?? 0) + 1;
  const modelTags = Object.keys(counts).filter((t) => !t.startsWith('n:') && !t.startsWith('k:'));
  console.log(`index ${latest.current}: ${out.builds.length} builds, ${Object.keys(out.words).length} tags in use (${modelTags.length} from the model), ${Object.keys(out.said).length} champions with an IN SHORT sentence`);
}
