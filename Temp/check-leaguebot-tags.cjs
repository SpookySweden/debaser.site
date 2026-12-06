/*
 * LEAGUEBOT BUILDS' tags (SPEC-leaguebot-builds.md, push 3), offline: hand-made builds and the recorded Ahri files, no
 * model and no network. Red first in the same call: eleven planted bugs (in copies of the compiled files and of the prompt
 * module) must each make a section fail, or the check itself fails.
 *   npx tsc app/lib/leaguebot/builds/tags.ts --rootDir app --outDir Temp/leaguebot-tags-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-tags.cjs
 *
 * A. number tags: Gold against Emerald+ only with enough games on both, popular and niche by the lane's ranking, main and
 *    off lane, buffed / nerfed / changed by Riot's lines, cheap and costly cores by where a core's Data Dragon price stands
 *    among the patch's cores (an unknown price gives neither), the first skill maxed, the keystone
 * B. lane ranking: under five ranked builds none; least played 0, most 1; a build under the games line is not ranked
 * C. merging: Luke's adds first, then build, numbers, champion; once each; the second look's and Luke's drops gone
 * D. the index: only tags in the vocabulary kept from the model; a thin patch uses last patch's build; the floor; the
 *    IN SHORT sentence only for a champion Riot changed; a keystone named by Riot's rune name; most played first
 * E. on the card and in a search: the card's champion and lane get their words; a search for a tag nobody carries, a
 *    made-up id or no index is none; at most forty listed, the total still counted
 * F. the answer checks: a made-up tag, a number in a sentence, an item not asked about or one missing are refused; a
 *    good answer passes; the second look may only drop tags from the list
 * G. money: a batch is half price, a 1h cache write twice the input, a read a tenth; the run and month caps refuse
 * H. the fixtures: the mock vocabulary has no problems; the mock index is an index whose every tag has its words
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const out = path.join(__dirname, 'leaguebot-tags-out', 'lib/leaguebot');
const fixtures = path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/builds');
const PROMPT = path.join(__dirname, '..', 'scripts/leaguebot-builds/prompt.mjs');

/** A copy of a compiled file with one line changed, loaded beside the original so its requires still resolve. */
function planted(file, from, to) {
  const text = fs.readFileSync(path.join(out, file), 'utf8');
  if (!text.includes(from)) throw new Error(`planted bug: "${from}" not found in ${file}`);
  const copy = path.join(out, file.replace(/\.js$/, '.planted.js'));
  fs.writeFileSync(copy, text.replace(from, to));
  delete require.cache[copy];
  return require(copy);
}
async function plantedPrompt(from, to) {
  const text = fs.readFileSync(PROMPT, 'utf8');
  if (!text.includes(from)) throw new Error(`planted bug: "${from}" not found in prompt.mjs`);
  const copy = path.join(__dirname, 'leaguebot-tags-out', 'prompt.planted.mjs');
  fs.writeFileSync(copy, text.replace(from, to));
  plantedPrompt.n = (plantedPrompt.n ?? 0) + 1;
  return import(`${pathToFileURL(copy).href}?${Date.now()}-${plantedPrompt.n}`);
}

// ---------- hand-made builds ----------
const fb = (games, wins, extra = {}) => ({ games, wins, core: { games, wins, items: [3100, 3157] }, skills: { games, wins, order: [], max: ['Q', 'W', 'E'] }, runes: { games, wins, primary: 8100, secondary: 8000, perks: [8112, 8139] }, ...extra });
const gold = (prices) => (id) => prices[id] ?? null;

function sections(L) {
  const { n, t, v, p } = L;
  const failed = [];
  const section = (name, body) => {
    try {
      body();
      console.log(`ok - ${name}`);
    } catch (error) {
      failed.push(name);
      if (!L.quiet) console.log(`not ok - ${name}: ${String(error && error.message).split('\n')[0]}`);
    }
  };

  section('A number tags', () => {
    const base = { laneShare: 0.7, laneRank: null, changes: null, coreRank: 0.5 };
    let tags = n.numberTags({ ...base, build: fb(5000, 2500), low: fb(5000, 2700) });
    assert.ok(tags.includes('n:strong-low-ranks') && !tags.includes('n:high-rank-pick'), 'Gold 54% against 50% is strong in low ranks');
    tags = n.numberTags({ ...base, build: fb(5000, 2700), low: fb(5000, 2500) });
    assert.ok(tags.includes('n:high-rank-pick'), 'Emerald+ 54% against 50% is a high-rank pick');
    tags = n.numberTags({ ...base, build: fb(5000, 2500), low: fb(900, 600) });
    assert.ok(!tags.some((x) => x === 'n:strong-low-ranks' || x === 'n:high-rank-pick'), 'too few Gold games: no rank tag');
    tags = n.numberTags({ ...base, build: fb(5000, 2400), low: fb(5000, 2420) });
    assert.ok(!tags.includes('n:strong-low-ranks'), 'under a point apart and both under half: no rank tag');
    assert.ok(n.numberTags({ ...base, laneRank: 0.9, build: fb(5000, 2500), low: null }).includes('n:popular'));
    assert.ok(n.numberTags({ ...base, laneRank: 0.1, build: fb(5000, 2500), low: null }).includes('n:niche'));
    assert.ok(!n.numberTags({ ...base, laneRank: 0.9, build: fb(500, 250), low: null }).includes('n:popular'), 'a thin build is never popular');
    assert.ok(n.numberTags({ ...base, build: fb(5000, 2500), low: null }).includes('n:main-lane'));
    assert.ok(n.numberTags({ ...base, laneShare: 0.1, build: fb(5000, 2500), low: null }).includes('n:off-lane'));
    const c = (way) => ({ from: 'riot', part: 'Q', stat: 'Damage', before: '1', after: '2', way });
    assert.ok(n.numberTags({ ...base, changes: [c('buff'), c('buff'), c('nerf')], build: fb(5000, 2500), low: null }).includes('n:buffed'));
    assert.ok(n.numberTags({ ...base, changes: [c('nerf')], build: fb(5000, 2500), low: null }).includes('n:nerfed'));
    assert.ok(n.numberTags({ ...base, changes: [c('buff'), c('nerf')], build: fb(5000, 2500), low: null }).includes('n:changed'));
    assert.ok(n.numberTags({ ...base, coreRank: 0.1, build: fb(5000, 2500), low: null }).includes('n:cheap-core'));
    assert.ok(n.numberTags({ ...base, coreRank: 0.9, build: fb(5000, 2500), low: null }).includes('n:costly-core'));
    tags = n.numberTags({ ...base, coreRank: null, build: fb(5000, 2500), low: null });
    assert.ok(!tags.includes('n:cheap-core') && !tags.includes('n:costly-core'), 'an unknown price: neither');
    assert.equal(n.corePrice([1, 2], gold({ 1: 100 })), null, 'a core with an unpriced item has no price');
    assert.equal(n.corePrice([1, 2], gold({ 1: 100, 2: 50 })), 150);
    const pr = n.priceRanks([1, 2, 3, 4, 5, 6].map((i) => ({ key: String(i), price: i === 6 ? null : i * 100 })));
    assert.equal(pr.get('1'), 0);
    assert.equal(pr.get('5'), 1);
    assert.ok(!pr.has('6'), 'no price: no place');
    tags = n.numberTags({ ...base, build: fb(5000, 2500), low: null });
    assert.ok(tags.includes('n:max-q') && tags.includes('k:8112'), 'first max and keystone');
    for (const id of tags) if (id.startsWith('n:')) assert.ok(n.NUMBER_TAGS[id], `${id} has its words`);
  });

  section('B lane ranking', () => {
    const four = [1, 2, 3, 4].map((i) => ({ key: `${i}:MID`, lane: 'MID', games: 1000 * i }));
    assert.equal(n.laneRanks(four).size, 0, 'four builds: no ranking');
    const six = [...four, { key: '5:MID', lane: 'MID', games: 5000 }, { key: '6:MID', lane: 'MID', games: 900 }];
    const r = n.laneRanks([...six, { key: '7:MID', lane: 'MID', games: 9000 }]);
    assert.equal(r.get('1:MID'), 0);
    assert.equal(r.get('7:MID'), 1);
    assert.ok(!r.has('6:MID'), 'under the games line: not ranked');
  });

  section('C merging', () => {
    const merged = t.mergeTags({ build: ['burst', 'poke'], champion: ['poke', 'roams', 'tanky'], numbers: ['n:popular'], dropped: ['roams'], key: '1:MID', overrides: { add: { '1:MID': ['easy-to-learn'] }, drop: { '1:MID': ['tanky'] } } });
    assert.deepEqual(merged, ['easy-to-learn', 'burst', 'poke', 'n:popular']);
    assert.deepEqual(t.mergeTags({ build: ['a'], champion: ['a'], numbers: [], dropped: [], key: 'x', overrides: null }), ['a']);
    // Of contradicting tags the first met stands: the build's difficulty over the champion's.
    assert.deepEqual(t.mergeTags({ build: ['medium-difficulty', 'fragile'], champion: ['low-difficulty', 'tanky', 'burst'], numbers: [], dropped: [], key: '1:MID', overrides: null }), ['medium-difficulty', 'fragile', 'burst']);
    // Keyed by the champion alone: every one of its builds, and nobody else's.
    const wide = { add: { 86: ['easy-to-learn'] }, drop: { 86: ['flashy'] } };
    assert.deepEqual(t.mergeTags({ build: ['flashy', 'tanky'], champion: ['flashy'], numbers: [], dropped: [], key: '86:TOP', overrides: wide }), ['easy-to-learn', 'tanky']);
    assert.deepEqual(t.mergeTags({ build: ['flashy'], champion: [], numbers: [], dropped: [], key: '1:MID', overrides: wide }), ['flashy'], "another champion keeps it");
    assert.deepEqual(t.mergeTags({ build: ['a'], champion: [], numbers: [], dropped: [], key: '1:MID', overrides: { drop: { 1: 'a' } } }), ['a'], 'a malformed override (not a list) is ignored');
  });

  const ahriNow = JSON.parse(fs.readFileSync(path.join(fixtures, 'ahri-16_23.json'), 'utf8'));
  const ahriBefore = JSON.parse(fs.readFileSync(path.join(fixtures, 'ahri-16_22.json'), 'utf8'));
  const vocabulary = { version: 'v', tags: [{ id: 'burst', word: 'BURST', family: 'damage', means: 'Kills in one go.' }, { id: 'roams', word: 'ROAMS', family: 'style', means: 'Leaves lane to help.' }] };

  section('D the index', () => {
    const notes = { champions: { 103: [{ from: 'riot', part: 'Q', stat: 'Damage', before: '40', after: '45', way: 'buff' }] }, items: {}, runes: {} };
    const model = { champions: { 103: { tags: ['burst', 'made-up'], changed: 'Her orb hits harder.' }, 7: { tags: ['roams'], changed: 'Not changed at all.' } }, builds: { '103:MID': { tags: ['roams'] } }, dropped: {} };
    const idx = t.buildIndex({ ugg: '16_23', built: 'now', slices: [ahriNow, { ...ahriNow, championId: 7 }], previous: new Map([[103, ahriBefore]]), notes, model, vocabulary, overrides: null, gold: () => null, runeName: (id) => (id === 8112 ? 'Electrocute' : null) });
    const mid = idx.builds.find((b) => b.championId === 103 && b.lane === 'MID');
    assert.ok(mid, 'Ahri mid is in the index');
    assert.ok(mid.tags.includes('burst') && mid.tags.includes('roams'), 'model tags in the vocabulary kept');
    assert.ok(!mid.tags.includes('made-up') && !idx.words['made-up'], 'a tag not in the vocabulary is never kept');
    assert.ok(mid.tags.includes('n:buffed'), "Riot's buff gives the number tag");
    for (const b of idx.builds) assert.ok(b.games >= t.INDEX_FLOOR, 'every build at or over the floor');
    for (let i = 1; i < idx.builds.length; i += 1) assert.ok(idx.builds[i - 1].games >= idx.builds[i].games, 'most played first');
    assert.equal(idx.said['103'], 'Her orb hits harder.');
    assert.ok(!('7' in idx.said), 'no IN SHORT for a champion Riot did not change');
    const filesOnly = { champions: { 103: [{ from: 'files', part: 'BASE STATS', stat: 'BASE ARMOR', before: '21', after: '22', way: 'buff' }] }, items: {}, runes: {} };
    const idxFiles = t.buildIndex({ ugg: '16_23', built: 'now', slices: [ahriNow], previous: new Map(), notes: filesOnly, model, vocabulary, overrides: null, gold: () => null, runeName: () => null });
    assert.ok(!('103' in idxFiles.said), "no IN SHORT when only the files changed her: the card heads Riot's lines with it");
    const k = mid.tags.find((x) => x.startsWith('k:'));
    if (k === 'k:8112') assert.equal(idx.words['k:8112'].word, 'ELECTROCUTE');
    for (const b of idx.builds) for (const tag of b.tags) assert.ok(idx.words[tag], `${tag} has words`);
    // A thin patch: this patch's Ahri cut to a few games, last patch's used instead.
    const thin = JSON.parse(JSON.stringify(ahriNow));
    const scale = (node) => {
      if (Array.isArray(node)) node.forEach(scale);
      else if (node && typeof node === 'object') for (const key of Object.keys(node)) (key === 'games' || key === 'wins') && typeof node[key] === 'number' ? (node[key] = Math.floor(node[key] / 1000)) : scale(node[key]);
    };
    scale(thin);
    const o = L.o;
    const before = o.buildOf(ahriBefore, 'MID', 'emerald_plus');
    const nowThin = o.buildOf(thin, 'MID', 'emerald_plus');
    if (before && nowThin && nowThin.games < 1000 && before.games > nowThin.games) {
      const idx2 = t.buildIndex({ ugg: '16_23', built: 'now', slices: [thin], previous: new Map([[103, ahriBefore]]), notes: null, model: null, vocabulary: null, overrides: null, gold: () => null, runeName: () => null });
      assert.equal(idx2.builds.find((b) => b.lane === 'MID')?.games, before.games, 'thin patch: last patch build');
    }
    const idx3 = t.buildIndex({ ugg: '16_23', built: 'now', slices: [ahriNow], previous: new Map(), notes: null, model, vocabulary, overrides: { drop: { '103:MID': ['burst'] } }, gold: () => null, runeName: () => null });
    assert.ok(!idx3.builds.find((b) => b.lane === 'MID').tags.includes('burst'), "Luke's drop wins over the model");
  });

  section('E card and search', () => {
    const index = JSON.parse(fs.readFileSync(path.join(fixtures, 'index-16_23.json'), 'utf8'));
    const found = { kind: 'found', championId: 103, lane: 'MID', rank: 'emerald_plus' };
    const card = t.withTags(found, index);
    assert.ok(card.tags.length > 0 && card.tags.every((x) => x.id && x.word && x.means), 'card tags have words');
    assert.equal(card.said, index.said['103']);
    assert.deepEqual(t.withTags({ kind: 'none', why: 'not-read' }, index), { kind: 'none', why: 'not-read' });
    assert.equal(t.withTags({ ...found, championId: 999 }, index).tags.length, 0, 'a build not in the index: no tags');
    assert.deepEqual(t.tagSearch(index, 'nobody-has-this'), { kind: 'none' });
    assert.deepEqual(t.tagSearch(index, '../etc'), { kind: 'none' });
    assert.deepEqual(t.tagSearch(index, 'constructor'), { kind: 'none' }, "a word on every object's chain is not a tag");
    assert.deepEqual(t.tagSearch(index, 'tostring'), { kind: 'none' });
    assert.deepEqual(t.tagSearch(null, 'burst'), { kind: 'none' });
    const hit = t.tagSearch(index, 'burst');
    assert.equal(hit.kind, 'tag');
    assert.ok(hit.builds.every((b) => !('tags' in b)), 'the list carries no tags');
    const many = { ...index, builds: Array.from({ length: 60 }, (_, i) => ({ championId: i + 1, lane: 'MID', games: 1000, wins: 500, tags: ['burst'] })) };
    const big = t.tagSearch(many, 'burst');
    assert.equal(big.builds.length, t.TAG_LIST_MAX);
    assert.equal(big.total, 60);
  });

  section('F answer checks', () => {
    const known = new Set(['burst', 'poke', 'roams', 'tanky', 'engage']);
    assert.deepEqual(p.answerProblems('P1', { tags: ['burst', 'poke', 'roams', 'tanky'], changed: 'Her orb hits harder.', questions: ['Who is good into tanks?'] }, known), []);
    assert.ok(p.answerProblems('P1', { tags: ['burst', 'poke', 'roams', 'invented'], changed: null, questions: [] }, known).some((x) => /made-up/.test(x)));
    assert.ok(p.answerProblems('P1', { tags: ['burst', 'poke', 'roams', 'tanky'], changed: 'Her orb does 5 more damage.', questions: [] }, known).some((x) => /number/.test(x)));
    assert.ok(p.answerProblems('P2', { tags: ['burst', 'poke'], forWhat: 'Builds for 2 items.' }, known).some((x) => /number/.test(x)));
    assert.deepEqual(p.answerProblems('P4', { items: [{ id: 1, tags: ['burst'] }, { id: 2, tags: ['tanky'] }] }, known, new Set([1, 2])), []);
    assert.ok(p.answerProblems('P4', { items: [{ id: 1, tags: ['burst'] }] }, known, new Set([1, 2])).some((x) => /missing/.test(x)));
    assert.ok(p.answerProblems('P4', { items: [{ id: 1, tags: ['burst'] }, { id: 2, tags: ['burst'] }, { id: 3, tags: ['burst'] }] }, known, new Set([1, 2])).some((x) => /not asked/.test(x)));
    assert.ok(p.answerProblems('P8', { drop: ['invented'] }, known).length > 0);
    assert.deepEqual(p.answerProblems('P8', { drop: [] }, known), []);
    assert.ok(p.answerProblems('P1', null, known).length > 0);
    // The tidy step: stray tags and a too-long list cost a few tags, not the whole answer; sentences are never touched.
    const long = { tags: ['burst', 'invented', 'poke', 'poke', ...Array.from({ length: 14 }, () => 'roams'), 'tanky', 'engage'], changed: null, questions: [] };
    const wide = new Set([...known, ...Array.from({ length: 20 }, (_, i) => `t${String.fromCharCode(97 + i)}`)]);
    const many = { tags: [...wide].slice(0, 18), forWhat: 'Fights early.' };
    const tidyP2 = p.tidyAnswer('P2', many, wide);
    assert.equal(tidyP2.answer.tags.length, 10, 'P2 cut to ten');
    assert.deepEqual(tidyP2.answer.tags, [...wide].slice(0, 10), 'the first (truest) kept');
    assert.equal(tidyP2.dropped, 8);
    assert.deepEqual(p.answerProblems('P2', tidyP2.answer, wide), []);
    const tidyP1 = p.tidyAnswer('P1', long, known);
    assert.deepEqual(tidyP1.answer.tags, ['burst', 'poke', 'roams', 'tanky', 'engage'], 'made-up and repeats gone, order kept');
    assert.deepEqual(long.tags.slice(0, 2), ['burst', 'invented'], 'the answer it was given is not changed');
    const tidyP4 = p.tidyAnswer('P4', { items: [{ id: 1, tags: ['burst', 'defence'] }] }, known);
    assert.deepEqual(tidyP4.answer.items[0].tags, ['burst']);
    assert.deepEqual(p.tidyAnswer('P6', { tags: [{ id: 'burst', also: ['one shot', '1v9'] }] }, known).answer.tags[0].also, ['one shot']);
    assert.deepEqual(p.tidyAnswer('P7', { niche: [{ tag: 'burst', why: 'a' }, { tag: 'invented', why: 'b' }, { tag: 'burst', why: 'c' }] }, known).answer.niche, [{ tag: 'burst', why: 'a' }]);
    // A deep cut with an unsound reason (too long, a digit, none) goes with its reason; the answer is then kept.
    const deep = p.tidyAnswer('P7', { niche: [{ tag: 'burst', why: 'x'.repeat(101) }, { tag: 'poke', why: 'Hits from 2 screens.' }, { tag: 'roams', why: '' }, { tag: 'tanky', why: 'Soaks damage well.' }] }, known);
    assert.deepEqual(deep.answer.niche, [{ tag: 'tanky', why: 'Soaks damage well.' }]);
    assert.equal(deep.dropped, 3);
    assert.deepEqual(p.answerProblems('P7', deep.answer, known), [], 'the tidied deep cuts pass the checks');
    // The second look judges only the deep cuts: Garen's own tags stay when P8 doubts all of them.
    const looked = p.modelForIndex({ champions: { 86: { tags: ['tanky', 'burst'], niche: [{ tag: 'roams', why: 'r' }, { tag: 'poke', why: 'p' }] }, 1: { tags: ['burst'], niche: [{ tag: 'tanky', why: 't' }] } }, builds: { '86:TOP': { tags: ['engage'] } }, dropped: { 86: ['tanky', 'burst', 'roams', 'engage'] } });
    assert.deepEqual(looked.champions['86'].tags, ['tanky', 'burst', 'poke'], "P8 keeps the deep cut it didn't doubt, never takes the champion's own");
    assert.deepEqual(looked.champions['1'].tags, ['burst'], 'no second look yet: no deep cuts');
    assert.deepEqual(looked.dropped, {}, 'nothing for buildIndex to take from builds');
    assert.equal(p.modelForIndex(null), null);
    const shown = p.tidyAnswer('P1', { tags: ['burst', 'poke', 'roams', 'tanky'], changed: 'Her orb does 5 more damage.', questions: [] }, known).answer;
    assert.ok(p.answerProblems('P1', shown, known).some((x) => /number/.test(x)), 'IN SHORT (on the card) with a digit is still refused');
    const line = p.tidyAnswer('P2', { tags: ['burst', 'poke'], forWhat: 'x'.repeat(130) }, known);
    assert.equal(line.answer.forWhat, null, 'a too-long ASK-only line is dropped');
    assert.deepEqual(line.answer.tags, ['burst', 'poke'], 'the build keeps its tags');
    assert.deepEqual(p.answerProblems('P2', line.answer, known), []);
  });

  section('G money', () => {
    assert.equal(p.costOf({ input_tokens: 1e6, output_tokens: 0 }), p.PRICE.input / 2);
    assert.equal(p.costOf({ input_tokens: 0, output_tokens: 1e6 }, { batch: false }), p.PRICE.output);
    assert.equal(p.costOf({ cache_creation_input_tokens: 1e6 }, { batch: false }), p.PRICE.input * 2);
    assert.ok(Math.abs(p.costOf({ cache_read_input_tokens: 1e6 }, { batch: false }) - p.PRICE.input * 0.1) < 1e-12);
    assert.match(p.capProblem(6, { months: {} }, '2026-12'), /run cap/);
    assert.match(p.capProblem(1, { months: { '2026-12': 14.5 } }, '2026-12'), /month cap/);
    assert.equal(p.capProblem(1, { months: { '2026-11': 14.5 } }, '2026-12'), null);
  });

  section('H fixtures', () => {
    const mockVocab = JSON.parse(fs.readFileSync(path.join(fixtures, 'vocabulary.json'), 'utf8'));
    assert.ok(v.isVocabulary(mockVocab));
    assert.deepEqual(v.vocabularyProblems(mockVocab), []);
    const bad = { version: 'x', tags: [{ id: 'a', word: 'A', family: 'nope', means: 'Has 3 numbers.' }, { id: 'a', word: 'A', family: 'fun', means: 'Twice over.' }] };
    const problems = v.vocabularyProblems(bad);
    assert.ok(problems.some((x) => /family/.test(x)) && problems.some((x) => /number/.test(x)) && problems.some((x) => /twice/.test(x)));
    const index = JSON.parse(fs.readFileSync(path.join(fixtures, 'index-16_23.json'), 'utf8'));
    assert.ok(t.isTagIndex(index));
    const ids = new Set(mockVocab.tags.map((x) => x.id));
    for (const b of index.builds) for (const tag of b.tags) {
      assert.ok(index.words[tag], `${tag} has words`);
      assert.ok(ids.has(tag) || n.NUMBER_TAGS[tag] || tag.startsWith('k:'), `${tag} is in the mock vocabulary or a number tag`);
    }
  });

  return failed;
}

(async () => {
  const L = {
    n: require(path.join(out, 'builds/number-tags.js')),
    t: require(path.join(out, 'builds/tags.js')),
    v: require(path.join(out, 'builds/vocabulary.js')),
    o: require(path.join(out, 'builds/ugg-overview.js')),
    p: await import(pathToFileURL(PROMPT).href),
  };
  const failed = sections(L);
  if (failed.length) {
    console.error(`AssertionError: ${failed.length} section(s) failed: ${failed.join(', ')}`);
    process.exit(1);
  }
  // Red first: each planted bug must make its section fail.
  console.log('--- planted bugs (each must be caught) ---');
  const plants = [
    ['C', { ...L, t: planted('builds/tags.js', 'if (drop.has(tag) || out.includes(tag))', 'if (out.includes(tag))') }],
    ['C', { ...L, t: planted('builds/tags.js', "const champion = o.key.split(':')[0];", 'const champion = o.key;') }],
    ['C', { ...L, t: planted('builds/tags.js', 'if (group && out.some((t) => group.includes(t)))', 'if (false)') }],
    ['D', { ...L, t: planted('builds/tags.js', "?.some((x) => x.from === 'riot')", '?.length') }],
    ['E', { ...L, t: planted('builds/tags.js', ' || !own(index.words, id)', ' || !index.words[id]') }],
    ['F', { ...L, p: await plantedPrompt('if (!known.has(t)) out.push(`${where}: made-up tag', 'if (false) out.push(`${where}: made-up tag') }],
    ['F', { ...L, p: await plantedPrompt('if (known.has(t) && !out.includes(t)) out.push(t);', 'if (!out.includes(t)) out.push(t);') }],
    ['F', { ...L, p: await plantedPrompt('most === undefined ? out : out.slice(0, most)', 'out') }],
    ['F', { ...L, p: await plantedPrompt('known.has(n.tag) && sound(n.why) && ', 'known.has(n.tag) && ') }],
    ['F', { ...L, p: await plantedPrompt('.filter((tag) => !doubted.has(tag))', '') }],
    ['F', { ...L, p: await plantedPrompt('return { ...raw, champions, dropped: {} };', 'return { ...raw, champions };') }],
  ];
  for (const [want, lib] of plants) {
    const got = sections({ ...lib, quiet: true });
    if (!got.some((s) => s.startsWith(want))) {
      console.error(`AssertionError: a planted bug for section ${want} was not caught`);
      process.exit(1);
    }
    console.log(`ok - planted bug caught by ${want}`);
  }
  console.log('all leaguebot tags checks passed');
})().catch((error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});
