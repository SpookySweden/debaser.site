#!/usr/bin/env node
/**
 * FIND A BUILD's per-patch reader (SPEC-leaguebot-builds.md, push 1: the `check` and `fetch` steps; no Claude yet).
 *
 *   node --no-warnings scripts/leaguebot-builds.mjs check              what U.GG and Data Dragon serve now; writes nothing
 *   node --no-warnings scripts/leaguebot-builds.mjs fetch              this patch and last, every champion, into the folder
 *   node --no-warnings scripts/leaguebot-builds.mjs fetch --only 103   one champion (a quick look)
 *        --out <folder>   another folder than LEAGUEBOT_BUILDS_DIR or I:\DEBASER\leaguebot-builds
 *        --force          read last patch's files again even when they are already kept
 *   node --no-warnings scripts/leaguebot-builds.mjs notes              this patch's notes (push 2; fetch also runs it at its end)
 *
 * Push 3, the tags (scripts/leaguebot-builds/tagging.mjs and prompt.mjs; Claude Haiku 5.5, business key, caps $5 a run
 * and $15 a month; every step that spends has --dry, which prints the price and sends nothing):
 *   ... vocab [--dry]          one call: the tag list's draft into vocabulary-draft.json, for a builder to read
 *   ... vocab --keep           the reviewed draft becomes vocabulary.json
 *   ... submit [--dry] [--champions 103,86] [--pass P1,P2,P4,P5,P6]   a batch for this patch (then --pass P7, then P8)
 *   ... submit --retry         the answers the checks refused, asked once more
 *   ... collect                gathers ended batches into <patch>\tags.json
 *   ... index                  <patch>\index.json, the one file the site reads: the model's tags plus the number tags
 *   ... daily                  fetch, collect (if a batch waits), index, the patch brain's total (leaguebot-brain.mjs):
 *                              what SERVER's daily task runs; sends nothing
 *
 * `notes` writes `<out>\<patch>\notes.json` for the patch latest.json points at: Riot's notes page for that patch
 * (www.leagueoflegends.com; its Summoner's Rift change lines, never its prose) and Data Dragon's champions, items and runes
 * for that version and the one before, compared (`buildNotes` in patch-notes.ts, the file the route and the check use).
 *
 * For each champion it reads U.GG's public stats file for the patch (stats2.u.gg, ~0.5 MB each), cuts it down to the
 * world, our eleven ranks, the five lanes and the build's slots (`sliceOverview`, the same file the route and the check
 * use, so the three never disagree), and writes `<out>\<patch>\builds\<champion>.json`. `latest.json`, which the route
 * reads first, is written last, only once this patch has files for at least 90% of champions: a run that fails half-way,
 * or a --only look at a new patch, leaves the last good run showing. One file at a time with a pause between, so U.GG sees a slow reader. Champion-wide numbers: nobody is named.
 *
 * Risk, said once: U.GG's stats files are not an official API. A changed shape makes `sliceOverview` return null, the
 * champion is skipped and counted, and the run says so; the site keeps the last good files.
 */

import { mkdirSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The site's TypeScript imports its neighbours without ".ts" (Next's way); Node needs the ending, so it is tried here.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (/^\.\.?\//.test(specifier) && !path.extname(specifier) && context.parentURL?.endsWith('.ts')) return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lib = (file) => import(pathToFileURL(path.join(ROOT, 'app/lib/leaguebot/builds', file)).href);
const o = await lib('ugg-overview.ts');
const n = await lib('patch-notes.ts');

const HOSTS = new Set(['static.bigbrain.gg', 'stats2.u.gg', 'ddragon.leagueoflegends.com', 'www.leagueoflegends.com']);
const VERSIONS = 'https://static.bigbrain.gg/assets/lol/riot_patch_update/prod/ugg/ugg-api-versions.json';
const PAUSE_MS = 400;
const TIMEOUT_MS = 30_000;
const PROBE_CHAMPION = 103;
/** The share of champions this patch must have files for before latest.json points at it. */
const COVER = 0.9;

const args = process.argv.slice(2);
const step = args[0];
const flag = (name) => args.includes(name);
const value = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const OUT = value('--out') || process.env.LEAGUEBOT_BUILDS_DIR || 'I:\\DEBASER\\leaguebot-builds';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function getJson(url, { missingOk = false } = {}) {
  const host = new URL(url).hostname;
  if (!HOSTS.has(host)) throw new Error(`not an allowed host: ${host}`);
  const answer = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' }, redirect: 'error' });
  if (missingOk && (answer.status === 403 || answer.status === 404)) return null;
  if (!answer.ok) throw new Error(`${host} answered ${answer.status}`);
  return answer.json();
}

/** A page's text (Riot's patch notes), or null when it isn't there (not published yet, moved, or sent elsewhere). */
async function getText(url) {
  const host = new URL(url).hostname;
  if (!HOSTS.has(host)) throw new Error(`not an allowed host: ${host}`);
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'text/html' }, redirect: 'error' });
    return answer.ok ? answer.text() : null;
  } catch {
    return null;
  }
}

/** U.GG's patch list: each patch's name and the overview file's version on it. */
async function uggPatches() {
  const list = await getJson(VERSIONS);
  const out = new Map();
  for (const [ugg, files] of Object.entries(list ?? {})) if (/^\d{1,2}_\d{1,2}$/.test(ugg) && typeof files?.overview === 'string' && /^\d+\.\d+\.\d+$/.test(files.overview)) out.set(ugg, files.overview);
  return out;
}

const overviewUrl = (ugg, version, championId) => `https://stats2.u.gg/lol/1.5/overview/${ugg}/ranked_solo_5x5/${championId}/${version}.json`;

/** Every champion's number, from Data Dragon's newest champion list. */
async function championNumbers() {
  const versions = await getJson('https://ddragon.leagueoflegends.com/api/versions.json');
  const newest = Array.isArray(versions) ? versions[0] : null;
  if (typeof newest !== 'string' || !/^\d+\.\d+\.\d+$/.test(newest)) throw new Error("Data Dragon's version list was not readable");
  const book = await getJson(`https://ddragon.leagueoflegends.com/cdn/${newest}/data/en_US/champion.json`);
  const ids = Object.values(book?.data ?? {})
    .map((c) => Number(c?.key))
    .filter((n) => Number.isInteger(n) && n > 0 && n < 10000)
    .sort((a, b) => a - b);
  if (ids.length < 100) throw new Error(`Data Dragon listed only ${ids.length} champions`);
  return { ddragon: newest, ids };
}

/** The newest U.GG patch that already has a file for the probe champion, and the one before it. */
async function pickPatches(patches) {
  const known = [...patches.keys()];
  let current = o.newestUgg(known);
  for (let tries = 0; current && tries < 3; tries += 1) {
    const file = await getJson(overviewUrl(current, patches.get(current), PROBE_CHAMPION), { missingOk: true });
    if (file && o.sliceOverview(file, current, PROBE_CHAMPION)) break;
    current = o.previousUgg(current, known);
  }
  if (!current) throw new Error('no U.GG patch has a stats file yet');
  return { current, previous: o.previousUgg(current, known) };
}

function writeAtomic(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  const part = `${file}.part`;
  writeFileSync(part, text);
  renameSync(part, file);
}

async function readPatch(ugg, version, ids, { keep }) {
  const tally = { written: 0, kept: 0, none: 0, changed: 0, failed: 0 };
  for (const championId of ids) {
    const file = path.join(OUT, ugg, 'builds', `${championId}.json`);
    if (keep && existsSync(file)) {
      tally.kept += 1;
      continue;
    }
    try {
      const raw = await getJson(overviewUrl(ugg, version, championId), { missingOk: true });
      if (raw === null) tally.none += 1;
      else {
        const slice = o.sliceOverview(raw, ugg, championId);
        if (slice === null) tally.changed += 1;
        else {
          writeAtomic(file, JSON.stringify(slice));
          tally.written += 1;
        }
      }
    } catch (error) {
      tally.failed += 1;
      console.log(`  ${ugg} champion ${championId}: ${error instanceof Error ? error.message : error}`);
    }
    await sleep(PAUSE_MS);
  }
  console.log(`${ugg} (${o.riotOfUgg(ugg)}): ${tally.written} written, ${tally.kept} already kept, ${tally.none} with no file, ${tally.changed} in a shape the reader doesn't know, ${tally.failed} failed`);
  return tally;
}

async function check() {
  const patches = await uggPatches();
  const { ddragon, ids } = await championNumbers();
  const { current, previous } = await pickPatches(patches);
  const file = await getJson(overviewUrl(current, patches.get(current), PROBE_CHAMPION));
  const slice = o.sliceOverview(file, current, PROBE_CHAMPION);
  const build = o.buildOf(slice, 'MID', 'emerald_plus');
  console.log(`U.GG lists ${patches.size} patches; newest with files: ${current} (Riot ${o.riotOfUgg(current)}), before it: ${previous ?? 'none'}`);
  console.log(`Data Dragon ${ddragon}: ${ids.length} champions`);
  console.log(`probe champion ${PROBE_CHAMPION} mid, emerald and above: ${build ? `${build.games} games, core ${build.core.items.join(' ')}` : 'NOT READABLE'}`);
  if (!build) process.exitCode = 1;
}

async function fetchAll() {
  const patches = await uggPatches();
  const { ids: all } = await championNumbers();
  const only = value('--only');
  const ids = only ? all.filter((id) => id === Number(only)) : all;
  if (ids.length === 0) throw new Error(`no champion numbered ${only}`);
  const { current, previous } = await pickPatches(patches);
  console.log(`reading ${ids.length} champions for ${current}${previous ? ` and ${previous}` : ''} into ${OUT}`);
  const now = await readPatch(current, patches.get(current), ids, { keep: false });
  if (previous) await readPatch(previous, patches.get(previous), ids, { keep: !flag('--force') });
  if (now.written === 0) throw new Error(`nothing was written for ${current}: latest.json left as it was`);
  // The site moves to this patch only once nearly every champion has a file for it: a --only look, or a run U.GG
  // mostly refused, would otherwise point everyone at a patch that has almost nothing in it.
  const have = all.filter((id) => existsSync(path.join(OUT, current, 'builds', `${id}.json`))).length;
  if (have < Math.ceil(all.length * COVER)) {
    console.log(`${current} has files for ${have} of ${all.length} champions (under ${COVER * 100}%): latest.json left as it was`);
    if (!only) process.exitCode = 1;
    return;
  }
  writeAtomic(path.join(OUT, 'latest.json'), JSON.stringify({ current, previous, read: new Date().toISOString() }) + '\n');
  console.log(`latest.json: ${current} / ${previous ?? 'none'}`);
  // The notes follow the builds; a failed notes read never undoes a good builds run.
  try {
    await notes();
  } catch (error) {
    console.log(`notes: ${error instanceof Error ? error.message : error} (the builds stand; run "notes" again later)`);
  }
}

/**
 * Push 2: this patch's notes, `<out>\<patch>\notes.json`, for the patch latest.json points at. Six reads of Data Dragon
 * (champions in full, items, runes, for this version and last) and one of Riot's notes page; a missing page leaves
 * only the files' changes, and says so.
 */
async function notes() {
  const latest = JSON.parse(readFileSync(path.join(OUT, 'latest.json'), 'utf8'));
  const { current, previous } = latest;
  if (!previous) throw new Error('no last patch to compare with');
  const [now, before] = [o.ddragonOfUgg(current), o.ddragonOfUgg(previous)];
  const riot = o.riotOfUgg(current);
  if (!now || !before || !riot) throw new Error(`patch names not readable: ${current} / ${previous}`);
  const dd = (version, file) => getJson(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/${file}`);
  const [ca, cb, ia, ib, ra, rb] = await Promise.all([dd(before, 'championFull.json'), dd(now, 'championFull.json'), dd(before, 'item.json'), dd(now, 'item.json'), dd(before, 'runesReforged.json'), dd(now, 'runesReforged.json')]);
  const page = await getText(n.riotNotesUrl(riot));
  const out = n.buildNotes({ ugg: current, riot, read: new Date().toISOString(), page, champions: { before: ca?.data ?? {}, now: cb?.data ?? {} }, items: { before: ia?.data ?? {}, now: ib?.data ?? {} }, runes: { before: ra, now: rb } });
  writeAtomic(path.join(OUT, current, 'notes.json'), JSON.stringify(out) + '\n');
  const lines = (r) => Object.values(r).reduce((sum, list) => sum + list.length, 0);
  const files = (r) => Object.values(r).flat().filter((c) => c.from === 'files').length;
  console.log(`notes ${current} (Riot ${riot}): Riot's page ${out.page}; champions ${Object.keys(out.champions).length} (${lines(out.champions)} lines, ${files(out.champions)} from the files), items ${Object.keys(out.items).length} (${lines(out.items)}, ${files(out.items)}), runes ${Object.keys(out.runes).length} (${lines(out.runes)}, ${files(out.runes)}), not placed ${out.unplaced.length}`);
}

/** Push 3's steps (scripts/leaguebot-builds/tagging.mjs) get what they need from here. */
async function tagging() {
  const [t, v, steps] = await Promise.all([lib('tags.ts'), lib('vocabulary.ts'), import('./leaguebot-builds/tagging.mjs')]);
  return { steps, ctx: { out: OUT, envFile: value('--env') || 'G:\\DEBASER-HOST\\site.env', flag, value, getJson, writeAtomic, o, t, v } };
}

/**
 * What SERVER's daily task runs (push 3b): fetch (which reads the notes), then gathers any batch that has ended (only
 * when one is waiting; nothing is ever sent from here), then rebuilds the index. A failed fetch leaves the last good
 * files and still rebuilds the index from them; the exit code says it failed.
 */
async function daily() {
  const { steps, ctx } = await tagging();
  let failed = false;
  try {
    await fetchAll();
  } catch (error) {
    failed = true;
    console.log(`fetch: ${error instanceof Error ? error.message : error} (the last good files stand)`);
  }
  try {
    await steps.collect(ctx, { quiet: true });
  } catch (error) {
    failed = true;
    console.log(`collect: ${error instanceof Error ? error.message : error}`);
  }
  await steps.index(ctx);
  // Last: the patch brain's total, from counts already on the disk (nothing is asked of anyone).
  try {
    const { runBrain } = await import('./leaguebot-brain.mjs');
    await runBrain({ out: OUT });
  } catch (error) {
    failed = true;
    console.log(`brain: ${error instanceof Error ? error.message : error} (yesterday's total stays)`);
  }
  if (failed || process.exitCode) process.exitCode = 1;
}

try {
  if (step === 'check') await check();
  else if (step === 'fetch') await fetchAll();
  else if (step === 'notes') await notes();
  else if (['vocab', 'submit', 'collect', 'index'].includes(step)) {
    const { steps, ctx } = await tagging();
    await steps[step](ctx);
  } else if (step === 'daily') await daily();
  else {
    console.log('usage: node --no-warnings scripts/leaguebot-builds.mjs check | fetch [--only <n>] [--force] | notes | vocab [--dry] [--keep] | submit [--dry] [--champions a,b] [--pass P1,P2] [--retry] | collect | index | daily   (all take --out <folder>; vocab, submit and collect take --env <file>)');
    process.exitCode = 2;
  }
} catch (error) {
  console.error(`leaguebot-builds: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
