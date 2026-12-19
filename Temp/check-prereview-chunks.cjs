/*
 * FREE MODELS, a prereview of a big diff read in chunks by file, the PC's model first (scripts/free-models/prereview.mjs,
 * switchboard.mjs chunkDiff and PREREVIEW_CHUNK_CHAIN; TOOLING-1218, 2026-12-18), plus two things beside it:
 *   - the PC's model skips Crimson Desert (started by any launcher) as it skips a League match (providers.mjs, pc.mjs probe)
 *   - the ledger says what KIND of thing the guard refused and in which file, never the value
 * Also the "drop the last chunk" PLANT: the same prereview.mjs with the last chunk left out must fail the "nothing lost" check.
 * No network: stand-in providers and a little repository of its own.
 *   node Temp/check-prereview-chunks.cjs
 */
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (dir, name) => import(pathToFileURL(join(dir, name)).href);
const FM = join(ROOT, 'scripts', 'free-models');

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

const base = mkdtempSync(join(tmpdir(), 'fm-chunks-'));
const repo = join(base, 'repo');
const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'core.autocrlf=false', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' }).trim();
const put = (path, content) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
};
const commit = (message, files) => {
  for (const [path, content] of Object.entries(files)) put(join(repo, path), content);
  git('add', '-f', ...Object.keys(files));
  git('commit', '-q', '-m', message);
};
/** A source file of about `kb` thousand characters, each line distinct so a lost or doubled line shows. */
const code = (tag, kb) => Array.from({ length: Math.ceil((kb * 1000) / 40) }, (_, i) => `export const ${tag}${i} = ${i * 7 + 1}; // x\n`).join('');

(async () => {
  const sb = await load(FM, 'switchboard.mjs');
  const { chunkDiff, makeSwitchboard, reviewInput, PREREVIEW_CHUNK_CHAIN, PREREVIEW_CHAIN } = sb;
  const { prereviewChunks, CHUNK_CHARS, CHUNKED_MOST_CHARS } = await load(FM, 'prereview.mjs');
  const { makeState } = await load(FM, 'state.mjs');
  const { Skip, localProvider } = await load(FM, 'providers.mjs');

  ok('the chunk chain is the PC first, then the hosted prereview chain', PREREVIEW_CHUNK_CHAIN.join() === ['local', ...PREREVIEW_CHAIN].join() && PREREVIEW_CHAIN[0] === 'groq');

  // ---- a range of five 20k files and one 70k file with many hunks
  execFileSync('git', ['init', '-q', repo]);
  const base1 = {};
  for (const n of [1, 2, 3, 4, 5]) base1[`app/f${n}.ts`] = code(`a${n}_`, 1);
  base1['app/big.ts'] = code('bigb_', 2);
  commit('base', base1);
  const base0 = git('rev-parse', 'HEAD');
  const next = {};
  for (const n of [1, 2, 3, 4, 5]) next[`app/f${n}.ts`] = base1[`app/f${n}.ts`] + code(`n${n}_`, 20);
  // the big file changes in many places, not at its end only: hunks the chunker can cut between
  next['app/big.ts'] = base1['app/big.ts'].split('\n').map((line, i) => (i % 9 === 0 ? `${line}\nexport const big_added_${i} = "${'y'.repeat(200)}";` : line)).join('\n') + code('bign_', 60);
  commit('change', next);
  const range = `${base0}..HEAD`;
  const input = reviewInput({ target: range, root: repo, cwd: repo, secrets: [], most: CHUNKED_MOST_CHARS });
  ok('the whole range is over one model\'s window (so chunks are needed)', input.text.length > 100_000, `${input.text.length} chars`);

  // ---- chunkDiff: sizes, and nothing lost or doubled
  const chunks = chunkDiff(input.text, CHUNK_CHARS);
  const biggest = Math.max(...chunks.map((c) => c.text.length));
  ok('every chunk is within the limit', biggest <= CHUNK_CHARS, `largest ${biggest}`);
  ok('more than one chunk', chunks.length >= 4, `${chunks.length}`);
  // The added lines of every chunk, together, are the added lines of the diff: none lost, none sent twice
  const added = (t) => t.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
  const wanted = added(input.text).sort().join('\n');
  const got = chunks.flatMap((c) => added(c.text)).sort().join('\n');
  ok('the added lines of the chunks are exactly the diff\'s (nothing lost, nothing sent twice)', wanted === got, `${added(input.text).length} lines against ${chunks.flatMap((c) => added(c.text)).length}`);
  ok('every file of the range is in some chunk, named', input.files.every((f) => chunks.some((c) => c.files.includes(f))), JSON.stringify(chunks.map((c) => c.files)));
  ok('a file cut at its hunks keeps its header on every piece', chunks.filter((c) => c.files.includes('app/big.ts')).every((c) => /diff --git a\/app\/big\.ts/.test(c.text)));

  // ---- the stand-in providers: a "local" that holds 10.8k tokens, hosted ones that may be down
  const calls = [];
  const stand = (name, outside, answer, limitTokens) => ({
    name,
    outside,
    available: () => null,
    fits: limitTokens ? (est) => est + 1500 <= limitTokens : undefined,
    async ask(request) {
      calls.push({ name, chars: request.prompt.length });
      if (answer === null) throw new Skip('busy');
      return { text: typeof answer === 'function' ? answer(request) : answer, model: 'stand-in', tokensIn: 400, tokensOut: 20 };
    },
  });
  const stateDir = join(base, 'state');
  const ledger = [];
  const mkState = () => {
    const real = makeState(stateDir);
    return { ...real, record: (l) => { ledger.push(l); }, ledger: () => ledger, blocked: () => null, block() {} };
  };
  const board = (answers) => makeSwitchboard({
    root: repo,
    secrets: [],
    state: mkState(),
    providers: [
      stand('local', false, answers.local === undefined ? null : answers.local, 12288),
      ...['groq', 'openrouter', 'cloudflare', 'ollama-cloud', 'gemini', 'claude'].map((n) => stand(n, true, answers[n] === undefined ? null : answers[n], n === 'groq' ? 5500 : undefined)),
    ],
  });

  // Today's code, in one line: the whole diff to the old chain finds nobody (local is not in it; groq's window is too small).
  const whole = await board({ local: '- never asked', gemini: null }).ask('prereview', { text: input.text, privacy: 'outside-ok' });
  ok('RED today: the whole range, asked as one, finds no model (the PC is not in the chain; the hosted ones are down or too small)', whole.ok === false && !calls.some((c) => c.name === 'local'), JSON.stringify(whole.tried));

  calls.length = 0;
  const merged = await prereviewChunks({ board: board({ local: (r) => `- ${/diff --git a\/(\S+)/.exec(r.prompt)?.[1]}:1 looks odd` }), text: input.text });
  ok('chunked, the PC reads every chunk, once, and nothing hosted is asked', merged.ok && calls.length === chunks.length && calls.every((c) => c.name === 'local' && c.chars < 36_000), calls.map((c) => `${c.name}:${c.chars}`).join(' '));
  const lines = merged.text.split('\n');
  ok('the first line says it was read in N chunks by file and cross-file problems may be missed', /^Read in \d+ chunks by file: cross-file problems may be missed\./.test(lines[0]) && lines[0].includes(`${chunks.length} chunks`), lines[0]);
  ok('every file of the range is named in the merged review', input.files.every((f) => merged.text.includes(f)), merged.text.slice(0, 400));
  ok('the points are kept (one per chunk here)', merged.points === chunks.length, `${merged.points}`);

  // a chunk the PC and everyone else cannot read is NAMED
  calls.length = 0;
  let nth = 0;
  const flaky = board({ local: () => { nth += 1; if (nth === 2) throw new Skip('the graphics card is on another question'); return '- ok:1 fine'; } });
  const withGap = await prereviewChunks({ board: flaky, text: input.text });
  ok('a chunk nobody could read is named NOT READ, with its files, and the others are kept', withGap.ok && withGap.notRead === 1 && /## chunk 2 of \d+ \([^)]*\): NOT READ/.test(withGap.text) && /1 of \d+ NOT READ/.test(withGap.text.split('\n')[0]), withGap.text.slice(0, 500));

  // nobody reads anything: not ok, says so
  const none = await prereviewChunks({ board: board({}), text: input.text });
  ok('when no model can read any chunk the review is not ok (the caller says "carry on without it")', none.ok === false && none.notRead === chunks.length);

  // too many chunks: refused with a reason, nothing asked
  calls.length = 0;
  const tiny = await prereviewChunks({ board: board({ local: '- x:1 y' }), text: input.text, chunkChars: 2000, maxChunks: 5 });
  ok('over the chunk limit it refuses, naming the first files, and asks nobody', tiny.ok === false && /too big to read even in chunks/.test(tiny.refused || '') && calls.length === 0, JSON.stringify(tiny).slice(0, 300));

  // ---- the PLANT: the same module with the last chunk left out must fail the "nothing lost" assertion
  const plantDir = join(base, 'plant');
  mkdirSync(plantDir);
  for (const f of ['switchboard.mjs', 'guard.mjs', 'agy.mjs', 'hosted.mjs', 'providers.mjs', 'state.mjs', 'pc.mjs', 'ledger-line.mjs']) {
    try { writeFileSync(join(plantDir, f), readFileSync(join(FM, f), 'utf8')); } catch { /* not every helper exists */ }
  }
  const source = readFileSync(join(FM, 'prereview.mjs'), 'utf8');
  ok('the plant can be cut (the line it removes is there)', source.includes('for (let n = 0; n < chunks.length; n += 1) {'));
  writeFileSync(join(plantDir, 'prereview.mjs'), source.replace('for (let n = 0; n < chunks.length; n += 1) {', 'for (let n = 0; n < chunks.length - 1; n += 1) {'));
  const planted = await load(plantDir, 'prereview.mjs');
  calls.length = 0;
  const lost = await planted.prereviewChunks({ board: board({ local: '- p:1 q' }), text: input.text });
  ok('PLANT: with the last chunk dropped, some file of the range is missing from the merged review (the check above would catch it)', !input.files.every((f) => lost.text.includes(f)), 'every file still there: the plant did not bite');

  // ---- the game pause on the PC's route: a game running means the PC's model is skipped and the chain moves on
  for (const [what, state] of [['a League match', { league: true }], ['Crimson Desert', { crimson: true }]]) {
    let asked = 0;
    const pc = { probe: async () => ({ steam: 0, league: false, crimson: false, ollama: false, vram: 0, gpuTemp: 40, gpuFan: 0, guard: null, jobs: 0, awayLeft: 0, ...state }), start: async () => { asked += 1; return true; }, stop: async () => {}, tunnel: async () => { asked += 1; return null; } };
    const gpuDir = join(base, `gpu-${what.replace(/\W/g, '')}`);
    mkdirSync(gpuDir, { recursive: true });
    const local = localProvider({ pc, stateDir: gpuDir, gpuWaitMs: 1000 });
    let skipped = null;
    try { await local.ask({ system: 's', prompt: 'p', maxMs: 5000, estTokens: 100 }); } catch (error) { skipped = error; }
    ok(`${what} on the PC: the local model is skipped FOR THAT (never started, never asked)`, skipped instanceof Skip && asked === 0 && /League|Steam|Crimson/.test(skipped.message), skipped && skipped.message);
  }
  // a Steam game that is neither of Luke's two (D20) is not a reason to skip the PC's model
  {
    const pc = { probe: async () => ({ steam: 570, league: false, crimson: false, ollama: false, vram: 0, gpuTemp: 40, gpuFan: 0, guard: null, jobs: 0, awayLeft: 0 }), start: async () => true, stop: async () => {}, tunnel: async () => null };
    const gpuDir = join(base, 'gpu-steam-other');
    mkdirSync(gpuDir, { recursive: true });
    const local = localProvider({ pc, stateDir: gpuDir, gpuWaitMs: 1000 });
    let skipped = null;
    try { await local.ask({ system: 's', prompt: 'p', maxMs: 5000, estTokens: 100 }); } catch (error) { skipped = error; }
    ok('another Steam game (app 570) is no reason to skip the PC model (it went on to ask the tunnel)', skipped && !/Steam|League|Crimson/.test(skipped.message), skipped && skipped.message);
  }
  // and the chain moves on: a Skip from "local" means the next one answers
  calls.length = 0;
  const skipLocal = await prereviewChunks({ board: board({ local: () => { throw new Skip('Crimson Desert is running'); }, groq: '- g:1 hosted' }), text: 'diff --git a/app/a.ts b/app/a.ts\n+1\n' + 'x'.repeat(10) });
  ok('with the PC paused for a game the hosted ones read the chunk', skipLocal.ok && calls.some((c) => c.name === 'groq'), calls.map((c) => c.name).join());

  // ---- the guard's reason in the ledger: the kind and the file, never the value
  const keyed = join(base, 'keyed');
  mkdirSync(keyed);
  execFileSync('git', ['init', '-q', keyed]);
  const g2 = (...args) => execFileSync('git', ['-C', keyed, '-c', 'core.autocrlf=false', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' }).trim();
  put(join(keyed, 'app/clean.ts'), 'export const a = 1;\n');
  g2('add', '-f', 'app/clean.ts');
  g2('commit', '-q', '-m', 'one');
  const secretValue = `v-${'k3y'.repeat(6)}`;
  put(join(keyed, 'app/clean.ts'), 'export const a = 2;\n');
  put(join(keyed, 'app/leaky.ts'), `export const token = "${secretValue}";\n`);
  g2('add', '-f', '.');
  g2('commit', '-q', '-m', 'two');
  let refusal = null;
  try { reviewInput({ target: 'HEAD~1..HEAD', root: keyed, cwd: keyed, secrets: [secretValue] }); } catch (error) { refusal = error; }
  ok('the guard refuses a range holding an env value', refusal && refusal.name === 'Refused', refusal && refusal.message);
  ok('its reason names the kind of thing and the file', refusal && /a value from an env file/.test(refusal.message) && /in app\/leaky\.ts/.test(refusal.message), refusal && refusal.message);
  ok('and never the value itself', refusal && !refusal.message.includes(secretValue));
  const guarded = [];
  const gb = makeSwitchboard({ root: keyed, secrets: [secretValue], state: { ...makeState(join(base, 'gstate')), record: (l) => guarded.push(l), ledger: () => guarded, blocked: () => null, block() {} }, providers: [stand('groq', true, '- x', 5500)] });
  try { await gb.ask('prereview', { text: `diff --git a/app/leaky.ts b/app/leaky.ts\n+const t = "${secretValue}"`, privacy: 'outside-ok' }); } catch { /* refused: the point */ }
  ok('the board\'s own ledger line for a refused ask says it was the guard and why, without the value', guarded.some((l) => l.ok === false && /^refused by the guard: /.test(l.why) && !String(l.why).includes(secretValue)), JSON.stringify(guarded));
})()
  .catch((error) => {
    failed += 1;
    console.log(`FAIL the check itself stopped: ${error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : error}`);
  })
  .finally(() => {
    rmSync(base, { recursive: true, force: true });
    if (failed) {
      console.log(`${failed} FAILED, ${passed} passed`);
      process.exit(1);
    }
    console.log(`prereview chunks: ${passed} checks passed (chunks within the limit, nothing lost or doubled, the PC first, a gap named, the plant caught, the game pause, the guard's reason without the value)`);
  });
